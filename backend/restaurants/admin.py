from django.contrib import admin

# Register your models here.
from django.contrib import admin

from .models import Restaurant


@admin.register(Restaurant)
class RestaurantAdmin(admin.ModelAdmin):
    list_display = ("name", "cuisine_type", "city", "rating", "is_available", "manager")
    list_filter = ("is_available", "city", "cuisine_type")
    search_fields = ("name", "description", "city")
    prepopulated_fields = {"slug": ("name",)}
