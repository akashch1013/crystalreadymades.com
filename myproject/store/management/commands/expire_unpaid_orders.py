from datetime import timedelta

from django.core.management.base import BaseCommand, CommandError
from django.utils import timezone

from store.models import Order


class Command(BaseCommand):
    help = (
        "Cancel online orders that were never paid: payment_method='online', "
        "payment_status='pending', status='pending', created more than --minutes ago. "
        "Run it periodically (e.g. every 10 minutes from cron)."
    )

    def add_arguments(self, parser):
        parser.add_argument(
            '--minutes', type=int, default=30,
            help='Cancel unpaid online orders older than this many minutes (default 30).',
        )
        parser.add_argument(
            '--dry-run', action='store_true',
            help='Only report how many orders would be cancelled.',
        )

    def handle(self, *args, minutes, dry_run, **options):
        if minutes < 1:
            raise CommandError('--minutes must be at least 1')

        now = timezone.now()
        stale = Order.objects.filter(
            payment_method='online',
            payment_status='pending',
            status='pending',
            created_at__lt=now - timedelta(minutes=minutes),
        )

        # No stock to give back: online orders only take stock in
        # PaymentVerifyView, once the payment is verified. If a payment for
        # one of these orders is verified later anyway, PaymentVerifyView
        # records it as paid and puts the order 'on_hold' for an admin.
        if dry_run:
            self.stdout.write(f"{stale.count()} unpaid online order(s) would be cancelled.")
            return

        count = stale.update(status='cancelled', updated_at=now)
        self.stdout.write(self.style.SUCCESS(
            f"Cancelled {count} unpaid online order(s) older than {minutes} minute(s)."
        ))
