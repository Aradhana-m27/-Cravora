from rest_framework.routers import DefaultRouter

from .management_views import RestaurantManagementViewSet


router = DefaultRouter()
router.register("restaurants", RestaurantManagementViewSet, basename="manage-restaurant")

urlpatterns = router.urls
