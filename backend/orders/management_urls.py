from rest_framework.routers import DefaultRouter

from .management_views import OrderManagementViewSet


router = DefaultRouter()
router.register("orders", OrderManagementViewSet, basename="manage-order")

urlpatterns = router.urls
