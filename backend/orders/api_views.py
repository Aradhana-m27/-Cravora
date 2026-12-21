from decimal import Decimal

from django.db import transaction
from django.shortcuts import get_object_or_404
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.models import Address
from cart.models import Cart
from .models import Order, OrderItem, Payment
from .serializers import OrderCreateSerializer, OrderReadSerializer


class OrderListCreateView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        orders = request.user.food_orders.select_related("restaurant").prefetch_related("items")
        return Response(OrderReadSerializer(orders, many=True).data)

    @transaction.atomic
    def post(self, request):
        input_serializer = OrderCreateSerializer(data=request.data)
        input_serializer.is_valid(raise_exception=True)
        values = input_serializer.validated_data

        cart = (
            Cart.objects.filter(customer=request.user, is_active=True)
            .select_related("restaurant")
            .prefetch_related("items__menu_item")
            .first()
        )
        if not cart or not cart.items.exists():
            return Response({"detail": "Add an available menu item before placing an order."}, status=status.HTTP_400_BAD_REQUEST)
        if not cart.restaurant or not cart.restaurant.is_available:
            return Response({"detail": "This restaurant is not accepting orders right now."}, status=status.HTTP_400_BAD_REQUEST)

        cart_items = list(cart.items.select_related("menu_item"))
        unavailable = [item.menu_item.name for item in cart_items if not item.menu_item.is_available]
        if unavailable:
            return Response(
                {"detail": "Some cart items are no longer available.", "items": unavailable},
                status=status.HTTP_400_BAD_REQUEST,
            )

        subtotal = sum(
            (item.menu_item.price * item.quantity for item in cart_items),
            Decimal("0.00"),
        )
        delivery_fee = cart.restaurant.delivery_fee
        discount_amount = Decimal("0.00")
        tax_amount = Decimal("0.00")
        total_amount = subtotal - discount_amount + delivery_fee + tax_amount

        address_values = {
            "recipient_name": values["recipient_name"],
            "phone_number": values["phone_number"],
            "street_address": values["street_address"],
            "city": values["city"],
            "postal_code": values["postal_code"],
            "delivery_instructions": values.get("delivery_instructions", ""),
        }
        address = Address.objects.create(
            user=request.user,
            label=Address.AddressType.OTHER,
            **address_values,
        )

        order = Order.objects.create(
            customer=request.user,
            restaurant=cart.restaurant,
            delivery_address=address,
            address_snapshot=address_values,
            payment_method=values["payment_method"],
            status=Order.Status.PLACED,
            payment_status=Order.PaymentStatus.PENDING,
            subtotal=subtotal,
            discount_amount=discount_amount,
            delivery_fee=delivery_fee,
            tax_amount=tax_amount,
            total_amount=total_amount,
            delivery_instructions=address_values["delivery_instructions"],
        )

        for cart_item in cart_items:
            current_price = cart_item.menu_item.price
            OrderItem.objects.create(
                order=order,
                menu_item=cart_item.menu_item,
                name_snapshot=cart_item.menu_item.name,
                quantity=cart_item.quantity,
                unit_price=current_price,
                selected_options=cart_item.selected_options,
                line_total=current_price * cart_item.quantity,
            )

        Payment.objects.create(
            order=order,
            method=order.payment_method,
            amount=total_amount,
            status=Payment.Status.PENDING,
        )

        cart.is_active = False
        cart.save(update_fields=["is_active", "updated_at"])

        return Response(OrderReadSerializer(order).data, status=status.HTTP_201_CREATED)


class OrderDetailView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, order_number):
        order = get_object_or_404(
            Order.objects.select_related("restaurant").prefetch_related("items"),
            order_number=order_number,
            customer=request.user,
        )
        return Response(OrderReadSerializer(order).data)
