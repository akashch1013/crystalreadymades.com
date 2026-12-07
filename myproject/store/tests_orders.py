"""Tests for order creation, pricing/coupons, Razorpay payment binding and
order expiry (problem report items C1-C4)."""
import hashlib
import hmac
import io
import json
from datetime import timedelta
from decimal import Decimal
from unittest import mock

from django.conf import settings
from django.core.management import call_command
from django.test import TestCase
from django.utils import timezone
from rest_framework.test import APIClient

from .models import Address, Brand, Category, Coupon, Order, Product, User
from .views import create_access_token


def sign(razorpay_order_id, payment_id):
    return hmac.new(
        settings.RAZORPAY_KEY_SECRET.encode(),
        f"{razorpay_order_id}|{payment_id}".encode(),
        hashlib.sha256,
    ).hexdigest()


def razorpay_response(rzp_id, amount):
    """A fake urlopen() result for POST /v1/orders."""
    resp = mock.MagicMock()
    resp.read.return_value = json.dumps({'id': rzp_id, 'amount': amount, 'currency': 'INR'}).encode()
    resp.__enter__.return_value = resp
    return resp


class OrderTestBase(TestCase):
    @classmethod
    def setUpTestData(cls):
        cls.user = User.objects.create_user(
            username='9000000001', phone='9000000001', name='Asha K', email='asha@example.com',
            password='pw-123456', is_email_verified=True,
        )
        cls.other = User.objects.create_user(
            username='9000000002', phone='9000000002', name='Ravi P', email='ravi@example.com',
            password='pw-123456', is_email_verified=True,
        )
        cls.admin = User.objects.create_user(
            username='9000000003', phone='9000000003', name='Admin', email='admin@example.com',
            password='pw-123456', is_email_verified=True, role='admin',
        )
        cat = Category.objects.create(name='Shirts', slug='shirts')
        brand = Brand.objects.create(name='Crystal', slug='crystal')
        cls.shirt = Product.objects.create(
            category=cat, brand=brand, name='Shirt', slug='shirt',
            price=Decimal('100.00'), quantity=5,
        )
        cls.jeans = Product.objects.create(
            category=cat, brand=brand, name='Jeans', slug='jeans',
            price=Decimal('500.00'), sale_price=Decimal('450.00'), quantity=10,
        )
        cls.address = Address.objects.create(
            user=cls.user, name='Asha', line1='1 Road', city='Pune', state='MH',
            postal_code='411001', country='India',
        )

    def setUp(self):
        self.client = self.client_for(self.user)

    def client_for(self, user):
        client = APIClient()
        client.credentials(HTTP_AUTHORIZATION=f'Bearer {create_access_token(user.id)}')
        return client

    def create_order(self, items, payment_method='online', client=None, **extra):
        body = {'address_id': self.address.id, 'payment_method': payment_method, 'items': items}
        body.update(extra)
        return (client or self.client).post('/api/orders', body, format='json')

    def start_payment(self, order_id, rzp_id, client=None):
        order = Order.objects.get(id=order_id)
        amount = int(order.total * 100)
        with mock.patch('store.views.urllib.request.urlopen',
                        return_value=razorpay_response(rzp_id, amount)) as urlopen:
            resp = (client or self.client).post('/api/payment/create-order', {'order_id': order_id}, format='json')
        return resp, urlopen

    def verify(self, order_id, rzp_id, payment_id, signature=None, client=None):
        return (client or self.client).post('/api/payment/verify-payment', {
            'order_id': order_id,
            'razorpay_order_id': rzp_id,
            'razorpay_payment_id': payment_id,
            'razorpay_signature': signature or sign(rzp_id, payment_id),
        }, format='json')


