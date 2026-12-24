import { useEffect, useState } from "react";
import SiteHeader from "../components/SiteHeader.jsx";
import SiteFooter from "../components/SiteFooter.jsx";
import { api } from "../services/api.js";

function money(amount) { return `₹${Number(amount).toFixed(0)}`; }

export default function CheckoutPage() {
  const [cart, setCart] = useState({ items: [{ name: "Cherry Berry Tart", quantity: 1, line_total: 349 }, { name: "All-Butter Croissant", quantity: 1, line_total: 189 }, { name: "Chocolate Velvet Cake", quantity: 1, line_total: 299 }], subtotal: 837, delivery_fee: 35, total: 872 });
  const [ready, setReady] = useState(false);
  const [message, setMessage] = useState("");
  const [form, setForm] = useState({ recipient_name: "", phone_number: "", street_address: "", city: "", postal_code: "", delivery_instructions: "", payment_method: "cash" });

  useEffect(() => {
    if (!api.getToken()) { setMessage("Sign in and add items before you continue to checkout."); return; }
    let cancelled = false;
    api.get("/cart/").then((result) => {
      if (cancelled) return;
      if (!result.items?.length) { setMessage("Your cart is empty. Add something before placing an order."); return; }
      setCart(result);
      setReady(true);
    }).catch((error) => { if (!cancelled) setMessage(error.message); });
    return () => { cancelled = true; };
  }, []);

  function update(event) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  }

  async function submit(event) {
    event.preventDefault();
    if (!ready) return;
    setReady(false);
    setMessage("Placing your sample order…");
    try {
      const order = await api.post("/orders/", form);
      setMessage(`Order ${order.order_number} was created. Opening your orders…`);
      window.setTimeout(() => { window.location.href = `my-orders.html?order=${encodeURIComponent(order.order_number)}`; }, 700);
    } catch (error) { setMessage(error.message); setReady(true); }
  }

  const textField = (label, name, props = {}) => <div className="form-group"><label htmlFor={name}>{label}</label><input id={name} name={name} value={form[name]} onChange={update} {...props} required /></div>;

  return (
    <div className="checkout-page">
      <SiteHeader />
      <main className="checkout-content"><section className="checkout-section" aria-labelledby="checkout-title">
        <div className="checkout-page-heading"><a href="cart.html" className="cart-back-link">← Back to cart</a><span className="eyebrow">ALMOST TIME TO ENJOY</span><h1 id="checkout-title">Checkout</h1><p>Review your delivery details and payment choice.</p></div>
        <div className="checkout-layout">
          <form className="checkout-form" id="checkout-form" onSubmit={submit}>
            <section className="checkout-panel" aria-labelledby="contact-heading"><div className="checkout-panel-heading"><span className="checkout-step-number">01</span><div><h2 id="contact-heading">Contact details</h2><p>Where can the restaurant reach you?</p></div></div><div className="checkout-fields two-column-fields">{textField("Full name", "recipient_name", { autoComplete: "name", placeholder: "Your name" })}{textField("Phone number", "phone_number", { type: "tel", autoComplete: "tel", placeholder: "Your phone number" })}</div></section>
            <section className="checkout-panel" aria-labelledby="address-heading"><div className="checkout-panel-heading"><span className="checkout-step-number">02</span><div><h2 id="address-heading">Delivery address</h2><p>Choose where your order should arrive.</p></div></div>{textField("Street address", "street_address", { autoComplete: "street-address", placeholder: "House number and street" })}<div className="checkout-fields two-column-fields">{textField("City", "city", { autoComplete: "address-level2", placeholder: "City" })}{textField("Postal code", "postal_code", { inputMode: "numeric", autoComplete: "postal-code", placeholder: "Postal code" })}</div><div className="form-group"><label htmlFor="delivery_instructions">Delivery instructions <span>(optional)</span></label><textarea id="delivery_instructions" name="delivery_instructions" rows="3" placeholder="Anything the delivery person should know?" value={form.delivery_instructions} onChange={update} /></div></section>
            <fieldset className="checkout-panel payment-panel"><legend className="checkout-panel-heading"><span className="checkout-step-number">03</span><span><strong>Payment method</strong><small>Choose how you’d like to pay.</small></span></legend><div className="payment-options">{[["upi", "↗", "UPI", "Payment simulation"], ["card", "▤", "Debit or credit card", "Payment simulation"], ["cash", "₹", "Cash on delivery", "Pay when your order arrives"]].map(([value, icon, title, description]) => <label className="payment-option" key={value}><input type="radio" name="payment_method" value={value} checked={form.payment_method === value} onChange={update} /><span className="payment-option-icon" aria-hidden="true">{icon}</span><span><strong>{title}</strong><small>{description}</small></span></label>)}</div></fieldset>
          </form>
          <aside className="checkout-summary" aria-labelledby="checkout-summary-title"><span className="restaurant-cuisine">SAMPLE ORDER · LITTLE CHERRY PATISSERIE</span><h2 id="checkout-summary-title">Your order</h2><div className="checkout-summary-items">{cart.items.map((item, index) => <div key={item.id || `${item.name}-${index}`}><span>{item.name} × {item.quantity}</span><strong>{money(item.line_total)}</strong></div>)}</div><div className="checkout-summary-totals"><div><span>Subtotal</span><strong>{money(cart.subtotal)}</strong></div><div><span>Delivery fee</span><strong>{money(cart.delivery_fee)}</strong></div><div><span>Tax</span><strong>₹0</strong></div></div><div className="checkout-grand-total"><span>Estimated total</span><strong>{money(cart.total)}</strong></div><p className="checkout-simulation-note">Payment options are an educational simulation and do not charge a real account.</p><p className="checkout-message" role="status" aria-live="polite">{message}</p><button type="submit" form="checkout-form" className="btn btn-primary checkout-submit" disabled={!ready} aria-disabled={!ready}>Place order</button><a href="cart.html" className="cart-continue-link">Review your cart</a></aside>
        </div>
      </section></main>
      <SiteFooter />
    </div>
  );
}
