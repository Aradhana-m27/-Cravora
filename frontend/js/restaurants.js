const restaurantCategories = {
    cakes: {
        title: "A little cake moment.",
        eyebrow: "CAKES & CELEBRATIONS",
        description: "Find a lovely cake or sweet treat for the moment you want to make special.",
        image: "assets/images/category-cakes.jpg",
        alt: "Berry topped celebration cake",
        listingTitle: "Cake shops and patisseries"
    },
    pastries: {
        title: "Something warm from the oven.",
        eyebrow: "FRESHLY BAKED",
        description: "Explore flaky pastries and buttery bakery favourites.",
        image: "assets/images/category-pastries.jpg",
        alt: "A display of freshly baked pastries",
        listingTitle: "Pastry shops and bakeries"
    },
    mains: {
        title: "Find your comfort food.",
        eyebrow: "MAINS & MEALS",
        description: "Settle in with a generous plate and something delicious on the side.",
        image: "assets/images/category-mains.jpg",
        alt: "A pasta meal served with a burger and fries",
        listingTitle: "Restaurants serving mains"
    },
    drinks: {
        title: "Take a little sip break.",
        eyebrow: "COFFEE, TEA & MORE",
        description: "Find a cosy café or a refreshing drink for your day.",
        image: "assets/images/category-drinks.jpg",
        alt: "Two iced coffee drinks being prepared",
        listingTitle: "Cafés and drink spots"
    },
    desserts: {
        title: "Save room for something sweet.",
        eyebrow: "DESSERTS & LITTLE TREATS",
        description: "Browse cakes, tarts, and sweet finishes for any kind of day.",
        image: "assets/images/category-desserts.jpg",
        alt: "Small cream topped desserts",
        listingTitle: "Dessert shops and cafés"
    },
    vegetarian: {
        title: "Fresh, colourful, and full of flavour.",
        eyebrow: "VEGETARIAN FAVOURITES",
        description: "Discover satisfying meals made around fresh vegetables and good ingredients.",
        image: "assets/images/category-vegetarian.jpg",
        alt: "A colourful roasted vegetable dish",
        listingTitle: "Restaurants with vegetarian choices"
    }
};

const query = new URLSearchParams(window.location.search);
const selectedCategory = query.get("category");
const category = restaurantCategories[selectedCategory];
const listingHero = document.querySelector("#restaurant-hero");

if (category) {
    listingHero.style.backgroundImage = `linear-gradient(90deg, rgba(42, 19, 24, 0.78), rgba(42, 19, 24, 0.18)), url("${category.image}")`;
    listingHero.setAttribute("aria-label", category.alt);
    document.querySelector("#listing-title").textContent = category.title;
    document.querySelector("#listing-eyebrow").textContent = category.eyebrow;
    document.querySelector("#listing-description").textContent = category.description;
    document.querySelector("#restaurant-list-title").textContent = category.listingTitle;
    document.title = `${category.listingTitle} | Cravora`;
} else {
    listingHero.style.backgroundImage = "linear-gradient(90deg, rgba(42, 19, 24, 0.78), rgba(42, 19, 24, 0.18)), url(\"assets/images/hero-cherry-tart.jpg\")";
}

const searchInput = document.querySelector("#restaurant-search");
const cuisineFilter = document.querySelector("#cuisine-filter");
const restaurantGrid = document.querySelector("#restaurant-grid");
let restaurantCards = [...document.querySelectorAll(".restaurant-card")];
const emptyState = document.querySelector("#restaurant-empty-state");
const dataNote = document.querySelector("#restaurant-data-note");

function makeTextElement(tagName, className, text) {
    const element = document.createElement(tagName);
    if (className) element.className = className;
    element.textContent = text;
    return element;
}

function createRestaurantCard(restaurant) {
    const card = document.createElement("article");
    card.className = "restaurant-card";
    card.dataset.cuisine = restaurant.cuisine_type.toLowerCase();
    card.dataset.categories = selectedCategory || "";
    card.dataset.search = `${restaurant.name} ${restaurant.cuisine_type} ${restaurant.city}`.toLowerCase();

    const menuUrl = `restaurant-menu.html?restaurant=${encodeURIComponent(restaurant.slug)}`;
    const imageLink = document.createElement("a");
    imageLink.className = "restaurant-card-image";
    imageLink.href = menuUrl;
    imageLink.setAttribute("aria-label", `View ${restaurant.name} menu`);

    const image = document.createElement("img");
    image.src = window.CravoraAPI.imagePath(restaurant.image_path);
    image.alt = `${restaurant.name} food and drinks`;
    imageLink.append(image);
    if (!restaurant.is_available) {
        imageLink.appendChild(makeTextElement("span", "restaurant-availability", "Currently unavailable"));
        card.classList.add("is-unavailable");
    }

    const content = document.createElement("div");
    content.className = "restaurant-card-content";

    const cardHeading = document.createElement("div");
    cardHeading.className = "restaurant-card-heading";
    const titleGroup = document.createElement("div");
    titleGroup.append(
        makeTextElement("span", "restaurant-cuisine", restaurant.cuisine_type.toUpperCase()),
        makeTextElement("h3", "", restaurant.name)
    );
    cardHeading.append(titleGroup, makeTextElement("span", "restaurant-rating", `★ ${restaurant.rating}`));

    const description = makeTextElement("p", "", restaurant.description || "Explore this Cravora restaurant.");
    const footer = document.createElement("div");
    footer.className = "restaurant-card-footer";
    footer.append(
        makeTextElement("span", "", `${restaurant.minimum_delivery_minutes}–${restaurant.maximum_delivery_minutes} min`),
        makeTextElement("span", "", `Sample delivery fee ₹${Number(restaurant.delivery_fee).toFixed(0)}`)
    );
    const menuLink = makeTextElement("a", "", "View menu →");
    menuLink.href = menuUrl;
    footer.append(menuLink);

    content.append(cardHeading, description, footer);
    card.append(imageLink, content);
    return card;
}

function filterRestaurants() {
    const searchText = searchInput.value.trim().toLowerCase();
    const selectedCuisine = cuisineFilter.value;
    let visibleCount = 0;

    restaurantCards.forEach((card) => {
        const matchesSearch = card.dataset.search.includes(searchText);
        const matchesCuisine = selectedCuisine === "all" || card.dataset.cuisine.includes(selectedCuisine);
        const cardCategories = (card.dataset.categories || "").split(" ");
        const matchesCategory = !category || cardCategories.includes(selectedCategory);
        const shouldShow = matchesSearch && matchesCuisine && matchesCategory;

        card.hidden = !shouldShow;
        if (shouldShow) visibleCount += 1;
    });

    emptyState.hidden = visibleCount > 0;
}

searchInput.addEventListener("input", filterRestaurants);
cuisineFilter.addEventListener("change", filterRestaurants);
filterRestaurants();

async function loadRestaurantsFromApi() {
    const categoryQuery = selectedCategory ? `?category=${encodeURIComponent(selectedCategory)}` : "";

    try {
        const response = await window.CravoraAPI.get(`/restaurants/${categoryQuery}`);
        const restaurants = Array.isArray(response) ? response : response.results;
        restaurantGrid.replaceChildren(...restaurants.map(createRestaurantCard));
        restaurantCards = [...restaurantGrid.querySelectorAll(".restaurant-card")];
        dataNote.textContent = "Restaurant details are loaded from the Cravora database.";
        filterRestaurants();
    } catch (error) {
        dataNote.textContent = "The API is unavailable, so this page is showing its sample preview. Start Django to load database records.";
        filterRestaurants();
    }
}

loadRestaurantsFromApi();
