from django.core.management.base import BaseCommand, CommandError

from store.maintenance import UNPAID_ORDER_TTL_MINUTES, expire_unpaid_orders, stale_unpaid_orders


class Command(BaseCommand):
    help = (
        "Cancel online orders that were never paid (payment_method='online', "
        "payment_status='pending', status='pending') older than --minutes. "
        "The order list endpoints also do this on every request, so cron is optional."
    )

    def add_arguments(self, parser):
        parser.add_argument('--minutes', type=int, default=UNPAID_ORDER_TTL_MINUTES,
                            help=f'Age in minutes (default {UNPAID_ORDER_TTL_MINUTES}).')
        parser.add_argument('--dry-run', action='store_true',
                            help='Only report how many orders would be cancelled.')

    def handle(self, *args, minutes, dry_run, **options):
        if minutes < 1:
            raise CommandError('--minutes must be at least 1')
        if dry_run:
            self.stdout.write(f"{stale_unpaid_orders(minutes).count()} unpaid online order(s) would be cancelled.")
            return
        count = expire_unpaid_orders(minutes)
        self.stdout.write(self.style.SUCCESS(
            f"Cancelled {count} unpaid online order(s) older than {minutes} minute(s)."
        ))
