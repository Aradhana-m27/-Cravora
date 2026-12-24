import { useEffect, useState } from "react";
import SiteHeader from "../components/SiteHeader.jsx";
import SiteFooter from "../components/SiteFooter.jsx";
import { api } from "../services/api.js";
import { imagePath } from "../services/assets.js";

const featuredDishes = {
  "berry-tart": { apiSlug: "cherry-berry-tart", restaurantSlug: "little-cherry-patisserie", name: "Cherry Berry Tart", image: "popular-berry-tart.jpg", alt: "Fresh berry tart with a golden pastry crust", label: "BESTSELLER · SWEET FAVOURITE", description: "Buttery pastry filled with bright berries and silky cream.", price: 349, rating: "4.9", time: "20–25 minutes" },
  "tomato-pasta": { apiSlug: "sunday-tomato-pasta", restaurantSlug: "sunday-sauce-kitchen", name: "Sunday Tomato Pasta", image: "popular-pasta.jpg", alt: "A plate of pasta finished with sauce and herbs", label: "CHEF’S PICK · COMFORT FOOD", description: "Slow-simmered tomato sauce, parmesan, and fresh herbs.", price: 429, rating: "4.8", time: "25–30 minutes" },
  "chocolate-cake": { apiSlug: "chocolate-velvet-cake", restaurantSlug: "little-cherry-patisserie", name: "Chocolate Velvet Cake", image: "popular-chocolate-cake.jpg", alt: "A rich chocolate cake topped with chocolate cream", label: "SWEET FAVOURITE · DESSERT", description: "Soft chocolate layers with a smooth, cocoa-rich frosting.", price: 299, rating: "4.9", time: "20–25 minutes" }
};

export default function FoodDetailsPage() {
  const requested = new URLSearchParams(window.location.search).get("item");
  const [dish, setDish] = useState({ ...(featuredDishes[requested] || featuredDishes["berry-tart"]) });
  const [message, setMessage] = useState("");
  const isAvailable = dish.isAvailable;

  useEffect(() => {
    const selected = featuredDishes[requested] || featuredDishes["berry-tart"];
    let cancelled = false;
    api.get(`/menu/items/${encodeURIComponent(selected.apiSlug)}/?restaurant=${encodeURIComponent(selected.restaurantSlug)}`)
      .then((item) => {
        if (cancelled) return;
        setDish({
          ...selected,
          menuItemId: item.id,
          isAvailable: item.is_available && item.restaurant.is_available,
          name: item.name,
          image: item.image_path || selected.image,
          alt: `${item.name} from ${item.restaurant.name}`,
          description: item.description,
          price: Number(item.price).toFixed(0),
          rating: item.restaurant.rating,
          time: `${item.preparation_minutes} minutes`
        });
      })
      .catch(() => {});
    return () => { cancelled = true; };
  }, [requested]);

  async function addToCart() {
    if (!dish.menuItemId || !isAvailable) return;
    if (!api.getToken()) {
      setMessage(<>Sign in to add this dish. <a href="login.html">Sign in</a></>);
      return;
    }
    setMessage("Adding your dish…");
    try {
      await api.post("/cart/items/", { menu_item_id: dish.menuItemId, quantity: 1 });
      setMessage("Added to cart. Opening your basket…");
      window.setTimeout(() => { window.location.href = "cart.html"; }, 500);
    } catch (error) { setMessage(error.message); }
  }

  return (
    <div className="food-detail-page">
      <SiteHeader />
      <main>
        <section className="dish-hero" aria-labelledby="dish-hero-title" style={{ backgroundImage: `linear-gradient(90deg, rgba(42, 19, 24, 0.78), rgba(42, 19, 24, 0.18)), url("${imagePath(dish.image)}")` }}>
          <div className="dish-hero-overlay"><div className="dish-hero-inner"><a className="dish-back-link" href="index.html">← Back to home</a><span className="eyebrow">{isAvailable === false ? "CURRENTLY UNAVAILABLE" : dish.label}</span><h1 id="dish-hero-title">{dish.name}</h1><p>{dish.description}</p></div></div>
        </section>
        <section className="dish-detail-section" aria-labelledby="dish-name">
          <div className="dish-detail-layout">
            <div className="dish-story"><span className="eyebrow">MADE FOR YOUR CRAVINGS</span><h2 id="dish-name">{dish.name}</h2><p>{dish.description}</p><div className="dish-facts"><span className="rating">★ {dish.rating} · Sample rating</span><span className="dish-fact">⏱ <span>{dish.time}</span></span></div></div>
            <aside className="dish-order-card" aria-label="Dish order summary"><span className="dish-order-label">YOUR PICK</span><h2>{dish.name}</h2><p className="dish-order-note">Price shown is a sample while Cravora’s menu is being built.</p><strong className="dish-detail-price">₹{dish.price}</strong><button className="btn btn-primary" type="button" disabled={!dish.menuItemId || !isAvailable} aria-disabled={!dish.menuItemId || !isAvailable} onClick={addToCart}>{isAvailable === false ? "Currently unavailable" : "Add to cart"}</button><p className="dish-action-message" role="status" aria-live="polite">{message || (isAvailable === false ? "This item is visible in the menu but unavailable at the moment." : "")}</p></aside>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
