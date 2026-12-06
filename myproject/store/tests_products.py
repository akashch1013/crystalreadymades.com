"""Tests for the product admin API (C5) and public review privacy (C6)."""
import json

from django.test import TestCase
from rest_framework.test import APIClient

from .models import Brand, Category, Product, Review, User


def make_user(phone, **extra):
    defaults = {
        'username': f'user{phone}',
        'name': 'Test User',
        'email': f'{phone}@example.com',
        'is_email_verified': True,
    }
    defaults.update(extra)
    return User.objects.create_user(phone=phone, password='pass12345', **defaults)


class ProductApiTestBase(TestCase):
    def setUp(self):
        self.parent = Category.objects.create(name='Kitchen', slug='kitchen')
        self.leaf = Category.objects.create(name='Glasses', slug='glasses', parent=self.parent)
        self.other_leaf = Category.objects.create(name='Plates', slug='plates', parent=self.parent)
        self.brand = Brand.objects.create(name='Borosil', slug='borosil')
        self.other_brand = Brand.objects.create(name='Cello', slug='cello')

        self.product = Product.objects.create(
            category=self.leaf, brand=self.brand, name='Tall Glass', slug='tall-glass',
            price='199.00', quantity=5,
        )
        self.reviewer = make_user('9000000001', name='Alice Smith', email='alice@example.com')
        Review.objects.create(
            user=self.reviewer, product=self.product, user_name='Alice Smith',
            rating='4.0', comment='Nice glass',
        )

        self.staff = make_user('9000000002', is_staff=True)
        self.role_admin = make_user('9000000003', role='admin')
        self.customer = make_user('9000000004')

        self.client = APIClient()

    def post_json(self, url, payload, method='post'):
        return getattr(self.client, method)(
            url, data=json.dumps(payload), content_type='application/json'
        )

    def new_product_payload(self, **overrides):
        # camelCase, exactly as the admin form sends it.
        payload = {
            'name': 'Steel Bottle',
            'description': 'Keeps water cold',
            'price': 499,
            'salePrice': 0,
            'categoryId': self.leaf.id,
            'brandId': self.brand.id,
            'quantity': 10,
            'images': ['https://example.com/bottle.jpg'],
        }
        payload.update(overrides)
        return payload


class PublicReviewPrivacyTests(ProductApiTestBase):
    def assert_no_private_review_data(self, reviews):
        self.assertTrue(reviews)
        body = json.dumps(reviews)
        self.assertNotIn('alice@example.com', body)
        self.assertNotIn('Smith', body)
        for review in reviews:
            self.assertEqual(
                set(review.keys()), {'id', 'userName', 'rating', 'comment', 'createdAt'}
            )
            self.assertEqual(review['userName'], 'Alice S.')

    def test_product_list_hides_reviewer_email_and_id(self):
        res = self.client.get('/api/products')
        self.assertEqual(res.status_code, 200)
        data = res.json()
        product = next(p for p in data if p['id'] == self.product.id)
        self.assert_no_private_review_data(product['reviews'])

    def test_product_detail_hides_reviewer_email_and_id(self):
        res = self.client.get(f'/api/products/{self.product.slug}')
        self.assertEqual(res.status_code, 200)
        self.assert_no_private_review_data(res.json()['reviews'])

    def test_product_detail_by_id_hides_reviewer_email(self):
        res = self.client.get(f'/api/products/{self.product.id}')
        self.assertEqual(res.status_code, 200)
        self.assert_no_private_review_data(res.json()['reviews'])

    def test_created_review_response_has_no_email(self):
        self.client.force_authenticate(self.reviewer)
        res = self.post_json(
            f'/api/products/{self.product.slug}/reviews', {'rating': 5, 'comment': 'Great'}
        )
        self.assertEqual(res.status_code, 201)
        self.assertNotIn('userEmail', res.json())
        self.assertNotIn('userId', res.json())
        self.assertNotIn('alice@example.com', json.dumps(res.json()))

    def test_admin_review_list_keeps_email(self):
        self.client.force_authenticate(self.staff)
        res = self.client.get('/api/admin/reviews')
        self.assertEqual(res.status_code, 200)
        self.assertEqual(res.json()[0]['userEmail'], 'alice@example.com')
        self.assertEqual(res.json()[0]['userName'], 'Alice Smith')

    def test_admin_review_list_forbidden_for_customers(self):
        self.client.force_authenticate(self.customer)
        res = self.client.get('/api/admin/reviews')
        self.assertEqual(res.status_code, 403)


