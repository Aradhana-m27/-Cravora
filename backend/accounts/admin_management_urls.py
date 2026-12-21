from rest_framework.routers import DefaultRouter

from .admin_management_views import CustomerManagementViewSet


router = DefaultRouter()
router.register("customers", CustomerManagementViewSet, basename="manage-customer")

urlpatterns = router.urls
