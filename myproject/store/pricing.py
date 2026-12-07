"""Server-side order pricing, shared by the quote endpoint and order creation.

The formula deliberately matches what the store charged before coupons moved
to the server (the owner has not decided on tax changes yet):

    subtotal = sum(unit_price * qty)     unit_price = sale_price or price
    tax      = subtotal * 0.08           rounded to 0.01
    shipping = 9.99                      flat
    discount = subtotal * percent / 100  rounded to 0.01 (0 without a coupon)
    total    = subtotal + tax + shipping - discount

Rounding uses ROUND_HALF_EVEN, which is what Decimal.quantize() did in the
old inline code, so totals for coupon-less orders are unchanged.
"""
import re
from dataclasses import dataclass, field
from decimal import ROUND_HALF_EVEN, Decimal

from django.utils import timezone

from .models import Coupon, Product

TAX_RATE = Decimal('0.08')
SHIPPING_COST = Decimal('9.99')
CENT = Decimal('0.01')
MAX_LINE_QUANTITY = 1000

_DIGITS = re.compile(r'^\d+$')
_LIST_SEPARATORS = re.compile(r'[,|]')
SIZE_MAX_LENGTH = 20  # OrderItem.size max_length


class PricingError(Exception):
    """Invalid cart or coupon. The message is safe to show to the customer."""


def _money(value):
    return value.quantize(CENT, rounding=ROUND_HALF_EVEN)


def _parse_positive_int(value, what):
    # bool is a subclass of int; reject it explicitly.
    if isinstance(value, bool):
        raise PricingError(f"{what} must be a whole number")
    if isinstance(value, int):
        number = value
    elif isinstance(value, str) and _DIGITS.match(value.strip()):
        number = int(value.strip())
    else:
        raise PricingError(f"{what} must be a whole number")
    if number < 1:
        raise PricingError(f"{what} must be at least 1")
    return number


def product_sizes(product):
    """The sizes a product comes in, from its "Sizes" specification.

    Mirrors the product page: the key is matched case-insensitively, a list or
    object value is joined, and the text is split on commas or pipes. So
    {"Sizes": "2-3Y, 3-4Y"} gives ["2-3Y", "3-4Y"]. Empty when the product
    has no sizes.
    """
    specs = product.specifications
    if not isinstance(specs, dict):
        return []
    value = next((v for k, v in specs.items() if str(k).strip().lower() == 'sizes'), None)
    if value is None:
        return []
    if isinstance(value, dict):
        value = list(value.values())
    if isinstance(value, list):
        value = ', '.join(str(v) for v in value if v is not None)
    return [part.strip() for part in _LIST_SEPARATORS.split(str(value)) if part.strip()]


def _parse_size(value):
    """The size the client sent for a line: None when absent or blank."""
    if value is None:
        return None
    if isinstance(value, bool) or not isinstance(value, (str, int)):
        raise PricingError("Size must be text")
    size = str(value).strip()
    if len(size) > SIZE_MAX_LENGTH:
        raise PricingError(f"Size '{size[:SIZE_MAX_LENGTH]}...' is not valid")
    return size or None


def _resolve_size(product, size):
    """Check the line's size against the product's sizes.

    Returns the size as the product spells it, or None for a product that
    does not come in sizes (a size sent for such a product is ignored).
    """
    sizes = product_sizes(product)
    if not sizes:
        return None
    if size is None:
        raise PricingError(f"Please choose a size for '{product.name}'")
    for option in sizes:
        if option.lower() == size.lower():
            return option[:SIZE_MAX_LENGTH]
    raise PricingError(
        f"Size '{size}' is not available for '{product.name}'. "
        f"Choose one of: {', '.join(sizes)}"
    )


def parse_items(items_input):
    """Validate the client's items list and merge lines by product and size.

    Accepts ``product_id`` or ``productId`` and an optional ``size`` per
    line. Returns an ordered list of (product_id, size, total_quantity);
    size is None when the line has none. The same product in two sizes is
    two lines.
    """
    if not isinstance(items_input, list) or not items_input:
        raise PricingError("Order items are required")

    merged = {}
    for item in items_input:
        if not isinstance(item, dict):
            raise PricingError("Each order item must be an object")
        raw_id = item.get('product_id', item.get('productId'))
        if raw_id is None:
            raise PricingError("Each order item needs a product_id")
        product_id = _parse_positive_int(raw_id, "product_id")
        quantity = _parse_positive_int(item.get('quantity', 1), "Quantity")
        size = _parse_size(item.get('size'))
        # Sizes are matched case-insensitively, so "m" and "M" are one line.
        key = (product_id, size.lower() if size else None)
        if key in merged:
            merged[key][2] += quantity
        else:
            merged[key] = [product_id, size, quantity]
        if merged[key][2] > MAX_LINE_QUANTITY:
            raise PricingError(f"Quantity must be at most {MAX_LINE_QUANTITY}")
    return [tuple(line) for line in merged.values()]


