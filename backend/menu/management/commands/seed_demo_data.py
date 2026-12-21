from decimal import Decimal

from django.core.management.base import BaseCommand
from django.db import transaction

from menu.models import FoodCategory, MenuItem
from restaurants.models import Restaurant


CATEGORIES = [
    ("Cakes", "cakes", "Celebration cakes and sweet slices.", "assets/images/category-cakes.jpg"),
    ("Pastries", "pastries", "Flaky, buttery bakery favourites.", "assets/images/category-pastries.jpg"),
    ("Mains", "mains", "Comforting meals and generous plates.", "assets/images/category-mains.jpg"),
    ("Drinks", "drinks", "Coffee, tea, and refreshing drinks.", "assets/images/category-drinks.jpg"),
    ("Desserts", "desserts", "A sweet finish for any kind of day.", "assets/images/category-desserts.jpg"),
    ("Vegetarian", "vegetarian", "Fresh meals made around vegetables.", "assets/images/category-vegetarian.jpg"),
]

RESTAURANTS = [
    {
        "slug": "little-cherry-patisserie",
        "name": "Little Cherry Patisserie",
        "description": "Buttery pastries, berry tarts, and treats for every little celebration.",
        "cuisine_type": "Bakery and desserts",
        "image_path": "assets/images/hero-cherry-tart.jpg",
        "rating": Decimal("4.9"),
        "minimum_delivery_minutes": 20,
        "maximum_delivery_minutes": 30,
        "delivery_fee": Decimal("35.00"),
    },
    {
        "slug": "sunday-sauce-kitchen",
        "name": "Sunday Sauce Kitchen",
        "description": "Slow-simmered sauces and generous plates made for sharing.",
        "cuisine_type": "Italian comfort food",
        "image_path": "assets/images/popular-pasta.jpg",
        "rating": Decimal("4.8"),
        "minimum_delivery_minutes": 25,
        "maximum_delivery_minutes": 35,
        "delivery_fee": Decimal("40.00"),
    },
    {
        "slug": "golden-hour-cafe",
        "name": "Golden Hour Café",
        "description": "Slow coffee, iced favourites, and a sweet bite on the side.",
        "cuisine_type": "Cafe and drinks",
        "image_path": "assets/images/category-drinks.jpg",
        "rating": Decimal("4.7"),
        "minimum_delivery_minutes": 15,
        "maximum_delivery_minutes": 25,
        "delivery_fee": Decimal("25.00"),
    },
]

MENU_ITEMS = [
    {
        "restaurant": "little-cherry-patisserie",
        "category": "desserts",
        "slug": "cherry-berry-tart",
        "name": "Cherry Berry Tart",
        "description": "Buttery pastry filled with bright berries and silky cream.",
        "price": Decimal("349.00"),
        "image_path": "assets/images/popular-berry-tart.jpg",
        "is_vegetarian": True,
        "preparation_minutes": 20,
    },
    {
        "restaurant": "little-cherry-patisserie",
        "category": "pastries",
        "slug": "all-butter-croissant",
        "name": "All-Butter Croissant",
        "description": "Golden, flaky layers with a tender buttery centre.",
        "price": Decimal("189.00"),
        "image_path": "assets/images/category-pastries.jpg",
        "is_vegetarian": True,
        "preparation_minutes": 15,
    },
    {
        "restaurant": "little-cherry-patisserie",
        "category": "cakes",
        "slug": "berry-celebration-cake",
        "name": "Berry Celebration Cake",
        "description": "A soft celebration cake finished with fresh berries and cream.",
        "price": Decimal("549.00"),
        "image_path": "assets/images/category-cakes.jpg",
        "is_vegetarian": True,
        "preparation_minutes": 25,
    },
    {
        "restaurant": "little-cherry-patisserie",
        "category": "desserts",
        "slug": "chocolate-velvet-cake",
        "name": "Chocolate Velvet Cake",
        "description": "Soft chocolate layers with smooth, cocoa-rich frosting.",
        "price": Decimal("299.00"),
        "image_path": "assets/images/popular-chocolate-cake.jpg",
        "is_vegetarian": True,
        "preparation_minutes": 15,
    },
    {
        "restaurant": "sunday-sauce-kitchen",
        "category": "mains",
        "slug": "sunday-tomato-pasta",
        "name": "Sunday Tomato Pasta",
        "description": "Slow-simmered tomato sauce, parmesan, and fresh herbs.",
        "price": Decimal("429.00"),
        "image_path": "assets/images/popular-pasta.jpg",
        "is_vegetarian": True,
        "preparation_minutes": 25,
    },
    {
        "restaurant": "sunday-sauce-kitchen",
        "category": "vegetarian",
        "slug": "garden-vegetable-bake",
        "name": "Garden Vegetable Bake",
        "description": "Seasonal vegetables baked with tomato and fragrant herbs.",
        "price": Decimal("379.00"),
        "image_path": "assets/images/category-vegetarian.jpg",
        "is_vegetarian": True,
        "preparation_minutes": 30,
    },
    {
        "restaurant": "sunday-sauce-kitchen",
        "category": "desserts",
        "slug": "chocolate-velvet-cake",
        "name": "Chocolate Velvet Cake",
        "description": "Soft chocolate layers with smooth, cocoa-rich frosting.",
        "price": Decimal("299.00"),
        "image_path": "assets/images/popular-chocolate-cake.jpg",
        "is_vegetarian": True,
        "preparation_minutes": 15,
    },
    {
        "restaurant": "golden-hour-cafe",
        "category": "drinks",
        "slug": "golden-hour-iced-coffee",
        "name": "Golden Hour Iced Coffee",
        "description": "Chilled coffee with a creamy finish and a little sweetness.",
        "price": Decimal("189.00"),
        "image_path": "assets/images/category-drinks.jpg",
        "is_vegetarian": True,
        "preparation_minutes": 10,
    },
    {
        "restaurant": "golden-hour-cafe",
        "category": "desserts",
        "slug": "chocolate-velvet-cake",
        "name": "Chocolate Velvet Cake",
        "description": "Soft chocolate layers with smooth, cocoa-rich frosting.",
        "price": Decimal("299.00"),
        "image_path": "assets/images/popular-chocolate-cake.jpg",
        "is_vegetarian": True,
        "preparation_minutes": 15,
    },
]


class Command(BaseCommand):
    help = "Create or update Cravora's sample categories, restaurants, and menu items."

    @transaction.atomic
    def handle(self, *args, **options):
        categories = {}
        for name, slug, description, image_path in CATEGORIES:
            category, _ = FoodCategory.objects.update_or_create(
                slug=slug,
                defaults={
                    "name": name,
                    "description": description,
                    "image_path": image_path,
                    "is_active": True,
                },
            )
            categories[slug] = category

        restaurants = {}
        for restaurant_data in RESTAURANTS:
            restaurant, _ = Restaurant.objects.update_or_create(
                slug=restaurant_data["slug"],
                defaults={**restaurant_data, "is_available": True},
            )
            restaurants[restaurant_data["slug"]] = restaurant

        for item_data in MENU_ITEMS:
            item_values = {
                **item_data,
                "restaurant": restaurants[item_data["restaurant"]],
                "category": categories[item_data["category"]],
                "is_available": True,
            }
            MenuItem.objects.update_or_create(
                restaurant=item_values["restaurant"],
                slug=item_values["slug"],
                defaults=item_values,
            )

        self.stdout.write(
            self.style.SUCCESS(
                f"Sample data ready: {len(categories)} categories, "
                f"{len(restaurants)} restaurants, {len(MENU_ITEMS)} menu items."
            )
        )
