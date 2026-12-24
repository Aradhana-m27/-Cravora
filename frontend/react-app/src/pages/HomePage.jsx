import { useEffect, useState } from "react";
import SiteHeader from "../components/SiteHeader.jsx";
import SiteFooter from "../components/SiteFooter.jsx";
import FoodCard from "../components/FoodCard.jsx";
import { api } from "../services/api.js";
import { imagePath } from "../services/assets.js";
import SuccessToast from "../components/SuccessToast.jsx";

const startingFavorites = [
  { detailKey: "berry-tart", slug: "cherry-berry-tart", restaurantSlug: "little-cherry-patisserie", name: "Cherry Berry Tart", image: "popular-berry-tart.jpg", alt: "Fresh berry tart with a golden pastry crust", sticker: "Bestseller", stickerClass: "sticker-bestseller", rating: "4.9", time: "20–25 min", description: "Buttery pastry filled with bright berries and silky cream.", price: 349 },
  { detailKey: "tomato-pasta", slug: "sunday-tomato-pasta", restaurantSlug: "sunday-sauce-kitchen", name: "Sunday Tomato Pasta", image: "popular-pasta.jpg", alt: "A plate of pasta finished with sauce and herbs", sticker: "Chef’s pick", stickerClass: "sticker-new", rating: "4.8", time: "25–30 min", description: "Slow-simmered tomato sauce, parmesan, and fresh herbs.", price: 429 },
  { detailKey: "chocolate-cake", slug: "chocolate-velvet-cake", restaurantSlug: "little-cherry-patisserie", name: "Chocolate Velvet Cake", image: "popular-chocolate-cake.jpg", alt: "A rich chocolate cake topped with chocolate cream", sticker: "Sweet favourite", stickerClass: "sticker-discount", rating: "4.9", time: "20–25 min", description: "Soft chocolate layers with a smooth, cocoa-rich frosting.", price: 299 }
];

function CategoryCard({ category }) {
  return (
    <a className="category-card" href={`restaurants.html?category=${encodeURIComponent(category.slug)}`}>
      <img className="category-icon" src={imagePath(category.image_path, "category-desserts.jpg")} alt={category.description || `${category.name} category`} />
      <h3>{category.name}</h3>
      <p>{category.description || `Explore ${category.name.toLowerCase()} on Cravora.`}</p>
    </a>
  );
}

