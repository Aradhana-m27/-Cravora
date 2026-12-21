from django.db import models

# Create your models here.
from django.conf import settings
from django.core.validators import MaxValueValidator, MinValueValidator
from django.db import models


class Restaurant(models.Model):
    name = models.CharField(max_length=160)
    slug = models.SlugField(max_length=180, unique=True)
    description = models.TextField(blank=True)
    cuisine_type = models.CharField(max_length=100)
    street_address = models.CharField(max_length=255, blank=True)
    city = models.CharField(max_length=100, blank=True)
    postal_code = models.CharField(max_length=20, blank=True)
    image_path = models.CharField(
        max_length=255,
        blank=True,
        help_text="Image path relative to the frontend folder, such as assets/images/restaurant.jpg.",
    )
    manager = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="managed_restaurants",
    )
    rating = models.DecimalField(
        max_digits=2,
        decimal_places=1,
        default=0,
        validators=[MinValueValidator(0), MaxValueValidator(5)],
    )
    minimum_delivery_minutes = models.PositiveSmallIntegerField(default=20)
    maximum_delivery_minutes = models.PositiveSmallIntegerField(default=40)
    delivery_fee = models.DecimalField(max_digits=8, decimal_places=2, default=0)
    is_available = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["name"]
        constraints = [
            models.CheckConstraint(
                condition=models.Q(delivery_fee__gte=0),
                name="restaurant_delivery_fee_nonnegative",
            ),
            models.CheckConstraint(
                condition=models.Q(maximum_delivery_minutes__gte=models.F("minimum_delivery_minutes")),
                name="restaurant_delivery_range_valid",
            ),
        ]

    def __str__(self):
        return self.name
