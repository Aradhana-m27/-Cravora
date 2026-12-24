import { useAuth } from "../context/AuthContext.jsx";

export default function SiteHeader({ active = "home", authLabel = "Login", authHref = "login.html" }) {
  const { token, signOut } = useAuth();

  return (
    <header className="navbar">
      <a href="index.html" className="logo">Cravora<span>.</span></a>
      <nav className="nav-links">
        <a href="index.html" className={active === "home" ? "active" : ""}>Home</a>
        <a href="restaurants.html" className={active === "restaurants" ? "active" : ""}>Restaurants</a>
        <a href="my-orders.html" className={active === "orders" ? "active" : ""}>My Orders</a>
        <a href="admin-dashboard.html" className="admin-portal-link"><span aria-hidden="true">♙</span> Admin Portal</a>
      </nav>
      <div className="nav-actions">
        <a href="cart.html" className={`cart-link${active === "cart" ? " active" : ""}`} aria-current={active === "cart" ? "page" : undefined}>🛒 Cart</a>
        {token ? (
          <>
            <a href="my-orders.html" className="btn btn-outline">My account</a>
            <button className="btn btn-outline sign-out-button" type="button" onClick={signOut}>Sign out</button>
          </>
        ) : <a href={authHref} className="btn btn-outline">{authLabel}</a>}
      </div>
    </header>
  );
}
