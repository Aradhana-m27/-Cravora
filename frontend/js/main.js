
function showLoginSuccess() {
    const successData = sessionStorage.getItem("cravoraLoginSuccess");

    if (!successData) return;

    sessionStorage.removeItem("cravoraLoginSuccess");

    let loginInfo;

    try {
        loginInfo = JSON.parse(successData);
    } catch (error) {
        return;
    }

    const isRegistering = loginInfo.type === "register";

    const toast = document.createElement("div");
    toast.className = "cravora-success-toast";
    toast.setAttribute("role", "status");

    toast.innerHTML = `
        <div class="success-toast-icon">✓</div>
        <div class="success-toast-content">
            <strong>${isRegistering ? "Welcome to Cravora!" : "Login successful!"}</strong>
            <p>${isRegistering
                ? "Your account is ready. Let's find something delicious!"
                : "Welcome back! We're happy to see you again."}</p>
        </div>
        <button class="success-toast-close" aria-label="Dismiss notification">×</button>
    `;

    document.body.appendChild(toast);

    requestAnimationFrame(() => {
        toast.classList.add("show");
    });

    const dismissToast = () => {
        toast.classList.remove("show");
        window.setTimeout(() => toast.remove(), 350);
    };

    toast.querySelector(".success-toast-close")
        .addEventListener("click", dismissToast);

    window.setTimeout(dismissToast, 4500);
}

showLoginSuccess();

async function loadPopularItems() {
    const foodCards = [...document.querySelectorAll(".food-card[data-item-slug]")];

    try {
        const response = await window.CravoraAPI.get("/menu/items/?ordering=name");
        const menuItems = Array.isArray(response) ? response : response.results;

        foodCards.forEach((card) => {
            const item = menuItems.find((menuItem) =>
                menuItem.slug === card.dataset.itemSlug &&
                menuItem.restaurant.slug === card.dataset.restaurantSlug
            );
            if (!item) return;

            const image = card.querySelector(".food-card-image img");
            image.src = window.CravoraAPI.imagePath(item.image_path, image.getAttribute("src"));
            image.alt = item.name;

            const imageLink = card.querySelector(".food-card-image");
            const availability = imageLink.querySelector(".food-availability");
            const isAvailable = item.is_available && item.restaurant.is_available;

            if (!isAvailable && !availability) {
                const badge = document.createElement("span");
                badge.className = "food-availability";
                badge.textContent = "Currently unavailable";
                imageLink.appendChild(badge);
            } else if (isAvailable && availability) {
                availability.remove();
            }

            card.querySelector(".food-card-content h3").textContent = item.name;
            card.querySelector(".food-card-content > p").textContent = item.description;
            card.querySelector(".food-price").textContent = `₹${Number(item.price).toFixed(0)}`;

            const rating = card.querySelector(".rating");

            if (rating && item.restaurant.rating) {
                const ratingStars = document.createElement("span");
                ratingStars.className = "rating-stars";
                ratingStars.setAttribute("aria-label", `Rated ${item.restaurant.rating} out of 5`);
                ratingStars.textContent = "★★★★★";
                rating.replaceChildren(ratingStars, document.createTextNode(` ${item.restaurant.rating}`));
            }

            const detailKey = card.dataset.detailKey;

            card.querySelectorAll('a[href^="food-details.html"]').forEach((link) => {
                link.href = `food-details.html?item=${encodeURIComponent(detailKey)}`;
            });
        });

    } catch (error) {
        // The homepage keeps its local sample cards if the Django API is offline.
    }
}


// Load active food categories dynamically from Django.
async function loadHomeCategories() {
    const categoryGrid = document.querySelector("#category-grid");

    if (!categoryGrid) return;

    try {
        const response = await window.CravoraAPI.get("/menu/categories/");

        const categories = Array.isArray(response)
            ? response
            : response.results || [];

        if (!categories.length) return;

        const categoryCards = categories.map((category) => {
            const link = document.createElement("a");
            link.className = "category-card";
            link.href = `restaurants.html?category=${encodeURIComponent(category.slug)}`;

            const image = document.createElement("img");
            image.className = "category-icon";

            // Correct image paths that contain an unnecessary frontend/ prefix.
            const storedPath = String(category.image_path || "")
                .replace(/^frontend\//, "");

            image.src = window.CravoraAPI.imagePath(
                storedPath,
                "assets/images/category-desserts.jpg"
            );

            image.alt = category.description || `${category.name} category`;

            const heading = document.createElement("h3");
            heading.textContent = category.name;

            const description = document.createElement("p");
            description.textContent = category.description ||
                `Explore ${category.name.toLowerCase()} on Cravora.`;

            link.append(image, heading, description);

            return link;
        });

        // Replace the existing sample cards with categories from the database.
        categoryGrid.replaceChildren(...categoryCards);

    } catch (error) {
        // Keep the existing sample category cards if the API is offline.
    }
}


// Run homepage functions.
loadPopularItems();
loadHomeCategories();
