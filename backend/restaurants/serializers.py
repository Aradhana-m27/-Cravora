from rest_framework import serializers

from .models import Restaurant


class RestaurantSerializer(serializers.ModelSerializer):
    class Meta:
        model = Restaurant
        fields = [
            "id",
            "name",
            "slug",
            "description",
            "cuisine_type",
            "street_address",
            "city",
            "postal_code",
            "image_path",
            "rating",
            "minimum_delivery_minutes",
            "maximum_delivery_minutes",
            "delivery_fee",
            "is_available",
        ]
        read_only_fields = fields
