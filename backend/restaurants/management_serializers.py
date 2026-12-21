from rest_framework import serializers
from django.contrib.auth import get_user_model

from accounts.models import UserProfile
from .models import Restaurant


User = get_user_model()


class RestaurantManagementSerializer(serializers.ModelSerializer):
    manager = serializers.PrimaryKeyRelatedField(
        queryset=User.objects.filter(profile__role=UserProfile.Role.RESTAURANT_MANAGER),
        required=False,
        allow_null=True,
    )
    manager_id = serializers.IntegerField(read_only=True)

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
            "manager_id",
            "manager",
            "rating",
            "minimum_delivery_minutes",
            "maximum_delivery_minutes",
            "delivery_fee",
            "is_available",
        ]

    def validate(self, attrs):
        minimum = attrs.get("minimum_delivery_minutes", getattr(self.instance, "minimum_delivery_minutes", 20))
        maximum = attrs.get("maximum_delivery_minutes", getattr(self.instance, "maximum_delivery_minutes", 40))
        if maximum < minimum:
            raise serializers.ValidationError({"maximum_delivery_minutes": "Maximum delivery time must be at least the minimum delivery time."})
        return attrs

    def get_fields(self):
        fields = super().get_fields()
        request = self.context.get("request")
        if request and not (request.user.is_staff or request.user.is_superuser or getattr(getattr(request.user, "profile", None), "role", "") == UserProfile.Role.ADMIN):
            fields["manager"].read_only = True
        return fields
