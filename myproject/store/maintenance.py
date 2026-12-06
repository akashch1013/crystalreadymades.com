"""Housekeeping that runs on normal requests, so it needs no cron job."""
from datetime import timedelta

from django.utils import timezone

from .models import Order

UNPAID_ORDER_TTL_MINUTES = 30


def stale_unpaid_orders(minutes=UNPAID_ORDER_TTL_MINUTES):
    """Online orders that were created but never paid within `minutes`."""
    return Order.objects.filter(
        payment_method='online',
        payment_status='pending',
        status='pending',
        created_at__lt=timezone.now() - timedelta(minutes=minutes),
    )


def expire_unpaid_orders(minutes=UNPAID_ORDER_TTL_MINUTES):
    """Cancel stale unpaid online orders and return how many were cancelled.

    No stock is given back: online orders only take stock once their payment
    is verified (PaymentVerifyView). A payment verified after expiry is still
    recorded and the order goes 'on_hold' for an admin.
    """
    return stale_unpaid_orders(minutes).update(status='cancelled', updated_at=timezone.now())
