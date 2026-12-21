from rest_framework.routers import DefaultRouter

from .admin_management_views import CouponManagementViewSet, PaymentManagementViewSet


router = DefaultRouter()
router.register("coupons", CouponManagementViewSet, basename="manage-coupon")
router.register("payments", PaymentManagementViewSet, basename="manage-payment")

urlpatterns = router.urls
