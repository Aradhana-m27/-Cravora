from rest_framework.routers import DefaultRouter

from .management_views import CategoryManagementViewSet, MenuItemManagementViewSet


router = DefaultRouter()
router.register("menu-items", MenuItemManagementViewSet, basename="manage-menu-item")
router.register("categories", CategoryManagementViewSet, basename="manage-category")

urlpatterns = router.urls