class OrderCreateTests(OrderTestBase):
    def test_online_order_starts_pending_and_takes_no_stock(self):
        resp = self.create_order([{'productId': self.shirt.id, 'quantity': 2}])
        self.assertEqual(resp.status_code, 201, resp.content)
        body = resp.json()
        self.assertEqual(body['status'], 'pending')
        self.assertEqual(body['paymentStatus'], 'pending')
        # Server-computed totals: 200 + 16.00 tax + 9.99 shipping
        self.assertEqual(body['subtotal'], '200.00')
        self.assertEqual(body['tax'], '16.00')
        self.assertEqual(body['shippingCost'], '9.99')
        self.assertEqual(body['discount'], '0.00')
        self.assertEqual(body['total'], '225.99')
        self.assertIsNone(body['couponCode'])
        self.shirt.refresh_from_db()
        self.assertEqual(self.shirt.quantity, 5)

    def test_cod_order_starts_processing_and_takes_stock(self):
        resp = self.create_order([{'product_id': self.shirt.id, 'quantity': 2}], payment_method='cod')
        self.assertEqual(resp.status_code, 201, resp.content)
        self.assertEqual(resp.json()['status'], 'processing')
        self.assertEqual(resp.json()['paymentStatus'], 'pending')
        self.shirt.refresh_from_db()
        self.assertEqual(self.shirt.quantity, 3)

    def test_client_supplied_totals_are_ignored(self):
        resp = self.create_order([{'productId': self.shirt.id, 'quantity': 1}],
                                 total='1.00', discount='99', payment_status='paid')
        self.assertEqual(resp.status_code, 201)
        self.assertEqual(resp.json()['total'], '117.99')
        self.assertEqual(resp.json()['paymentStatus'], 'pending')

    def test_duplicate_lines_are_merged_for_stock_check(self):
        # C2: 3 + 3 of a product with 5 in stock must be rejected.
        resp = self.create_order([
            {'productId': self.shirt.id, 'quantity': 3},
            {'productId': self.shirt.id, 'quantity': 3},
        ], payment_method='cod')
        self.assertEqual(resp.status_code, 400)
        self.assertIn('Insufficient stock', resp.json()['detail'])
        self.shirt.refresh_from_db()
        self.assertEqual(self.shirt.quantity, 5)
        self.assertFalse(Order.objects.exists())

    def test_duplicate_lines_within_stock_become_one_item(self):
        resp = self.create_order([
            {'productId': self.shirt.id, 'quantity': 2},
            {'product_id': self.shirt.id, 'quantity': 3},
        ], payment_method='cod')
        self.assertEqual(resp.status_code, 201, resp.content)
        items = resp.json()['items']
        self.assertEqual(len(items), 1)
        self.assertEqual(items[0]['quantity'], 5)
        self.shirt.refresh_from_db()
        self.assertEqual(self.shirt.quantity, 0)
        self.assertFalse(self.shirt.in_stock)

    def test_bad_quantities_are_400(self):
        for qty in ['abc', 0, -1, 1.5, True, None, [], '2.0']:
            with self.subTest(qty=qty):
                resp = self.create_order([{'productId': self.shirt.id, 'quantity': qty}])
                self.assertEqual(resp.status_code, 400, resp.content)
        self.assertFalse(Order.objects.exists())

    def test_bad_items_are_400(self):
        for items in [[], 'x', [1], [{'quantity': 1}], [{'productId': 'abc'}], [{'productId': 99999}]]:
            with self.subTest(items=items):
                self.assertEqual(self.create_order(items).status_code, 400)

    def test_unknown_payment_method_is_400(self):
        resp = self.create_order([{'productId': self.shirt.id, 'quantity': 1}], payment_method='free')
        self.assertEqual(resp.status_code, 400)
        self.assertFalse(Order.objects.exists())

    def test_bad_address_id_is_400(self):
        resp = self.client.post('/api/orders', {
            'address_id': 'abc', 'payment_method': 'cod',
            'items': [{'productId': self.shirt.id, 'quantity': 1}],
        }, format='json')
        self.assertEqual(resp.status_code, 400)

    def test_cannot_use_someone_elses_address(self):
        resp = self.create_order([{'productId': self.shirt.id, 'quantity': 1}],
                                 client=self.client_for(self.other))
        self.assertEqual(resp.status_code, 404)


