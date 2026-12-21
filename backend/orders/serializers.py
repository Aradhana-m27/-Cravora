from rest_framework import serializers

from .models import Order, OrderItem


class OrderItemSerializer(serializers.ModelSerializer):
    image_path = serializers.SerializerMethodField()

    class Meta:
        model = OrderItem
        fields = ["name_snapshot", "quantity", "unit_price", "selected_options", "line_total", "image_path"]
        read_only_fields = fields

    def get_image_path(self, order_item):
        return order_item.menu_item.image_path if order_item.menu_item else ""


class OrderReadSerializer(serializers.ModelSerializer):
    restaurant_name = serializers.CharField(source="restaurant.name", read_only=True)
    customer_name = serializers.SerializerMethodField()
    status_label = serializers.CharField(source="get_status_display", read_only=True)
    payment_method_label = serializers.CharField(source="get_payment_method_display", read_only=True)
    payment_status_label = serializers.CharField(source="get_payment_status_display", read_only=True)
    items = OrderItemSerializer(many=True, read_only=True)

    class Meta:
        model = Order
        fields = [
            "order_number",
            "customer_name",
            "restaurant_name",
            "status",
            "status_label",
            "payment_method",
            "payment_method_label",
            "payment_status",
            "payment_status_label",
            "subtotal",
            "discount_amount",
            "delivery_fee",
            "tax_amount",
            "total_amount",
            "address_snapshot",
            "delivery_instructions",
            "items",
            "created_at",
            "updated_at",
        ]
        read_only_fields = fields

    def get_customer_name(self, order):
        return order.customer.get_full_name() or order.customer.username


class OrderCreateSerializer(serializers.Serializer):
    recipient_name = serializers.CharField(max_length=120)
    phone_number = serializers.CharField(max_length=20)
    street_address = serializers.CharField(max_length=255)
    city = serializers.CharField(max_length=100)
    postal_code = serializers.CharField(max_length=20)
    delivery_instructions = serializers.CharField(required=False, allow_blank=True)
    payment_method = serializers.ChoiceField(choices=Order.PaymentMethod.choices)
