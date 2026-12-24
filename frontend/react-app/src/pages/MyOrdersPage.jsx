import { useEffect, useMemo, useState } from "react";
import SiteHeader from "../components/SiteHeader.jsx";
import SiteFooter from "../components/SiteFooter.jsx";
import { api } from "../services/api.js";
import { imagePath } from "../services/assets.js";

const sampleCurrent = [{ sample_preview: true, order_number: "CRV-1048", restaurant_name: "Little Cherry Patisserie", status: "preparing", status_label: "Preparing", created_at: "2026-12-19T19:15:00+05:30", address_snapshot: { street_address: "12 Rose Garden Road", city: "Pune, Maharashtra", postal_code: "411001" }, total_amount: 872, items: [{ name_snapshot: "Cherry Berry Tart", quantity: 1 }, { name_snapshot: "All-Butter Croissant", quantity: 1 }, { name_snapshot: "Chocolate Velvet Cake", quantity: 1 }] }];
const samplePast = [{ sample_preview: true, restaurant_slug: "sunday-sauce-kitchen", order_number: "CRV-0982", restaurant_name: "Sunday Sauce Kitchen", status: "delivered", status_label: "Delivered", created_at: "2026-12-12T18:30:00+05:30", total_amount: 808, items: [{ name_snapshot: "Sunday Tomato Pasta", quantity: 1, image_path: "popular-pasta.jpg" }, { name_snapshot: "Garden Vegetable Bake", quantity: 1 }] }];
const stages = [["placed", "Order placed"], ["confirmed", "Confirmed"], ["preparing", "Preparing"], ["out_for_delivery", "On the way"], ["delivered", "Delivered"]];

