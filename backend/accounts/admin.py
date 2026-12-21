from django.contrib import admin

# Register your models here.
from django.contrib import admin

from .models import Address, UserProfile


@admin.register(UserProfile)
class UserProfileAdmin(admin.ModelAdmin):
    list_display = ("user", "role", "phone_number", "created_at")
    list_filter = ("role",)
    search_fields = ("user__username", "user__email", "phone_number")


@admin.register(Address)
class AddressAdmin(admin.ModelAdmin):
    list_display = ("recipient_name", "user", "label", "city", "postal_code", "is_default")
    list_filter = ("label", "city", "is_default")
    search_fields = ("recipient_name", "user__username", "street_address", "postal_code")
