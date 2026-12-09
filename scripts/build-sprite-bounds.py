import hashlib
import json
from pathlib import Path
from PIL import Image

root = Path(__file__).resolve().parents[1]
files = {path.stem: path for path in sorted((root / "media/field-sprites").glob("sector-*.webp"))}
files.update({"enemy-motion": root / "media/field-sprites/enemy-motion.webp", "vehicles": root / "media/vehicle-sprites.png"})
bounds = {}
for name, path in files.items():
    alpha = Image.open(path).convert("RGBA").getchannel("A").point(lambda value: 255 if value > 80 else 0)
    width, height = alpha.size
    assert width % 160 == 0 and height % 128 == 0
    cells = []
    for y in range(0, height, 128):
        for x in range(0, width, 160):
            box = alpha.crop((x, y, x + 160, y + 128)).getbbox()
            cells.append([box[0], box[2], box[1], box[3]] if box else [160, 0, 128, 0])
    bounds[name] = cells
hashes = {path.relative_to(root).as_posix(): hashlib.sha256(path.read_bytes()).hexdigest() for path in files.values()}
(root / "sprite-bounds.js").write_text("globalThis.SpriteBounds=" + json.dumps(bounds, separators=(",", ":")) + ";\nglobalThis.SpriteBoundsSources=" + json.dumps(hashes, separators=(",", ":")) + ";\n")
