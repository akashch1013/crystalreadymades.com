"""Tests for the school uniforms API: GET /api/schools and GET /api/schools/<slug>."""
from django.test import TestCase
from rest_framework.test import APIClient

from .models import Brand, Category, Product, School


class SchoolApiTests(TestCase):
    def setUp(self):
        parent = Category.objects.create(name='School Uniforms', slug='uniforms')
        self.shirts = Category.objects.create(name='Shirts & Blouses', slug='school-shirts', parent=parent)
        brand = Brand.objects.create(name='Crystal', slug='crystal')

        self.first = School.objects.create(name='Zeta School', slug='zeta-school', area='Aurangpura',
                                           board='State Board', logo='/images/schools/zeta-school.svg',
                                           primary_color='#7B1E2B', display_order=1)
        self.second = School.objects.create(name='Alpha School', slug='alpha-school', area='CIDCO',
                                            board='CBSE', display_order=2)
        self.empty = School.objects.create(name='Empty School', slug='empty-school', display_order=0)

        def make(slug, school, quantity=10):
            return Product.objects.create(category=self.shirts, brand=brand, name=slug, slug=slug,
                                          price='399.00', quantity=quantity, school=school)

        make('zeta-shirt', self.first)
        make('zeta-tie', self.first, quantity=0)
        make('alpha-shirt', self.second)
        make('plain-shirt', None)
        self.client = APIClient()

    def test_list_returns_schools_with_products_in_display_order(self):
        res = self.client.get('/api/schools')
        self.assertEqual(res.status_code, 200)
        data = res.json()
        self.assertIsInstance(data, list)
        self.assertEqual([s['slug'] for s in data], ['zeta-school', 'alpha-school'])
        first = data[0]
        self.assertEqual(first['productCount'], 2)
        self.assertEqual(first['area'], 'Aurangpura')
        self.assertEqual(first['board'], 'State Board')
        self.assertEqual(first['logo'], '/images/schools/zeta-school.svg')
        self.assertEqual(first['primaryColor'], '#7B1E2B')

    def test_detail_returns_school_and_its_products(self):
        res = self.client.get('/api/schools/zeta-school')
        self.assertEqual(res.status_code, 200)
        data = res.json()
        self.assertEqual(data['name'], 'Zeta School')
        self.assertEqual(data['productCount'], 2)
        self.assertEqual(sorted(p['slug'] for p in data['products']), ['zeta-shirt', 'zeta-tie'])
        product = data['products'][0]
        self.assertEqual(product['categorySlug'], 'school-shirts')
        self.assertEqual(product['school'], {'id': self.first.id, 'name': 'Zeta School', 'slug': 'zeta-school'})

    def test_detail_unknown_slug_is_404(self):
        self.assertEqual(self.client.get('/api/schools/nope').status_code, 404)

    def test_product_list_includes_school_or_null(self):
        res = self.client.get('/api/products')
        self.assertEqual(res.status_code, 200)
        by_slug = {p['slug']: p for p in res.json()}
        self.assertEqual(by_slug['alpha-shirt']['school']['slug'], 'alpha-school')
        self.assertIsNone(by_slug['plain-shirt']['school'])

    def test_schools_are_public_read_only(self):
        self.assertEqual(self.client.post('/api/schools', {}, format='json').status_code, 405)
