#!/usr/bin/env python3
import hashlib
import json
import re
import subprocess
import zipfile
from pathlib import Path

ROOT = Path.cwd()
OUT = ROOT / "alameri-archive-inspection"
OUT.mkdir(exist_ok=True)

ARCHIVES = [
    {"name": "AlAmeri-For-Trading (2).rar", "size": 1769355, "blob": "ee3b125d164c075aa913413520e79c74a4d7e4f7"},
    {"name": "alameri-for-trading-main.rar", "size": 1915310, "blob": "a2532d565c5ca88173fa3cedbf215f30cc1a59e6"},
    {"name": "الصور مضغوطة.rar", "size": 11754897, "blob": "84256cdf91185dedbdae55502b34a7e17b068ed3"},
]
MARKERS = re.compile(
    r"(?i)(^|/)(package\.json|vercel\.json|README(?:\.md|\.txt)?|"
    r"package-lock\.json|pnpm-lock\.yaml|yarn\.lock|bun\.lock|"
    r"vite\.config\.[^/]+|next\.config\.[^/]+|src/main\.(?:tsx?|jsx?)|"
    r"src/App\.(?:tsx?|jsx?)|app/page\.(?:tsx?|jsx?)|"
    r"supabase/config\.toml|index\.html)$"
)

def git_blob_sha1(data: bytes) -> str:
    header = b"blob " + str(len(data)).encode("ascii") + b"\0"
    return hashlib.sha1(header + data).hexdigest()

def inspect_zip(path: Path):
    with zipfile.ZipFile(path) as z:
        bad = z.testzip()
        records = []
        roots = set()
        total_uncompressed = 0
        for info in z.infolist():
            name = info.filename.replace("\\", "/").lstrip("./")
            if not name:
                continue
            roots.add(name.split("/", 1)[0])
            if not info.is_dir():
                total_uncompressed += info.file_size
            if MARKERS.search(name):
                records.append({
                    "path": name,
                    "size_bytes": info.file_size,
                    "compressed_bytes": info.compress_size,
                })
        return {
            "listing_status": "ZIP_CRC_OK" if bad is None else "ZIP_CRC_ERROR",
            "first_corrupt_member": bad,
            "file_count": sum(not x.is_dir() for x in z.infolist()),
            "entry_count": len(z.infolist()),
            "uncompressed_bytes": total_uncompressed,
            "top_level_entries": sorted(roots)[:150],
            "project_markers": records[:300],
        }

def inspect_rar(path: Path):
    command = ["7z", "l", "-slt", str(path)]
    proc = subprocess.run(command, capture_output=True, text=True, timeout=180)
    output = proc.stdout or ""
    records = []
    media_members = []
    spreadsheet_members = []
    roots = set()
    archive_header_seen = False
    file_count = 0
    total_uncompressed = 0
    current = {}
    blocks = re.split(r"\r?\n\s*\r?\n", output)
    for block in blocks:
        fields = {}
        for line in block.splitlines():
            if " = " in line:
                key, value = line.split(" = ", 1)
                fields[key.strip()] = value.strip()
        name = fields.get("Path")
        if not name:
            continue
        # First Path record is the archive itself, not a member.
        if not archive_header_seen and Path(name).resolve() == path.resolve():
            archive_header_seen = True
            continue
        normalized = name.replace("\\", "/").lstrip("./")
        if not normalized:
            continue
        roots.add(normalized.split("/", 1)[0])
        if fields.get("Folder") != "+":
            file_count += 1
            try:
                total_uncompressed += int(fields.get("Size", "0"))
            except ValueError:
                pass
        if fields.get("Folder") != "+":
            suffix = Path(normalized).suffix.lower()
            member = {
                "path": normalized,
                "size_bytes": int(fields.get("Size", "0") or 0),
            }
            if suffix in {".jpg", ".jpeg", ".png", ".webp", ".gif", ".avif", ".bmp", ".tif", ".tiff"}:
                media_members.append(member)
            if suffix in {".xlsx", ".xls", ".xlsm", ".csv"}:
                spreadsheet_members.append(member)
        if MARKERS.search(normalized):
            records.append({
                "path": normalized,
                "size_bytes": int(fields.get("Size", "0") or 0),
                "folder": fields.get("Folder") == "+",
            })
    return {
        "listing_status": "RAR_LISTED" if proc.returncode == 0 else "RAR_LIST_ERROR",
        "exit_code": proc.returncode,
        "stderr_tail": (proc.stderr or "")[-1200:],
        "file_count": file_count,
        "uncompressed_bytes": total_uncompressed,
        "top_level_entries": sorted(roots)[:150],
        "media_file_count": len(media_members),
        "media_files": media_members[:2500],
        "spreadsheet_file_count": len(spreadsheet_members),
        "spreadsheet_files": spreadsheet_members[:500],
        "project_markers": records[:300],
    }


