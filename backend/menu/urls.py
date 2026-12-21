from rest_framework.routers import DefaultRouter

from .api_views import FoodCategoryViewSet, MenuItemViewSet


router = DefaultRouter()
router.register("categories", FoodCategoryViewSet, basename="food-category")
router.register("items", MenuItemViewSet, basename="menu-item")

urlpatterns = router.urls
