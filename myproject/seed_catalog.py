"""
Load the store catalog (catalog_data.py) into the database.

    cd myproject
    python manage.py migrate
    python seed_catalog.py

Safe to run again: rows are matched by slug (or id for hero slides) and updated in place.
Creates no users, orders or reviews. Create the admin account yourself with
`python manage.py createsuperuser`.
"""
import os

import django

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "myproject.settings")
django.setup()

from django.db import transaction  # noqa: E402

import catalog_data as C  # noqa: E402
from store.models import Brand, Category, HeroSlide, Product, School  # noqa: E402


@transaction.atomic
def run():
    brand, _ = Brand.objects.update_or_create(
        slug=C.BRAND["slug"],
        defaults={"name": C.BRAND["name"], "description": C.BRAND["description"], "logo": "/Logo/Hero_Logo.png"},
    )

    parents = {}
    for p in C.PARENTS:
        parents[p["slug"]], _ = Category.objects.update_or_create(
            slug=p["slug"],
            defaults={"name": p["name"], "description": p["description"], "image": p["image"],
                      "mobile_image": p["mobile_image"], "parent": None},
        )

    children = {}
    for c in C.CHILDREN:
        img = f"/images/categories/{c['slug']}.webp"
        children[c["slug"]], _ = Category.objects.update_or_create(
            slug=c["slug"],
            defaults={"name": c["name"], "description": c["description"], "image": img,
                      "mobile_image": img, "parent": parents[c["parent"]]},
        )

    for p in C.PRODUCTS:
        Product.objects.update_or_create(
            slug=p["slug"],
            defaults={
                "category": children[p["category"]], "brand": brand, "name": p["name"],
                "description": p["description"], "price": p["price"], "sale_price": p["sale_price"],
                "images": [p["image"]], "tags": p["tags"], "specifications": p["specifications"],
                "quantity": p["quantity"], "in_stock": p["quantity"] > 0,
            },
        )

    run_schools(brand=brand, children=children)

    for s in C.HERO_SLIDES:
        HeroSlide.objects.update_or_create(
            id=s["id"],
            defaults={k: s[k] for k in ("title", "subtitle", "description", "buttonText", "buttonLink",
                                        "image", "mobile_image")},
        )

    print(f"Catalog loaded: {Category.objects.count()} categories, {Product.objects.count()} products, "
          f"{HeroSlide.objects.count()} hero slides.")


@transaction.atomic
def run_schools(brand=None, children=None):
    """Schools and their uniform items (catalog_data.SCHOOLS / SCHOOL_PRODUCTS). Matched by slug."""
    brand = brand or Brand.objects.get(slug=C.BRAND["slug"])
    if children is None:
        children = {c.slug: c for c in Category.objects.filter(slug__in={p["category"] for p in C.SCHOOL_PRODUCTS})}

    schools = {}
    for s in C.SCHOOLS:
        schools[s["slug"]], _ = School.objects.update_or_create(
            slug=s["slug"],
            defaults={k: s[k] for k in ("name", "area", "board", "logo", "primary_color", "display_order")},
        )

    for p in C.SCHOOL_PRODUCTS:
        Product.objects.update_or_create(
            slug=p["slug"],
            defaults={
                "category": children[p["category"]], "brand": brand, "school": schools[p["school"]],
                "name": p["name"], "description": p["description"], "price": p["price"],
                "sale_price": p["sale_price"], "images": [p["image"]], "tags": p["tags"],
                "specifications": p["specifications"], "quantity": p["quantity"], "in_stock": p["quantity"] > 0,
            },
        )
    print(f"Schools loaded: {School.objects.count()} schools, "
          f"{Product.objects.filter(school__isnull=False).count()} school uniform items.")


if __name__ == "__main__":
    run()
