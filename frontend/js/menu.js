
const restaurantMenus = {
    "little-cherry-patisserie": {
        name: "Little Cherry Patisserie",
        cuisine: "BAKERY · DESSERTS",
        description: "Buttery pastries, berry tarts, and treats for every little celebration.",
        image: "assets/images/hero-cherry-tart.jpg",
        alt: "A display of berry and fruit tarts at a patisserie",
        rating: "4.9",
        time: "20–30 min",
        fee: "Sample delivery fee ₹35"
    },
    "sunday-sauce-kitchen": {
        name: "Sunday Sauce Kitchen",
        cuisine: "ITALIAN · COMFORT FOOD",
        description: "Slow-simmered sauces and generous plates made for sharing.",
        image: "assets/images/popular-pasta.jpg",
        alt: "A freshly prepared pasta dish with tomato sauce",
        rating: "4.8",
        time: "25–35 min",
        fee: "Sample delivery fee ₹40"
    },
    "golden-hour-cafe": {
        name: "Golden Hour Café",
        cuisine: "CAFÉ · DRINKS",
        description: "Slow coffee, iced favourites, and a sweet bite on the side.",
        image: "assets/images/category-drinks.jpg",
        alt: "Two iced coffee drinks being prepared",
        rating: "4.7",
        time: "15–25 min",
        fee: "Sample delivery fee ₹25"
    }
};

// Get the selected restaurant from the URL.
const params = new URLSearchParams(window.location.search);
const requestedRestaurant = params.get("restaurant");
const selectedRestaurant = requestedRestaurant || "";

// Use sample details for existing restaurants.
// Newly added restaurants will get their details from the API.
let restaurant = restaurantMenus[selectedRestaurant] || {
    name: "Loading restaurant...",
    cuisine: "",
    description: "Loading restaurant details...",
    image: "assets/images/hero-cherry-tart.jpg",
    alt: "Restaurant menu",
    rating: "—",
    time: "Loading...",
    fee: "Loading...",
    is_available: true
};

const menuHero = document.querySelector("#menu-hero");

function renderRestaurantHeader() {
    menuHero.style.backgroundImage =
        `linear-gradient(90deg, rgba(42, 19, 24, 0.78), rgba(42, 19, 24, 0.18)), url("${restaurant.image}")`;

    menuHero.setAttribute("aria-label", restaurant.alt);

    document.querySelector("#menu-restaurant-name").textContent = restaurant.name;
    document.querySelector("#menu-cuisine").textContent = restaurant.cuisine;
    document.querySelector("#menu-restaurant-description").textContent = restaurant.description;
    document.querySelector("#menu-rating").textContent = `★ ${restaurant.rating}`;
    document.querySelector("#menu-delivery-time").textContent = restaurant.time;
    document.querySelector("#menu-delivery-fee").textContent = restaurant.fee;

    document.querySelector("#menu-restaurant-availability").hidden =
        restaurant.is_available !== false;

    document.title = `${restaurant.name} Menu | Cravora`;
}

renderRestaurantHeader();

// Menu page elements.
const searchInput = document.querySelector("#menu-search");
const categoryFilter = document.querySelector("#menu-category-filter");
const menuGrid = document.querySelector("#menu-grid");

let menuItems = [...document.querySelectorAll(".menu-item-card")];

const emptyState = document.querySelector("#menu-empty-state");
const dataNote = document.querySelector("#menu-data-note");
const actionMessage = document.querySelector("#menu-action-message");

// Helper function to create HTML elements safely.
function makeTextElement(tagName, className, text) {
    const element = document.createElement(tagName);

    if (className) {
        element.className = className;
    }

    element.textContent = text;
    return element;
}

// Create a menu item card using API data.
function createMenuItemCard(item) {
    const card = document.createElement("article");

    card.className = "menu-item-card";
    card.dataset.restaurant = selectedRestaurant;
    card.dataset.category = item.category ? item.category.slug : "";

    card.dataset.search =
        `${item.name} ${item.description || ""} ${item.category ? item.category.name : ""}`.toLowerCase();

    const image = document.createElement("img");

    image.src = window.CravoraAPI.imagePath(item.image_path);
    image.alt = `${item.name} from ${restaurant.name}`;

    const content = document.createElement("div");
    content.className = "menu-item-content";

    content.append(
        makeTextElement(
            "span",
            "menu-item-category",
            item.category ? item.category.name.toUpperCase() : "MENU ITEM"
        ),
        makeTextElement("h3", "", item.name),
        makeTextElement(
            "p",
            "",
            item.description || "Made with care by the restaurant."
        )
    );

    const isAvailable = item.is_available && restaurant.is_available !== false;

    if (!isAvailable) {
        content.insertBefore(
            makeTextElement("span", "availability-label", "Currently unavailable"),
            content.children[1]
        );

        card.classList.add("is-unavailable");
    }

    const footer = document.createElement("div");
    footer.className = "menu-item-footer";

    footer.appendChild(
        makeTextElement("strong", "", `₹${Number(item.price).toFixed(0)}`)
    );

    const addButton = makeTextElement("button", "btn btn-primary", "Add to cart");

    addButton.type = "button";
    addButton.disabled = !isAvailable;
    addButton.dataset.menuItemId = item.id;

    if (!isAvailable) {
        addButton.textContent = "Unavailable right now";
    }

    addButton.addEventListener("click", () => {
        addMenuItemToCart(item, addButton);
    });

    footer.appendChild(addButton);
    content.appendChild(footer);

    card.append(image, content);

    return card;
}

