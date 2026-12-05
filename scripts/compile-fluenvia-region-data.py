"""Compile the local fallback from DB-IP Country Lite CC BY 4.0 CSV.
Verify the decompressed official SHA-1 and, for the recorded download, SHA-256.
Usage: python scripts/compile-fluenvia-region-data.py PATH_TO_CSV_GZ
Update the recorded version and hashes from https://db-ip.com/db/lite.php before refreshing.
"""
import base64
import csv
import gzip
import hashlib
import io
import ipaddress
import re
import sys
from pathlib import Path

VERSION = "2026-12"
GZIP_SHA256 = "903c1c7f052b5a42683c5b81190b4017a1f6356de6950fe7ef6218960684792d"
CSV_SHA1 = "54e57bdfda449e0be2dc91c3331e1a6aa6f5d7ac"
RECORDS = 711243
EXPIRES_JS = "Date.UTC(2027,2,1)"
ROOT = Path(__file__).resolve().parents[1]
edge = ROOT / "supabase/functions/fluenvia-ai-chat"
source = Path(sys.argv[1]).read_bytes()
if hashlib.sha256(source).hexdigest() != GZIP_SHA256:
    raise SystemExit("DB-IP gzip hash mismatch")
decompressed = gzip.decompress(source)
if hashlib.sha1(decompressed).hexdigest() != CSV_SHA1:
    raise SystemExit("DB-IP CSV hash mismatch")
policy = re.search(r"supportedCountrySet = new Set\(\(\s*'([^']+)'", (edge / "handler.mjs").read_text())
supported = set(policy.group(1).split())
previous = {4: -1, 6: -1}
allowed = {4: [], 6: []}
count = 0
for first, last, country in csv.reader(io.StringIO(decompressed.decode("ascii"))):
    count += 1
    a, b = map(ipaddress.ip_address, (first, last))
    start, end = int(a), int(b)
    if a.version != b.version or start > end or start <= previous[a.version]:
        raise SystemExit(f"Bad or overlapping range at row {count}")
    previous[a.version] = end
    if country not in supported:
        continue
    spans = allowed[a.version]
    if spans and spans[-1][1] + 1 == start:
        spans[-1] = (spans[-1][0], end)
    else:
        spans.append((start, end))
if count != RECORDS:
    raise SystemExit(f"Expected {RECORDS} rows, got {count}")
for path in edge.glob("region-v[46]-*.mjs"):
    path.unlink()
imports, aliases = [], {}
for version, spans in allowed.items():
    width = 4 if version == 4 else 16
    binary = b"".join(a.to_bytes(width, "big") + b.to_bytes(width, "big") for a, b in spans)
    packed = base64.b64encode(gzip.compress(binary, mtime=0)).decode("ascii")
    aliases[version] = []
    for part, offset in enumerate(range(0, len(packed), 48000)):
        path = edge / f"region-v{version}-{part}.mjs"
        name = path.stem.replace("-", "_")
        path.write_text(f"// DB-IP Country Lite ({VERSION}), derived allowed ranges, CC BY 4.0: https://db-ip.com/db/lite.php\nexport default '{packed[offset:offset+48000]}';\n")
        aliases[version].append(name)
        imports.append(f"import {name} from './{path.name}';\n")
(edge / "region-data.mjs").write_text("".join(imports) + """
// DB-IP Country Lite, Dec 2026. Allowed ranges derived from verified CSV in this release.
""" + f"const encoded = {{4:[{','.join(aliases[4])}], 6:[{','.join(aliases[6])}]}};\nexport const versionExpiresAt = {EXPIRES_JS};\n" + """export async function loadRanges(version) {
  if (!Object.hasOwn(encoded,version)) throw new Error('Unknown IP version');
  const bytes = Uint8Array.from(atob(encoded[version].join('')), ch=>ch.charCodeAt(0));
  const decompressed = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
  return new Uint8Array(await new Response(decompressed).arrayBuffer());
}
""")
