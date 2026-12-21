from rest_framework.routers import DefaultRouter

from .api_views import RestaurantViewSet


router = DefaultRouter()
router.register("", RestaurantViewSet, basename="restaurant")

urlpatterns = router.urls
