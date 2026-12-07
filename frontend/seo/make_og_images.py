"""
Make the link-preview (Open Graph) images under frontend/public/og/:

  og/default.jpg             1200x630, the everyday hero photo with the store logo (home and most pages)
  og/school-uniforms.jpg     1200x630, the school hero photo with the store logo (school pages)
  og/products/<stem>.jpg     1200x630, each product photo centred on its own cream background

Product photos are 800x800 squares; padding them to 1200x630 keeps the whole garment
visible in WhatsApp/Facebook/X previews instead of a cropped middle strip.
Re-run after adding product photos (needs Pillow):

    python3 frontend/seo/make_og_images.py

The prerender step falls back to the product's own .webp when a JPG is missing.
"""
from pathlib import Path

from PIL import Image, ImageFilter

FRONTEND = Path(__file__).resolve().parent.parent
PUBLIC = FRONTEND / "public"
OUT = PUBLIC / "og"
W, H = 1200, 630
QUALITY = 80


def save(im, path):
    path.parent.mkdir(parents=True, exist_ok=True)
    im.convert("RGB").save(path, "JPEG", quality=QUALITY, optimize=True, progressive=True)
    return path.stat().st_size


def edge_fill(photo, x0, width):
    """A `width`-wide band that continues the photo's edge column at x0 (row by row, softened),
    so the padding matches the background's light falloff with no visible seam."""
    column = photo.crop((x0, 0, x0 + 6, photo.height)).resize((1, photo.height), Image.BOX)
    column = column.filter(ImageFilter.GaussianBlur(6))
    return column.resize((width, photo.height), Image.NEAREST)


def hero_card(hero_name, out_name):
    hero = Image.open(PUBLIC / "images" / "hero" / hero_name).convert("RGB")
    # Scale to the card's width and keep the lower-middle band, where the garments sit.
    scale = W / hero.width
    hero = hero.resize((W, round(hero.height * scale)), Image.LANCZOS)
    top = min(max(0, round((hero.height - H) * 0.6)), hero.height - H)
    card = hero.crop((0, top, W, top + H))
    # The photos leave their left side plain cream for text: put the logo there.
    logo = Image.open(PUBLIC / "Logo" / "Hero_Logo.png").convert("RGBA")
    lw = 440
    logo = logo.resize((lw, round(logo.height * lw / logo.width)), Image.LANCZOS)
    card.paste(logo, (60, (H - logo.height) // 2), logo)
    return save(card, OUT / out_name)


def product_card(src):
    photo = Image.open(src).convert("RGB")
    side = H
    photo = photo.resize((round(photo.width * side / photo.height), side), Image.LANCZOS)
    left = (W - photo.width) // 2
    right = W - left - photo.width
    card = Image.new("RGB", (W, H))
    card.paste(edge_fill(photo, 0, left), (0, 0))
    card.paste(edge_fill(photo, photo.width - 6, right), (left + photo.width, 0))
    card.paste(photo, (left, 0))
    return save(card, OUT / "products" / f"{src.stem}.jpg")


def main():
    sizes = [hero_card("hero-everyday.webp", "default.jpg"), hero_card("hero-school.webp", "school-uniforms.jpg")]
    products = sorted((PUBLIC / "images" / "products").glob("*.webp"))
    sizes += [product_card(p) for p in products]
    print(f"Wrote {len(sizes)} images to {OUT.relative_to(FRONTEND)}: "
          f"{sum(sizes) // 1024} KB in all, largest {max(sizes) // 1024} KB.")


if __name__ == "__main__":
    main()
