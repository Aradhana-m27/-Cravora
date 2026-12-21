const featuredDishes = {
    "berry-tart": {
        apiSlug: "cherry-berry-tart",
        restaurantSlug: "little-cherry-patisserie",
        name: "Cherry Berry Tart",
        image: "assets/images/popular-berry-tart.jpg",
        alt: "Fresh berry tart with a golden pastry crust",
        label: "BESTSELLER · SWEET FAVOURITE",
        description: "Buttery pastry filled with bright berries and silky cream.",
        price: "₹349",
        rating: "4.9",
        time: "20–25 minutes"
    },
    "tomato-pasta": {
        apiSlug: "sunday-tomato-pasta",
        restaurantSlug: "sunday-sauce-kitchen",
        name: "Sunday Tomato Pasta",
        image: "assets/images/popular-pasta.jpg",
        alt: "A plate of pasta finished with sauce and herbs",
        label: "CHEF’S PICK · COMFORT FOOD",
        description: "Slow-simmered tomato sauce, parmesan, and fresh herbs.",
        price: "₹429",
        rating: "4.8",
        time: "25–30 minutes"
    },
    "chocolate-cake": {
        apiSlug: "chocolate-velvet-cake",
        restaurantSlug: "little-cherry-patisserie",
        name: "Chocolate Velvet Cake",
        image: "assets/images/popular-chocolate-cake.jpg",
        alt: "A rich chocolate cake topped with chocolate cream",
        label: "SWEET FAVOURITE · DESSERT",
        description: "Soft chocolate layers with a smooth, cocoa-rich frosting.",
        price: "₹299",
        rating: "4.9",
        time: "20–25 minutes"
    }
};

const requestedDish = new URLSearchParams(window.location.search).get("item");
let dish = featuredDishes[requestedDish] || featuredDishes["berry-tart"];

const dishHero = document.querySelector("#dish-hero");
const addButton = document.querySelector("#dish-add-button");
const actionMessage = document.querySelector("#dish-action-message");

function renderDishDetails() {
    dishHero.style.backgroundImage = `linear-gradient(90deg, rgba(42, 19, 24, 0.78), rgba(42, 19, 24, 0.18)), url("${dish.image}")`;
    dishHero.setAttribute("aria-label", dish.alt);
    document.querySelector("#dish-label").textContent = dish.label;
    document.querySelector("#dish-hero-title").textContent = dish.name;
    document.querySelector("#dish-hero-description").textContent = dish.description;
    document.querySelector("#dish-name").textContent = dish.name;
    document.querySelector("#dish-description").textContent = dish.description;
    document.querySelector("#dish-card-name").textContent = dish.name;
    document.querySelector("#dish-price").textContent = dish.price;
    document.querySelector("#dish-time").textContent = dish.time;
    document.querySelector("#dish-rating").textContent = `★ ${dish.rating} · Sample rating`;
    document.title = `${dish.name} | Cravora`;
    if (dish.menuItemId) {
        addButton.disabled = !dish.isAvailable;
        addButton.setAttribute("aria-disabled", String(!dish.isAvailable));
        addButton.textContent = dish.isAvailable ? "Add to cart" : "Currently unavailable";
        actionMessage.textContent = dish.isAvailable ? "" : "This item is visible in the menu but unavailable at the moment.";
    }
}

renderDishDetails();

async function loadDishFromApi() {
    try {
        const item = await window.CravoraAPI.get(
            `/menu/items/${encodeURIComponent(dish.apiSlug)}/?restaurant=${encodeURIComponent(dish.restaurantSlug)}`
        );
        dish = {
            ...dish,
            menuItemId: item.id,
            isAvailable: item.is_available && item.restaurant.is_available,
            name: item.name,
            image: window.CravoraAPI.imagePath(item.image_path, dish.image),
            alt: `${item.name} from ${item.restaurant.name}`,
            description: item.description,
            price: `₹${Number(item.price).toFixed(0)}`,
            rating: item.restaurant.rating,
            time: `${item.preparation_minutes} minutes`
        };
        renderDishDetails();
    } catch (error) {
        // Keep the local sample dish visible if the API is offline.
    }
}

addButton.addEventListener("click", async () => {
    if (!dish.menuItemId) return;
    if (!window.CravoraAPI.getToken()) {
        actionMessage.replaceChildren(document.createTextNode("Sign in to add this dish. "));
        const loginLink = document.createElement("a");
        loginLink.href = "login.html";
        loginLink.textContent = "Sign in";
        actionMessage.appendChild(loginLink);
        return;
    }

    addButton.disabled = true;
    actionMessage.textContent = "Adding your dish…";
    try {
        await window.CravoraAPI.post("/cart/items/", { menu_item_id: dish.menuItemId, quantity: 1 });
        actionMessage.textContent = "Added to cart. Opening your basket…";
        window.setTimeout(() => {
            window.location.href = "cart.html";
        }, 500);
    } catch (error) {
        actionMessage.textContent = error.message;
        addButton.disabled = false;
    }
});

loadDishFromApi();
