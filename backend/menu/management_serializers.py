from rest_framework import serializers

from .models import FoodCategory, MenuItem


class MenuItemManagementSerializer(serializers.ModelSerializer):
    class Meta:
        model = MenuItem
        fields = [
            "id",
            "restaurant",
            "category",
            "name",
            "slug",
            "description",
            "price",
            "image_path",
            "is_vegetarian",
            "is_available",
            "preparation_minutes",
        ]


class FoodCategoryManagementSerializer(serializers.ModelSerializer):
    class Meta:
        model = FoodCategory
        fields = ["id", "name", "slug", "description", "image_path", "is_active"]
