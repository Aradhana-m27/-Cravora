from rest_framework import serializers

from menu.models import MenuItem


class CartItemAddSerializer(serializers.Serializer):
    menu_item_id = serializers.PrimaryKeyRelatedField(
        source="menu_item",
        queryset=MenuItem.objects.filter(is_available=True, restaurant__is_available=True),
    )
    quantity = serializers.IntegerField(min_value=1, max_value=20, default=1)


class CartItemUpdateSerializer(serializers.Serializer):
    quantity = serializers.IntegerField(min_value=1, max_value=20)
