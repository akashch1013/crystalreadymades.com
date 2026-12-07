from django.db import IntegrityError, transaction
from django.utils.text import slugify
from rest_framework import serializers
from .models import *

class AddressSerializer(serializers.ModelSerializer):
    class Meta:
        model = Address
        fields = ['id', 'name', 'email', 'contact_no', 'alt_contact_no', 'line1', 'line2', 'locality', 'city', 'state', 'postal_code', 'country', 'address_type', 'is_default']

class UserSerializer(serializers.ModelSerializer):
    addresses = AddressSerializer(many=True, read_only=True)
    role = serializers.SerializerMethodField()
    
    class Meta:
        model = User
        fields = ['id', 'name', 'phone', 'email', 'role', 'is_email_verified', 'addresses']
    
    def get_role(self, obj):
        if obj.is_staff or obj.is_superuser:
            return 'admin'
        return obj.role

class CategorySerializer(serializers.ModelSerializer):
    # parent_id is a real DB column Django auto-creates for ForeignKey(parent).
    # ModelSerializer discovers it automatically — no explicit field needed.
    class Meta:
        model = Category
        fields = ['id', 'name', 'slug', 'image', 'mobile_image', 'description', 'parent_id']

class BrandSerializer(serializers.ModelSerializer):
    class Meta:
        model = Brand
        fields = ['id', 'name', 'slug', 'logo', 'description']

def review_display_name(name):
    """Public name for a reviewer: first name + last initial ("Asha K.").

    Never returns anything that looks like an email address.
    """
    parts = [p for p in str(name or '').split() if '@' not in p]
    if not parts:
        return 'Customer'
    if len(parts) == 1:
        return parts[0]
    return f"{parts[0]} {parts[-1][0].upper()}."


class PublicReviewSerializer(serializers.ModelSerializer):
    """Review as shown to anyone on the storefront.

    Deliberately has no email, user id or other account details.
    """
    user_name = serializers.SerializerMethodField()

    class Meta:
        model = Review
        fields = ['id', 'user_name', 'rating', 'comment', 'created_at']

    def get_user_name(self, obj):
        return review_display_name(obj.user_name)


class AdminReviewSerializer(serializers.ModelSerializer):
    """Review with reviewer contact details. Admin endpoints only."""
    product_id = serializers.IntegerField(source='product.id', read_only=True)
    product_name = serializers.CharField(source='product.name', read_only=True)
    product_slug = serializers.CharField(source='product.slug', read_only=True)
    user_email = serializers.EmailField(source='user.email', read_only=True)

    class Meta:
        model = Review
        fields = [
            'id', 'user_id', 'user_name', 'user_email', 'product_id',
            'product_name', 'product_slug', 'rating', 'comment', 'created_at'
        ]


def unique_product_slug(name, exclude_pk=None):
    """slugify(name), made unique among products by appending -2, -3, ..."""
    base = slugify(name or '')[:40].strip('-') or 'product'
    others = Product.objects.all()
    if exclude_pk is not None:
        others = others.exclude(pk=exclude_pk)
    slug = base
    n = 2
    while others.filter(slug=slug).exists():
        slug = f"{base}-{n}"
        n += 1
    return slug


