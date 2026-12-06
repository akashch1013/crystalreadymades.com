"""
Generate the store's catalog images with the OpenAI Images API.

    cd myproject
    OPENAI_API_KEY=sk-... python tools/generate_catalog_images.py            # only missing images
    OPENAI_API_KEY=sk-... python tools/generate_catalog_images.py --force    # regenerate everything
    OPENAI_API_KEY=sk-... python tools/generate_catalog_images.py --only boys-navy-pique-polo

Images are written to frontend/public/images/{products,categories,hero}/ as WebP.
Cost control: products and categories use quality "low"; only desktop hero banners use "medium".
Requires Pillow (pip install pillow).
"""
import argparse
import base64
import io
import json
import os
import sys
import time
import urllib.error
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from PIL import Image

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
import catalog_data as C  # noqa: E402

MODEL = os.environ.get("OPENAI_IMAGE_MODEL", "gpt-image-2.6-sunburst")
PUBLIC = Path(__file__).resolve().parents[2] / "frontend" / "public"
USD_PER_OUTPUT_TOKEN = 30 / 1_000_000  # image output token list price at time of writing


def jobs():
    """(output path, prompt, api size, quality, saved size)"""
    for p in C.PRODUCTS:
        yield p["image"], p["prompt"], "1024x1024", "low", (800, 800)
    for c in C.CHILDREN:
        yield f"/images/categories/{c['slug']}.webp", c["prompt"], "1536x1024", "low", (1200, 800)
    for c in C.PARENTS:
        yield c["image"], c["prompt"], "1536x1024", "low", (1200, 800)
        yield c["mobile_image"], c["mobile_prompt"], "1024x1536", "low", (800, 1200)
    for s in C.HERO_SLIDES:
        yield s["image"], s["prompt"], "1536x1024", "medium", (1536, 1024)
        yield s["mobile_image"], s["mobile_prompt"], "1024x1536", "low", (768, 1152)


def generate(url_path, prompt, size, quality, saved_size):
    out = PUBLIC / url_path.lstrip("/")
    out.parent.mkdir(parents=True, exist_ok=True)
    body = json.dumps({
        "model": MODEL, "prompt": f"{prompt} {C.STYLE}", "size": size,
        "quality": quality, "output_format": "png", "n": 1,
    }).encode()
    req = urllib.request.Request(
        "https://api.openai.com/v1/images/generations", data=body,
        headers={"Content-Type": "application/json",
                 "Authorization": f"Bearer {os.environ.get('OPENAI_API_KEY', 'missing')}"},
    )
    for attempt in range(4):
        try:
            with urllib.request.urlopen(req, timeout=300) as r:
                data = json.loads(r.read())
            break
        except urllib.error.HTTPError as e:
            detail = e.read().decode()[:300]
            if e.code in (400, 401, 403) or attempt == 3:
                raise RuntimeError(f"{url_path}: HTTP {e.code} {detail}") from None
            time.sleep(5 * (attempt + 1))
    img = Image.open(io.BytesIO(base64.b64decode(data["data"][0]["b64_json"]))).convert("RGB")
    img = img.resize(saved_size, Image.LANCZOS)
    img.save(out, "WEBP", quality=80, method=6)
    tokens = data.get("usage", {}).get("output_tokens", 0)
    print(f"  {url_path}  {quality} {size}  {out.stat().st_size // 1024} KB  ~${tokens * USD_PER_OUTPUT_TOKEN:.3f}")
    return tokens


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--force", action="store_true")
    ap.add_argument("--only", nargs="*", help="substrings of image paths to (re)generate")
    ap.add_argument("--workers", type=int, default=4)
    args = ap.parse_args()

    todo = [j for j in jobs()
            if (args.force or args.only or not (PUBLIC / j[0].lstrip("/")).exists())
            and (not args.only or any(s in j[0] for s in args.only))]
    print(f"{len(todo)} image(s) to generate with {MODEL}")
    with ThreadPoolExecutor(args.workers) as pool:
        results = list(pool.map(lambda j: _safe(generate, *j), todo))
    tokens = sum(r for r in results if isinstance(r, int))
    failed = [r for r in results if isinstance(r, Exception)]
    print(f"done: {len(todo) - len(failed)} ok, {len(failed)} failed, ~${tokens * USD_PER_OUTPUT_TOKEN:.2f}")
    for f in failed:
        print("  FAILED:", f)


def _safe(fn, *a):
    try:
        return fn(*a)
    except Exception as e:  # keep the batch going
        return e


if __name__ == "__main__":
    main()
