from rest_framework import serializers

from restaurants.models import Restaurant

from .models import FoodCategory, MenuItem, MenuItemOption


class FoodCategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = FoodCategory
        fields = ["id", "name", "slug", "description", "image_path"]
        read_only_fields = fields


class RestaurantSummarySerializer(serializers.ModelSerializer):
    class Meta:
        model = Restaurant
        fields = ["id", "name", "slug", "image_path", "rating", "is_available"]
        read_only_fields = fields


class MenuItemOptionSerializer(serializers.ModelSerializer):
    class Meta:
        model = MenuItemOption
        fields = ["id", "name", "additional_price"]
        read_only_fields = fields


class MenuItemSerializer(serializers.ModelSerializer):
    restaurant = RestaurantSummarySerializer(read_only=True)
    category = FoodCategorySerializer(read_only=True)
    options = MenuItemOptionSerializer(many=True, read_only=True)

    class Meta:
        model = MenuItem
        fields = [
            "id",
            "name",
            "slug",
            "description",
            "price",
            "image_path",
            "is_vegetarian",
            "is_available",
            "preparation_minutes",
            "restaurant",
            "category",
            "options",
        ]
        read_only_fields = fields