// Add menu item to cart.
async function addMenuItemToCart(item, button) {
    if (!window.CravoraAPI.getToken()) {
        actionMessage.replaceChildren(
            document.createTextNode("Sign in to add items to your cart. ")
        );

        const loginLink = document.createElement("a");
        loginLink.href = "login.html";
        loginLink.textContent = "Sign in";

        actionMessage.appendChild(loginLink);
        return;
    }

    button.disabled = true;
    actionMessage.textContent = `Adding ${item.name}…`;

    try {
        await window.CravoraAPI.post("/cart/items/", {
            menu_item_id: item.id,
            quantity: 1
        });

        button.textContent = "Added ✓";
        actionMessage.textContent = `${item.name} was added to your cart.`;

    } catch (error) {
        if (error.code === "cart_restaurant_mismatch") {
            actionMessage.replaceChildren(
                document.createTextNode(
                    "Your cart has items from another restaurant. "
                )
            );

            const switchButton = makeTextElement(
                "button",
                "btn btn-outline menu-switch-cart-button",
                "Clear cart and add this item"
            );

            switchButton.type = "button";

            switchButton.addEventListener("click", async () => {
                switchButton.disabled = true;
                actionMessage.textContent = "Switching your cart…";

                try {
                    await window.CravoraAPI.delete("/cart/");

                    await window.CravoraAPI.post("/cart/items/", {
                        menu_item_id: item.id,
                        quantity: 1
                    });

                    button.textContent = "Added ✓";
                    button.disabled = true;

                    actionMessage.textContent =
                        `${item.name} was added to your new cart.`;

                } catch (switchError) {
                    actionMessage.textContent = switchError.message;
                    switchButton.disabled = false;
                }
            });

            actionMessage.appendChild(switchButton);
            button.disabled = false;
            return;
        }

        actionMessage.textContent = error.message;
        button.disabled = false;
    }
}

// Filter menu items by search, category and restaurant.
function filterMenuItems() {
    const searchText = searchInput.value.trim().toLowerCase();
    const selectedCategory = categoryFilter.value;

    let visibleCount = 0;

    menuItems.forEach((item) => {
        const matchesRestaurant =
            item.dataset.restaurant === selectedRestaurant;

        const matchesSearch =
            item.dataset.search.includes(searchText);

        const matchesCategory =
            selectedCategory === "all" ||
            item.dataset.category === selectedCategory;

        const shouldShow =
            matchesRestaurant && matchesSearch && matchesCategory;

        item.hidden = !shouldShow;

        if (shouldShow) {
            visibleCount += 1;
        }
    });

    emptyState.hidden = visibleCount > 0;
}

searchInput.addEventListener("input", filterMenuItems);
categoryFilter.addEventListener("change", filterMenuItems);

// Load categories dynamically from the backend.
async function loadMenuCategories() {
    try {
        const response = await window.CravoraAPI.get("/menu/categories/");

        const categories = Array.isArray(response)
            ? response
            : response.results || [];

        const previousSelection = categoryFilter.value;

        const allOption = new Option("All items", "all");

        const categoryOptions = categories.map((category) =>
            new Option(category.name, category.slug)
        );

        categoryFilter.replaceChildren(
            allOption,
            ...categoryOptions
        );

        const categoryExists = categories.some(
            (category) => category.slug === previousSelection
        );

        categoryFilter.value = categoryExists
            ? previousSelection
            : "all";

        filterMenuItems();

    } catch (error) {
        console.error("Could not load menu categories:", error);
    }
}

// Load the selected restaurant and its menu from the backend.
async function loadMenuFromApi() {
    if (!selectedRestaurant) {
        restaurant = {
            ...restaurant,
            name: "Restaurant not selected",
            description: "Please return to the restaurants page and select a restaurant."
        };

        renderRestaurantHeader();

        menuGrid.replaceChildren();
        menuItems = [];
        filterMenuItems();

        dataNote.textContent = "No restaurant was selected.";
        return;
    }

    try {
        const [restaurantRecord, response] = await Promise.all([
            window.CravoraAPI.get(
                `/restaurants/${encodeURIComponent(selectedRestaurant)}/`
            ),

            window.CravoraAPI.get(
                `/menu/items/?restaurant=${encodeURIComponent(selectedRestaurant)}`
            )
        ]);

        // Update the restaurant heading using actual backend data.
        restaurant = {
            name: restaurantRecord.name,
            cuisine: restaurantRecord.cuisine_type.toUpperCase(),
            description: restaurantRecord.description,
            image: window.CravoraAPI.imagePath(
                restaurantRecord.image_path,
                restaurant.image
            ),
            is_available: restaurantRecord.is_available,
            alt: `${restaurantRecord.name} food and drinks`,
            rating: restaurantRecord.rating,
            time: `${restaurantRecord.minimum_delivery_minutes}–${restaurantRecord.maximum_delivery_minutes} min`,
            fee: `Delivery fee ₹${Number(restaurantRecord.delivery_fee).toFixed(0)}`
        };

        renderRestaurantHeader();

        // Replace sample items with the selected restaurant's actual menu.
        const items = Array.isArray(response)
            ? response
            : response.results || [];

        menuGrid.replaceChildren(
            ...items.map(createMenuItemCard)
        );

        menuItems = [...menuGrid.querySelectorAll(".menu-item-card")];

        dataNote.textContent =
            "Menu items are loaded from the Cravora database.";

        filterMenuItems();

    } catch (error) {
        console.error("Could not load restaurant menu:", error);

        dataNote.textContent =
            "Could not load this restaurant's menu. Please check the backend and try again.";

        menuGrid.replaceChildren();
        menuItems = [];
        filterMenuItems();
    }
}

// Start loading categories and restaurant menu.
loadMenuCategories();
loadMenuFromApi();
