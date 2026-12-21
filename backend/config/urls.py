"""
URL configuration for config project.

The `urlpatterns` list routes URLs to views. For more information please see:
    https://docs.djangoproject.com/en/6.1/topics/http/urls/
Examples:
Function views
    1. Add an import:  from my_app import views
    2. Add a URL to urlpatterns:  path('', views.home, name='home')
Class-based views
    1. Add an import:  from other_app.views import Home
    2. Add a URL to urlpatterns:  path('', Home.as_view(), name='home')
Including another URLconf
    1. Import the include() function: from django.urls import include, path
    2. Add a URL to urlpatterns:  path('blog/', include('blog.urls'))
"""
from django.contrib import admin
from django.urls import include, path
from orders.admin_api_views import AdminDashboardSummaryView

urlpatterns = [
    path('admin/', admin.site.urls),
    path('api/auth/', include('accounts.urls')),
    path('api/restaurants/', include('restaurants.urls')),
    path('api/menu/', include('menu.urls')),
    path('api/cart/', include('cart.urls')),
    path('api/orders/', include('orders.urls')),
    path('api/manage/', include('restaurants.management_urls')),
    path('api/manage/', include('menu.management_urls')),
    path('api/manage/', include('orders.management_urls')),
    path('api/manage/', include('accounts.admin_management_urls')),
    path('api/manage/', include('orders.admin_management_urls')),
    path('api/admin/dashboard/', AdminDashboardSummaryView.as_view(), name='admin-dashboard-summary'),
]
