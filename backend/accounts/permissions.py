from rest_framework.permissions import BasePermission

from .models import UserProfile


def user_has_admin_role(user):
    if not user or not user.is_authenticated:
        return False
    if user.is_staff or user.is_superuser:
        return True
    profile = getattr(user, "profile", None)
    return bool(profile and profile.role == UserProfile.Role.ADMIN)


def user_has_manager_role(user):
    if not user or not user.is_authenticated:
        return False
    profile = getattr(user, "profile", None)
    return bool(profile and profile.role == UserProfile.Role.RESTAURANT_MANAGER)


class IsRestaurantManagerOrAdmin(BasePermission):
    message = "A restaurant manager or administrator account is required."

    def has_permission(self, request, view):
        return user_has_admin_role(request.user) or user_has_manager_role(request.user)

    def has_object_permission(self, request, view, obj):
        if user_has_admin_role(request.user):
            return True

        if hasattr(obj, "manager_id"):
            return obj.manager_id == request.user.id
        if hasattr(obj, "restaurant"):
            return obj.restaurant.manager_id == request.user.id
        return False


class IsAdministrator(BasePermission):
    message = "An administrator account is required."

    def has_permission(self, request, view):
        return user_has_admin_role(request.user)
