from rest_framework import filters, viewsets
from rest_framework.exceptions import PermissionDenied

from accounts.permissions import IsRestaurantManagerOrAdmin, user_has_admin_role
from .models import Order
from .serializers import OrderReadSerializer
from .management_serializers import OrderStatusUpdateSerializer


class OrderManagementViewSet(viewsets.ModelViewSet):
    lookup_field = "order_number"
    permission_classes = [IsRestaurantManagerOrAdmin]
    http_method_names = ["get", "patch", "head", "options"]
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ["order_number", "customer__username", "restaurant__name"]
    ordering_fields = ["created_at", "status", "total_amount"]
    ordering = ["-created_at"]

    def get_queryset(self):
        queryset = Order.objects.select_related("customer", "restaurant").prefetch_related("items")
        if user_has_admin_role(self.request.user):
            return queryset
        return queryset.filter(restaurant__manager=self.request.user)

    def get_serializer_class(self):
        if self.action in {"partial_update", "update"}:
            return OrderStatusUpdateSerializer
        return OrderReadSerializer

    def perform_update(self, serializer):
        if not user_has_admin_role(self.request.user):
            manager_statuses = {
                Order.Status.CONFIRMED,
                Order.Status.PREPARING,
                Order.Status.READY,
                Order.Status.OUT_FOR_DELIVERY,
                Order.Status.CANCELLED,
            }
            if serializer.validated_data.get("status") not in manager_statuses:
                raise PermissionDenied("Restaurant managers can update preparation and dispatch statuses only.")
        serializer.save()
