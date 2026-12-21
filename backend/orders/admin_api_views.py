from django.db.models import Sum
from django.utils import timezone
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.models import UserProfile
from accounts.permissions import IsAdministrator
from restaurants.models import Restaurant
from .models import Order
from .serializers import OrderReadSerializer


class AdminDashboardSummaryView(APIView):
    permission_classes = [IsAdministrator]

    def get(self, request):
        today = timezone.localdate()
        todays_orders = Order.objects.filter(created_at__date=today)
        todays_sales = todays_orders.filter(status=Order.Status.DELIVERED).aggregate(total=Sum("total_amount"))["total"] or 0
        recent_orders = Order.objects.select_related("customer", "restaurant").prefetch_related("items")[:8]

        return Response({
            "orders_today": todays_orders.count(),
            "sales_today": str(todays_sales),
            "restaurants": Restaurant.objects.count(),
            "available_restaurants": Restaurant.objects.filter(is_available=True).count(),
            "customers": UserProfile.objects.filter(role=UserProfile.Role.CUSTOMER).count(),
            "recent_orders": OrderReadSerializer(recent_orders, many=True).data,
        })