function dateLabel(value) { return new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" }).format(new Date(value)); }
function statusClass(status) { return ["delivered", "confirmed", "ready"].includes(status) ? "badge-delivered" : status === "cancelled" ? "badge-error" : "badge-preparing"; }

function OrderProgress({ status }) {
  const progress = status === "ready" ? 3 : stages.findIndex(([key]) => key === status);
  return <ol className="order-progress" aria-label="Order progress">{stages.map(([key, label], index) => <li key={key} className={index < progress || status === "delivered" ? "is-complete" : index === progress ? "is-current" : ""} aria-current={index === progress && status !== "delivered" ? "step" : undefined}><span className="progress-dot">{index < progress || status === "delivered" ? "✓" : index + 1}</span><span>{label}</span></li>)}</ol>;
}

function CurrentOrder({ order }) {
  const items = order.items.map((item) => `${item.name_snapshot} × ${item.quantity}`).join(" · ");
  const address = order.sample_preview ? "12 Rose Garden Road, Pune, Maharashtra 411001" : order.address_snapshot ? [order.address_snapshot.street_address, order.address_snapshot.city, order.address_snapshot.postal_code].filter(Boolean).join(", ") : "Address saved with order";
  return <section className="current-order-card" data-order-number={order.order_number}><div className="order-card-heading"><div><span className="restaurant-cuisine">{order.sample_preview ? "CURRENT ORDER · SAMPLE PREVIEW" : `ORDER · ${order.order_number}`}</span><h2>{order.restaurant_name}</h2><p>{order.sample_preview ? <>Order <strong>#{order.order_number}</strong> · 19 Dec 2026, 7:15 PM</> : `Placed ${dateLabel(order.created_at)}`}</p></div><span className={`badge ${statusClass(order.status)}`}>{order.status_label}</span></div><OrderProgress status={order.status} /><div className="current-order-details"><div><span className="order-detail-label">IN THIS ORDER</span><p>{items}</p></div><div><span className="order-detail-label">DELIVERY ADDRESS</span><p>{address}</p></div><div className="current-order-total"><span className="order-detail-label">{order.sample_preview ? "SAMPLE TOTAL" : "ORDER TOTAL"}</span><strong>₹{Number(order.total_amount).toFixed(0)}</strong></div></div></section>;
}

function PastOrder({ order }) {
  const firstItem = order.items[0];
  const restaurantSlug = order.restaurant_slug || order.restaurant_name.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  return <article className="past-order-card" data-order-number={order.order_number}><img src={imagePath(firstItem?.image_path)} alt={firstItem?.name_snapshot || "Food from a past order"} /><div className="past-order-info"><div className="past-order-heading"><div><span className="restaurant-cuisine">{order.sample_preview ? `SAMPLE ORDER · #${order.order_number}` : `ORDER · ${order.order_number}`}</span><h3>{order.restaurant_name}</h3></div><span className={`badge ${statusClass(order.status)}`}>{order.status_label}</span></div><p>{order.items.map((item) => `${item.name_snapshot} × ${item.quantity}`).join(" · ")}</p><span className="past-order-date">{order.sample_preview ? "12 Dec 2026 · Sample total" : dateLabel(order.created_at)} ₹{Number(order.total_amount).toFixed(0)}</span></div><div className="past-order-actions"><button type="button" className="btn btn-outline" disabled aria-disabled="true">Reorder coming soon</button><a className="text-link" href={`restaurant-menu.html?restaurant=${encodeURIComponent(restaurantSlug)}`}>View menu →</a></div></article>;
}

export default function MyOrdersPage() {
  const [orders, setOrders] = useState([...sampleCurrent, ...samplePast]);
  const [intro, setIntro] = useState("Keep an eye on what’s on its way and revisit a past favourite.");
  const [note, setNote] = useState("Orders and delivery progress shown here are sample content. Your account and order history will be connected later.");
  const [live, setLive] = useState(false);

  useEffect(() => {
    if (!api.getToken()) { setNote("Sign in to see your account’s order history. The orders above are sample previews."); return; }
    let cancelled = false;
    Promise.all([api.get("/orders/"), api.get("/auth/me/")]).then(([accountOrders, user]) => {
      if (cancelled) return;
      setOrders(accountOrders);
      setIntro(`Welcome back, ${user.full_name}. Here are your orders.`);
      setNote("Orders loaded from your Cravora account.");
      setLive(true);
    }).catch((error) => { if (!cancelled) setNote(`${error.message} Sample orders are shown for preview.`); });
    return () => { cancelled = true; };
  }, []);

  const activeOrders = useMemo(() => orders.filter((order) => !["delivered", "cancelled"].includes(order.status)), [orders]);
  const completedOrders = useMemo(() => orders.filter((order) => ["delivered", "cancelled"].includes(order.status)), [orders]);

  useEffect(() => {
    const requestedOrder = new URLSearchParams(window.location.search).get("order");
    if (!requestedOrder) return;
    document.querySelector(`[data-order-number="${CSS.escape(requestedOrder)}"]`)?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [orders]);

  return (
    <div className="orders-page"><SiteHeader active="orders" /><main className="orders-content"><section className="orders-section" aria-labelledby="orders-title"><div className="orders-page-heading"><span className="eyebrow">GOOD THINGS, ORDERED</span><h1 id="orders-title">My orders</h1><p>{intro}</p></div>
      <div>{activeOrders.length ? activeOrders.map((order) => <CurrentOrder key={order.order_number} order={order} />) : <div className="orders-empty-state"><h2>No current orders</h2><p>When you place an order, you can follow its progress here.</p><a href="restaurants.html" className="btn btn-primary">Explore restaurants</a></div>}</div>
      {completedOrders.length > 0 && <section className="past-orders-section" aria-labelledby="past-orders-title"><div className="section-heading"><div><span className="eyebrow">A LITTLE NOSTALGIA</span><h2 id="past-orders-title">Past orders</h2></div></div><div>{completedOrders.map((order) => <PastOrder key={order.order_number} order={order} />)}</div></section>}
      <p className="orders-sample-note">{live ? note : note}</p>
    </section></main><SiteFooter /></div>
  );
}
