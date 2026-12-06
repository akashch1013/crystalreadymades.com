"""
Run on every start by the Render start command (`python seed_db.py || true`).

Loads the store catalog (catalog_data.py) only when the database has no products yet,
e.g. a brand-new Postgres database. A catalog without any schools gets the schools and their
uniform items added once (seed_catalog.run_schools). It never creates users or demo accounts and never
overwrites products an admin has edited. To reload the catalog on purpose, run
`python seed_catalog.py`.

Admin account: if ADMIN_PHONE and ADMIN_PASSWORD are set in the environment (e.g. in
Render's dashboard), that account is created or updated as the store admin on every start.
This is how you get an admin on hosts without a shell. The password lives only in the
host's settings, never in the repository.
"""
import os

import django

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "myproject.settings")
django.setup()

from store.models import Product, School, User  # noqa: E402


def ensure_admin():
    phone = os.environ.get("ADMIN_PHONE", "").strip()
    password = os.environ.get("ADMIN_PASSWORD", "")
    if not phone or not password:
        return
    if len(password) < 10:
        print("ADMIN_PASSWORD must be at least 10 characters; admin account not changed.")
        return
    user = User.objects.filter(phone=phone).first() or User(phone=phone, username=phone)
    user.name = os.environ.get("ADMIN_NAME", "").strip() or user.name or "Store Admin"
    email = os.environ.get("ADMIN_EMAIL", "").strip()
    if email:
        user.email = email
    user.role = "admin"
    user.is_staff = True
    user.is_superuser = True
    user.is_active = True
    user.is_email_verified = True
    user.set_password(password)
    user.save()
    print(f"Admin account ready for phone {phone[:2]}******{phone[-2:]}.")


if __name__ == "__main__":
    ensure_admin()
    if Product.objects.exists():
        print(f"Catalog present ({Product.objects.count()} products); nothing to seed.")
        if not School.objects.exists():
            # Catalogs loaded before schools existed: add the schools and their uniform items once.
            import seed_catalog

            seed_catalog.run_schools()
    else:
        import seed_catalog

        seed_catalog.run()
