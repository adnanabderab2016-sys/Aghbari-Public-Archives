#!/usr/bin/env python3
import binascii, csv, hashlib, json, os, re, shutil, struct, subprocess, sys, tempfile, zipfile, urllib.request, zlib
from collections import defaultdict
from pathlib import Path, PurePosixPath
from difflib import SequenceMatcher

ROOT=Path.cwd(); OUT=ROOT/"AGHBARI-COMMERCE-SOURCE-MASTER"; PKG=ROOT/"AGHBARI-COMMERCE-LOVABLE-PACKAGES"
COMMIT="e91f2a0369afc270f50eef1bf9fac33dcdc33eb3"; REPO="adnanabderab2016-sys/Aghbari-Public-Archives"
LOVABLE_FREE_UPLOAD_LIMIT_BYTES=20000000
LEGAL_NAME_RE=re.compile(r"(?i)(?:^|[^a-z])(?:licenses?|licences?|notices?|copyright|copying|patents?)(?:$|[^a-z])")
ARCHIVES=[
 {"name":"4Project.rar","size":19619147,"blob":"9e452d89261c56d246d7da99a9c486069ccad0c4"},
 {"name":"4ProjectNs20AndAhmes.rar","size":8845613,"blob":"b3ddeda30d8ddda0b5e0e14dbac298bccba1eced"},
 {"name":"ahadnanmo4Project.rar","size":19344087,"blob":"0cfc2500e7cec927cfbe4514820af9ae185135b6"},
 {"name":"github-nsadnan20-ship-it-complete.zip","size":6683142,"blob":"cf72f769c73676612a69c76b3059a46b3dc08c31"},
 {"name":"AlAmeri-For-Trading (2).rar","size":1769355,"blob":"ee3b125d164c075aa913413520e79c74a4d7e4f7"},
 {"name":"alameri-for-trading-main.rar","size":1915310,"blob":"a2532d565c5ca88173fa3cedbf215f30cc1a59e6"},
 {"name":"alameri-for-trading_261214.backup.zip","size":4805847,"blob":"97c6a1298e45d71139de55748d086fa73d114be8"}]
SKIP_DIR={".git","node_modules",".next",".nuxt",".turbo",".cache","coverage","dist","build","out","tmp","temp","playwright-report","test-results"}
SKIP_EXT={".log",".tmp",".swp",".bak",".old",".cache",".pyc"}
TEXT_EXT={".ts",".tsx",".js",".jsx",".mjs",".cjs",".json",".md",".mdx",".sql",".prisma",".graphql",".gql",".toml",".yaml",".yml",".xml",".html",".css",".scss",".sass",".less",".txt",".sh",".py",".csv"}
TERMS=["aghbari","commerce","ecommerce","e-commerce","store","shop","catalog","product","cart","checkout","order","invoice","payment","customer","supplier","inventory","stock","warehouse","purchase","shipping","delivery","return","price","wholesale","mutakamel","onyx","whatsapp","branch","reservation","procurement"]
CORE=["cart","checkout","order","inventory","warehouse","supplier","payment","invoice","purchase","shipping","delivery","wholesale","commerce","ecommerce","mutakamel","onyx","storefront","stock transfer","purchase order","sales order"]
SECRET=[
 (re.compile(r'(?i)(SUPABASE_SERVICE_ROLE_KEY\s*[:=]\s*["\x27]?)[A-Za-z0-9._-]{20,}'),"supabase-service-role"),
 (re.compile(r'(?i)((?:api[_-]?key|access[_-]?token|secret|password|passwd|client[_-]?secret)\s*[:=]\s*["\x27]?)[A-Za-z0-9/+_.=-]{16,}'),"credential-assignment"),
 (re.compile(r'-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----[\s\S]*?-----END (?:RSA |EC |OPENSSH )?PRIVATE KEY-----'),"private-key"),
 (re.compile(r'(?i)(Bearer\s+)[A-Za-z0-9._~-]{24,}'),"bearer-token"),
 (re.compile(r'\bgh[pousr]_[A-Za-z0-9]{30,}\b'),"github-token"),
 (re.compile(r'\bsk-[A-Za-z0-9_-]{24,}\b'),"service-token"),
 (re.compile(r'\beyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\b'),"jwt")]
def sha(p):
 h=hashlib.sha256()
 with open(p,"rb") as f:
  for b in iter(lambda:f.read(1048576),b""):h.update(b)
 return h.hexdigest()
def blob(data):return hashlib.sha1(b"blob "+str(len(data)).encode()+b"\0"+data).hexdigest()
def csvout(p,rows,fields):
 p.parent.mkdir(parents=True,exist_ok=True)
 with open(p,"w",newline="",encoding="utf-8-sig") as f:
  w=csv.DictWriter(f,fieldnames=fields,extrasaction="ignore");w.writeheader()
  for r in rows:w.writerow({k:r.get(k,"") for k in fields})
def zip_extract(zp,dest):
 dest.mkdir(parents=True,exist_ok=True)
 with zipfile.ZipFile(zp) as z:
  for inf in z.infolist():
   target=(dest/inf.filename).resolve()
   if dest.resolve() not in target.parents and target!=dest.resolve():raise RuntimeError("ZIP path traversal blocked: "+inf.filename)
   if inf.is_dir():target.mkdir(parents=True,exist_ok=True);continue
   target.parent.mkdir(parents=True,exist_ok=True)
   with z.open(inf) as src,target.open("wb") as dst:shutil.copyfileobj(src,dst)
  bad=z.testzip()
  if bad:raise RuntimeError("ZIP CRC failure: "+bad)
def zip_partial_recover(src,dest):
 if src.stat().st_size>100*1024*1024:raise RuntimeError("Partial ZIP recovery refused for archive larger than 100 MiB")
 data=src.read_bytes();pos=0;recovered=[];skipped=0;validated=0;vendor_licenses_written=0;truncated_member=""
 if dest.exists():shutil.rmtree(dest)
 dest.mkdir(parents=True,exist_ok=True)
 local_sig=b"PK\x03\x04"
 while pos+30<=len(data):
  if data[pos:pos+4]!=local_sig:break
  try:
   _,version,flags,method,mtime,mdate,crc,csize,usize,nlen,elen=struct.unpack_from("<IHHHHHIIIHH",data,pos)
   name_bytes=data[pos+30:pos+30+nlen]
   if len(name_bytes)!=nlen:break
   name=name_bytes.decode("utf-8" if flags&0x800 else "cp437",errors="replace")
   data_start=pos+30+nlen+elen
   if data_start>len(data):break
   if flags&0x08:
    if method!=8:truncated_member=name;break
    decoder=zlib.decompressobj(-15)
    try:output=decoder.decompress(data[data_start:])
    except zlib.error:truncated_member=name;break
    if not decoder.eof:truncated_member=name;break
    consumed=(len(data)-data_start)-len(decoder.unused_data)
    descriptor_pos=data_start+consumed;descriptor=data[descriptor_pos:descriptor_pos+16]
    if descriptor[:4]==b"PK\x07\x08":
     if len(descriptor)<16:truncated_member=name;break
     descriptor_crc,descriptor_csize,descriptor_usize=struct.unpack_from("<III",descriptor,4);next_pos=descriptor_pos+16
    else:
     if len(descriptor)<12:truncated_member=name;break
     descriptor_crc,descriptor_csize,descriptor_usize=struct.unpack_from("<III",descriptor,0);next_pos=descriptor_pos+12
    computed_crc=binascii.crc32(output)&0xffffffff
    if descriptor_crc!=computed_crc or descriptor_csize!=consumed or descriptor_usize!=len(output):truncated_member=name;break
   else:
    data_end=data_start+csize
    if data_end>len(data):truncated_member=name;break
    compressed=data[data_start:data_end]
    if method==0:output=compressed
    elif method==8:
     try:output=zlib.decompress(compressed,-15)
     except zlib.error:truncated_member=name;break
    else:truncated_member=name;break
    computed_crc=binascii.crc32(output)&0xffffffff
    if len(output)!=usize or computed_crc!=crc:truncated_member=name;break
    next_pos=data_end
   validated+=1
   normalized=name.replace("\\","/");pure=PurePosixPath(normalized)
   parts=[part for part in pure.parts if part not in {"",".","/"}]
   unsafe=pure.is_absolute() or ".." in parts or (parts and ":" in parts[0])
   if unsafe or not parts:skipped+=1
   elif any(part in SKIP_DIR for part in parts):
    if "node_modules" in parts and LEGAL_NAME_RE.search(parts[-1]):
     safe_parts=["_vendor_node_modules" if part=="node_modules" else part for part in parts]
     target=dest.joinpath("THIRD_PARTY_LICENSES",*safe_parts);target.parent.mkdir(parents=True,exist_ok=True);target.write_bytes(output)
     recovered.append(target.relative_to(dest).as_posix());vendor_licenses_written+=1
    else:skipped+=1
   elif parts[-1].lower()==".env" or (parts[-1].lower().startswith(".env.") and parts[-1].lower() not in {".env.example",".env.sample",".env.template"}):skipped+=1
   elif normalized.endswith("/"):pass
   else:
    target=dest.joinpath(*parts);target.parent.mkdir(parents=True,exist_ok=True);target.write_bytes(output);recovered.append(target.relative_to(dest).as_posix())
   pos=next_pos
  except (struct.error,ValueError,OverflowError):break
 if not recovered:raise RuntimeError("No CRC-verified ordinary files could be recovered from incomplete ZIP")
 note=(
  "# Partial nested ZIP recovery\n\n"
  "The original "+src.name+" file is retained unchanged alongside this recovery folder.\n"
  "Its ZIP central directory is absent or truncated, so ordinary ZIP readers reject it.\n"
  "The recovery pass scanned sequential local-file records and retained only entries whose uncompressed size and CRC-32 verified.\n"
  "Verified local entries: "+str(validated)+". Files recovered: "+str(len(recovered))+". Vendor license/NOTICE files kept: "+str(vendor_licenses_written)+". Entries skipped as dependency/build cache, environment files, directories or unsafe paths: "+str(skipped)+".\n"
  "First incomplete member: "+(truncated_member or "not identified")+".\n"
  "Original archive size: "+str(src.stat().st_size)+" bytes. SHA-256: "+hashlib.sha256(data).hexdigest()+".\n"
  "This is a partial recovery, not a full extraction. Do not treat the recovered fragment as an independently runnable application.\n"
 )
 (dest/"PARTIAL_RECOVERY_NOTES.md").write_text(note,encoding="utf-8")
 return {"validated_entries":validated,"files_written":len(recovered),"vendor_licenses_written":vendor_licenses_written,"skipped_entries":skipped,"truncated_member":truncated_member,"sha256":hashlib.sha256(data).hexdigest()}
