from django.contrib import admin

# Register your models here.
from django.contrib import admin

from .models import Cart, CartItem


class CartItemInline(admin.TabularInline):
    model = CartItem
    extra = 0
    readonly_fields = ("created_at", "updated_at")


@admin.register(Cart)
class CartAdmin(admin.ModelAdmin):
    list_display = ("id", "customer", "restaurant", "is_active", "updated_at")
    list_filter = ("is_active", "restaurant")
    search_fields = ("customer__username", "customer__email", "restaurant__name")
    inlines = (CartItemInline,)
