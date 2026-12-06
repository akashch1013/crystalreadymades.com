"""
Run on every start by the Render start command (`python seed_db.py || true`).

Loads the store catalog (catalog_data.py) only when the database has no products yet,
e.g. a brand-new Postgres database. It never creates users or demo accounts and never
overwrites products an admin has edited. To reload the catalog on purpose, run
`python seed_catalog.py`.
"""
import os

import django

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "myproject.settings")
django.setup()

from store.models import Product  # noqa: E402

if __name__ == "__main__":
    if Product.objects.exists():
        print(f"Catalog present ({Product.objects.count()} products); nothing to seed.")
    else:
        import seed_catalog

        seed_catalog.run()