def rar_extract(src,dest):
 attempts=[]
 commands=[]
 if shutil.which("7zz"):commands.append(["7zz","x","-y","-o"+str(dest),str(src)])
 if shutil.which("7z"):commands.append(["7z","x","-y","-o"+str(dest),str(src)])
 if shutil.which("unar"):commands.append(["unar","-q","-o",str(dest),str(src)])
 if shutil.which("bsdtar"):commands.append(["bsdtar","-xf",str(src),"-C",str(dest)])
 for cmd in commands:
  if dest.exists():shutil.rmtree(dest)
  dest.mkdir(parents=True,exist_ok=True)
  cp=subprocess.run(cmd,capture_output=True,text=True)
  extracted=any(x.is_file() for x in dest.rglob("*"))
  if cp.returncode==0 and extracted:return
  attempts.append(cmd[0]+": "+(cp.stderr or cp.stdout or "non-zero exit")[-700:])
 raise RuntimeError("All RAR extraction engines failed: "+" | ".join(attempts))
def nested_extract(root,reports):
 queue=[(root,0)];seen=set()
 while queue:
  folder,depth=queue.pop(0)
  if depth>=4:
   for base,dirs,files in os.walk(folder):
    dirs[:]=[d for d in dirs if d not in SKIP_DIR and d != ".git"]
    for filename in files:
     p=Path(base)/filename
     if p.suffix.lower() in {".zip",".rar",".7z"}:
      reports.append({"archive":str(p.relative_to(root)),"status":"NESTED_DEPTH_LIMIT_NOT_EXTRACTED","destination":"","notes":"Depth limit reached; original container remains in preserved source archive; size_bytes="+str(p.stat().st_size)+"; sha256="+sha(p)})
   continue
  for base,dirs,files in os.walk(folder):
   dirs[:]=[d for d in dirs if d not in SKIP_DIR and d != ".git"]
   for filename in files:
    p=Path(base)/filename
    if p.suffix.lower() not in {".zip",".rar",".7z"}:continue
    key=(str(p),p.stat().st_size)
    if key in seen:continue
    seen.add(key);dest=p.parent/(p.stem+"__EXTRACTED")
    try:
     if p.suffix.lower()==".zip":
      try:zip_extract(p,dest)
      except Exception as zip_error:
       try:
        recovery=zip_partial_recover(p,dest)
        reports.append({"archive":str(p.relative_to(root)),"status":"NESTED_PARTIAL_RECOVERED","destination":str(dest.relative_to(root)),"notes":"Local-file recovery only; verified_entries="+str(recovery["validated_entries"])+"; files_written="+str(recovery["files_written"])+"; vendor_licenses="+str(recovery["vendor_licenses_written"])+"; skipped="+str(recovery["skipped_entries"])+"; truncated_member="+recovery["truncated_member"]+"; sha256="+recovery["sha256"]+"; size_bytes="+str(p.stat().st_size)+"; original container retained in original outer archive"})
        queue.append((dest,depth+1))
       except Exception as recovery_error:
        reports.append({"archive":str(p.relative_to(root)),"status":"NESTED_EXTRACTION_FAILED","destination":"","notes":"ZIP open error: "+str(zip_error)[:300]+"; partial recovery: "+str(recovery_error)[:500]+"; size_bytes="+str(p.stat().st_size)+"; sha256="+sha(p)})
       continue
     else:
      with p.open("rb") as stream:magic=stream.read(8)
      if magic.startswith(b"Rar!\x1a\x07") or magic.startswith(b"7z\xbc\xaf\x27\x1c"):
       rar_extract(p,dest)
      else:
       try:rar_extract(p,dest)
       except Exception as extraction_error:
        reports.append({"archive":str(p.relative_to(root)),"status":"NESTED_ARCHIVE_UNRECOGNIZED_MAGIC","destination":"","notes":"Original container retained in original outer archive; header="+magic.hex()+"; "+str(extraction_error)[:500]+"; size_bytes="+str(p.stat().st_size)+"; sha256="+sha(p)})
        continue
     reports.append({"archive":str(p.relative_to(root)),"status":"NESTED_EXTRACTED","destination":str(dest.relative_to(root)),"notes":"Nested archive expanded after checking its content; size_bytes="+str(p.stat().st_size)+"; sha256="+sha(p)})
     queue.append((dest,depth+1))
    except Exception as e:
     reports.append({"archive":str(p.relative_to(root)),"status":"NESTED_EXTRACTION_FAILED","destination":"","notes":str(e)[:650]+"; size_bytes="+str(p.stat().st_size)+"; sha256="+sha(p)})
def project_roots(ex):
 cand=set()
 for base,dirs,files in os.walk(ex):
  dirs[:]=[d for d in dirs if d not in SKIP_DIR and d != ".git"]
  folder=Path(base)
  if "package.json" in files:cand.add(folder)
  if folder.name=="supabase" and "config.toml" in files:cand.add(folder.parent)
  if folder.name=="prisma" and "schema.prisma" in files:cand.add(folder.parent)
  if any(marker in files for marker in ["drizzle.config.ts","vite.config.ts","next.config.js","next.config.ts"]):cand.add(folder)
 if not cand:
  for base,dirs,files in os.walk(ex):
   dirs[:]=[d for d in dirs if d not in SKIP_DIR and d != ".git"]
   if any(Path(name).suffix.lower() in {".ts",".tsx",".js",".jsx",".sql"} for name in files):cand.add(Path(base));break
 ordered=sorted(cand,key=lambda p:(len(p.relative_to(ex).parts),str(p)));keep=[]
 for c in ordered:
  if not any(k==c or k in c.parents for k in keep):keep.append(c)
 return keep or ([ex] if any(ex.iterdir()) else [])
def signals(root):
 found=set();core=set()
 for base,dirs,files in os.walk(root):
  dirs[:]=[d for d in dirs if d not in SKIP_DIR and d != ".git"]
  for name in files:
   p=Path(base)/name
   if p.stat().st_size>600000 or (p.suffix.lower() not in TEXT_EXT and p.name.lower() not in {"dockerfile","makefile"}):continue
   rel=p.relative_to(root)
   try:body=(str(rel)+" "+p.read_text("utf-8",errors="ignore")[:70000]).lower()
   except Exception:continue
   found.update(t for t in TERMS if t in body)
   core.update(t for t in CORE if t in body)
 return found,core
def slug(s):return (re.sub(r"[^A-Za-z0-9._-]+","-",s).strip("-").lower() or "project")[:48]
def tech(root):
 t=[];entry=[]
 try:
  d=json.loads((root/"package.json").read_text(encoding="utf-8"));deps={**d.get("dependencies",{}),**d.get("devDependencies",{})}
  for n in ["react","@tanstack/react-start","vite","next","typescript","tailwindcss","@supabase/supabase-js","drizzle-orm","prisma","express","zod"]:
   if n in deps:t.append(n+"@"+str(deps[n]))
 except Exception:pass
 for c in ["src/main.tsx","src/main.ts","src/App.tsx","app/page.tsx","src/routes","app/routes","pages","supabase","prisma","drizzle"]:
  if (root/c).exists():entry.append(c)
 return t,entry
def skip_reason(rel,name):
 if any(x in Path(rel).parts[:-1] for x in SKIP_DIR):return "dependency_or_build_cache"
 low=name.lower()
 if low==".env" or (low.startswith(".env.") and low not in {".env.example",".env.sample",".env.template"}):return "environment_file_excluded"
 if Path(name).suffix.lower() in {".zip",".rar",".7z"}:return "nested_archive_container_kept_in_original_source_only"
 if low.endswith((".pem",".key",".p12",".pfx",".keystore",".p8")) or low in {"id_rsa","id_ed25519","id_ecdsa","id_dsa"}:return "private_key_material"
 if Path(name).suffix.lower() in SKIP_EXT:return "temporary_or_log"
 if low in {"thumbs.db",".ds_store"}:return "os_metadata"
 return ""
def sanitize_source_text(txt,project_path,rel,redactions):
 email_pattern=r"[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}"
 phone_pattern=r"(?<!\w)(?:\+?967|00967)[\s()\ -]*(?:[0-9][\s()\ -]*){8,10}(?!\w)|(?<!\w)7[0-9](?:[\s\-]?[0-9]){7}(?!\w)"
 def redact_email(m):
  redactions.append({"project_path":str(project_path),"file_path":rel,"secret_class":"email-address","action":"pseudonymized"})
  return "archive-"+hashlib.sha256(m.group(0).lower().encode()).hexdigest()[:12]+"@example.invalid"
 def redact_phone(m):
  redactions.append({"project_path":str(project_path),"file_path":rel,"secret_class":"phone-number","action":"pseudonymized"})
  digest=hashlib.sha256(m.group(0).encode()).hexdigest()[:7]
  local="70"+str(int(digest,16)%10000000).zfill(7)
  digits=re.sub(r"\D","",m.group(0))
  return "+967"+local if digits.startswith("967") or digits.startswith("00967") or m.group(0).strip().startswith("+") else local
 txt=re.sub(email_pattern,redact_email,txt)
 txt=re.sub(phone_pattern,redact_phone,txt)
 for pattern,label in SECRET:
  def sub(match):
   prefix=match.group(1) if match.lastindex else ""
   value=match.group(0)[len(prefix):]
   following=txt[match.end():match.end()+1]
   # Preserve executable environment lookups and generated credentials.
   # A previous broad pattern corrupted expressions such as
   # process.env.SUPABASE_SERVICE_ROLE_KEY and crypto.randomBytes(...).
   if value.startswith(("process.env.","import.meta.env.","Deno.env.","crypto.","globalThis.")) or following in {"(", ".", "["}:
    return match.group(0)
   redactions.append({"project_path":str(project_path),"file_path":rel,"secret_class":label,"action":"value_redacted"})
   if prefix.endswith(("'", '"')):
    return prefix+"REDACTED"+prefix[-1]
   return prefix+'"REDACTED"'
  txt=pattern.sub(sub,txt)
 return txt
