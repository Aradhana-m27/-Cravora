from rest_framework import serializers

from .models import Coupon, Payment


class CouponManagementSerializer(serializers.ModelSerializer):
    class Meta:
        model = Coupon
        fields = [
            "id", "code", "discount_type", "discount_value", "minimum_order_amount",
            "maximum_discount", "starts_at", "expires_at", "usage_limit", "used_count", "is_active",
        ]
        read_only_fields = ["id", "used_count"]

    def validate_code(self, value):
        return value.strip().upper()

    def validate(self, attrs):
        starts_at = attrs.get("starts_at", getattr(self.instance, "starts_at", None))
        expires_at = attrs.get("expires_at", getattr(self.instance, "expires_at", None))
        if starts_at and expires_at and expires_at <= starts_at:
            raise serializers.ValidationError({"expires_at": "Choose an expiry time after the start time."})
        discount_type = attrs.get("discount_type", getattr(self.instance, "discount_type", None))
        discount_value = attrs.get("discount_value", getattr(self.instance, "discount_value", None))
        if discount_type == Coupon.DiscountType.PERCENTAGE and discount_value is not None and discount_value > 100:
            raise serializers.ValidationError({"discount_value": "Percentage discounts cannot be greater than 100%."})
        return attrs


class PaymentManagementSerializer(serializers.ModelSerializer):
    order_number = serializers.CharField(source="order.order_number", read_only=True)
    customer_name = serializers.SerializerMethodField()
    restaurant_name = serializers.CharField(source="order.restaurant.name", read_only=True)
    method_label = serializers.CharField(source="get_method_display", read_only=True)
    status_label = serializers.CharField(source="get_status_display", read_only=True)

    class Meta:
        model = Payment
        fields = ["id", "order_number", "customer_name", "restaurant_name", "method", "method_label", "amount", "status", "status_label", "transaction_reference", "created_at"]
        read_only_fields = fields

    def get_customer_name(self, payment):
        return payment.order.customer.get_full_name() or payment.order.customer.username
