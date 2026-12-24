import { useEffect, useState } from "react";
import SiteHeader from "../components/SiteHeader.jsx";
import SiteFooter from "../components/SiteFooter.jsx";
import { api } from "../services/api.js";
import { imagePath } from "../services/assets.js";

const previewCart = {
  restaurant: { name: "Little Cherry Patisserie" }, subtotal: 837, delivery_fee: 35, total: 872,
  items: [
    { id: "preview-1", name: "Cherry Berry Tart", category: "DESSERTS", description: "Buttery pastry, bright berries, and silky cream.", image_path: "popular-berry-tart.jpg", quantity: 1, unit_price: 349 },
    { id: "preview-2", name: "All-Butter Croissant", category: "PASTRIES", description: "Golden, flaky layers with a tender buttery centre.", image_path: "category-pastries.jpg", quantity: 1, unit_price: 189 },
    { id: "preview-3", name: "Chocolate Velvet Cake", category: "DESSERTS", description: "Soft chocolate layers with cocoa-rich frosting.", image_path: "popular-chocolate-cake.jpg", quantity: 1, unit_price: 299 }
  ]
};

function money(amount) { return `₹${Number(amount).toFixed(0)}`; }

function CartItem({ item, live, onChange }) {
  return (
    <article className="cart-item">
      <img src={imagePath(item.image_path)} alt={item.name} />
      <div className="cart-item-info"><span className="menu-item-category">{item.category || "MENU ITEM"}</span><h3>{item.name}</h3><p>{item.description || "Made with care by the restaurant."}</p><button type="button" className="cart-remove" disabled={!live} onClick={() => onChange(item, "remove")}>Remove</button></div>
      <div className="cart-item-actions"><strong>{money(item.unit_price)}</strong><div className="quantity-control" aria-label={`Quantity ${item.quantity}`}><button type="button" disabled={!live} aria-label={`Decrease ${item.name} quantity`} onClick={() => onChange(item, "decrease")}>−</button><span>{item.quantity}</span><button type="button" disabled={!live} aria-label={`Increase ${item.name} quantity`} onClick={() => onChange(item, "increase")}>+</button></div></div>
    </article>
  );
}

export default function CartPage() {
  const [cart, setCart] = useState(previewCart);
  const [live, setLive] = useState(false);
  const [note, setNote] = useState("Sample basket preview · sign in to load your account cart");
  const [error, setError] = useState("");

  async function loadCart() {
    if (!api.getToken()) {
      setNote("Sign in to load your account cart. The sample basket is shown below for preview.");
      setLive(false);
      return;
    }
    try {
      const result = await api.get("/cart/");
      setCart(result);
      setLive(true);
      setNote("This basket is loaded from your Cravora account.");
    } catch (requestError) {
      setLive(false);
      setNote(`${requestError.message} The sample basket is shown below for preview.`);
    }
  }

  useEffect(() => { loadCart(); }, []);

  async function changeItem(item, action) {
    setError("");
    try {
      if (action === "remove" || (action === "decrease" && item.quantity <= 1)) await api.delete(`/cart/items/${item.id}/`);
      else await api.patch(`/cart/items/${item.id}/`, { quantity: item.quantity + (action === "increase" ? 1 : -1) });
      await loadCart();
    } catch (requestError) { setError(requestError.message); }
  }

  const items = cart.items || [];
  const count = items.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <div className="cart-page">
      <SiteHeader active="cart" />
      <main className="cart-content"><section className="cart-section" aria-labelledby="cart-title">
        <div className="cart-page-heading"><div><a href="restaurants.html" className="cart-back-link">← Continue shopping</a><span className="eyebrow">A LITTLE SOMETHING DELICIOUS</span><h1 id="cart-title">Your cart</h1><p className="cart-preview-note">{note}</p></div><span className="cart-count-badge">{live ? `${count} ${count === 1 ? "item" : "items"}` : "3 sample items"}</span></div>
        <div className="cart-layout">
          <div className="cart-items-panel"><div className="cart-restaurant-heading"><span className="round-icon" aria-hidden="true">✦</span><div><span className="restaurant-cuisine">YOUR ORDER IS FROM</span><h2>{cart.restaurant?.name || "Little Cherry Patisserie"}</h2></div></div>
            <div>{items.length ? items.map((item) => <CartItem key={item.id} item={item} live={live} onChange={changeItem} />) : <div className="cart-empty-state"><span className="cart-empty-icon">♡</span><h3>Your basket is empty</h3><p>Explore restaurants and add something you love.</p><a href="restaurants.html" className="btn btn-primary">Browse restaurants</a></div>}</div>
            {error && <p className="cart-preview-note" role="status">{error}</p>}
          </div>
          <aside className="cart-summary" aria-labelledby="cart-summary-title"><h2 id="cart-summary-title">Order summary</h2><div className="cart-summary-lines"><div><span>Subtotal</span><strong>{money(live ? cart.subtotal : 837)}</strong></div><div><span>{live ? "Delivery fee" : "Sample delivery fee"}</span><strong>{money(live ? cart.delivery_fee : 35)}</strong></div><div><span>Discount</span><strong>₹0</strong></div></div>
            <form className="cart-coupon-form"><label htmlFor="coupon-code">Have a coupon?</label><div><input id="coupon-code" type="text" placeholder="Enter code" disabled /><button type="button" className="btn btn-outline" disabled>Apply</button></div></form>
            <div className="cart-total-row"><span>Estimated total</span><strong>{money(live ? cart.total : 872)}</strong></div><p className="cart-summary-note">Final charges will be calculated securely when checkout is connected.</p><a href={live && items.length ? "checkout.html" : "#"} onClick={(event) => { if (!live || !items.length) event.preventDefault(); }} className="btn btn-primary cart-checkout-button" aria-disabled={!live || !items.length}>{live && items.length ? "Proceed to checkout" : "Checkout unavailable"}</a><a href="restaurants.html" className="cart-continue-link">Add something else →</a>
          </aside>
        </div>
      </section></main>
      <SiteFooter />
    </div>
  );
}