class OrderSizeTests(OrderTestBase):
    """A line is product + size; sizes come from the "Sizes" specification."""

    @classmethod
    def setUpTestData(cls):
        super().setUpTestData()
        cls.shirt.specifications = {'Fabric': 'Cotton', 'Sizes': '2-3Y, 3-4Y, 5-6Y'}
        cls.shirt.save(update_fields=['specifications'])

    def test_size_is_saved_on_the_order_item_and_returned(self):
        resp = self.create_order([{'product_id': self.shirt.id, 'quantity': 2, 'size': '3-4Y'}],
                                 payment_method='cod')
        self.assertEqual(resp.status_code, 201, resp.content)
        items = resp.json()['items']
        self.assertEqual([(i['size'], i['quantity']) for i in items], [('3-4Y', 2)])
        self.assertEqual(Order.objects.get().items.get().size, '3-4Y')
        listed = self.client.get('/api/orders').json()
        self.assertEqual(listed[0]['items'][0]['size'], '3-4Y')

    def test_size_is_matched_case_insensitively_and_stored_as_listed(self):
        Product.objects.filter(id=self.jeans.id).update(specifications={'sizes': ['S', 'M', 'L']})
        resp = self.create_order([{'product_id': self.jeans.id, 'quantity': 1, 'size': ' m '}])
        self.assertEqual(resp.status_code, 201, resp.content)
        self.assertEqual(resp.json()['items'][0]['size'], 'M')

    def test_two_sizes_are_two_lines_and_share_the_stock(self):
        resp = self.create_order([
            {'product_id': self.shirt.id, 'quantity': 1, 'size': '2-3Y'},
            {'product_id': self.shirt.id, 'quantity': 2, 'size': '5-6Y'},
            {'product_id': self.shirt.id, 'quantity': 1, 'size': '2-3Y'},
        ], payment_method='cod')
        self.assertEqual(resp.status_code, 201, resp.content)
        lines = sorted((i['size'], i['quantity']) for i in resp.json()['items'])
        self.assertEqual(lines, [('2-3Y', 2), ('5-6Y', 2)])
        self.shirt.refresh_from_db()
        self.assertEqual(self.shirt.quantity, 1)

    def test_stock_is_checked_across_sizes(self):
        resp = self.create_order([
            {'product_id': self.shirt.id, 'quantity': 3, 'size': '2-3Y'},
            {'product_id': self.shirt.id, 'quantity': 3, 'size': '3-4Y'},
        ], payment_method='cod')
        self.assertEqual(resp.status_code, 400)
        self.assertIn('Insufficient stock', resp.json()['detail'])
        self.assertFalse(Order.objects.exists())

    def test_unknown_size_is_400(self):
        resp = self.create_order([{'product_id': self.shirt.id, 'quantity': 1, 'size': 'XXL'}])
        self.assertEqual(resp.status_code, 400)
        self.assertIn("Size 'XXL' is not available for 'Shirt'", resp.json()['detail'])
        self.assertFalse(Order.objects.exists())

    def test_bad_size_values_are_400(self):
        for size in [['M'], {'v': 'M'}, True, 'x' * 21]:
            with self.subTest(size=size):
                resp = self.create_order([{'product_id': self.shirt.id, 'quantity': 1, 'size': size}])
                self.assertEqual(resp.status_code, 400, resp.content)
        self.assertFalse(Order.objects.exists())

    def test_missing_size_is_400_when_the_product_has_sizes(self):
        for item in [{'product_id': self.shirt.id, 'quantity': 1},
                     {'product_id': self.shirt.id, 'quantity': 1, 'size': ''},
                     {'product_id': self.shirt.id, 'quantity': 1, 'size': None}]:
            with self.subTest(item=item):
                resp = self.create_order([item])
                self.assertEqual(resp.status_code, 400)
                self.assertEqual(resp.json()['detail'], "Please choose a size for 'Shirt'")
        self.assertFalse(Order.objects.exists())

    def test_product_without_sizes_needs_no_size_and_ignores_one(self):
        resp = self.create_order([
            {'product_id': self.jeans.id, 'quantity': 1},
            {'product_id': self.jeans.id, 'quantity': 1, 'size': 'M'},
        ])
        self.assertEqual(resp.status_code, 201, resp.content)
        items = resp.json()['items']
        self.assertEqual([(i['size'], i['quantity']) for i in items], [(None, 2)])

    def test_quote_validates_sizes_like_order_creation(self):
        quote = lambda items: APIClient().post('/api/orders/quote', {'items': items}, format='json')
        ok = quote([{'product_id': self.shirt.id, 'quantity': 1, 'size': '2-3Y'}])
        self.assertEqual(ok.status_code, 200, ok.content)
        self.assertEqual(ok.json()['items'][0]['size'], '2-3Y')
        self.assertEqual(quote([{'product_id': self.shirt.id, 'quantity': 1, 'size': 'XL'}]).status_code, 400)
        self.assertEqual(quote([{'product_id': self.shirt.id, 'quantity': 1}]).status_code, 400)