def normalize_coupon_code(code):
    if code is None:
        return ''
    return str(code).strip().upper()


def resolve_coupon(code, subtotal):
    """Return the active Coupon for ``code`` (or None if no code was given).

    Raises PricingError if the code is unknown, inactive, expired, or the
    subtotal is below the coupon's minimum.
    """
    code = normalize_coupon_code(code)
    if not code:
        return None
    coupon = Coupon.objects.filter(code=code).first()
    if coupon is None:
        raise PricingError(f"Coupon code '{code}' is not valid")
    if not coupon.active:
        raise PricingError(f"Coupon code '{code}' is no longer active")
    if coupon.is_expired(timezone.now()):
        raise PricingError(f"Coupon code '{code}' has expired")
    if subtotal < coupon.min_subtotal:
        raise PricingError(
            f"Coupon code '{code}' needs a subtotal of at least {coupon.min_subtotal}"
        )
    return coupon


@dataclass
class Quote:
    lines: list = field(default_factory=list)  # [(product, quantity, unit_price, size)]
    subtotal: Decimal = Decimal('0')
    tax: Decimal = Decimal('0')
    shipping: Decimal = SHIPPING_COST
    discount: Decimal = Decimal('0.00')
    total: Decimal = Decimal('0')
    coupon: Coupon = None

    @property
    def coupon_code(self):
        return self.coupon.code if self.coupon else None

    @property
    def percent_off(self):
        return self.coupon.percent_off if self.coupon else 0

    def as_dict(self):
        return {
            'subtotal': str(self.subtotal),
            'tax': str(self.tax),
            'shipping': str(self.shipping),
            'discount': str(self.discount),
            'total': str(self.total),
            'coupon_code': self.coupon_code,
            'percent_off': self.percent_off,
            'items': [
                {
                    'product_id': product.id,
                    'name': product.name,
                    'size': size,
                    'unit_price': str(unit_price),
                    'quantity': quantity,
                    'line_total': str(unit_price * quantity),
                }
                for product, quantity, unit_price, size in self.lines
            ],
        }


def price_order(items_input, coupon_code=None, lock=False):
    """Price a cart from server-side product prices and check stock.

    With ``lock=True`` the product rows are locked with SELECT ... FOR UPDATE;
    the caller must then be inside transaction.atomic().
    """
    merged = parse_items(items_input)

    qs = Product.objects.all()
    if lock:
        # Lock in a stable order to avoid deadlocks between concurrent orders.
        qs = qs.select_for_update().order_by('id')
    products = {p.id: p for p in qs.filter(id__in=[pid for pid, _, _ in merged])}

    # Stock is kept per product, not per size, so every size of a product
    # counts against the same stock.
    per_product = {}
    for product_id, _, quantity in merged:
        per_product[product_id] = per_product.get(product_id, 0) + quantity

    # (product_id, size as the product spells it) -> quantity. Merged again
    # after resolving, since a size sent for a product without sizes is dropped.
    resolved = {}
    for product_id, size, quantity in merged:
        product = products.get(product_id)
        if product is None:
            raise PricingError(f"Product {product_id} not found")
        size = _resolve_size(product, size)
        if per_product[product_id] > product.quantity:
            raise PricingError(
                f"Insufficient stock for '{product.name}' (available: {product.quantity})"
            )
        resolved[(product_id, size)] = resolved.get((product_id, size), 0) + quantity

    quote = Quote()
    subtotal = Decimal('0')
    for (product_id, size), quantity in resolved.items():
        product = products[product_id]
        unit_price = Decimal(str(product.sale_price if product.sale_price else product.price))
        subtotal += unit_price * quantity
        quote.lines.append((product, quantity, unit_price, size))

    quote.subtotal = _money(subtotal)
    quote.coupon = resolve_coupon(coupon_code, quote.subtotal)
    quote.tax = _money(quote.subtotal * TAX_RATE)
    quote.shipping = SHIPPING_COST
    if quote.coupon:
        quote.discount = _money(quote.subtotal * Decimal(quote.coupon.percent_off) / Decimal(100))
    quote.total = quote.subtotal + quote.tax + quote.shipping - quote.discount
    return quote