def scan_excluded_tree(folder,src,dst,rows,preserve_legal=True):
 excluded_count=0;preserved_count=0
 for base,dirs,files in os.walk(folder):
  dirs[:]=[d for d in dirs if d!="" and d != ".git"]
  for name in files:
   source=Path(base)/name
   if preserve_legal and LEGAL_NAME_RE.search(name):
    relative=source.relative_to(src)
    target=dst/"THIRD_PARTY_LICENSES"/relative
    target.parent.mkdir(parents=True,exist_ok=True)
    data=source.read_bytes();target.write_bytes(data)
    rows.append({"project_id":str(dst),"file_path":(Path("THIRD_PARTY_LICENSES")/relative).as_posix(),"size_bytes":len(data),"sha256":hashlib.sha256(data).hexdigest(),"extension":source.suffix.lower(),"binary":str(source.suffix.lower() not in TEXT_EXT).lower()})
    preserved_count+=1
   else:excluded_count+=1
 return excluded_count,preserved_count
def copy_clean(src,dst,excluded,redactions,blocked_roots=None):
 rows=[]
 blocked_roots=[Path(x).resolve() for x in (blocked_roots or [])]
 for base,dirs,files in os.walk(src):
  current=Path(base).resolve()
  if any(root==current or root in current.parents for root in blocked_roots):
   dirs[:]=[]
   continue
  rb=Path(base).relative_to(src)
  for dirname in list(dirs):
   if dirname in SKIP_DIR or dirname == ".git":
    folder=Path(base)/dirname
    preserve_legal=dirname!=".git" and not dirname == ".git"
    skipped,kept=scan_excluded_tree(folder,src,dst,rows,preserve_legal=preserve_legal)
    if skipped:excluded.append({"project_path":str(dst),"file_path":(rb/dirname).as_posix()+"/","reason":"dependency_code_excluded_vendor_licenses_preserved" if kept else "dependency_or_build_cache" if dirname in SKIP_DIR else "version_control_metadata","excluded_count":skipped})
  dirs[:]=[d for d in dirs if d not in SKIP_DIR and d != ".git"]
  for name in files:
   p=Path(base)/name;rel=(rb/name).as_posix();reason=skip_reason(rel,name)
   if reason:excluded.append({"project_path":str(dst),"file_path":rel,"reason":reason,"excluded_count":1});continue
   if p.is_symlink():
    target=os.readlink(p)
    if os.path.isabs(target) or ".." in Path(target).parts:
     excluded.append({"project_path":str(dst),"file_path":rel,"reason":"unsafe_symlink","excluded_count":1});continue
    q=dst/rel;q.parent.mkdir(parents=True,exist_ok=True);q.write_text("SYMLINK_TARGET="+target);continue
   try:data=p.read_bytes()
   except Exception as e:
    excluded.append({"project_path":str(dst),"file_path":rel,"reason":"read_error:"+str(e)[:100],"excluded_count":1});continue
   if p.suffix.lower() in TEXT_EXT or p.name.lower() in {"dockerfile","makefile"}:
    try:
     txt=data.decode("utf-8");lower_rel=rel.lower()
     lockfile=p.name.lower() in {"package-lock.json","npm-shrinkwrap.json","pnpm-lock.yaml","yarn.lock","bun.lock"}
     source_implementation=(p.suffix.lower() in {".sql",".ts",".tsx",".js",".jsx",".mjs",".cjs",".py"} or "/migrations/" in lower_rel or "/tests/" in lower_rel or "/test/" in lower_rel)
     if not lockfile and not source_implementation and p.suffix.lower() in {".csv",".json"}:
      email_count=len(re.findall(r"[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}",txt))
      phone_count=len(re.findall(r"(?<!\w)(?:\+?967|00967)[\s()\ -]*(?:[0-9][\s()\ -]*){8,10}(?!\w)|(?<!\w)7[0-9](?:[\s\-]?[0-9]){7}(?!\w)",txt))
      if email_count>=3 or phone_count>=5:
       excluded.append({"project_path":str(dst),"file_path":rel,"reason":"probable_personal_data_export","excluded_count":1});continue
     data=sanitize_source_text(txt,dst,rel,redactions).encode()
    except UnicodeDecodeError:pass
   q=dst/rel;q.parent.mkdir(parents=True,exist_ok=True);q.write_bytes(data)
   rows.append({"project_id":str(dst),"file_path":rel,"size_bytes":len(data),"sha256":hashlib.sha256(data).hexdigest(),"extension":p.suffix.lower(),"binary":str(p.suffix.lower() not in TEXT_EXT).lower()})
 return rows
def symbols(p,txt):
 lines=txt.splitlines();out=[]
 def executable_body(start):
  excerpt="\n".join(lines[start:min(start+35,len(lines))])
  excerpt=re.sub(r"/\*[\s\S]*?\*/"," ",excerpt)
  excerpt=re.sub(r"//[^\n]*"," ",excerpt)
  excerpt=re.sub(r"=>\s*\{\s*\}"," ",excerpt)
  return bool(re.search(r"\b(return|throw|await|if|else|for|while|switch|try|catch|const|let|var|new|constructor|insert|update|select|delete|rpc|commit|rollback)\b|=>|fetch\s*\(|\.(insert|update|select|delete|rpc)\s*\(|<[A-Z][\w.]*(?:\s|>)",excerpt))
 if p.suffix.lower() in {".ts",".tsx",".js",".jsx",".mjs",".cjs"}:
  pats=[
   re.compile(r"^\s*(?:export\s+)?(?:default\s+)?(?:async\s+)?function\s+([\w$]+)"),
   re.compile(r"^\s*(?:export\s+)?(?:const|let|var)\s+([\w$]+)\s*=\s*(?:async\s*)?(?:\([^)]*\)|[\w$]+)\s*=>"),
   re.compile(r"^\s*(?:export\s+)?class\s+([\w$]+)")]
  for i,line in enumerate(lines):
   for pat in pats:
    m=pat.search(line)
    if m:
     ex=" ".join(lines[i:min(i+6,len(lines))]).strip()
     out.append((m.group(1),i+1,ex[:240],executable_body(i)))
     break
 elif p.suffix.lower()==".sql":
  for i,line in enumerate(lines):
   m=re.search(r"(?i)\bCREATE\s+(?:OR\s+REPLACE\s+)?(FUNCTION|TRIGGER|TABLE|POLICY|INDEX|VIEW)\s+(?:IF\s+NOT\s+EXISTS\s+)?([A-Za-z0-9_\".]+)",line)
   if m:out.append((m.group(2),i+1," ".join(lines[i:min(i+5,len(lines))])[:240],True))
 return out
def zip_tree(zp,paths,base):
 with zipfile.ZipFile(zp,"w",zipfile.ZIP_DEFLATED,compresslevel=6) as z:
  for p in paths:
   if p.is_file():z.write(p,p.relative_to(base).as_posix())
   elif p.is_dir():
    for f in p.rglob("*"):
     if f.is_file():z.write(f,f.relative_to(base).as_posix())
 with zipfile.ZipFile(zp) as z:
  bad=z.testzip()
  if bad:raise RuntimeError("Generated ZIP verification failed: "+bad)