def extract_product_assets(archive_path: Path, inspection: dict):
    """Extract only verified image members and the workbook; never execute archive contents."""
    asset_root = OUT / "product-assets"
    image_root = asset_root / "images"
    image_root.mkdir(parents=True, exist_ok=True)
    workbook_files = inspection.get("spreadsheet_files", [])
    image_files = inspection.get("media_files", [])
    if len(image_files) != inspection.get("media_file_count"):
        raise RuntimeError("Image inventory is incomplete; refusing extraction.")
    if len(workbook_files) != inspection.get("spreadsheet_file_count"):
        raise RuntimeError("Spreadsheet inventory is incomplete; refusing extraction.")

    allowed_images = {".jpg", ".jpeg", ".png", ".webp", ".gif", ".avif", ".bmp", ".tif", ".tiff"}
    members = [(item, "image") for item in image_files] + [(item, "workbook") for item in workbook_files]
    seen = set()
    extracted_images = []
    extracted_workbooks = []
    for item, kind in members:
        member_path = item["path"]
        relative = Path(member_path)
        if relative.is_absolute() or ".." in relative.parts or not member_path.startswith("الصور مضغوطة/"):
            raise RuntimeError(f"Unsafe or unexpected archive member path: {member_path}")
        name = relative.name
        if not name or name in seen:
            raise RuntimeError(f"Empty or duplicate archive member name: {name}")
        seen.add(name)
        suffix = relative.suffix.lower()
        if kind == "image" and suffix not in allowed_images:
            raise RuntimeError(f"Unexpected image extension: {member_path}")
        if kind == "workbook" and suffix not in {".xlsx", ".xls", ".xlsm", ".csv"}:
            raise RuntimeError(f"Unexpected spreadsheet extension: {member_path}")

        proc = subprocess.run(
            ["7z", "e", "-so", str(archive_path), member_path],
            capture_output=True, timeout=120
        )
        if proc.returncode != 0:
            raise RuntimeError(f"Could not extract {member_path}: {(proc.stderr or b'')[-1000:].decode('utf-8', 'replace')}")
        payload = proc.stdout or b""
        expected_size = int(item.get("size_bytes", -1))
        if len(payload) != expected_size:
            raise RuntimeError(f"Extracted size mismatch for {member_path}: {len(payload)} != {expected_size}")

        destination = image_root / name if kind == "image" else asset_root / name
        destination.write_bytes(payload)
        record = {
            "path": str(destination.relative_to(ROOT)),
            "archive_member": member_path,
            "size_bytes": len(payload),
            "sha256": hashlib.sha256(payload).hexdigest(),
        }
        (extracted_images if kind == "image" else extracted_workbooks).append(record)

    return {
        "status": "EXTRACTED",
        "image_count": len(extracted_images),
        "workbook_count": len(extracted_workbooks),
        "images": extracted_images,
        "workbooks": extracted_workbooks,
    }

results = []
for item in ARCHIVES:
    path = ROOT / item["name"]
    if not path.is_file():
        results.append({"archive": item["name"], "status": "MISSING"})
        continue
    data = path.read_bytes()
    measured_blob = git_blob_sha1(data)
    base = {
        "archive": item["name"],
        "size_bytes": len(data),
        "expected_size_bytes": item["size"],
        "git_blob_sha1": measured_blob,
        "expected_git_blob_sha1": item["blob"],
        "sha256": hashlib.sha256(data).hexdigest(),
        "source_integrity": "PASS" if len(data) == item["size"] and measured_blob == item["blob"] else "FAIL",
    }
    try:
        extra = inspect_zip(path) if path.suffix.lower() == ".zip" else inspect_rar(path)
        if item["name"] == "الصور مضغوطة.rar" and extra.get("listing_status") == "RAR_LISTED":
            extra["asset_extraction"] = extract_product_assets(path, extra)
    except Exception as exc:
        extra = {"listing_status": "ERROR", "error": str(exc)[:1600]}
    results.append({**base, **extra})

report = {
    "purpose": "Inspection of publicly retained application-source and product-image archives only; PostgreSQL backup intentionally quarantined.",
    "quarantined_inputs": [{"archive": "alameri-for-trading_261214.backup.zip", "status": "QUARANTINED_PRIVATE", "reason": "PostgreSQL data backup excluded from public inspection, extraction, build and artifact upload."}],
    "archives": results,
    "summary": {
        "archive_count": len(results),
        "source_integrity_failures": sum(x.get("source_integrity") != "PASS" for x in results),
        "listing_failures": sum(x.get("listing_status") in {"ZIP_CRC_ERROR", "RAR_LIST_ERROR", "ERROR"} for x in results),
    },
}
(OUT / "archive-inspection.json").write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")
print(json.dumps(report, ensure_ascii=False, indent=2))
