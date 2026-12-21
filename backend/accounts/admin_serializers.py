from rest_framework import serializers

from django.contrib.auth import get_user_model


User = get_user_model()


class AdminCustomerSerializer(serializers.ModelSerializer):
    role = serializers.SerializerMethodField()
    phone_number = serializers.SerializerMethodField()
    order_count = serializers.IntegerField(read_only=True)

    class Meta:
        model = User
        fields = ["id", "username", "email", "first_name", "last_name", "role", "phone_number", "is_active", "date_joined", "order_count"]
        read_only_fields = ["id", "username", "email", "first_name", "last_name", "role", "phone_number", "date_joined", "order_count"]

    def get_role(self, user):
        profile = getattr(user, "profile", None)
        return profile.get_role_display() if profile else ("Administrator" if user.is_staff else "Customer")

    def get_phone_number(self, user):
        profile = getattr(user, "profile", None)
        return profile.phone_number if profile else ""
