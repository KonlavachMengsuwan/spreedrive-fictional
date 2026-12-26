"""Create the optional one-file offline download from the current web build."""
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

root = Path(__file__).resolve().parents[1]
outfile = root / "downloads" / "SpreeDrive-4.1.zip"
outfile.parent.mkdir(exist_ok=True)
game = (root / "index.html").read_bytes()
item = ZipInfo("SpreeDrive-4.1.html")
item.external_attr = 0o100644 << 16
with ZipFile(outfile, "w") as archive:
    archive.writestr(item, game, compress_type=ZIP_DEFLATED, compresslevel=9)
with ZipFile(outfile) as archive:
    assert archive.read(item.filename) == game
print(f"Verified {outfile.name} ({outfile.stat().st_size:,} bytes)")