class CouponQuoteTests(OrderTestBase):
    def quote(self, items, coupon=None, key='coupon_code'):
        body = {'items': items}
        if coupon is not None:
            body[key] = coupon
        return APIClient().post('/api/orders/quote', body, format='json')

    def test_seeded_coupons_exist(self):
        codes = dict(Coupon.objects.values_list('code', 'percent_off'))
        self.assertEqual(codes, {'CRYSTAL10': 10, 'CRYSTAL20': 20, 'WELCOME15': 15})

    def test_quote_without_coupon(self):
        resp = self.quote([{'product_id': self.jeans.id, 'quantity': 1}])
        self.assertEqual(resp.status_code, 200, resp.content)
        body = resp.json()
        self.assertEqual(body['subtotal'], '450.00')  # sale price
        self.assertEqual(body['tax'], '36.00')
        self.assertEqual(body['shipping'], '9.99')
        self.assertEqual(body['discount'], '0.00')
        self.assertEqual(body['total'], '495.99')
        self.assertIsNone(body['couponCode'])
        self.assertEqual(body['percentOff'], 0)

    def test_quote_with_valid_coupon_is_case_insensitive(self):
        resp = self.quote([{'product_id': self.shirt.id, 'quantity': 3}], ' crystal10 ')
        self.assertEqual(resp.status_code, 200, resp.content)
        body = resp.json()
        self.assertEqual(body['subtotal'], '300.00')
        self.assertEqual(body['tax'], '24.00')
        self.assertEqual(body['discount'], '30.00')
        self.assertEqual(body['total'], '303.99')
        self.assertEqual(body['couponCode'], 'CRYSTAL10')
        self.assertEqual(body['percentOff'], 10)

    def test_quote_rounding(self):
        Product.objects.filter(id=self.shirt.id).update(price=Decimal('33.33'))
        resp = self.quote([{'product_id': self.shirt.id, 'quantity': 1}], 'WELCOME15')
        body = resp.json()
        self.assertEqual(body['tax'], '2.67')       # 2.6664
        self.assertEqual(body['discount'], '5.00')  # 4.9995
        self.assertEqual(body['total'], '40.99')    # 33.33 + 2.67 + 9.99 - 5.00

    def test_unknown_coupon_is_400(self):
        resp = self.quote([{'product_id': self.shirt.id, 'quantity': 1}], 'NOPE')
        self.assertEqual(resp.status_code, 400)
        self.assertIn('not valid', resp.json()['detail'])

    def test_inactive_coupon_is_400(self):
        Coupon.objects.filter(code='CRYSTAL20').update(active=False)
        resp = self.quote([{'product_id': self.shirt.id, 'quantity': 1}], 'CRYSTAL20')
        self.assertEqual(resp.status_code, 400)
        self.assertIn('no longer active', resp.json()['detail'])

    def test_expired_coupon_is_400(self):
        Coupon.objects.create(code='old5', percent_off=5, expires_at=timezone.now() - timedelta(days=1))
        resp = self.quote([{'product_id': self.shirt.id, 'quantity': 1}], 'OLD5')
        self.assertEqual(resp.status_code, 400)
        self.assertIn('expired', resp.json()['detail'])

    def test_min_subtotal(self):
        Coupon.objects.create(code='BIG', percent_off=5, min_subtotal=Decimal('250'))
        self.assertEqual(self.quote([{'product_id': self.shirt.id, 'quantity': 2}], 'BIG').status_code, 400)
        self.assertEqual(self.quote([{'product_id': self.shirt.id, 'quantity': 3}], 'BIG').status_code, 200)

    def test_quote_validates_items_like_order_creation(self):
        resp = self.quote([{'product_id': self.shirt.id, 'quantity': 3},
                           {'product_id': self.shirt.id, 'quantity': 3}])
        self.assertEqual(resp.status_code, 400)
        self.assertEqual(self.quote([{'product_id': self.shirt.id, 'quantity': 'x'}]).status_code, 400)

    def test_order_with_coupon_matches_quote(self):
        items = [{'product_id': self.shirt.id, 'quantity': 2}, {'product_id': self.jeans.id, 'quantity': 1}]
        quote = self.quote(items, 'crystal20').json()
        resp = self.create_order(items, couponCode='crystal20')
        self.assertEqual(resp.status_code, 201, resp.content)
        body = resp.json()
        self.assertEqual(body['couponCode'], 'CRYSTAL20')
        self.assertEqual(body['discount'], quote['discount'])
        self.assertEqual(body['discount'], '130.00')
        for key, order_key in [('subtotal', 'subtotal'), ('tax', 'tax'), ('shipping', 'shippingCost'), ('total', 'total')]:
            self.assertEqual(body[order_key], quote[key])
        order = Order.objects.get(id=body['id'])
        self.assertEqual(order.total, Decimal(quote['total']))
        self.assertEqual(order.coupon_code, 'CRYSTAL20')

    def test_order_accepts_snake_case_coupon(self):
        resp = self.create_order([{'productId': self.shirt.id, 'quantity': 1}], coupon_code='WELCOME15')
        self.assertEqual(resp.status_code, 201)
        self.assertEqual(resp.json()['discount'], '15.00')

    def test_order_with_invalid_coupon_is_400(self):
        resp = self.create_order([{'productId': self.shirt.id, 'quantity': 1}], coupon_code='FAKE50')
        self.assertEqual(resp.status_code, 400)
        self.assertFalse(Order.objects.exists())


