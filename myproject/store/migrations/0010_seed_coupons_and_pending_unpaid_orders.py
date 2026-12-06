from django.db import migrations

# The codes the storefront used to hard-code in CartContext.tsx.
SEED_COUPONS = [
    ('CRYSTAL10', 10),
    ('CRYSTAL20', 20),
    ('WELCOME15', 15),
]


def seed_coupons(apps, schema_editor):
    Coupon = apps.get_model('store', 'Coupon')
    for code, percent_off in SEED_COUPONS:
        Coupon.objects.get_or_create(
            code=code,
            defaults={'percent_off': percent_off, 'active': True},
        )


def unseed_coupons(apps, schema_editor):
    Coupon = apps.get_model('store', 'Coupon')
    Coupon.objects.filter(code__in=[code for code, _ in SEED_COUPONS]).delete()


def mark_unpaid_online_orders_pending(apps, schema_editor):
    """Existing online orders that were never paid were saved as 'processing'
    (the old default) and look like orders to ship. Move them to 'pending'.
    They are not cancelled here; expire_unpaid_orders does that."""
    Order = apps.get_model('store', 'Order')
    Order.objects.filter(
        payment_method='online', payment_status='pending', status='processing',
    ).update(status='pending')


class Migration(migrations.Migration):

    dependencies = [
        ("store", "0009_order_payment_binding_coupon"),
    ]

    operations = [
        migrations.RunPython(seed_coupons, unseed_coupons),
        # Not reversible in a meaningful way (we can't tell which orders we
        # moved), so the reverse is a no-op.
        migrations.RunPython(mark_unpaid_online_orders_pending, migrations.RunPython.noop),
    ]
