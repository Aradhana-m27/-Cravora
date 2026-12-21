from decimal import Decimal

from django.db import transaction
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import Cart, CartItem
from .serializers import CartItemAddSerializer, CartItemUpdateSerializer


def cart_summary(cart):
    items = []
    subtotal = Decimal("0.00")

    for cart_item in cart.items.select_related("menu_item", "menu_item__category"):
        menu_item = cart_item.menu_item
        unit_price = menu_item.price
        line_total = unit_price * cart_item.quantity
        subtotal += line_total
        items.append({
            "id": cart_item.id,
            "menu_item_id": menu_item.id,
            "name": menu_item.name,
            "slug": menu_item.slug,
            "description": menu_item.description,
            "image_path": menu_item.image_path,
            "category": menu_item.category.name if menu_item.category else None,
            "quantity": cart_item.quantity,
            "unit_price": str(unit_price),
            "line_total": str(line_total),
        })

    delivery_fee = cart.restaurant.delivery_fee if cart.restaurant else Decimal("0.00")
    return {
        "id": cart.id,
        "restaurant": {
            "id": cart.restaurant.id,
            "name": cart.restaurant.name,
            "slug": cart.restaurant.slug,
        } if cart.restaurant else None,
        "items": items,
        "subtotal": str(subtotal),
        "delivery_fee": str(delivery_fee),
        "total": str(subtotal + delivery_fee),
    }


def get_active_cart(user):
    return Cart.objects.filter(customer=user, is_active=True).select_related("restaurant").first()


class CartDetailView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        cart = get_active_cart(request.user)
        if not cart:
            return Response({
                "restaurant": None,
                "items": [],
                "subtotal": "0.00",
                "delivery_fee": "0.00",
                "total": "0.00",
            })
        return Response(cart_summary(cart))

    def delete(self, request):
        cart = get_active_cart(request.user)
        if cart:
            cart.is_active = False
            cart.save(update_fields=["is_active", "updated_at"])
        return Response(status=status.HTTP_204_NO_CONTENT)


class CartItemAddView(APIView):
    permission_classes = [IsAuthenticated]

    @transaction.atomic
    def post(self, request):
        serializer = CartItemAddSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        menu_item = serializer.validated_data["menu_item"]
        quantity = serializer.validated_data["quantity"]
        cart = get_active_cart(request.user)

        if cart and cart.restaurant_id and cart.restaurant_id != menu_item.restaurant_id:
            return Response(
                {
                    "code": "cart_restaurant_mismatch",
                    "detail": "A cart can contain items from one restaurant. Clear the cart before choosing another restaurant.",
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        if not cart:
            cart = Cart.objects.create(customer=request.user, restaurant=menu_item.restaurant)
        elif cart.restaurant_id is None:
            cart.restaurant = menu_item.restaurant
            cart.save(update_fields=["restaurant", "updated_at"])

        cart_item = cart.items.filter(menu_item=menu_item).first()
        if cart_item:
            new_quantity = cart_item.quantity + quantity
            if new_quantity > 20:
                return Response(
                    {"detail": "A maximum of 20 of one menu item can be added."},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            cart_item.quantity = new_quantity
            cart_item.unit_price_snapshot = menu_item.price
            cart_item.save(update_fields=["quantity", "unit_price_snapshot", "updated_at"])
        else:
            CartItem.objects.create(
                cart=cart,
                menu_item=menu_item,
                quantity=quantity,
                unit_price_snapshot=menu_item.price,
            )

        return Response(cart_summary(cart), status=status.HTTP_201_CREATED)


class CartItemDetailView(APIView):
    permission_classes = [IsAuthenticated]

    def patch(self, request, item_id):
        serializer = CartItemUpdateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        cart = get_active_cart(request.user)
        if not cart:
            return Response({"detail": "Your cart is empty."}, status=status.HTTP_404_NOT_FOUND)

        cart_item = cart.items.filter(pk=item_id).first()
        if not cart_item:
            return Response({"detail": "That item is not in your cart."}, status=status.HTTP_404_NOT_FOUND)

        cart_item.quantity = serializer.validated_data["quantity"]
        cart_item.save(update_fields=["quantity", "updated_at"])
        return Response(cart_summary(cart))

    def delete(self, request, item_id):
        cart = get_active_cart(request.user)
        if not cart:
            return Response(status=status.HTTP_204_NO_CONTENT)

        cart.items.filter(pk=item_id).delete()
        if not cart.items.exists():
            cart.is_active = False
            cart.save(update_fields=["is_active", "updated_at"])
        return Response(status=status.HTTP_204_NO_CONTENT)