class PaymentTests(OrderTestBase):
    def new_online_order(self, qty=1, client=None, product=None):
        product = product or self.shirt
        resp = self.create_order([{'productId': product.id, 'quantity': qty}], client=client)
        self.assertEqual(resp.status_code, 201, resp.content)
        return resp.json()['id']

    def test_create_payment_binds_razorpay_order_and_uses_server_total(self):
        order_id = self.new_online_order(qty=2)
        resp, urlopen = self.start_payment(order_id, 'order_RZP_A')
        self.assertEqual(resp.status_code, 201, resp.content)
        sent = json.loads(urlopen.call_args[0][0].data)
        self.assertEqual(sent['amount'], 22599)  # 225.99 from the server-side Order
        self.assertEqual(resp.json()['keyId'], 'rzp_test_dummy')  # public key for the payment window
        self.assertEqual(Order.objects.get(id=order_id).razorpay_order_id, 'order_RZP_A')

    def test_create_payment_rejects_other_users_order(self):
        order_id = self.new_online_order()
        resp, urlopen = self.start_payment(order_id, 'order_X', client=self.client_for(self.other))
        self.assertEqual(resp.status_code, 404)
        urlopen.assert_not_called()

    def test_create_payment_rejects_paid_cancelled_and_cod_orders(self):
        paid = self.new_online_order()
        Order.objects.filter(id=paid).update(payment_status='paid', status='processing')
        cancelled = self.new_online_order()
        Order.objects.filter(id=cancelled).update(status='cancelled')
        cod = self.create_order([{'productId': self.shirt.id, 'quantity': 1}], payment_method='cod').json()['id']
        for order_id in (paid, cancelled, cod):
            with self.subTest(order_id=order_id):
                resp, urlopen = self.start_payment(order_id, 'order_X')
                self.assertEqual(resp.status_code, 400)
                urlopen.assert_not_called()

    def test_signature_for_another_order_is_rejected(self):
        # C1 exploit: pay for cheap order A, replay its signature for order B.
        order_a = self.new_online_order(qty=1)
        order_b = self.new_online_order(qty=5, product=self.jeans)
        self.start_payment(order_a, 'order_RZP_A')
        self.start_payment(order_b, 'order_RZP_B')

        resp = self.verify(order_b, 'order_RZP_A', 'pay_A')  # valid signature for A
        self.assertEqual(resp.status_code, 400)
        self.assertFalse(resp.json()['success'])
        b = Order.objects.get(id=order_b)
        self.assertEqual(b.payment_status, 'pending')
        self.assertEqual(b.status, 'pending')
        self.jeans.refresh_from_db()
        self.assertEqual(self.jeans.quantity, 10)

    def test_verify_requires_a_bound_razorpay_order(self):
        order_id = self.new_online_order()  # create-order never called
        resp = self.verify(order_id, 'order_RZP_A', 'pay_A')
        self.assertEqual(resp.status_code, 400)
        self.assertEqual(Order.objects.get(id=order_id).payment_status, 'pending')

    def test_bad_signature_is_rejected(self):
        order_id = self.new_online_order()
        self.start_payment(order_id, 'order_RZP_A')
        resp = self.verify(order_id, 'order_RZP_A', 'pay_A', signature='0' * 64)
        self.assertEqual(resp.status_code, 400)
        self.assertEqual(Order.objects.get(id=order_id).payment_status, 'pending')

    def test_other_user_cannot_verify_my_order(self):
        order_id = self.new_online_order()
        self.start_payment(order_id, 'order_RZP_A')
        resp = self.verify(order_id, 'order_RZP_A', 'pay_A', client=self.client_for(self.other))
        self.assertEqual(resp.status_code, 404)
        self.assertEqual(Order.objects.get(id=order_id).payment_status, 'pending')

    def test_verify_marks_paid_processing_and_takes_stock_once(self):
        order_id = self.new_online_order(qty=2)
        self.start_payment(order_id, 'order_RZP_A')

        resp = self.verify(order_id, 'order_RZP_A', 'pay_A')
        self.assertEqual(resp.status_code, 200, resp.content)
        self.assertTrue(resp.json()['success'])
        order = Order.objects.get(id=order_id)
        self.assertEqual(order.payment_status, 'paid')
        self.assertEqual(order.status, 'processing')
        self.assertEqual(order.razorpay_payment_id, 'pay_A')
        self.shirt.refresh_from_db()
        self.assertEqual(self.shirt.quantity, 3)

        # Repeated verify: idempotent, no second stock decrement.
        again = self.verify(order_id, 'order_RZP_A', 'pay_A')
        self.assertEqual(again.status_code, 200)
        self.assertTrue(again.json()['success'])
        self.shirt.refresh_from_db()
        self.assertEqual(self.shirt.quantity, 3)

    def test_paid_but_out_of_stock_goes_on_hold_without_negative_stock(self):
        order_id = self.new_online_order(qty=4)
        self.start_payment(order_id, 'order_RZP_A')
        Product.objects.filter(id=self.shirt.id).update(quantity=2)  # sold elsewhere meanwhile

        resp = self.verify(order_id, 'order_RZP_A', 'pay_A')
        self.assertEqual(resp.status_code, 200)
        self.assertTrue(resp.json()['onHold'])
        order = Order.objects.get(id=order_id)
        self.assertEqual(order.payment_status, 'paid')
        self.assertEqual(order.status, 'on_hold')
        self.shirt.refresh_from_db()
        self.assertEqual(self.shirt.quantity, 2)

    def test_payment_after_expiry_is_recorded_on_hold(self):
        order_id = self.new_online_order()
        self.start_payment(order_id, 'order_RZP_A')
        Order.objects.filter(id=order_id).update(status='cancelled')
        resp = self.verify(order_id, 'order_RZP_A', 'pay_A')
        self.assertEqual(resp.status_code, 200)
        order = Order.objects.get(id=order_id)
        self.assertEqual((order.payment_status, order.status), ('paid', 'on_hold'))


