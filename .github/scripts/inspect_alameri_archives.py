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
    {"name": "alameri-for-trading_261214.backup.zip", "size": 4805847, "blob": "97c6a1298e45d71139de55748d086fa73d114be8"},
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
    except Exception as exc:
        extra = {"listing_status": "ERROR", "error": str(exc)[:1600]}
    results.append({**base, **extra})

report = {
    "purpose": "Metadata-only inspection of the three AlAmeri archives; no source files extracted and no application executed.",
    "archives": results,
    "summary": {
        "archive_count": len(results),
        "source_integrity_failures": sum(x.get("source_integrity") != "PASS" for x in results),
        "listing_failures": sum(x.get("listing_status") in {"ZIP_CRC_ERROR", "RAR_LIST_ERROR", "ERROR"} for x in results),
    },
}
(OUT / "archive-inspection.json").write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")
print(json.dumps(report, ensure_ascii=False, indent=2))
