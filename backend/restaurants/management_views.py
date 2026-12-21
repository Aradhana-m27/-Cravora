from rest_framework import filters, viewsets
from rest_framework.exceptions import PermissionDenied

from accounts.permissions import IsRestaurantManagerOrAdmin, user_has_admin_role
from .management_serializers import RestaurantManagementSerializer
from .models import Restaurant


class RestaurantManagementViewSet(viewsets.ModelViewSet):
    serializer_class = RestaurantManagementSerializer
    permission_classes = [IsRestaurantManagerOrAdmin]
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ["name", "cuisine_type", "city"]
    ordering_fields = ["name", "rating", "is_available"]
    ordering = ["name"]

    def get_queryset(self):
        queryset = Restaurant.objects.select_related("manager")
        if user_has_admin_role(self.request.user):
            return queryset
        return queryset.filter(manager=self.request.user)

    def perform_create(self, serializer):
        if not user_has_admin_role(self.request.user):
            raise PermissionDenied("Only administrators can create restaurants.")
        serializer.save()

    def perform_destroy(self, instance):
        if not user_has_admin_role(self.request.user):
            raise PermissionDenied("Only administrators can remove restaurants.")
        instance.delete()
