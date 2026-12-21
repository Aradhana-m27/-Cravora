from rest_framework import filters, viewsets

from accounts.permissions import IsAdministrator
from .admin_management_serializers import CouponManagementSerializer, PaymentManagementSerializer
from .models import Coupon, Payment


class CouponManagementViewSet(viewsets.ModelViewSet):
    queryset = Coupon.objects.all()
    serializer_class = CouponManagementSerializer
    permission_classes = [IsAdministrator]
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ["code"]
    ordering_fields = ["created_at", "starts_at", "expires_at", "code"]
    ordering = ["-created_at"]


class PaymentManagementViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = Payment.objects.select_related("order__customer", "order__restaurant")
    serializer_class = PaymentManagementSerializer
    permission_classes = [IsAdministrator]
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ["order__order_number", "order__customer__username", "order__restaurant__name", "transaction_reference"]
    ordering_fields = ["created_at", "amount", "status"]
    ordering = ["-created_at"]
