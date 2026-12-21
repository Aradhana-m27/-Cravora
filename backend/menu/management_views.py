from rest_framework import filters, viewsets
from rest_framework.exceptions import PermissionDenied

from accounts.permissions import IsRestaurantManagerOrAdmin, user_has_admin_role
from .management_serializers import FoodCategoryManagementSerializer, MenuItemManagementSerializer
from .models import FoodCategory, MenuItem


class MenuItemManagementViewSet(viewsets.ModelViewSet):
    serializer_class = MenuItemManagementSerializer
    permission_classes = [IsRestaurantManagerOrAdmin]
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ["name", "description", "restaurant__name"]
    ordering_fields = ["name", "price", "is_available"]
    ordering = ["name"]

    def get_queryset(self):
        queryset = MenuItem.objects.select_related("restaurant", "category")
        if user_has_admin_role(self.request.user):
            return queryset
        return queryset.filter(restaurant__manager=self.request.user)

    def perform_create(self, serializer):
        restaurant = serializer.validated_data["restaurant"]
        if not user_has_admin_role(self.request.user) and restaurant.manager_id != self.request.user.id:
            raise PermissionDenied("You can only add menu items to your assigned restaurant.")
        serializer.save()

    def perform_update(self, serializer):
        restaurant = serializer.validated_data.get("restaurant", serializer.instance.restaurant)
        if not user_has_admin_role(self.request.user) and restaurant.manager_id != self.request.user.id:
            raise PermissionDenied("You can only manage menu items for your assigned restaurant.")
        serializer.save()


class CategoryManagementViewSet(viewsets.ModelViewSet):
    queryset = FoodCategory.objects.all()
    serializer_class = FoodCategoryManagementSerializer
    permission_classes = [IsRestaurantManagerOrAdmin]

    def perform_create(self, serializer):
        if not user_has_admin_role(self.request.user):
            raise PermissionDenied("Only administrators can create food categories.")
        serializer.save()

    def perform_update(self, serializer):
        if not user_has_admin_role(self.request.user):
            raise PermissionDenied("Only administrators can edit food categories.")
        serializer.save()

    def perform_destroy(self, instance):
        if not user_has_admin_role(self.request.user):
            raise PermissionDenied("Only administrators can remove food categories.")
        instance.delete()
