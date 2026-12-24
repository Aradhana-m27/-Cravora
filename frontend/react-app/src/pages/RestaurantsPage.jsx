import { useEffect, useMemo, useState } from "react";
import SiteHeader from "../components/SiteHeader.jsx";
import SiteFooter from "../components/SiteFooter.jsx";
import { api } from "../services/api.js";
import { imagePath } from "../services/assets.js";

const categoryContent = {
  cakes: ["A little cake moment.", "CAKES & CELEBRATIONS", "Find a lovely cake or sweet treat for the moment you want to make special.", "category-cakes.jpg", "Berry topped celebration cake", "Cake shops and patisseries"],
  pastries: ["Something warm from the oven.", "FRESHLY BAKED", "Explore flaky pastries and buttery bakery favourites.", "category-pastries.jpg", "A display of freshly baked pastries", "Pastry shops and bakeries"],
  mains: ["Find your comfort food.", "MAINS & MEALS", "Settle in with a generous plate and something delicious on the side.", "category-mains.jpg", "A pasta meal served with a burger and fries", "Restaurants serving mains"],
  drinks: ["Take a little sip break.", "COFFEE, TEA & MORE", "Find a cosy café or a refreshing drink for your day.", "category-drinks.jpg", "Two iced coffee drinks being prepared", "Cafés and drink spots"],
  desserts: ["Save room for something sweet.", "DESSERTS & LITTLE TREATS", "Browse cakes, tarts, and sweet finishes for any kind of day.", "category-desserts.jpg", "Small cream topped desserts", "Dessert shops and cafés"],
  vegetarian: ["Fresh, colourful, and full of flavour.", "VEGETARIAN FAVOURITES", "Discover satisfying meals made around fresh vegetables and good ingredients.", "category-vegetarian.jpg", "A colourful roasted vegetable dish", "Restaurants with vegetarian choices"]
};

const samples = [
  { id: "sample-1", slug: "little-cherry-patisserie", name: "Little Cherry Patisserie", cuisine_type: "Bakery · Desserts", description: "Buttery pastries, berry tarts, and treats for every little celebration.", image_path: "hero-cherry-tart.jpg", rating: 4.9, minimum_delivery_minutes: 20, maximum_delivery_minutes: 30, delivery_fee: 35, city: "" },
  { id: "sample-2", slug: "sunday-sauce-kitchen", name: "Sunday Sauce Kitchen", cuisine_type: "Italian · Comfort Food", description: "Slow-simmered sauces and generous plates made for sharing.", image_path: "popular-pasta.jpg", rating: 4.8, minimum_delivery_minutes: 25, maximum_delivery_minutes: 35, delivery_fee: 40, city: "" },
  { id: "sample-3", slug: "golden-hour-cafe", name: "Golden Hour Café", cuisine_type: "Café · Drinks", description: "Slow coffee, iced favourites, and a sweet bite on the side.", image_path: "category-drinks.jpg", rating: 4.7, minimum_delivery_minutes: 15, maximum_delivery_minutes: 25, delivery_fee: 25, city: "" }
];

function RestaurantCard({ restaurant }) {
  const menuUrl = `restaurant-menu.html?restaurant=${encodeURIComponent(restaurant.slug)}`;
  return (
    <article className="restaurant-card">
      <a className="restaurant-card-image" href={menuUrl} aria-label={`View ${restaurant.name} menu`}>
        <img src={imagePath(restaurant.image_path)} alt={`${restaurant.name} food and drinks`} />
        {!restaurant.is_available && <span className="restaurant-availability">Currently unavailable</span>}
      </a>
      <div className="restaurant-card-content">
        <div className="restaurant-card-heading"><div><span className="restaurant-cuisine">{restaurant.cuisine_type.toUpperCase()}</span><h3>{restaurant.name}</h3></div><span className="restaurant-rating">★ {restaurant.rating}</span></div>
        <p>{restaurant.description || "Explore this Cravora restaurant."}</p>
        <div className="restaurant-card-footer"><span>{restaurant.minimum_delivery_minutes}–{restaurant.maximum_delivery_minutes} min</span><span>Sample delivery fee ₹{Number(restaurant.delivery_fee).toFixed(0)}</span><a href={menuUrl}>View menu →</a></div>
      </div>
    </article>
  );
}

