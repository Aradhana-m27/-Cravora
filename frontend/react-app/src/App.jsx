import HomePage from "./pages/HomePage.jsx";
import RestaurantsPage from "./pages/RestaurantsPage.jsx";
import RestaurantMenuPage from "./pages/RestaurantMenuPage.jsx";
import FoodDetailsPage from "./pages/FoodDetailsPage.jsx";
import CartPage from "./pages/CartPage.jsx";
import CheckoutPage from "./pages/CheckoutPage.jsx";
import AuthPage from "./pages/AuthPage.jsx";
import MyOrdersPage from "./pages/MyOrdersPage.jsx";
import AdminDashboardPage from "./pages/AdminDashboardPage.jsx";

export default function App() {
  const page = window.location.pathname.split("/").filter(Boolean).pop();
  if (!page || page === "index.html") return <HomePage />;
  if (page === "restaurants.html") return <RestaurantsPage />;
  if (page === "restaurant-menu.html") return <RestaurantMenuPage />;
  if (page === "food-details.html") return <FoodDetailsPage />;
  if (page === "cart.html") return <CartPage />;
  if (page === "checkout.html") return <CheckoutPage />;
  if (page === "login.html") return <AuthPage />;
  if (page === "register.html") return <AuthPage registering />;
  if (page === "my-orders.html") return <MyOrdersPage />;
  if (page === "admin-dashboard.html") return <AdminDashboardPage />;
  return null;
}
