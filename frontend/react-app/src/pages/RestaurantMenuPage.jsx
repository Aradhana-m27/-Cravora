import { useEffect, useMemo, useState } from "react";
import SiteHeader from "../components/SiteHeader.jsx";
import SiteFooter from "../components/SiteFooter.jsx";
import { api } from "../services/api.js";
import { imagePath } from "../services/assets.js";

const sampleRestaurants = {
  "little-cherry-patisserie": { name: "Little Cherry Patisserie", cuisine: "BAKERY · DESSERTS", description: "Buttery pastries, berry tarts, and treats for every little celebration.", image: "hero-cherry-tart.jpg", rating: "4.9", time: "20–30 min", fee: 35 },
  "sunday-sauce-kitchen": { name: "Sunday Sauce Kitchen", cuisine: "ITALIAN · COMFORT FOOD", description: "Slow-simmered sauces and generous plates made for sharing.", image: "popular-pasta.jpg", rating: "4.8", time: "25–35 min", fee: 40 },
  "golden-hour-cafe": { name: "Golden Hour Café", cuisine: "CAFÉ · DRINKS", description: "Slow coffee, iced favourites, and a sweet bite on the side.", image: "category-drinks.jpg", rating: "4.7", time: "15–25 min", fee: 25 }
};

const sampleItems = [
  ["little-cherry-patisserie", "Cherry Berry Tart", "cherry-berry-tart", "Desserts", "Buttery pastry filled with bright berries and silky cream.", 349, "popular-berry-tart.jpg"],
  ["little-cherry-patisserie", "All-Butter Croissant", "all-butter-croissant", "Pastries", "Golden, flaky layers with a tender buttery centre.", 189, "category-pastries.jpg"],
  ["little-cherry-patisserie", "Chocolate Velvet Cake", "chocolate-velvet-cake", "Desserts", "Soft chocolate layers with smooth, cocoa-rich frosting.", 299, "popular-chocolate-cake.jpg"],
  ["sunday-sauce-kitchen", "Sunday Tomato Pasta", "sunday-tomato-pasta", "Mains", "Slow-simmered tomato sauce, parmesan, and fresh herbs.", 429, "popular-pasta.jpg"],
  ["sunday-sauce-kitchen", "Garden Vegetable Bake", "garden-vegetable-bake", "Vegetarian", "Seasonal vegetables baked with tomato and fragrant herbs.", 379, "category-vegetarian.jpg"],
  ["sunday-sauce-kitchen", "Chocolate Velvet Cake", "chocolate-velvet-cake", "Desserts", "Soft chocolate layers with smooth, cocoa-rich frosting.", 299, "popular-chocolate-cake.jpg"],
  ["golden-hour-cafe", "Golden Hour Iced Coffee", "golden-hour-iced-coffee", "Drinks", "Slow coffee poured over ice with a little caramel.", 229, "category-drinks.jpg"],
  ["golden-hour-cafe", "Chocolate Velvet Cake", "chocolate-velvet-cake", "Desserts", "Soft chocolate layers with smooth, cocoa-rich frosting.", 299, "popular-chocolate-cake.jpg"]
].map(([restaurant, name, slug, category, description, price, image], index) => ({
  id: `sample-${index}`,
  restaurant: { slug: restaurant },
  name,
  slug,
  category: { name: category, slug: category.toLowerCase() },
  description,
  price,
  image_path: image,
  is_available: false
}));


function MenuItemCard({ item, restaurantAvailable, onAdd, isAdded }) {
  const isAvailable = item.is_available && restaurantAvailable;

  return (
    <article className={`menu-item-card${isAvailable ? "" : " is-unavailable"}`}>
      <img src={imagePath(item.image_path)} alt={`${item.name} from the restaurant`} />
      <div className="menu-item-content">
        <span className="menu-item-category">{item.category?.name?.toUpperCase() || "MENU ITEM"}</span>
        {!isAvailable && <span className="availability-label">Currently unavailable</span>}
        <h3>{item.name}</h3>
        <p>{item.description || "Made with care by the restaurant."}</p>
        <div className="menu-item-footer">
          <strong>₹{Number(item.price).toFixed(0)}</strong>
          <button
            type="button"
            className={`btn ${isAdded ? "btn-added" : "btn-primary"}`}
            disabled={!isAvailable || String(item.id).startsWith("sample-") || isAdded}
            onClick={() => onAdd(item)}
          >
            {!isAvailable
              ? "Unavailable right now"
              : String(item.id).startsWith("sample-")
                ? "Add · coming soon"
                : isAdded ? "Added ✓" : "Add to cart"}
          </button>
        </div>
      </div>
    </article>
  );
}


