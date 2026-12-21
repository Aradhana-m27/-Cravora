from django.contrib import admin

# Register your models here.
from django.contrib import admin

from .models import Coupon, Order, OrderItem, Payment


class OrderItemInline(admin.TabularInline):
    model = OrderItem
    extra = 0
    readonly_fields = ("line_total",)


@admin.register(Order)
class OrderAdmin(admin.ModelAdmin):
    list_display = ("order_number", "customer", "restaurant", "status", "payment_status", "total_amount", "created_at")
    list_filter = ("status", "payment_status", "restaurant", "created_at")
    search_fields = ("order_number", "customer__username", "customer__email", "restaurant__name")
    readonly_fields = ("order_number", "created_at", "updated_at")
    inlines = (OrderItemInline,)


@admin.register(Payment)
class PaymentAdmin(admin.ModelAdmin):
    list_display = ("order", "method", "amount", "status", "created_at")
    list_filter = ("method", "status")
    search_fields = ("order__order_number", "transaction_reference")


@admin.register(Coupon)
class CouponAdmin(admin.ModelAdmin):
    list_display = ("code", "discount_type", "discount_value", "starts_at", "expires_at", "is_active")
    list_filter = ("discount_type", "is_active")
    search_fields = ("code",)
