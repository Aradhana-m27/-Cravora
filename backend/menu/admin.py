from django.contrib import admin

# Register your models here.
from django.contrib import admin

from .models import FoodCategory, MenuItem, MenuItemOption


@admin.register(FoodCategory)
class FoodCategoryAdmin(admin.ModelAdmin):
    list_display = ("name", "slug", "is_active")
    list_filter = ("is_active",)
    search_fields = ("name",)
    prepopulated_fields = {"slug": ("name",)}


class MenuItemOptionInline(admin.TabularInline):
    model = MenuItemOption
    extra = 0


@admin.register(MenuItem)
class MenuItemAdmin(admin.ModelAdmin):
    list_display = ("name", "restaurant", "category", "price", "is_vegetarian", "is_available")
    list_filter = ("restaurant", "category", "is_vegetarian", "is_available")
    search_fields = ("name", "description", "restaurant__name")
    prepopulated_fields = {"slug": ("name",)}
    inlines = (MenuItemOptionInline,)
