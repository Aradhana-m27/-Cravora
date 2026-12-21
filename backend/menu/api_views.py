from rest_framework import filters, viewsets
from rest_framework.permissions import AllowAny

from .models import FoodCategory, MenuItem
from .serializers import FoodCategorySerializer, MenuItemSerializer


class FoodCategoryViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = FoodCategory.objects.filter(is_active=True)
    serializer_class = FoodCategorySerializer
    permission_classes = [AllowAny]
    lookup_field = "slug"
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ["name", "description"]
    ordering_fields = ["name"]
    ordering = ["name"]


class MenuItemViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = MenuItemSerializer
    permission_classes = [AllowAny]
    lookup_field = "slug"
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ["name", "description", "restaurant__name", "category__name"]
    ordering_fields = ["name", "price", "preparation_minutes"]
    ordering = ["name"]

    def get_queryset(self):
        queryset = MenuItem.objects.select_related("restaurant", "category").prefetch_related("options")
        # Keep paused items and closed restaurants visible to customers.

        restaurant_slug = self.request.query_params.get("restaurant")
        category_slug = self.request.query_params.get("category")
        vegetarian = self.request.query_params.get("vegetarian")

        if restaurant_slug:
            queryset = queryset.filter(restaurant__slug=restaurant_slug)
        if category_slug:
            queryset = queryset.filter(category__slug=category_slug)
        if vegetarian in {"true", "false"}:
            queryset = queryset.filter(is_vegetarian=(vegetarian == "true"))

        return queryset