export default function RestaurantsPage() {
  const selectedCategory = new URLSearchParams(window.location.search).get("category");
  const category = categoryContent[selectedCategory];
  const [restaurants, setRestaurants] = useState(samples);
  const [searchText, setSearchText] = useState("");
  const [cuisine, setCuisine] = useState("all");
  const [liveData, setLiveData] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const categoryQuery = selectedCategory ? `?category=${encodeURIComponent(selectedCategory)}` : "";
    api.get(`/restaurants/${categoryQuery}`)
      .then((response) => {
        if (cancelled) return;
        setRestaurants(Array.isArray(response) ? response : response.results || []);
        setLiveData(true);
      })
      .catch(() => { if (!cancelled) setLiveData(false); });
    return () => { cancelled = true; };
  }, [selectedCategory]);

  const filteredRestaurants = useMemo(() => restaurants.filter((restaurant) => {
    const search = `${restaurant.name} ${restaurant.cuisine_type} ${restaurant.city || ""}`.toLowerCase();
    return search.includes(searchText.trim().toLowerCase()) && (cuisine === "all" || restaurant.cuisine_type.toLowerCase().includes(cuisine));
  }), [restaurants, searchText, cuisine]);

  return (
    <div className="restaurant-page">
      <SiteHeader active="restaurants" />
      <main>
        <section className="listing-hero" aria-labelledby="listing-title" style={{ backgroundImage: `linear-gradient(90deg, rgba(42, 19, 24, 0.78), rgba(42, 19, 24, 0.18)), url("${imagePath(category?.[3] || "hero-cherry-tart.jpg")}")` }}>
          <div className="listing-hero-overlay"><div className="listing-hero-content"><a href="index.html" className="listing-back-link">← Back to home</a><span className="eyebrow">{category?.[1] || "A TABLE FULL OF POSSIBILITIES"}</span><h1 id="listing-title">{category?.[0] || "Find something delicious."}</h1><p>{category?.[2] || "Explore local favourites and choose what sounds good today."}</p></div></div>
        </section>
        <section className="restaurant-listing-section" aria-labelledby="restaurant-list-title">
          <div className="section-heading"><div><span className="eyebrow">GOOD THINGS ARE COOKING</span><h2 id="restaurant-list-title">{category?.[5] || "Explore restaurants"}</h2></div></div>
          <div className="restaurant-filters">
            <label className="restaurant-search" htmlFor="restaurant-search"><span aria-hidden="true">⌕</span><input id="restaurant-search" type="search" placeholder="Search restaurants or cuisine" autoComplete="off" value={searchText} onChange={(event) => setSearchText(event.target.value)} /></label>
            <label className="restaurant-filter-label" htmlFor="cuisine-filter">Cuisine</label>
            <select id="cuisine-filter" className="restaurant-filter" value={cuisine} onChange={(event) => setCuisine(event.target.value)}><option value="all">All cuisines</option><option value="bakery">Bakery</option><option value="italian">Italian</option><option value="cafe">Café</option></select>
          </div>
          <div className="restaurant-grid">{filteredRestaurants.map((restaurant) => <RestaurantCard key={restaurant.id} restaurant={restaurant} />)}</div>
          {!filteredRestaurants.length && <p className="restaurant-empty-state">No restaurants match that search. Try another name or cuisine.</p>}
          <p className="sample-data-note">{liveData ? "Restaurant details are loaded from the Cravora database." : "Restaurant details, ratings, and delivery fees shown here are sample content for the frontend preview."}</p>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