export default function HomePage() {
  const [categories, setCategories] = useState([]);
  const [favorites, setFavorites] = useState(startingFavorites);

  useEffect(() => {
    let cancelled = false;
    api.get("/menu/categories/")
      .then((response) => {
        if (!cancelled) setCategories(Array.isArray(response) ? response : response.results || []);
      })
      .catch(() => {});

    api.get("/menu/items/?ordering=name")
      .then((response) => {
        const menuItems = Array.isArray(response) ? response : response.results || [];
        if (cancelled) return;
        setFavorites((current) => current.map((favorite) => {
          const item = menuItems.find((menuItem) => menuItem.slug === favorite.slug && menuItem.restaurant.slug === favorite.restaurantSlug);
          if (!item) return favorite;
          return {
            ...favorite,
            name: item.name,
            image: item.image_path || favorite.image,
            description: item.description || favorite.description,
            price: Number(item.price).toFixed(0),
            rating: item.restaurant.rating || favorite.rating,
            isAvailable: item.is_available && item.restaurant.is_available
          };
        }));
      })
      .catch(() => {});

    return () => { cancelled = true; };
  }, []);

  return (
    <div className="home-page">
      <SiteHeader active="home" />
      <SuccessToast />
      <main>
        <section className="offer-ribbon home-offer" aria-label="Current offer">
          <p>Make tonight delicious <span aria-hidden="true">✦</span> Explore our restaurants and find your new favourite.</p>
          <a href="restaurants.html">Browse restaurants <span aria-hidden="true">→</span></a>
        </section>

        <section className="hero">
          <div className="hero-content">
            <span className="eyebrow">GOOD FOOD. GOOD MOOD.</span>
            <h1>Your cravings,<br /><span>our passion.</span></h1>
            <p>From comforting classics to your next favourite meal, discover delicious food made to bring a little joy to every moment.</p>
            <div className="hero-buttons">
              <a href="restaurants.html" className="btn btn-primary">Explore Restaurants →</a>
              <a href="#popular" className="btn btn-outline">Discover More</a>
            </div>
            <div className="hero-note"><span>✦</span> Delicious moments begin here.</div>
          </div>
          <div className="hero-image">
            <img src={imagePath("hero-cherry-tart.jpg")} alt="A display of freshly made cherry and fruit tarts" />
            <div className="floating-card"><span className="floating-icon">🍒</span><div><strong>Made for your cravings</strong><small>Something delicious awaits.</small></div></div>
          </div>
        </section>

        <section className="popular-section" id="popular">
          <div className="section-heading"><div><span className="eyebrow">A LITTLE SOMETHING DELICIOUS</span><h2>What's on your mind?</h2></div><a href="restaurants.html" className="text-link">Explore all →</a></div>
          <div className="category-grid" id="category-grid">{categories.map((category) => <CategoryCard key={category.id} category={category} />)}</div>
        </section>

        <section className="food-section" aria-labelledby="popular-food-title">
          <div className="section-heading"><div><span className="eyebrow">A FEW CRAVORA FAVOURITES</span><h2 id="popular-food-title">Popular near you</h2></div><a href="restaurants.html" className="text-link">See all restaurants →</a></div>
          <div className="food-grid">{favorites.map((item) => <FoodCard key={`${item.restaurantSlug}-${item.slug}`} item={item} />)}</div>
        </section>

        <section className="how-it-works" aria-labelledby="how-it-works-title">
          <div className="section-heading"><div><span className="eyebrow">THREE LITTLE STEPS</span><h2 id="how-it-works-title">A lovely meal is close by.</h2></div></div>
          <div className="steps-grid">
            <article className="step-card"><span className="step-number" aria-hidden="true">01</span><span className="step-icon" aria-hidden="true">⌕</span><h3>Choose</h3><p>Find a restaurant and pick something you’re craving.</p></article>
            <article className="step-card"><span className="step-number" aria-hidden="true">02</span><span className="step-icon" aria-hidden="true">♡</span><h3>Place your order</h3><p>Review your meal in the cart and send your order through.</p></article>
            <article className="step-card"><span className="step-number" aria-hidden="true">03</span><span className="step-icon" aria-hidden="true">✦</span><h3>Enjoy</h3><p>Settle in and look forward to something delicious.</p></article>
          </div>
        </section>

        <section className="reviews-section" aria-labelledby="reviews-title">
          <div className="section-heading"><div><span className="eyebrow">KIND WORDS, GOOD FOOD</span><h2 id="reviews-title">A little love from the table.</h2></div></div>
          <div className="reviews-grid">
            <figure className="review-card"><blockquote>“The tart arrived beautifully packed, and the pastry was so buttery. I’ll be ordering it again.”</blockquote><figcaption><span className="review-avatar" aria-hidden="true">A</span><span className="reviewer-details"><strong>Ananya</strong><small>Cravora customer</small></span><span className="rating-stars" aria-label="Rated 5 out of 5">★★★★★</span></figcaption></figure>
            <figure className="review-card"><blockquote>“Ordering was simple, and the pasta was warm and full of flavour. A lovely dinner at home.”</blockquote><figcaption><span className="review-avatar" aria-hidden="true">R</span><span className="reviewer-details"><strong>Rohan</strong><small>Cravora customer</small></span><span className="rating-stars" aria-label="Rated 5 out of 5">★★★★★</span></figcaption></figure>
            <figure className="review-card"><blockquote>“The chocolate cake was rich without being too sweet. It made our little celebration extra special.”</blockquote><figcaption><span className="review-avatar" aria-hidden="true">M</span><span className="reviewer-details"><strong>Meera</strong><small>Cravora customer</small></span><span className="rating-stars" aria-label="Rated 5 out of 5">★★★★★</span></figcaption></figure>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
