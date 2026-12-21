from rest_framework import filters, viewsets
from rest_framework.permissions import AllowAny

from .models import Restaurant
from .serializers import RestaurantSerializer


class RestaurantViewSet(viewsets.ReadOnlyModelViewSet):
    """Public restaurant list and detail API."""

    serializer_class = RestaurantSerializer
    lookup_field = "slug"
    permission_classes = [AllowAny]
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ["name", "description", "cuisine_type", "city"]
    ordering_fields = ["name", "rating", "delivery_fee", "minimum_delivery_minutes"]
    ordering = ["name"]

    def get_queryset(self):
        queryset = Restaurant.objects.all()
        category_slug = self.request.query_params.get("category")
        if category_slug:
            queryset = queryset.filter(menu_items__category__slug=category_slug).distinct()
        return queryset