export default function RestaurantMenuPage() {
  const [addedItems, setAddedItems] = useState([]);
  const selectedRestaurant = new URLSearchParams(window.location.search).get("restaurant") || "";
  const sampleRestaurant = sampleRestaurants[selectedRestaurant];
  const [restaurant, setRestaurant] = useState(sampleRestaurant ? { ...sampleRestaurant, is_available: true } : { name: "Loading restaurant…", cuisine: "CRAVORA KITCHEN", description: "Browse the menu and find your next favourite.", image: "hero-cherry-tart.jpg", rating: "—", time: "Loading…", fee: 0, is_available: true });
  const [items, setItems] = useState(sampleItems.filter((item) => item.restaurant.slug === selectedRestaurant));
  const [categories, setCategories] = useState([]);
  const [searchText, setSearchText] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [message, setMessage] = useState("");
  const [dataNote, setDataNote] = useState("Menu items, prices, and restaurant details are sample content. Cart and ordering will be connected in a later step.");

  useEffect(() => {
    let cancelled = false;
    api.get("/menu/categories/").then((response) => {
      if (!cancelled) setCategories(Array.isArray(response) ? response : response.results || []);
    }).catch(() => {});
    if (!selectedRestaurant) {
      setRestaurant({ name: "Restaurant not selected", cuisine: "", description: "Please return to the restaurants page and select a restaurant.", image: "hero-cherry-tart.jpg", rating: "—", time: "Delivery time varies", fee: 0, is_available: true });
      setItems([]);
      setDataNote("No restaurant was selected.");
      return () => { cancelled = true; };
    }

    Promise.all([
      api.get(`/restaurants/${encodeURIComponent(selectedRestaurant)}/`),
      api.get(`/menu/items/?restaurant=${encodeURIComponent(selectedRestaurant)}`)
    ]).then(([restaurantRecord, response]) => {
      if (cancelled) return;
      setRestaurant({
        name: restaurantRecord.name,
        cuisine: restaurantRecord.cuisine_type.toUpperCase(),
        description: restaurantRecord.description,
        image: restaurantRecord.image_path || sampleRestaurant?.image || "hero-cherry-tart.jpg",
        rating: restaurantRecord.rating,
        time: `${restaurantRecord.minimum_delivery_minutes}–${restaurantRecord.maximum_delivery_minutes} min`,
        fee: restaurantRecord.delivery_fee,
        is_available: restaurantRecord.is_available
      });
      setItems(Array.isArray(response) ? response : response.results || []);
      setDataNote("Menu items are loaded from the Cravora database.");
    }).catch(() => {
      if (!cancelled) setDataNote("Could not load this restaurant's menu. Please check the backend and try again.");
    });
    return () => { cancelled = true; };
  }, [selectedRestaurant]);

  const visibleItems = useMemo(() => items.filter((item) => {
    const searchable = `${item.name} ${item.description || ""} ${item.category?.name || ""}`.toLowerCase();
    return searchable.includes(searchText.trim().toLowerCase()) && (selectedCategory === "all" || item.category?.slug === selectedCategory);
  }), [items, searchText, selectedCategory]);

  async function addItem(item) {
    if (!api.getToken()) {
      setMessage(<>Sign in to add items to your cart. <a href="login.html">Sign in</a></>);
      return;
    }
    setMessage(`Adding ${item.name}…`);
    try {
      await api.post("/cart/items/", { menu_item_id: item.id, quantity: 1 });
      setAddedItems((previous) => [...new Set([...previous, item.id])]);
      setMessage("");
    } catch (error) {
      if (error.code === "cart_restaurant_mismatch") {
        setMessage(<>Your cart has items from another restaurant. <button type="button" className="btn btn-outline menu-switch-cart-button" onClick={async (event) => {
          const button = event.currentTarget;
          button.disabled = true;
          setMessage("Switching your cart…");
          try {
            await api.delete("/cart/");
            await api.post("/cart/items/", { menu_item_id: item.id, quantity: 1 });
            setAddedItems((previous) => [...new Set([...previous, item.id])]);
            setMessage("");
          } catch (switchError) { setMessage(switchError.message); button.disabled = false; }
        }}>Clear cart and add this item</button></>);
      } else setMessage(error.message);
    }
  }

  return (
    <div className="restaurant-menu-page">
      <SiteHeader active="restaurants" />
      <main>
        <section className="listing-hero menu-hero" aria-labelledby="menu-restaurant-name" aria-label={restaurant.name} style={{ backgroundImage: `linear-gradient(90deg, rgba(42, 19, 24, 0.78), rgba(42, 19, 24, 0.18)), url("${imagePath(restaurant.image)}")` }}>
          <div className="listing-hero-overlay"><div className="listing-hero-content"><a href="restaurants.html" className="listing-back-link">← Back to restaurants</a><span className="eyebrow">{restaurant.cuisine}</span><h1 id="menu-restaurant-name">{restaurant.name}</h1>{!restaurant.is_available && <span className="availability-label restaurant-availability-label">Currently unavailable</span>}<p>{restaurant.description}</p></div></div>
        </section>
        <section className="menu-content-section" aria-labelledby="menu-heading">
          <div className="menu-summary" aria-label="Restaurant details"><span className="restaurant-rating">★ {restaurant.rating}</span><span>{restaurant.time}</span><span>Delivery fee ₹{Number(restaurant.fee).toFixed(0)}</span></div>
          <div className="section-heading"><div><span className="eyebrow">SOMETHING DELICIOUS, MADE WITH CARE</span><h2 id="menu-heading">Our menu</h2></div></div>
          <div className="menu-controls"><label className="restaurant-search" htmlFor="menu-search"><span aria-hidden="true">⌕</span><input id="menu-search" type="search" placeholder="Search this menu" autoComplete="off" value={searchText} onChange={(event) => setSearchText(event.target.value)} /></label><label className="restaurant-filter-label" htmlFor="menu-category-filter">Category</label><select id="menu-category-filter" className="restaurant-filter" value={selectedCategory} onChange={(event) => setSelectedCategory(event.target.value)}><option value="all">All items</option>{categories.map((category) => <option key={category.id} value={category.slug}>{category.name}</option>)}</select></div>
          <div className="menu-grid">{visibleItems.map((item) => <MenuItemCard
          key={item.id}
          item={item}
          restaurantAvailable={restaurant.is_available}
          onAdd={addItem}
          isAdded={addedItems.includes(item.id)}
          />)}</div>
          {!visibleItems.length && <p className="menu-empty-state">No menu items match. Try another search or category.</p>}
          <p className="menu-action-message" role="status" aria-live="polite">{message}</p>
          <p className="sample-data-note">{dataNote}</p>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
