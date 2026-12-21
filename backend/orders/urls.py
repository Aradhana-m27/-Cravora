from django.urls import path

from .api_views import OrderDetailView, OrderListCreateView


urlpatterns = [
    path("", OrderListCreateView.as_view(), name="order-list-create"),
    path("<str:order_number>/", OrderDetailView.as_view(), name="order-detail"),
]