def main():
 for p in [OUT,PKG]:
  if p.exists():shutil.rmtree(p)
 (OUT/"00_START_HERE/PROJECT_FILE_INDEXES").mkdir(parents=True);(OUT/"01_PROJECTS").mkdir();(OUT/"02_CROSS_PROJECT_FEATURE_MAP").mkdir()
 (PKG/"PACKAGE_MANIFESTS").mkdir(parents=True)
 reports=[];archive_meta=[];candidates=[];source_roots={};source_extracted={}
 if True:
  temp=Path(tempfile.mkdtemp(prefix="aghbari-src-"))
  for n,a in enumerate(ARCHIVES,1):
   f=ROOT/a["name"]
   if not f.exists():
    url=f"https://raw.githubusercontent.com/{REPO}/{COMMIT}/{a['name']}"
    with urllib.request.urlopen(url,timeout=120) as r,f.open("wb") as w:shutil.copyfileobj(r,w)
   data=f.read_bytes();bsha=blob(data);valid=(len(data)==a["size"] and bsha==a["blob"])
   archive_meta.append({"source_id":f"SOURCE_{n:02d}","name":a["name"],"path":a["name"],"size_bytes":len(data),"git_blob_sha":bsha,"expected_git_blob_sha":a["blob"],"sha256":hashlib.sha256(data).hexdigest(),"commit":COMMIT,"branch":"main","size_verified":len(data)==a["size"],"git_blob_verified":bsha==a["blob"]})
   if not valid:reports.append({"archive":a["name"],"status":"SOURCE_INTEGRITY_MISMATCH","destination":"","notes":"Size or Git Blob SHA-1 mismatch"});continue
   ex=temp/f"SOURCE_{n:02d}"
   try:
    zip_extract(f,ex) if f.suffix.lower()==".zip" else rar_extract(f,ex)
    nested_extract(ex,reports);reports.append({"archive":a["name"],"status":"EXTRACTED","destination":f"SOURCE_{n:02d}","notes":"Outer archive integrity and extraction succeeded"})
    roots=project_roots(ex);source_roots[f"SOURCE_{n:02d}"]=roots;source_extracted[f"SOURCE_{n:02d}"]=ex
    for root in roots:
     sig,core=signals(root);name=root.name if root!=ex else f.stem
     readme=""
     for readme_name in ["README.md","readme.md","README","README.txt"]:
      q=root/readme_name
      if q.exists():
       readme=q.read_text("utf-8",errors="ignore")[:16000]
       break
     package_text=""
     if (root/"package.json").exists():
      try:package_text=(root/"package.json").read_text("utf-8",errors="ignore")[:12000]
      except Exception:pass
     route_text=""
     for route_file in ["src/routes/index.tsx","src/routes/analyze.tsx","src/routes/dashboard.tsx","src/App.tsx"]:
      route_path=root/route_file
      if route_path.exists():
       try:route_text+=" "+route_path.read_text("utf-8",errors="ignore")[:12000]
       except Exception:pass
     descriptor=(name+" "+readme+" "+package_text+" "+route_text+" "+str(root.relative_to(ex))).lower()
     is_standalone_bi=("منصة ذكاء الأعمال والقرار" in descriptor or "مستشار التقارير" in descriptor or "report-advisor" in descriptor or "business intelligence application" in descriptor)
     reason=""
     clearly_unrelated=("free dev engine" in descriptor or "repo-resume-workspace" in name.lower() or (is_standalone_bi and not any(token in name.lower() for token in ["aghbari-commerce","storefront"])))
     if clearly_unrelated:
      reason="Standalone BI / Report-Advisor workspace outside the commerce application scope" if is_standalone_bi else "Independent non-commerce workspace outside the commerce application scope"
      cls="EXCLUDED_UNRELATED"
     elif core or any(x in name.lower() for x in ["aghbari","storefront","nasr1","nasr2","nasr5","nasr6","nsadnan20","frombegning"]):
      cls="COMMERCE_RELEVANT"
     else:
      cls="REVIEW_REQUIRED"
     candidates.append({"source_id":f"SOURCE_{n:02d}","archive":a["name"],"root":root,"original_path":str(root.relative_to(ex)) or ".","name":name,"signals":sorted(sig),"core_signals":sorted(core),"classification":cls,"exclude_reason":locals().get("reason","")})
   except Exception as e:reports.append({"archive":a["name"],"status":"EXTRACTION_FAILED","destination":"","notes":str(e)[:1400]})
 excluded_projects=[{"source_archive":p["archive"],"project":p["name"],"path":p["original_path"],"reason":p.get("exclude_reason") or "Independent non-commerce workspace outside the commerce application scope"} for p in candidates if p["classification"]=="EXCLUDED_UNRELATED"]
 selected=[p for p in candidates if p["classification"]!="EXCLUDED_UNRELATED"]
 excluded=[];redactions=[];file_rows=[];projects=[];reusable_candidates=[]
 # Salvage only selected commerce components from an excluded standalone BI project.
 report_projects=[p for p in candidates if p["classification"]=="EXCLUDED_UNRELATED" and (p["root"]/"src/components/ProductCreateDialog.tsx").is_file() and (p["root"]/"src/components/CustomerCreateDialog.tsx").is_file()]
 candidate_root=OUT/"02_CROSS_PROJECT_FEATURE_MAP/REUSABLE_CANDIDATES/REPORT-ADVISOR-COMMERCE-CANDIDATES"
 candidate_file_rows=[]
 for source_project in report_projects:
  source_candidate_key=source_project["source_id"]+"_"+slug(source_project["name"])
  source_candidate_root=candidate_root/source_candidate_key
  source_candidate_root.mkdir(parents=True,exist_ok=True)
  candidate_paths={
   "src/components/ProductCreateDialog.tsx","src/components/CustomerCreateDialog.tsx","src/components/ProductJourneyNav.tsx",
   "src/lib/supabase.ts","src/lib/universalImportContract.ts","src/lib/inventory-intelligence.ts","src/lib/product-experience-contract.ts","src/lib/tenantContext.ts",
   "src/lib/file-engine/import-classifier.ts",
   "src/routes/api/canonical-import-execute.ts","src/server/canonical-import-execute.server.ts",
   "src/views/CanonicalImportPage.tsx","src/views/ImportPage.tsx",
   "src/lib/intelligence/inventoryData.ts","src/lib/intelligence/inventoryEngine.ts",
   "drizzle/migrations/0001_self_service_company_onboarding.sql","drizzle/migrations/0003_import_create_job_with_source_file.sql",
   "src/styles.css","src/legacy.css"
  }
  for integration_file in (source_project["root"]/"src/integrations/supabase").rglob("*"):
   if integration_file.is_file():candidate_paths.add(integration_file.relative_to(source_project["root"]).as_posix())
  for folder in ["src/lib/import","src/lib/import-pipeline"]:
   folder_path=source_project["root"]/folder
   if folder_path.exists():
    for candidate_file in folder_path.rglob("*"):
     if candidate_file.is_file():candidate_paths.add(candidate_file.relative_to(source_project["root"]).as_posix())
  free_toolbox=source_project["root"]/"src/lib/free-toolbox"
  if free_toolbox.exists():
   for candidate_file in free_toolbox.glob("*.ts"):
    if re.search(r"(inventory|reorder|supplier|product-family|customer-product|stockout|tenant-guard)",candidate_file.name,re.I):
     candidate_paths.add(candidate_file.relative_to(source_project["root"]).as_posix())
  product_intelligence=source_project["root"]/"src/lib/product-intelligence"
  if product_intelligence.exists():
   for candidate_file in product_intelligence.glob("*.ts"):
    if re.search(r"(customer-product|demand|early-stock|product-family|product-identity|purchase-decision|substitution|supplier|liquidity|decision)",candidate_file.name,re.I):
     candidate_paths.add(candidate_file.relative_to(source_project["root"]).as_posix())
  # Close over local imports from selected candidate modules so related source helpers are available.
  pending=list(candidate_paths);seen=set()
  while pending:
   relative=pending.pop()
   if relative in seen:continue
   seen.add(relative)
   current=source_project["root"]/relative
   if not current.is_file() or current.suffix.lower() not in {".ts",".tsx",".js",".jsx",".mjs",".cjs"}:continue
   body=current.read_text("utf-8",errors="ignore")
   for specifier in re.findall(r"""(?:from|import)\s*["'](@/[^"']+|\.\.?/[^"']+)["']""",body):
    if specifier.startswith("@/"):base_path=source_project["root"]/"src"/specifier[2:]
    else:base_path=current.parent/specifier
    possibilities=[base_path,Path(str(base_path)+".ts"),Path(str(base_path)+".tsx"),Path(str(base_path)+".js"),Path(str(base_path)+".jsx"),Path(str(base_path)+".json"),base_path/"index.ts",base_path/"index.tsx",base_path/"index.js"]
    for possible in possibilities:
     if possible.is_file():
      try:
       local_relative=possible.resolve().relative_to(source_project["root"].resolve()).as_posix()
       if local_relative not in seen and any(part in {"src","drizzle"} for part in Path(local_relative).parts):
        candidate_paths.add(local_relative);pending.append(local_relative)
      except ValueError:pass
  for relative in sorted(candidate_paths):
   original=source_project["root"]/relative
   if not original.is_file():continue
   data=original.read_bytes()
   try:
    source_text=sanitize_source_text(data.decode("utf-8"),source_candidate_root,relative,redactions)
    data=source_text.encode("utf-8")
   except UnicodeDecodeError:pass
   target=source_candidate_root/relative;target.parent.mkdir(parents=True,exist_ok=True);target.write_bytes(data)
   candidate_file_rows.append({"source_id":source_project["source_id"],"source_archive":source_project["archive"],"source_project":source_project["name"],"file_path":target.relative_to(candidate_root).as_posix(),"source_file_path":relative,"size_bytes":len(data),"sha256":hashlib.sha256(data).hexdigest()})
  schema_path=source_project["root"]/"db/report-advisor-schema.sql"
  sql_fragments=[]
  if schema_path.is_file():
   schema=schema_path.read_text("utf-8",errors="ignore")
   for function_name in ["current_company_id","normalize_import_key","import_upsert_product","import_upsert_customer"]:
    pattern=re.compile(r"(?is)CREATE\s+(?:OR\s+REPLACE\s+)?FUNCTION\s+public\."+re.escape(function_name)+r"\s*\(.*?\$\$;")
    match=pattern.search(schema)
    if match:sql_fragments.append("-- Source function public."+function_name+"; extracted from db/report-advisor-schema.sql\n"+match.group(0)+"\n")
  if sql_fragments:
   sql_target=source_candidate_root/"docs/reusable-commerce-functions.sql";sql_target.parent.mkdir(parents=True,exist_ok=True)
   sql_target.write_text(sanitize_source_text("\n".join(sql_fragments),source_candidate_root,"docs/reusable-commerce-functions.sql",redactions),encoding="utf-8")
   candidate_file_rows.append({"source_id":source_project["source_id"],"source_archive":source_project["archive"],"source_project":source_project["name"],"file_path":sql_target.relative_to(candidate_root).as_posix(),"source_file_path":"docs/reusable-commerce-functions.sql","size_bytes":sql_target.stat().st_size,"sha256":sha(sql_target)})
  notes="""# Reusable commerce candidates from the excluded Report-Advisor application

The containing BI / Report-Advisor application is excluded from the commerce project set because its routes identify it as a standalone business-intelligence and report-advisor product. This package preserves only selected source modules that may be useful to the commerce store; it is not a second application and is not ready to merge wholesale.

## Candidate groups
1. Product and customer forms: ProductCreateDialog validates SKU, name, unit, price and stock inputs; it resolves the current tenant, calls import_upsert_product with a bounded timeout and verifies persistence with a company-scoped readback. CustomerCreateDialog validates name, credit limit and payment term bounds and inserts under the active company. Customer dialog has no readback or explicit idempotency/duplicate guard.
2. Canonical import and Onyx/accounting pipeline: selected source modules include import preview/commit, header normalization/mapping, entity resolution, folder job/watch orchestration, file lifecycle, import idempotency, incremental row diff/ledger, reconciliation guards, Onyx Pro adapter/header catalog, and import UI/server entry points.
3. Inventory and replenishment: selected modules include inventory command-center/dynamics/velocity/liquidity, reorder engine/policy, stockout loss and supplier purchase-decision helpers.
4. Product/customer decision modules: selected modules include product/customer demand, demand capacity/risk/seasonality, product identity/family, substitution, purchase and supplier intelligence.
5. Tenant and persistence support: selected tenant resolver, Supabase client/types/preview storage, and local source dependencies are retained. Selected Drizzle migration files and SQL function excerpts are references only.

## Source and dependency scope
- Original source project: free-dev-lab inside github-nsadnan20-ship-it-complete.zip. It remains listed as excluded from the full commerce project set; only selected files and their local import dependencies are preserved here.
- Local TypeScript/React import dependencies are followed recursively where resolvable and kept at the original relative paths below this candidate folder.
- docs/reusable-commerce-functions.sql contains only selected definitions: current_company_id, normalize_import_key, import_upsert_product and import_upsert_customer. It is a reference excerpt, NOT a migration and MUST NOT be applied directly.
- drizzle/migrations/0001 and 0003 are kept as reference candidates, not an approved migration sequence.
- These functions and migrations assume the source schema's companies, company_memberships, products, customers, auth.uid(), grants and RLS policies. Reconcile every dependency with the target Aghbari schema before any reuse.
- Dialogs and pages use Tailwind utilities and source theme classes; adapt presentation tokens intentionally. No full BI design system or BI route shell is included.

## Verification boundaries and risks
- Candidate status means source files and code symbols were inspected, not that runtime behavior was exercised.
- The import pipeline may contain report-ingestion-specific contracts that need adaptation before accounting-system import.
- Inventory and reorder algorithms must be checked against the store's authoritative stock ledger, units, reservations, source-of-truth, idempotency and audit rules.
- Demand/intelligence helpers are not an ERP source of truth. Verify data provenance, tenant isolation, freshness and decision semantics.
- Validate RLS, grants, migration order, tenant isolation and persistence readback in a disposable test environment before merge. No production database was modified.
"""

  notes=notes.replace("Original source project: free-dev-lab inside github-nsadnan20-ship-it-complete.zip.","Original source project: "+source_project["name"]+" inside "+source_project["archive"]+".")
  note_path=source_candidate_root/"CANDIDATE_REUSE_NOTES.md";note_path.write_text(notes,encoding="utf-8")
  candidate_file_rows.append({"source_id":source_project["source_id"],"source_archive":source_project["archive"],"source_project":source_project["name"],"file_path":note_path.relative_to(candidate_root).as_posix(),"source_file_path":"CANDIDATE_REUSE_NOTES.md","size_bytes":note_path.stat().st_size,"sha256":sha(note_path)})
  candidate_groups=[
   ("CAND-001","Tenant-aware product and customer creation UI",lambda path:path in {"src/components/ProductCreateDialog.tsx","src/components/CustomerCreateDialog.tsx"},"ProductCreateDialog validates SKU/name/unit and stock/price fields, calls tenant-scoped import_upsert_product RPC, then performs company-scoped readback; CustomerCreateDialog validates credit and payment terms and inserts within the active company.","Customer form lacks readback and explicit duplicate/idempotency protection; both require target schema and RLS compatibility review."),
   ("CAND-002","Canonical import, Onyx Pro and accounting file pipeline",lambda path:path.startswith("src/lib/import/") or path.startswith("src/lib/import-pipeline/") or path in {"src/lib/file-engine/import-classifier.ts","src/lib/universalImportContract.ts","src/routes/api/canonical-import-execute.ts","src/server/canonical-import-execute.server.ts","src/views/CanonicalImportPage.tsx","src/views/ImportPage.tsx","drizzle/migrations/0003_import_create_job_with_source_file.sql"},"The source contains import preview/commit, header mapping and normalization, file lifecycle, folder job/watch orchestration, import idempotency, reconciliation guards and an Onyx Pro adapter/header catalog.","This pipeline originated in a standalone BI application; import it selectively. Reconcile accounting entities, tenant boundaries, migrations and file lifecycle before use."),
   ("CAND-003","Inventory, reorder and supplier procurement algorithms",lambda path:("src/lib/free-toolbox/" in path and re.search(r"(inventory|reorder|supplier|product-family|stockout|tenant-guard)",Path(path).name,re.I)) or path in {"src/lib/intelligence/inventoryData.ts","src/lib/intelligence/inventoryEngine.ts","src/lib/inventory-intelligence.ts"},"Includes inventory command-center/dynamics/velocity/liquidity, reorder engine/policy, stockout-loss and supplier-purchase decision modules.","Decision algorithms are static source candidates; validate inputs, unit conventions, stock ledger and financial effects before integration."),
   ("CAND-004","Product/customer demand and supplier intelligence",lambda path:path.startswith("src/lib/product-intelligence/") or (path.startswith("src/lib/free-toolbox/") and re.search(r"customer-product",Path(path).name,re.I)),"Contains customer-product demand, demand/capacity/risk/seasonality, product-family and identity normalization, purchase decision, substitution and supplier intelligence modules.","These are analytic/decision modules, not an ERP source of truth; confirm data provenance, freshness and store relevance before reuse."),
   ("CAND-005","Tenant context, Supabase client and schema references",lambda path:path=="src/lib/supabase.ts" or path=="src/lib/tenantContext.ts" or path.startswith("src/integrations/supabase/") or path.startswith("drizzle/migrations/0001_") or path=="docs/reusable-commerce-functions.sql","Provides the source tenant resolver, Supabase client/storage/types and selected company/import SQL/migration references.","These definitions came from a different BI schema. They are reference material only and must not be deployed or trusted without target-schema, grants, RLS and migration review.")
  ]
  for candidate_id,candidate_name,matches,evidence,gaps in candidate_groups:
   selected_rows=[row for row in candidate_file_rows if row["source_id"]==source_project["source_id"] and matches(row["source_file_path"])]
   if not selected_rows:continue
   included_paths=[str((candidate_root/row["file_path"]).relative_to(OUT)) for row in selected_rows]
   symbol_names=[]
   for row in selected_rows:
    source_file=candidate_root/row["file_path"]
    if source_file.suffix.lower() not in {".ts",".tsx",".js",".jsx",".mjs",".cjs",".sql"}:continue
    body=source_file.read_text("utf-8",errors="ignore")
    for symbol in symbols(source_file,body):
     if symbol[0] not in symbol_names:symbol_names.append(symbol[0])
   reusable_candidates.append({
    "source_id":source_project["source_id"],"candidate_id":source_project["source_id"]+"-"+candidate_id,"candidate_name":candidate_name,"source_archive":source_project["archive"],"source_project":source_project["name"],
    "source_path":";".join(row["source_file_path"] for row in selected_rows[:40]),
    "included_path":";".join(included_paths[:40]),
    "status":"REVIEW_CANDIDATE" if candidate_id=="CAND-001" else "REVIEW_CANDIDATE_PARTIAL",
    "evidence":evidence+" Representative symbols: "+";".join(symbol_names[:25]),
    "known_gaps":gaps,"file_count":len(selected_rows),"related_files_omitted":max(0,len(selected_rows)-40)
   })
 candidate_validation_errors=[]
 candidate_paths_seen=set()
 for row in candidate_file_rows:
  candidate_path=candidate_root/row["file_path"]
  if ".." in Path(row["file_path"]).parts or row["file_path"] in candidate_paths_seen:
   candidate_validation_errors.append("unsafe_or_duplicate_candidate_path:"+row["file_path"]);continue
  candidate_paths_seen.add(row["file_path"])
  if not candidate_path.is_file() or sha(candidate_path)!=row["sha256"] or candidate_path.stat().st_size!=row["size_bytes"]:
   candidate_validation_errors.append("candidate_file_hash_or_size:"+row["file_path"])
 if reusable_candidates:
  csvout(OUT/"02_CROSS_PROJECT_FEATURE_MAP/REUSABLE_CANDIDATES.csv",reusable_candidates,["source_id","candidate_id","candidate_name","source_archive","source_project","source_path","included_path","status","evidence","known_gaps","file_count","related_files_omitted"])
  csvout(OUT/"02_CROSS_PROJECT_FEATURE_MAP/REUSABLE_CANDIDATE_FILES.csv",candidate_file_rows,["source_id","source_archive","source_project","file_path","source_file_path","size_bytes","sha256"])
 for p in selected:
  i=len(projects)+1;dest=OUT/"01_PROJECTS"/p["source_id"]/(f"PROJECT_{i:03d}_{slug(p['name'])}")
  rows=copy_clean(p["root"],dest,excluded,redactions)
  if not rows:continue
  t,e=tech(dest)
  (dest/"SOURCE_PROVENANCE.md").write_text("Archive: "+p["archive"]+"\nOriginal extracted path: "+p["original_path"]+"\nClassification: "+p["classification"]+"\nCommerce signals: "+", ".join(p["signals"])+"\nCore commerce signals: "+", ".join(p.get("core_signals",[]))+"\nTechnologies: "+", ".join(t)+"\nLikely entry points: "+", ".join(e)+"\nPinned source commit: "+COMMIT+"\n",encoding="utf-8")
  pid=dest.relative_to(OUT).as_posix()
  for r in rows:r["project_id"]=pid;r["source_archive"]=p["archive"]
  file_rows.extend(rows);projects.append({"project_id":pid,"source_id":p["source_id"],"source_archive":p["archive"],"project_name":p["name"],"original_path":p["original_path"],"classification":p["classification"],"commerce_signals":p["signals"],"core_signals":p.get("core_signals",[]),"technologies":t,"entry_points":e,"files":len(rows),"root":dest})
 # Preserve source-level files outside application roots so no loose useful source is lost.
 for source_id,roots in source_roots.items():
  src=source_extracted[source_id];dest=OUT/"01_PROJECTS"/source_id/"SOURCE_RESIDUALS"
  residual_rows=copy_clean(src,dest,excluded,redactions,blocked_roots=roots)
  if residual_rows:
   archive_name=ARCHIVES[int(source_id[-2:])-1]["name"];pid=dest.relative_to(OUT).as_posix()
   for r in residual_rows:r["project_id"]=pid;r["source_archive"]=archive_name
   file_rows.extend(residual_rows)
   projects.append({"project_id":pid,"source_id":source_id,"source_archive":archive_name,"project_name":"SOURCE_RESIDUALS","original_path":"[files outside detected project roots]","classification":"REVIEW_REQUIRED","commerce_signals":[],"core_signals":[],"technologies":[],"entry_points":[],"files":len(residual_rows),"root":dest})
 shutil.rmtree(temp,ignore_errors=True)
 for p in projects:
  rs=[x for x in file_rows if x["project_id"]==p["project_id"]];fn=slug(p["project_id"].replace("/","_"))+".csv"
  csvout(OUT/"00_START_HERE/PROJECT_FILE_INDEXES"/fn,rs,["project_id","source_archive","file_path","size_bytes","sha256","extension","binary"]);p["file_index"]="00_START_HERE/PROJECT_FILE_INDEXES/"+fn
 # Build a concise module-level catalog, not one record for every helper/declaration.
 business_terms=["cart","checkout","order","inventory","warehouse","supplier","purchase","invoice","payment","shipping","delivery","wholesale","catalog","product","customer","stock","price","pricing","promotion","branch","reservation","receipt","credit memo","ledger","accounting","storefront","onyx","mutakamel","quote","tenant","permission","rls","outbox","reorder","transfer"]
 generic_basenames={"index.ts","index.tsx","index.js","index.jsx","app.tsx","app.ts","main.ts","main.tsx","types.ts","types.tsx","utils.ts","utils.tsx"}
 def module_bucket(rel,suffix,txt):
  parts=list(Path(rel).parts);name=parts[-1];low="/".join(parts).lower()
  if suffix==".sql":
   hay=(name+" "+txt[:8000]).lower()
   domains=["inventory","stock","warehouse","supplier","purchase","invoice","payment","customer","product","pricing","price","promotion","order","checkout","cart","return","shipping","delivery","accounting","ledger","tenant","permission","auth","import","export","outbox","onyx","mutakamel"]
   domain=next((d for d in domains if d in hay),"general")
   return "DATABASE/"+domain
  if any(x in low for x in ["/tests/","/test/","/__tests__/"]) or re.search(r"\.(test|spec)\.[^.]+$",name,re.I):
   return "TESTS/"+str(Path(rel).parent)
  anchors=["components","routes","pages","services","hooks","context","providers","api","server","functions","lib","queries","store","admin"]
  for anchor in anchors:
   if anchor in parts:
    ix=parts.index(anchor);base=parts[:ix+1];subs=parts[ix+1:-1]
    if subs:
     base.append(subs[0])
     if len(subs)>1 and subs[0].lower() in {"admin","store","customer","catalog","orders","inventory","finance","shared","ui","commerce"}:base.append(subs[1])
    else:
     base.append(Path(name).stem)
    return "/".join(base)
  return str(Path(rel).parent)
 groups={}
 code_ext={".ts",".tsx",".js",".jsx",".mjs",".cjs",".sql"}
 for project in projects:
  root=OUT/project["project_id"]
  for file in root.rglob("*"):
   if not file.is_file() or file.name=="SOURCE_PROVENANCE.md" or file.suffix.lower() not in code_ext:continue
   try:txt=file.read_text("utf-8",errors="ignore")
   except Exception:continue
   found_symbols=symbols(file,txt)
   if not found_symbols:continue
   relative=file.relative_to(root);hay=(relative.as_posix()+" "+txt[:50000]).lower()
   matched=[term for term in business_terms if term in hay]
   if not matched:continue
   bucket=module_bucket(relative,file.suffix.lower(),txt)
   key=(project["project_id"],bucket)
   groups.setdefault(key,[]).append({"relative":relative.as_posix(),"full":file.relative_to(OUT).as_posix(),"symbols":found_symbols,"matched":matched,"text":txt})
 features=[]
 for (project_id,bucket),items in sorted(groups.items()):
  symbol_names=[];locations=[];evidence="";actual=False;matched=set()
  for item in items:
   matched.update(item["matched"])
   for sym in item["symbols"]:
    if sym[0] not in symbol_names:symbol_names.append(sym[0])
    locations.append(item["relative"]+":"+str(sym[1]))
    if sym[3] and not actual:
     evidence=item["relative"]+":"+sym[2];actual=True
  if not evidence and items:evidence=items[0]["relative"]+":"+items[0]["symbols"][0][2]
  paths=[item["full"] for item in items]
  leaf=bucket.split("/")[-1].replace("-"," ").replace("_"," ").title()
  is_database=bucket.startswith("DATABASE/")
  is_test=bucket.startswith("TESTS/")
  is_page=any(x in bucket.lower() for x in ["/components/","/routes/","/pages/"])
  project=next(p for p in projects if p["project_id"]==project_id)
  features.append({
   "feature_id":f"F{len(features)+1:04d}",
   "catalog_level":"BUSINESS_FEATURE" if (is_database or matched.intersection({"cart","checkout","order","inventory","warehouse","supplier","purchase","invoice","payment","shipping","delivery","wholesale","catalog","product","customer","stock","pricing","promotion","accounting","ledger","storefront","onyx","mutakamel"})) else "MODULE",
   "feature_name":leaf+(" database operations" if is_database else " test module" if is_test else " module"),
   "description":f"Grouped source module containing {len(items)} code files. The exact paths and representative symbols are listed below.",
   "feature_type":"TEST" if is_test else "SQL" if is_database else "PAGE_OR_COMPONENT" if is_page else "MODULE",
   "source_archive":project["source_archive"],
   "project":project_id,
   "file_path":paths[0],
   "symbol_name":";".join(symbol_names[:30]),
   "evidence_location":";".join(locations[:30]),
   "implementation_evidence":evidence[:450],
   "implementation_status":"VERIFIED_PARTIAL" if actual else "DECLARATION_ONLY",
   "verification_status":"STATIC_CODE_EVIDENCE_ONLY" if actual else "DECLARATION_ONLY",
   "dependencies":"See this project's package.json and DEPENDENCY_MAP.json",
   "related_features":"",
   "related_files":";".join(paths[:80]),
   "file_count":len(items),
   "symbol_count":len(symbol_names),
   "notes":"Module-level aggregation; static source evidence only. This does not prove runtime success or full business acceptance."
  })
 catalog_fields=["feature_id","catalog_level","feature_name","description","feature_type","source_archive","project","file_path","symbol_name","evidence_location","implementation_evidence","implementation_status","verification_status","dependencies","related_features","related_files","file_count","symbol_count","notes"]
 csvout(OUT/"00_START_HERE/FEATURE_CATALOG.csv",features,catalog_fields)
 feature_evidence_errors=[];feature_line_cache={}
 for feature in features:
  primary_file=OUT/feature["file_path"]
  if not primary_file.is_file():feature_evidence_errors.append("missing_feature_file:"+feature["feature_id"]+":"+feature["file_path"])
  if feature["implementation_status"]=="VERIFIED_PARTIAL" and (not feature["symbol_name"] or not feature["implementation_evidence"]):
   feature_evidence_errors.append("missing_feature_symbol_or_evidence:"+feature["feature_id"])
  for location in filter(None,feature["evidence_location"].split(";")):
   try:relative,line_text=location.rsplit(":",1);line_number=int(line_text)
   except Exception:
    feature_evidence_errors.append("invalid_evidence_location:"+feature["feature_id"]+":"+location);continue
   evidence_file=OUT/feature["project"]/relative
   if not evidence_file.is_file():
    feature_evidence_errors.append("missing_evidence_file:"+feature["feature_id"]+":"+location);continue
   cache_key=str(evidence_file)
   if cache_key not in feature_line_cache:feature_line_cache[cache_key]=len(evidence_file.read_text("utf-8",errors="ignore").splitlines())
   if line_number<1 or line_number>feature_line_cache[cache_key]:feature_evidence_errors.append("evidence_line_out_of_range:"+feature["feature_id"]+":"+location)
 # Exact duplicates are indexed separately; every project's copy is retained.
 byhash=defaultdict(list)
 for row in file_rows:byhash[row["sha256"]].append(row)
 dup=[items for items in byhash.values() if len(items)>1]
 identical_rows=[]
 for items in dup:
  project_ids=sorted({x["project_id"] for x in items})
  if len(project_ids)<2:continue
  identical_rows.append({"sha256":items[0]["sha256"],"copies":len(items),"projects":";".join(project_ids),"source_archives":";".join(sorted({x["source_archive"] for x in items})),"file_paths":";".join(x["project_id"]+"/"+x["file_path"] for x in items[:80]),"more_paths_omitted":max(0,len(items)-80),"retained_in_each_project":"yes"})
 csvout(OUT/"00_START_HERE/IDENTICAL_FILE_GROUPS.csv",identical_rows,["sha256","copies","projects","source_archives","file_paths","more_paths_omitted","retained_in_each_project"])
 # Potential cross-project variants are discovered by meaningful filename plus content comparison.
 byname=defaultdict(list)
 for row in file_rows:
  basename=Path(row["file_path"]).name.lower()
  if basename in generic_basenames or Path(basename).suffix.lower() not in code_ext:continue
  if not any(term in basename for term in business_terms):continue
  byname[basename].append(row)
 variants=[]
 for basename,items in byname.items():
  if len(items)<2 or len({x["sha256"] for x in items})<2:continue
  if len(items)>14:items=items[:14]
  bodies=[]
  for row in items:
   path=OUT/row["project_id"]/row["file_path"]
   try:
    body=path.read_text("utf-8",errors="ignore")[:30000]
    body=re.sub(r"\s+"," ",re.sub(r"/\*[\s\S]*?\*/|//[^\n]*"," ",body))
   except Exception:body=""
   bodies.append(body)
  ratios=[]
  for i in range(len(bodies)):
   for j in range(i+1,len(bodies)):
    if bodies[i] and bodies[j]:ratios.append(SequenceMatcher(None,bodies[i],bodies[j]).ratio())
  best=max(ratios,default=0.0)
  variants.append({"file_or_feature":basename,"variant_paths":";".join(x["project_id"]+"/"+x["file_path"] for x in items),"source_archives":";".join(sorted({x["source_archive"] for x in items})),"functional_differences":"Same business-relevant basename but different content hashes; automated similarity is only a review lead, not proof of semantic equivalence.","evidence":";".join(x["sha256"] for x in items),"primary_version":"","selection_reason":"No winner chosen; insufficient version history and functional validation for safe selection.","unique_additions_preserved":"All variants retained in original project paths.","duplicate_required_by_project":"yes","similarity_candidate":round(best,3),"review_status":"MANUAL_FUNCTIONAL_REVIEW_REQUIRED"})
 variant_fields=["file_or_feature","variant_paths","source_archives","functional_differences","evidence","primary_version","selection_reason","unique_additions_preserved","duplicate_required_by_project","similarity_candidate","review_status"]
 csvout(OUT/"00_START_HERE/FILE_VARIANTS.csv",variants,variant_fields)
 csvout(OUT/"00_START_HERE/ALL_PROJECT_FILES.csv",file_rows,["project_id","source_archive","file_path","size_bytes","sha256","extension","binary"])
 csvout(OUT/"00_START_HERE/EXCLUDED_FILES.csv",excluded,["project_path","file_path","reason","excluded_count"])
 csvout(OUT/"00_START_HERE/EXCLUDED_PROJECTS.csv",excluded_projects,["source_archive","project","path","reason"])
 csvout(OUT/"00_START_HERE/ARCHIVE_EXTRACTION_REPORT.csv",reports,["archive","status","destination","notes"])
 csvout(OUT/"00_START_HERE/SECURITY_REDACTIONS.csv",redactions,["project_path","file_path","secret_class","action"])
 licenses=[]
 for p in projects:
  for f in (OUT/p["project_id"]).rglob("*"):
   if f.is_file() and LEGAL_NAME_RE.search(f.name):licenses.append({"project":p["project_id"],"file_path":f.relative_to(OUT).as_posix(),"sha256":sha(f)})
 csvout(OUT/"00_START_HERE/LICENSE_INDEX.csv",licenses,["project","file_path","sha256"])
 depmap={"commit":COMMIT,"projects":[],"note":"Dependency declarations only; installs and builds were not run."}
 for p in projects:
  root=OUT/p["project_id"];deps={}
  for fn in ["package.json","requirements.txt","pyproject.toml","Cargo.toml","go.mod"]:
   q=root/fn
   if q.exists():
    if fn=="package.json":
     try:
      d=json.loads(q.read_text());deps[fn]={"name":d.get("name"),"scripts":d.get("scripts",{}),"dependencies":d.get("dependencies",{}),"devDependencies":d.get("devDependencies",{}),"workspaces":d.get("workspaces")}
     except Exception:deps[fn]={"path":str(q.relative_to(OUT)),"parse":"failed"}
    else:deps[fn]={"path":str(q.relative_to(OUT))}
  depmap["projects"].append({"project_id":p["project_id"],"source_archive":p["source_archive"],"dependencies":deps,"entry_points":p["entry_points"]})
 depfile=OUT/"02_CROSS_PROJECT_FEATURE_MAP/DEPENDENCY_MAP.json";depfile.write_text(json.dumps(depmap,ensure_ascii=False,indent=2))
 csvout(OUT/"02_CROSS_PROJECT_FEATURE_MAP/UNIQUE_FEATURES_INDEX.csv",features,["feature_id","feature_name","source_archive","project","file_path","symbol_name","implementation_status","related_files","file_count","symbol_count"])
 package_rows=[]
 for order,p in enumerate(projects,2):
  root=OUT/p["project_id"];package_id=slug(p["project_id"].replace("/","_")).upper();name=package_id+".zip";zp=PKG/name
  zip_tree(zp,[root,OUT/p["file_index"]],OUT)
  manifest=[]
  bundle_files=[q for q in root.rglob("*") if q.is_file()]+[OUT/p["file_index"]]
  for q in sorted(bundle_files):
   archive_path=q.relative_to(OUT).as_posix()
   source_path=q.relative_to(root).as_posix() if root in q.parents else ""
   manifest.append({"package_id":package_id,"project":p["project_id"],"file_path":archive_path,"source_path":source_path,"sha256":sha(q),"size_bytes":q.stat().st_size,"dependencies":"see package.json / dependency map"})
  manifest_file="PACKAGE_MANIFESTS/"+package_id+".csv"
  csvout(PKG/manifest_file,manifest,["package_id","project","file_path","source_path","sha256","size_bytes","dependencies"])
  package_rows.append({"package_id":package_id,"package_file":name,"manifest_file":manifest_file,"purpose":"Independent project or source-residual bundle with all retained files and its project file index.","projects":p["project_id"],"features":";".join(sorted({x["feature_name"] for x in features if x["project"]==p["project_id"]})),"dependencies":p["file_index"],"size_bytes":zp.stat().st_size,"sha256":sha(zp),"upload_order":order,"free_limit_verified":str(zp.stat().st_size<=LOVABLE_FREE_UPLOAD_LIMIT_BYTES).lower()})
 # Separate distribution package for the salvaged components; never package the BI application itself.
 if reusable_candidates:
  package_id="REUSABLE-CANDIDATE-COMMERCE-MODULES"
  package_name="AGHBARI-REUSABLE-COMMERCE-MODULE-CANDIDATES.zip"
  package_path=PKG/package_name
  zip_tree(package_path,[candidate_root],OUT)
  manifest=[]
  for q in sorted(x for x in candidate_root.rglob("*") if x.is_file()):
   member=q.relative_to(OUT).as_posix()
   manifest.append({"package_id":package_id,"project":"REUSABLE_CANDIDATES","file_path":member,"source_path":q.relative_to(candidate_root).as_posix(),"sha256":sha(q),"size_bytes":q.stat().st_size,"dependencies":"see source-specific CANDIDATE_REUSE_NOTES.md"})
  manifest_file="PACKAGE_MANIFESTS/"+package_id+".csv"
  csvout(PKG/manifest_file,manifest,["package_id","project","file_path","source_path","sha256","size_bytes","dependencies"])
  package_rows.append({"package_id":package_id,"package_file":package_name,"manifest_file":manifest_file,"purpose":"Selected import/Onyx, inventory/procurement, product/customer and tenant modules from the otherwise excluded standalone BI app; manual review required.","projects":"REUSABLE_CANDIDATES","features":"Product/customer UI;canonical import and Onyx Pro;inventory/reorder/procurement;demand intelligence;tenant persistence references","dependencies":"02_CROSS_PROJECT_FEATURE_MAP/REUSABLE_CANDIDATES/REUSABLE_CANDIDATES.csv; source-specific notes in candidate folders","size_bytes":package_path.stat().st_size,"sha256":sha(package_path),"upload_order":len(package_rows)+2,"free_limit_verified":str(package_path.stat().st_size<=LOVABLE_FREE_UPLOAD_LIMIT_BYTES).lower()})
 # Compact central index; detailed SHA-256 inventories remain per-project.
 summary={"archives":len(ARCHIVES),"projects":len(projects),"files":len(file_rows),"duplicate_hash_groups":len(dup),"duplicate_copies_preserved":sum(len(x)-1 for x in dup),"identical_file_groups":len(identical_rows),"variant_groups":len(variants),"feature_records":len(features),"features_with_code_evidence":sum(x["implementation_status"]=="VERIFIED_PARTIAL" for x in features),"declaration_only":sum(x["implementation_status"]=="DECLARATION_ONLY" for x in features),"licenses":len(licenses),"excluded_files":sum(int(x.get("excluded_count",1) or 1) for x in excluded),"excluded_file_records":len(excluded),"excluded_projects":len(excluded_projects),"redactions":len(redactions),"reusable_candidate_modules":len(reusable_candidates),"reusable_candidate_files":len(candidate_file_rows),"total_indexed_source_files":len(file_rows)+len(candidate_file_rows)}
 source_index={"repository":REPO,"branch":"main","source_commit":COMMIT,"archives":archive_meta,"projects":[{k:v for k,v in p.items() if k!="root"} for p in projects],"reusable_candidate_modules":reusable_candidates,"counts":summary,"verification":{"archive_integrity":"see extraction report per archive","build_and_runtime_tests":"not run","lovable_free_upload_limit_bytes":LOVABLE_FREE_UPLOAD_LIMIT_BYTES,"lovable_free_limit_source":"https://docs.lovable.dev/features/generate-files","lovable_account_upload_tested":False,"lovable_access":"not tested"}}
 (OUT/"00_START_HERE/SOURCE_INDEX.json").write_text(json.dumps(source_index,ensure_ascii=False,indent=2))
 project_listing="\n".join(
  "- "+p["project_id"]+" — "+p["project_name"]+" ("+str(p["files"])+" files); entry: "+(", ".join(p["entry_points"]) or "see project README")+"; stack: "+(", ".join(p["technologies"]) or "not identified")
  for p in projects
 )
 guide=f"""# مكتبة مصادر متجر الأغبري — نقطة البداية

هذه مكتبة مرجعية متراكمة للمشاريع التجارية المستخرجة من أربعة أرشيفات مثبتة عند الالتزام {COMMIT}. تحتوي على مشاريع مستقلة متعددة، وليست تطبيقاً واحداً جاهزاً للدمج.

## المشاريع ونقاط الدخول
{project_listing}

## كيف تستخدم المكتبة
1. ارفع AGHBARI-REFERENCE-KIT.zip مرة واحدة أولاً.
2. اقرأ SOURCE_INDEX.json وFEATURE_CATALOG.csv وFILE_VARIANTS.csv وDEPENDENCY_MAP.json.
3. لكل مهمة، ابحث في LOVABLE_UPLOAD_PACKAGES.csv وارفع حزمة المشروع/المجال المرتبطة فقط مع manifest الخاص بها.
4. افتح الملفات المحددة في سجل الميزة وفهرس المشروع. لا تعِد تحليل كل الأرشيفات أو المشاريع في كل مهمة.
5. أعد استخدام التنفيذ المناسب وأكمل التنفيذ الجزئي قبل بناء بديل.
6. حافظ على استقلال المشاريع والتراخيص، ولا تستنتج توافق قواعد البيانات أو RLS أو الاعتماديات دون مراجعة.
7. حزم المشاريع مستقلة؛ لا تدمجها كلها في مشروع Lovable واحد دفعة واحدة.

> هذه المكتبة مرجع المصادر المتراكم للأعمال البرمجية السابقة لمتجر الأغبري. لا تبدأ من الصفر ولا تعِد تحليل المصادر كاملة في كل مهمة.
> ابدأ من الفهارس؛ حدّد الملف والرمز وموضع التنفيذ، ثم افتح الكود المقابل فقط.
> أعد الاستخدام أولاً وأكمل الجزئي قبل إنشاء كود بديل.
> VERIFIED_PARTIAL يعني وجود دليل ساكن على كود فعلي، ولا يثبت نجاح اختبارات التشغيل أو اكتمال المتطلبات التجارية.

## مصادر مرشحة لإعادة الاستخدام الانتقائي
REUSABLE_CANDIDATES.csv يصف المرشحين من لقطات المصادر المستقلة؛ لكل لقطة مجلدها وملف CANDIDATE_REUSE_NOTES.md الخاص بها، ولا تُطمس النسخ المختلفة ذات المسارات المتشابهة. تشمل الوحدات واجهة المنتج والعميل واستيراد Onyx والمحاسبة والمخزون والمشتريات وذكاء الطلب. ليست تطبيقاً مستقلاً جاهزاً للدمج.

## الفهارس
- SOURCE_INDEX.json: المصادر والمشاريع وعدد الملفات ونقاط الدخول.
- FEATURE_CATALOG.csv: وحدات ورموز ذات دليل من الكود.
- FILE_VARIANTS.csv: نسخ ذات محتوى مختلف تحتاج مراجعة وظيفية قبل اختيار أساس.
- IDENTICAL_FILE_GROUPS.csv: تطابقات SHA-256 مع الاحتفاظ بالنسخ المطلوبة لكل مشروع.
- PROJECT_FILE_INDEXES/: جرد SHA-256 التفصيلي لكل مشروع.
- DEPENDENCY_MAP.json وUNIQUE_FEATURES_INDEX.csv: خريطة الاعتماديات والفهرس العابر للمشاريع.
- ARCHIVE_EXTRACTION_REPORT.csv وEXCLUDED_FILES.csv وEXCLUDED_PROJECTS.csv وSECURITY_REDACTIONS.csv وLICENSE_INDEX.csv: سجلات الاستخراج والاستبعاد والأمن والتراخيص.

الحد الرسمي المنشور لرفع الملف في Lovable Free هو 20 MB لكل ملف؛ قورنت أحجام الحزم بهذا الحد. لم يُنفّذ اختبار رفع داخل حسابك أو اختبار مزامنة GitHub من Lovable. تُفك الأرشيفات المتداخلة أولاً، ولا تُنسخ حاويات ZIP/RAR/7z إلى المكتبة المفكوكة؛ تبقى ملفات الحاويات الأصلية داخل الأرشيفات الأصلية وتُوثّق بصماتها ونتائج فكها في ARCHIVE_EXTRACTION_REPORT.csv. لم تُنفّذ اختبارات تشغيل شاملة للتطبيقات أو قواعد البيانات/RLS.
"""

 (OUT/"00_START_HERE/LOVABLE_START_HERE.md").write_text(guide,encoding="utf-8")
 # Reference-kit CSV is generated before zipping; its own size/hash are in the external central manifest.
 refrow={"package_id":"REFERENCE-KIT","package_file":"AGHBARI-REFERENCE-KIT.zip","purpose":"Read-first index and provenance kit; no full project code.","projects":"all","features":"source index; feature catalog; file variants; dependency map","dependencies":"none","manifest_file":"PACKAGE_MANIFESTS/REFERENCE-KIT.csv","size_bytes":"see external PACKAGE_MANIFESTS/REFERENCE-KIT.csv","sha256":"self-reference omitted","upload_order":1,"free_limit_verified":"true"}
 csvout(OUT/"00_START_HERE/LOVABLE_UPLOAD_PACKAGES.csv",[refrow]+package_rows,["package_id","package_file","manifest_file","purpose","projects","features","dependencies","size_bytes","sha256","upload_order","free_limit_verified"])
 ref=PKG/"AGHBARI-REFERENCE-KIT.zip"
 refpaths=[OUT/"00_START_HERE/LOVABLE_START_HERE.md",OUT/"00_START_HERE/SOURCE_INDEX.json",OUT/"00_START_HERE/FEATURE_CATALOG.csv",OUT/"00_START_HERE/FILE_VARIANTS.csv",OUT/"00_START_HERE/LOVABLE_UPLOAD_PACKAGES.csv",depfile,OUT/"02_CROSS_PROJECT_FEATURE_MAP/UNIQUE_FEATURES_INDEX.csv"]
 if reusable_candidates:
  refpaths.extend([OUT/"02_CROSS_PROJECT_FEATURE_MAP/REUSABLE_CANDIDATES.csv",OUT/"02_CROSS_PROJECT_FEATURE_MAP/REUSABLE_CANDIDATE_FILES.csv"])
 zip_tree(ref,refpaths,OUT)
 refmanifest=[{"package_id":"REFERENCE-KIT","project":"all","file_path":p.relative_to(OUT).as_posix(),"sha256":sha(p),"size_bytes":p.stat().st_size,"dependencies":"none"} for p in refpaths]
 csvout(PKG/"PACKAGE_MANIFESTS/REFERENCE-KIT.csv",refmanifest,["package_id","project","file_path","sha256","size_bytes","dependencies"])
 package_rows.insert(0,{"package_id":"REFERENCE-KIT","package_file":ref.name,"manifest_file":"PACKAGE_MANIFESTS/REFERENCE-KIT.csv","purpose":"Read-first index and provenance kit; no full project code.","projects":"all","features":"source index; feature catalog; file variants; dependency map","dependencies":"none","size_bytes":ref.stat().st_size,"sha256":sha(ref),"upload_order":1,"free_limit_verified":str(ref.stat().st_size<=LOVABLE_FREE_UPLOAD_LIMIT_BYTES).lower()})
 csvout(OUT/"00_START_HERE/LOVABLE_UPLOAD_PACKAGES.csv",package_rows,["package_id","package_file","manifest_file","purpose","projects","features","dependencies","size_bytes","sha256","upload_order","free_limit_verified"])
 # Complete hash ledger is in the master folder, excluding only the ledger itself.
 sums=OUT/"00_START_HERE/SHA256SUMS.txt"
 with sums.open("w",encoding="utf-8") as f:
  for q in sorted(x for x in OUT.rglob("*") if x.is_file() and x!=sums):f.write(sha(q)+"  "+q.relative_to(OUT).as_posix()+"\n")
 errors=[]
 for x in file_rows:
  q=OUT/x["project_id"]/x["file_path"]
  if not q.exists() or sha(q)!=x["sha256"]:errors.append(str(q))
 full=ROOT/"AGHBARI-COMMERCE-COMPLETE-SOURCE-MASTER.zip"
 if full.exists():full.unlink()
 zip_tree(full,[OUT],ROOT)
 # Round-trip compare the complete ZIP member set and each decompressed file hash with the source folder.
 folder_zip_errors=[]
 expected_members={q.relative_to(ROOT).as_posix() for q in OUT.rglob("*") if q.is_file()}
 with zipfile.ZipFile(full) as full_zip:
  if full_zip.testzip():folder_zip_errors.append("complete ZIP CRC failure")
  actual_members=set(full_zip.namelist())
  for missing in sorted(expected_members-actual_members)[:100]:folder_zip_errors.append("missing:"+missing)
  for extra in sorted(actual_members-expected_members)[:100]:folder_zip_errors.append("unexpected:"+extra)
  for member in sorted(expected_members & actual_members):
   try:
    source_hash=sha(ROOT/member)
    archived_hash=hashlib.sha256(full_zip.read(member)).hexdigest()
    if source_hash!=archived_hash:folder_zip_errors.append("hash_mismatch:"+member)
   except Exception as exc:folder_zip_errors.append("read_error:"+member+":"+str(exc)[:120])
 # Verify every distribution ZIP against the exact files named in its SHA-256 manifest.
 package_validation_errors=[]
 for package in package_rows:
  package_path=PKG/package["package_file"]
  manifest_path=PKG/package["manifest_file"]
  if not package_path.exists() or not manifest_path.exists():
   package_validation_errors.append("missing_package_or_manifest:"+package["package_id"]);continue
  try:
   with zipfile.ZipFile(package_path) as package_zip, manifest_path.open("r",encoding="utf-8-sig",newline="") as mf:
    corrupt=package_zip.testzip()
    if corrupt:package_validation_errors.append("zip_crc:"+package["package_id"]+":"+corrupt)
    for row in csv.DictReader(mf):
     member=row["file_path"]
     try:
      contents=package_zip.read(member)
      if hashlib.sha256(contents).hexdigest()!=row["sha256"]:package_validation_errors.append("package_hash:"+package["package_id"]+":"+member)
      if len(contents)!=int(row["size_bytes"]):package_validation_errors.append("package_size:"+package["package_id"]+":"+member)
     except Exception as exc:package_validation_errors.append("package_member:"+package["package_id"]+":"+member+":"+str(exc)[:120])
  except Exception as exc:package_validation_errors.append("package_open:"+package["package_id"]+":"+str(exc)[:160])
 # Re-read the four original archives after the build; no source object may have changed.
 source_unchanged_errors=[]
 for archive in ARCHIVES:
  original=ROOT/archive["name"]
  if not original.exists():source_unchanged_errors.append("missing:"+archive["name"]);continue
  if original.stat().st_size!=archive["size"] or blob(original.read_bytes())!=archive["blob"]:
   source_unchanged_errors.append("changed:"+archive["name"])
 nested_partial=[x for x in reports if x["status"]=="NESTED_PARTIAL_RECOVERED"]
 nested_containers=[q.relative_to(OUT).as_posix() for q in OUT.rglob("*") if q.is_file() and q.suffix.lower() in {".zip",".rar",".7z"}]
 nested_failures=[x for x in reports if x["status"] in {"NESTED_EXTRACTION_FAILED","NESTED_ARCHIVE_UNRECOGNIZED_MAGIC","NESTED_PARTIAL_RECOVERED","NESTED_DEPTH_LIMIT_NOT_EXTRACTED"}]
 result={**summary,
  "archives_extracted":sum(x["status"]=="EXTRACTED" for x in reports),
  "archives_failed":sum(x["status"] in {"EXTRACTION_FAILED","SOURCE_INTEGRITY_MISMATCH"} for x in reports),
  "nested_archive_failures":len(nested_failures),
  "nested_archive_failure_paths":[x["archive"] for x in nested_failures],
  "nested_archive_partial_recoveries":len(nested_partial),
  "nested_archive_partial_recovery_paths":[x["archive"] for x in nested_partial],
  "nested_archive_containers_in_master":len(nested_containers),
  "nested_archive_container_paths":nested_containers[:100],
  "reference_kit_bytes":ref.stat().st_size,
  "complete_zip_bytes":full.stat().st_size,
  "complete_zip_sha256":sha(full),
  "library_folder_bytes":sum(x.stat().st_size for x in OUT.rglob("*") if x.is_file()),
  "index_validation_errors":errors[:20],
  "full_zip_roundtrip_errors":folder_zip_errors[:100],
  "package_validation_errors":package_validation_errors[:100],
  "source_unchanged_errors":source_unchanged_errors,
  "lovable_free_limit_verified":all(int(p["size_bytes"])<=LOVABLE_FREE_UPLOAD_LIMIT_BYTES for p in package_rows),"lovable_free_upload_limit_bytes":LOVABLE_FREE_UPLOAD_LIMIT_BYTES,"lovable_account_upload_tested":False,
  "candidate_index_validation_errors":candidate_validation_errors[:100],"feature_evidence_validation_errors":feature_evidence_errors[:100],
  "oversize_free_packages":[{"package_id":p["package_id"],"package_file":p["package_file"],"size_bytes":p["size_bytes"]} for p in package_rows if int(p["size_bytes"])>LOVABLE_FREE_UPLOAD_LIMIT_BYTES],
  "lovable_access_verified":False}
 (PKG/"BUILD_RESULT.json").write_text(json.dumps(result,ensure_ascii=False,indent=2))
 if result["archives_failed"] or errors or folder_zip_errors or package_validation_errors or source_unchanged_errors or candidate_validation_errors or feature_evidence_errors or nested_containers:sys.exit(2)
 print(json.dumps(result,ensure_ascii=False,indent=2))
if __name__=="__main__":main()
