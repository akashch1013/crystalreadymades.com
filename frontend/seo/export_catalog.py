"""
Write frontend/seo/catalog.json: a snapshot of the store catalog for the SEO prerender step.

The build (scripts/prerender-seo.mjs) reads the live API first; this snapshot is only the
fallback for when the API is asleep or down, so the build never fails. Re-run it after
changing myproject/catalog_data.py:

    python3 frontend/seo/export_catalog.py

Needs only the Python standard library (it imports catalog_data.py, not Django).
The output uses the API's camelCase field names so both sources look the same.
"""
import json
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
REPO = HERE.parent.parent
sys.dont_write_bytecode = True  # leave no __pycache__ behind in myproject/
sys.path.insert(0, str(REPO / "myproject"))

import catalog_data as C  # noqa: E402


def product(p, categories, brand, schools):
    school = schools.get(p.get("school"))
    return {
        "slug": p["slug"],
        "name": p["name"],
        "description": p["description"],
        "price": p["price"],
        "salePrice": p.get("sale_price"),
        "images": [p["image"]],
        "category": categories[p["category"]]["name"],
        "categorySlug": p["category"],
        "brand": brand,
        "inStock": p["quantity"] > 0,
        "quantity": p["quantity"],
        "specifications": p["specifications"],
        "reviews": [],
        "school": {"slug": school["slug"], "name": school["name"]} if school else None,
    }


def main():
    categories = {}
    for c in C.PARENTS:
        categories[c["slug"]] = {"slug": c["slug"], "name": c["name"], "description": c["description"],
                                 "image": c["image"], "parentSlug": None}
    for c in C.CHILDREN:
        categories[c["slug"]] = {"slug": c["slug"], "name": c["name"], "description": c["description"],
                                 "image": f"/images/categories/{c['slug']}.webp", "parentSlug": c["parent"]}

    schools = {s["slug"]: s for s in C.SCHOOLS}
    brand = C.BRAND["name"]
    data = {
        "source": "myproject/catalog_data.py",
        "categories": list(categories.values()),
        "schools": [
            {"slug": s["slug"], "name": s["name"], "area": s["area"], "board": s["board"],
             "logo": s["logo"], "description": None}
            for s in sorted(C.SCHOOLS, key=lambda s: s["display_order"])
        ],
        "products": [product(p, categories, brand, schools) for p in C.PRODUCTS + C.SCHOOL_PRODUCTS],
    }
    out = HERE / "catalog.json"
    out.write_text(json.dumps(data, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print(f"Wrote {out.relative_to(REPO)}: {len(data['products'])} products, "
          f"{len(data['schools'])} schools, {len(data['categories'])} categories.")


if __name__ == "__main__":
    main()