class ProductCreateTests(ProductApiTestBase):
    def test_staff_can_create_product_with_camelcase_ids(self):
        self.client.force_authenticate(self.staff)
        res = self.post_json('/api/products', self.new_product_payload())
        self.assertEqual(res.status_code, 201, res.content)
        data = res.json()
        self.assertEqual(data['slug'], 'steel-bottle')
        self.assertEqual(data['categoryId'], self.leaf.id)
        self.assertEqual(data['brandId'], self.brand.id)
        self.assertEqual(data['category'], 'Glasses')
        self.assertEqual(data['brand'], 'Borosil')
        self.assertIsNone(data['salePrice'])
        self.assertTrue(data['inStock'])
        product = Product.objects.get(pk=data['id'])
        self.assertEqual(product.category, self.leaf)
        self.assertEqual(product.brand, self.brand)

    def test_create_with_real_jwt_token(self):
        from .views import create_access_token
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {create_access_token(self.role_admin.id)}')
        res = self.post_json('/api/products', self.new_product_payload())
        self.assertEqual(res.status_code, 201, res.content)

    def test_role_admin_can_create_product(self):
        self.client.force_authenticate(self.role_admin)
        res = self.post_json('/api/products', self.new_product_payload())
        self.assertEqual(res.status_code, 201, res.content)

    def test_slug_is_unique(self):
        self.client.force_authenticate(self.staff)
        slugs = [
            self.post_json('/api/products', self.new_product_payload()).json()['slug']
            for _ in range(3)
        ]
        self.assertEqual(slugs, ['steel-bottle', 'steel-bottle-2', 'steel-bottle-3'])

    def test_zero_quantity_is_out_of_stock(self):
        self.client.force_authenticate(self.staff)
        res = self.post_json('/api/products', self.new_product_payload(quantity=0, inStock=True))
        self.assertEqual(res.status_code, 201, res.content)
        self.assertFalse(res.json()['inStock'])

    def test_missing_category_is_400(self):
        self.client.force_authenticate(self.staff)
        payload = self.new_product_payload()
        del payload['categoryId']
        res = self.post_json('/api/products', payload)
        self.assertEqual(res.status_code, 400)
        self.assertIn('categoryId', res.json())

    def test_missing_brand_is_400(self):
        self.client.force_authenticate(self.staff)
        res = self.post_json('/api/products', self.new_product_payload(brandId=None))
        self.assertEqual(res.status_code, 400)
        self.assertIn('brandId', res.json())

    def test_unknown_category_is_400(self):
        self.client.force_authenticate(self.staff)
        res = self.post_json('/api/products', self.new_product_payload(categoryId=99999))
        self.assertEqual(res.status_code, 400)
        self.assertIn('categoryId', res.json())

    def test_parent_category_is_400(self):
        self.client.force_authenticate(self.staff)
        res = self.post_json('/api/products', self.new_product_payload(categoryId=self.parent.id))
        self.assertEqual(res.status_code, 400)
        self.assertIn('categoryId', res.json())

    def test_bad_prices_are_400(self):
        self.client.force_authenticate(self.staff)
        res = self.post_json('/api/products', self.new_product_payload(price=0))
        self.assertEqual(res.status_code, 400)
        self.assertIn('price', res.json())
        res = self.post_json('/api/products', self.new_product_payload(salePrice=600))
        self.assertEqual(res.status_code, 400)
        self.assertIn('salePrice', res.json())
        res = self.post_json('/api/products', self.new_product_payload(price='abc'))
        self.assertEqual(res.status_code, 400)

    def test_duplicate_explicit_slug_is_400(self):
        self.client.force_authenticate(self.staff)
        res = self.post_json('/api/products', self.new_product_payload(slug='tall-glass'))
        self.assertEqual(res.status_code, 400)
        self.assertIn('slug', res.json())

    def test_customer_cannot_create_product(self):
        self.client.force_authenticate(self.customer)
        res = self.post_json('/api/products', self.new_product_payload())
        self.assertEqual(res.status_code, 403)

    def test_anonymous_cannot_create_product(self):
        res = self.post_json('/api/products', self.new_product_payload())
        self.assertIn(res.status_code, (401, 403))


class ProductUpdateTests(ProductApiTestBase):
    def test_put_changes_category_and_brand(self):
        self.client.force_authenticate(self.staff)
        payload = self.new_product_payload(
            name='Tall Glass', categoryId=self.other_leaf.id, brandId=self.other_brand.id,
        )
        res = self.post_json(f'/api/products/{self.product.id}', payload, method='put')
        self.assertEqual(res.status_code, 200, res.content)
        self.product.refresh_from_db()
        self.assertEqual(self.product.category, self.other_leaf)
        self.assertEqual(self.product.brand, self.other_brand)
        # Slug is kept when not sent.
        self.assertEqual(self.product.slug, 'tall-glass')
        self.assertEqual(res.json()['category'], 'Plates')

    def test_patch_quantity_updates_in_stock(self):
        self.client.force_authenticate(self.role_admin)
        res = self.post_json(f'/api/products/{self.product.id}', {'quantity': 0}, method='patch')
        self.assertEqual(res.status_code, 200, res.content)
        self.product.refresh_from_db()
        self.assertFalse(self.product.in_stock)

    def test_customer_cannot_update_or_delete(self):
        self.client.force_authenticate(self.customer)
        res = self.post_json(f'/api/products/{self.product.id}', {'quantity': 1}, method='patch')
        self.assertEqual(res.status_code, 403)
        res = self.client.delete(f'/api/products/{self.product.id}')
        self.assertEqual(res.status_code, 403)

    def test_role_admin_can_delete(self):
        self.client.force_authenticate(self.role_admin)
        res = self.client.delete(f'/api/products/{self.product.id}')
        self.assertEqual(res.status_code, 204)
