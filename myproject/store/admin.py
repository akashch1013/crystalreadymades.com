from django.contrib import admin
from django.contrib.auth.admin import UserAdmin
from .models import (
    User, Address, Category, Brand, Product, 
    Review, Order, OrderItem, Notification, SupportTicket, HeroSlide, Terms,
    Coupon, School,
)

# 1. Custom User Admin
class CustomUserAdmin(UserAdmin):
    model = User
    list_display = ('email', 'name', 'role', 'is_staff', 'date_joined')
    list_filter = ('role', 'is_staff', 'is_active')
    search_fields = ('email', 'name')
    ordering = ('email',)

    fieldsets = UserAdmin.fieldsets + (
        ('Custom Fields', {'fields': ('name', 'phone', 'role')}),
    )

    add_fieldsets = UserAdmin.add_fieldsets + (
        (None, {'fields': ('name', 'email', 'phone', 'role')}),
    )

admin.site.register(User, CustomUserAdmin)


# 2. Category & Brand Admin
# FIX: Changed 'admin.site.ModelAdmin' to 'admin.ModelAdmin'
@admin.register(Category)
class CategoryAdmin(admin.ModelAdmin):
    list_display = ('id', 'name', 'slug')
    prepopulated_fields = {'slug': ('name',)} 

@admin.register(Brand)
class BrandAdmin(admin.ModelAdmin):
    list_display = ('id', 'name', 'slug')
    prepopulated_fields = {'slug': ('name',)}


# 3. Product Admin
class ReviewInline(admin.TabularInline):
    model = Review
    extra = 0 
    readonly_fields = ('user_name', 'rating', 'comment')

@admin.register(Product)
class ProductAdmin(admin.ModelAdmin):
    list_display = ('name', 'price', 'in_stock', 'quantity', 'category', 'brand', 'school')
    list_filter = ('in_stock', 'category', 'brand', 'school')
    search_fields = ('name', 'description')
    prepopulated_fields = {'slug': ('name',)}
    inlines = [ReviewInline] 


# 4. Order Admin
class OrderItemInline(admin.TabularInline):
    model = OrderItem
    extra = 0
    readonly_fields = ('product', 'name', 'size', 'price', 'quantity', 'image')

@admin.register(Order)
class OrderAdmin(admin.ModelAdmin):
    list_display = ('id', 'user', 'status', 'payment_method', 'payment_status', 'total', 'coupon_code', 'created_at')
    list_filter = ('status', 'payment_status', 'payment_method', 'created_at')
    search_fields = ('user__email', 'tracking_number', 'razorpay_order_id', 'razorpay_payment_id')
    inlines = [OrderItemInline] 


# 5. Other Simple Registrations
@admin.register(Address)
class AddressAdmin(admin.ModelAdmin):
    list_display = ('user', 'name', 'city', 'country', 'is_default')

@admin.register(Review)
class ReviewAdmin(admin.ModelAdmin):
    list_display = ('id', 'user', 'product', 'user_name', 'rating', 'created_at')
    list_filter = ('rating', 'created_at')
    search_fields = ('user__name', 'user_name', 'product__name', 'comment')

@admin.register(OrderItem)
class OrderItemAdmin(admin.ModelAdmin):
    list_display = ('id', 'order', 'product', 'name', 'price', 'quantity')
    search_fields = ('order__id', 'product__name', 'name')

@admin.register(Notification)
class NotificationAdmin(admin.ModelAdmin):
    list_display = ('user', 'title', 'type', 'is_read', 'created_at')

@admin.register(SupportTicket)
class SupportTicketAdmin(admin.ModelAdmin):
    list_display = ('id', 'subject', 'email', 'status', 'priority', 'created_at')
    list_filter = ('status', 'priority', 'source', 'created_at')
    search_fields = ('subject', 'message', 'name', 'email', 'phone')

@admin.register(Terms)
class TermsAdmin(admin.ModelAdmin):
    list_display = ('id', 'updated_at')
    fields = ('content',)

@admin.register(HeroSlide)
class HeroSlideAdmin(admin.ModelAdmin):
    list_display = ('id', 'title', 'subtitle')
    fields = ('id', 'title', 'subtitle', 'description', 'buttonText', 'buttonLink', 'image', 'mobile_image')

@admin.register(Coupon)
class CouponAdmin(admin.ModelAdmin):
    list_display = ('code', 'percent_off', 'active', 'min_subtotal', 'expires_at', 'created_at')
    list_filter = ('active',)
    search_fields = ('code',)


@admin.register(School)
class SchoolAdmin(admin.ModelAdmin):
    list_display = ('name', 'area', 'board', 'display_order')
    list_editable = ('display_order',)
    search_fields = ('name', 'area')
    prepopulated_fields = {'slug': ('name',)}
