"""School uniforms: the schools the shop stocks uniforms for, and each school's items.

GET /api/schools          -> schools that have at least one product, with product_count
GET /api/schools/<slug>   -> one school plus its products (ProductSerializer)
"""
from django.db.models import Count
from django.shortcuts import get_object_or_404
from rest_framework import generics
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import Product, School
from .serializers import ProductSerializer, SchoolSerializer


class SchoolListView(generics.ListAPIView):
    serializer_class = SchoolSerializer
    permission_classes = [AllowAny]
    pagination_class = None

    def get_queryset(self):
        return (
            School.objects.annotate(product_count=Count('products'))
            .filter(product_count__gt=0)
            .order_by('display_order', 'name')
        )


class SchoolDetailView(APIView):
    permission_classes = [AllowAny]

    def get(self, request, slug):
        school = get_object_or_404(School.objects.annotate(product_count=Count('products')), slug=slug)
        products = (
            Product.objects.filter(school=school)
            .select_related('category', 'brand')
            .prefetch_related('reviews')
            .order_by('category_id', 'price', 'id')
        )
        data = SchoolSerializer(school, context={'request': request}).data
        data['products'] = ProductSerializer(products, many=True, context={'request': request}).data
        return Response(data)