class ProductSerializer(serializers.ModelSerializer):
    reviews = PublicReviewSerializer(many=True, read_only=True)
    category = serializers.CharField(source='category.name', read_only=True)
    category_slug = serializers.CharField(source='category.slug', read_only=True)
    brand = serializers.CharField(source='brand.name', read_only=True)
    brand_slug = serializers.CharField(source='brand.slug', read_only=True)
    school = serializers.SerializerMethodField()
    # Writable foreign keys. Clients send camelCase categoryId / brandId, which
    # the camel-case parser turns into category_id / brand_id. Reads still return
    # the plain ids under the same names.
    category_id = serializers.PrimaryKeyRelatedField(
        source='category',
        queryset=Category.objects.all(),
        error_messages={
            'required': 'Please choose a category.',
            'null': 'Please choose a category.',
            'does_not_exist': 'That category does not exist.',
            'incorrect_type': 'Category must be a category id.',
        },
    )
    brand_id = serializers.PrimaryKeyRelatedField(
        source='brand',
        queryset=Brand.objects.all(),
        error_messages={
            'required': 'Please choose a brand.',
            'null': 'Please choose a brand.',
            'does_not_exist': 'That brand does not exist.',
            'incorrect_type': 'Brand must be a brand id.',
        },
    )

    class Meta:
        model = Product
        fields = [
            'id', 'name', 'slug', 'description', 'price', 'sale_price',
            'images', 'category_id', 'brand_id', 'category', 'category_slug', 'brand', 'brand_slug', 'tags', 'in_stock',
            'quantity', 'rating_average', 'specifications', 'created_at',
            'updated_at', 'reviews', 'school'
        ]
        # in_stock is derived from quantity on every save.
        read_only_fields = ['in_stock', 'rating_average', 'created_at', 'updated_at']
        extra_kwargs = {
            'slug': {'required': False, 'allow_blank': True},
            'sale_price': {'required': False, 'allow_null': True},
            'quantity': {'min_value': 0},
        }

    def get_school(self, obj):
        """{id, name, slug} of the school this uniform item belongs to, or None.

        Schools are few, so they are loaded once per response instead of once per product."""
        if not obj.school_id:
            return None
        cache = getattr(self.root, '_school_cache', None)
        if cache is None:
            cache = {s['id']: s for s in School.objects.values('id', 'name', 'slug')}
            self.root._school_cache = cache
        return cache.get(obj.school_id)

    def validate_category_id(self, category):
        changed = self.instance is None or self.instance.category_id != category.pk
        if changed and category.children.exists():
            raise serializers.ValidationError(
                f'"{category.name}" has subcategories. Please choose one of its subcategories.'
            )
        return category

    def validate_price(self, value):
        if value is None or value <= 0:
            raise serializers.ValidationError('Price must be greater than 0.')
        return value

    def validate_sale_price(self, value):
        if value is not None and value < 0:
            raise serializers.ValidationError('Sale price cannot be negative.')
        # The admin form sends 0 for "no sale price".
        return value or None

    def validate_images(self, value):
        if not isinstance(value, list) or not all(isinstance(v, str) and v.strip() for v in value):
            raise serializers.ValidationError('Images must be a list of image URLs.')
        return [v.strip() for v in value]

    def validate_tags(self, value):
        if not isinstance(value, list) or not all(isinstance(v, str) for v in value):
            raise serializers.ValidationError('Tags must be a list of strings.')
        return value

    def validate_specifications(self, value):
        if value is not None and not isinstance(value, dict):
            raise serializers.ValidationError('Specifications must be an object.')
        return value

    def validate(self, attrs):
        price = attrs.get('price', getattr(self.instance, 'price', None))
        sale_price = attrs.get('sale_price', getattr(self.instance, 'sale_price', None))
        if sale_price is not None and price is not None and sale_price >= price:
            raise serializers.ValidationError(
                {'sale_price': 'Sale price must be less than the regular price.'}
            )

        if not attrs.get('slug'):
            if self.instance is None:
                attrs['slug'] = unique_product_slug(attrs.get('name'))
            else:
                # Blank or missing slug on update: keep the current one.
                attrs.pop('slug', None)

        quantity = attrs.get('quantity', getattr(self.instance, 'quantity', 0))
        attrs['in_stock'] = (quantity or 0) > 0
        return attrs

    def _save_or_400(self, save):
        try:
            with transaction.atomic():
                return save()
        except IntegrityError:
            raise serializers.ValidationError(
                {'slug': 'A product with this slug already exists. Please try again.'}
            )

    def create(self, validated_data):
        return self._save_or_400(lambda: super(ProductSerializer, self).create(validated_data))

    def update(self, instance, validated_data):
        return self._save_or_400(lambda: super(ProductSerializer, self).update(instance, validated_data))

class OrderItemSerializer(serializers.ModelSerializer):
    class Meta:
        model = OrderItem
        fields = ['id', 'product_id', 'name', 'size', 'price', 'quantity', 'image']

class OrderSerializer(serializers.ModelSerializer):
    items = OrderItemSerializer(many=True, read_only=True)
    
    class Meta:
        model = Order
        fields = [
            'id', 'user_id', 'items', 'status', 'shipping_address_snapshot',
            'payment_method', 'payment_status', 'subtotal', 'tax', 'shipping_cost',
            'discount', 'coupon_code', 'total', 'tracking_number',
            'razorpay_order_id', 'razorpay_payment_id', 'created_at', 'updated_at'
        ]
        read_only_fields = fields

class NotificationSerializer(serializers.ModelSerializer):
    class Meta:
        model = Notification
        fields = ['id', 'title', 'message', 'type', 'is_read', 'created_at']

class SupportTicketSerializer(serializers.ModelSerializer):
    user_id = serializers.IntegerField(source='user.id', read_only=True)

    class Meta:
        model = SupportTicket
        fields = [
            'id', 'user_id', 'name', 'email', 'phone', 'subject', 'message',
            'status', 'priority', 'source', 'created_at', 'updated_at'
        ]

class HeroSlideSerializer(serializers.ModelSerializer):
    class Meta:
        model = HeroSlide
        fields = ['id', 'title', 'subtitle', 'description', 'buttonText', 'buttonLink', 'image', 'mobile_image']


class SchoolSerializer(serializers.ModelSerializer):
    product_count = serializers.IntegerField(read_only=True)

    class Meta:
        model = School
        fields = ['id', 'name', 'slug', 'area', 'board', 'logo', 'primary_color', 'description',
                  'display_order', 'product_count']
