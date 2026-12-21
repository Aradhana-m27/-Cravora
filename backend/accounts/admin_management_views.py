from django.contrib.auth import get_user_model
from django.db.models import Count
from rest_framework import filters, viewsets
from rest_framework.exceptions import PermissionDenied

from accounts.permissions import IsAdministrator
from .admin_serializers import AdminCustomerSerializer


User = get_user_model()


class CustomerManagementViewSet(viewsets.ModelViewSet):
    serializer_class = AdminCustomerSerializer
    permission_classes = [IsAdministrator]
    http_method_names = ["get", "patch", "head", "options"]
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ["username", "email", "first_name", "last_name"]
    ordering_fields = ["date_joined", "username"]
    ordering = ["-date_joined"]

    def get_queryset(self):
        return User.objects.select_related("profile").annotate(order_count=Count("food_orders", distinct=True))

    def perform_update(self, serializer):
        if serializer.validated_data.get("is_active") is False and (serializer.instance.is_staff or serializer.instance.is_superuser):
            raise PermissionDenied("Administrator accounts cannot be paused from the customer list.")
        serializer.save()