class ExpireAndAdminTests(OrderTestBase):
    def make_order(self, minutes_old, **fields):
        defaults = dict(user=self.user, payment_method='online', payment_status='pending',
                        status='pending', total=Decimal('10'), shipping_address_snapshot={})
        defaults.update(fields)
        order = Order.objects.create(**defaults)
        Order.objects.filter(id=order.id).update(created_at=timezone.now() - timedelta(minutes=minutes_old))
        return order.id

    def test_expire_command_cancels_only_old_unpaid_online_orders(self):
        old = self.make_order(45)
        fresh = self.make_order(5)
        old_paid = self.make_order(45, payment_status='paid', status='processing')
        old_cod = self.make_order(45, payment_method='cod', status='processing')
        old_on_hold = self.make_order(45, payment_status='paid', status='on_hold')

        out = io.StringIO()
        call_command('expire_unpaid_orders', stdout=out)
        self.assertIn('Cancelled 1', out.getvalue())

        status_of = lambda pk: Order.objects.get(id=pk).status
        self.assertEqual(status_of(old), 'cancelled')
        self.assertEqual(status_of(fresh), 'pending')
        self.assertEqual(status_of(old_paid), 'processing')
        self.assertEqual(status_of(old_cod), 'processing')
        self.assertEqual(status_of(old_on_hold), 'on_hold')

        call_command('expire_unpaid_orders', minutes=1, stdout=io.StringIO())
        self.assertEqual(status_of(fresh), 'cancelled')

    def test_admin_cannot_ship_unpaid_online_order(self):
        order_id = self.make_order(0)
        admin = self.client_for(self.admin)
        for new_status in ('shipped', 'out_for_delivery', 'delivered'):
            with self.subTest(new_status=new_status):
                resp = admin.patch(f'/api/orders/{order_id}/status', {'status': new_status}, format='json')
                self.assertEqual(resp.status_code, 400)
                self.assertEqual(Order.objects.get(id=order_id).status, 'pending')
        # Cancelling is still allowed.
        resp = admin.patch(f'/api/orders/{order_id}/status', {'status': 'cancelled'}, format='json')
        self.assertEqual(resp.status_code, 200)

    def test_admin_can_ship_paid_online_and_cod_orders(self):
        admin = self.client_for(self.admin)
        paid = self.make_order(0, payment_status='paid', status='processing')
        cod = self.make_order(0, payment_method='cod', status='processing')
        for order_id in (paid, cod):
            resp = admin.patch(f'/api/orders/{order_id}/status', {'status': 'shipped'}, format='json')
            self.assertEqual(resp.status_code, 200, resp.content)
            self.assertEqual(Order.objects.get(id=order_id).status, 'shipped')

    def test_non_admin_cannot_change_status(self):
        order_id = self.make_order(0)
        resp = self.client.patch(f'/api/orders/{order_id}/status', {'status': 'cancelled'}, format='json')
        self.assertEqual(resp.status_code, 403)
