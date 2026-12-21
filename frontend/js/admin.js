const adminDataNote = document.querySelector("#admin-data-note");
const adminOrdersNote = document.querySelector("#admin-orders-note");
const menuDialog = document.querySelector("#menu-item-dialog");
const menuFormMessage = document.querySelector("#menu-form-message");
const orderStatuses = [
    ["placed", "Placed"], ["confirmed", "Confirmed"], ["preparing", "Preparing"],
    ["ready", "Ready"], ["out_for_delivery", "Out for delivery"], ["delivered", "Delivered"], ["cancelled", "Cancelled"]
];

function adminCell(text) {
    const cell = document.createElement("td");
    cell.textContent = text;
    return cell;
}

function statusBadgeClass(status) {
    if (["delivered", "confirmed", "ready"].includes(status)) return "badge-delivered";
    if (status === "cancelled") return "badge-error";
    return "badge-preparing";
}

function listItems(data) {
    return Array.isArray(data) ? data : (data.results || []);
}

async function listAllItems(path) {
    let requestPath = path;
    const items = [];
    while (requestPath) {
        const response = await window.CravoraAPI.get(requestPath);
        if (Array.isArray(response)) return response;
        items.push(...(response.results || []));
        if (!response.next) break;
        const nextPage = new URL(response.next).searchParams.get("page");
        if (!nextPage) break;
        const nextUrl = new URL(path, window.location.origin);
        nextUrl.searchParams.set("page", nextPage);
        requestPath = `${nextUrl.pathname}${nextUrl.search}`;
    }
    return items;
}

function renderRecentOrders(orders) {
    const tableBody = document.querySelector("#admin-recent-orders");
    const rows = orders.map((order) => {
        const row = document.createElement("tr");
        const statusCell = document.createElement("td");
        const badge = document.createElement("span");
        badge.className = `badge ${statusBadgeClass(order.status)}`;
        badge.textContent = order.status_label;
        statusCell.appendChild(badge);

        const updateCell = document.createElement("td");
        updateCell.className = "admin-order-update";
        const select = document.createElement("select");
        select.setAttribute("aria-label", `New status for order ${order.order_number}`);
        orderStatuses.forEach(([value, label]) => {
            const option = document.createElement("option");
            option.value = value;
            option.textContent = label;
            option.selected = value === order.status;
            select.appendChild(option);
        });
        const button = document.createElement("button");
        button.type = "button";
        button.className = "admin-save-order";
        button.textContent = "Save";
        button.addEventListener("click", async () => {
            button.disabled = true;
            button.textContent = "Saving…";
            try {
                await window.CravoraAPI.patch(`/manage/orders/${encodeURIComponent(order.order_number)}/`, { status: select.value });
                adminOrdersNote.textContent = `Order #${order.order_number} updated`;
                await loadAdminDashboard();
            } catch (error) {
                adminOrdersNote.textContent = error.message;
                button.disabled = false;
                button.textContent = "Save";
            }
        });
        updateCell.append(select, button);

        row.append(
            adminCell(`#${order.order_number}`),
            adminCell(order.customer_name || "Cravora customer"),
            adminCell(order.restaurant_name),
            adminCell(`₹${Number(order.total_amount).toFixed(0)}`),
            statusCell,
            updateCell
        );
        return row;
    });
    tableBody.replaceChildren(...rows);
    adminOrdersNote.textContent = `${orders.length} recent order${orders.length === 1 ? "" : "s"}`;
}

function showAdminAccessPage(title, message, redirect = false) {
    document.body.innerHTML = `
        <main style="
            min-height:100vh;
            display:grid;
            place-content:center;
            text-align:center;
            padding:30px;
            background:#FFF8F1;
            color:#3A0D1B;
            font-family:Arial,sans-serif;
        ">
            <h1>${title}</h1>
            <p>${message}</p>
            <a href="index.html" style="color:#B0123A;">
                Return to Cravora
            </a>
        </main>
    `;

    document.body.style.visibility = "visible";

    if (redirect) {
        window.setTimeout(() => {
            window.location.replace("index.html");
        }, 2500);
    }
}

async function loadAdminDashboard() {
    const token = window.CravoraAPI.getToken();

    if (!token) {
        window.location.replace("login.html");
        return;
    }

    try {
        // Verify the actual logged-in user's identity and role.
        const currentUser = await window.CravoraAPI.get("/auth/me/");

        if (currentUser.role !== "admin") {
            showAdminAccessPage(
                "Access Denied",
                "You do not have permission to access the Cravora administration dashboard.",
                true
            );
            return;
        }

        // Only an administrator can reach this point.
        const summary = await window.CravoraAPI.get("/admin/dashboard/");

        document.querySelector("#admin-orders-today").textContent = summary.orders_today;
        document.querySelector("#admin-sales-today").textContent =
            `₹${Number(summary.sales_today).toFixed(0)}`;
        document.querySelector("#admin-restaurants-count").textContent = summary.restaurants;
        document.querySelector("#admin-customers-count").textContent = summary.customers;

        renderRecentOrders(summary.recent_orders);

        adminDataNote.textContent = "Live database data";
        adminDataNote.classList.add("is-live");

        document.querySelector("#add-menu-item-button").disabled = false;
        document.querySelector("#create-promotion-button").disabled = false;
        document.querySelector("#add-category-button").disabled = false;
        document.querySelector("#add-promotion-button").disabled = false;
        document.querySelector("#add-restaurant-button").disabled = false;

        // Reveal the dashboard only after successful verification.
        document.body.style.visibility = "visible";

        await loadMenuInventory();
        await loadRestaurants();
        await loadCategories();
        await loadPromotions();
        await loadCustomers();
        await loadPayments();

    } catch (error) {
        if (error.status === 401) {
            window.CravoraAPI.clearToken();
            window.location.replace("login.html");
            return;
        }

        if (error.status === 403) {
            showAdminAccessPage(
                "Access Denied",
                "Your account does not have administrator permissions.",
                true
            );
            return;
        }

        showAdminAccessPage(
            "Unable to verify access",
            "We couldn't verify your administrator account. Please try signing in again."
        );
    }
}

function slugFromName(name) {
    return name.toLowerCase().trim().normalize("NFKD").replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

async function openMenuItemDialog(item = null) {
    menuFormMessage.textContent = "Loading restaurants and categories…";
    document.querySelector("#menu-dialog-title").textContent = item ? "Edit menu item" : "Add a menu item";
    document.querySelector(".admin-save-button").textContent = item ? "Save changes" : "Save menu item";
    menuDialog.showModal();
    try {
        const [restaurantsResponse, categoriesResponse] = await Promise.all([
            window.CravoraAPI.get("/manage/restaurants/"),
            window.CravoraAPI.get("/manage/categories/")
        ]);
        const restaurantSelect = document.querySelector("#menu-restaurant");
        const categorySelect = document.querySelector("#menu-category");
        restaurantSelect.replaceChildren();
        categorySelect.replaceChildren();
        listItems(restaurantsResponse).forEach((restaurant) => {
            const option = document.createElement("option");
            option.value = restaurant.id;
            option.textContent = restaurant.name;
            restaurantSelect.appendChild(option);
        });
        const noCategory = document.createElement("option");
        noCategory.value = "";
        noCategory.textContent = "No category";
        categorySelect.appendChild(noCategory);
        listItems(categoriesResponse).forEach((category) => {
            const option = document.createElement("option");
            option.value = category.id;
            option.textContent = category.name;
            categorySelect.appendChild(option);
        });
        const form = document.querySelector("#menu-item-form");
        form.dataset.itemId = item ? item.id : "";
        form.dataset.itemAvailable = item ? String(item.is_available) : "true";
        form.elements.restaurant.value = item ? item.restaurant : (restaurantSelect.options[0]?.value || "");
        form.elements.category.value = item?.category || "";
        form.elements.name.value = item?.name || "";
        form.elements.description.value = item?.description || "";
        form.elements.price.value = item?.price || "";
        form.elements.preparation_minutes.value = item?.preparation_minutes || 20;
        form.elements.image_path.value = item?.image_path || "";
        form.elements.is_vegetarian.checked = Boolean(item?.is_vegetarian);
        menuFormMessage.textContent = "";
    } catch (error) {
        menuFormMessage.textContent = error.message;
    }
}

document.querySelector("#add-menu-item-button").addEventListener("click", () => openMenuItemDialog());
document.querySelector("#close-menu-dialog").addEventListener("click", () => menuDialog.close());
document.querySelector("#cancel-menu-dialog").addEventListener("click", () => menuDialog.close());
document.querySelector("#review-orders-button").addEventListener("click", () => document.querySelector("#orders").scrollIntoView({ behavior: "smooth" }));
document.querySelector("#refresh-menu-items").addEventListener("click", loadMenuInventory);
document.querySelector("#refresh-restaurants").addEventListener("click", loadRestaurants);
document.querySelector("#add-restaurant-button").addEventListener("click", () => openRestaurantDialog());
document.querySelector("#add-category-button").addEventListener("click", () => openCategoryDialog());
document.querySelector("#add-promotion-button").addEventListener("click", openPromotionDialog);
document.querySelector("#create-promotion-button").addEventListener("click", openPromotionDialog);
document.querySelector("#refresh-customers").addEventListener("click", loadCustomers);
document.querySelector("#refresh-payments").addEventListener("click", loadPayments);
document.querySelectorAll("[data-close-dialog]").forEach((button) => {
    button.addEventListener("click", () => document.querySelector(`#${button.dataset.closeDialog}`).close());
});
document.querySelector("#menu-item-form").addEventListener("submit", async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const name = String(data.get("name")).trim();
    const payload = {
        restaurant: Number(data.get("restaurant")),
        category: data.get("category") ? Number(data.get("category")) : null,
        name,
        slug: slugFromName(name),
        description: String(data.get("description")).trim(),
        price: Number(data.get("price")).toFixed(2),
        image_path: window.CravoraAPI.imagePath(String(data.get("image_path")).trim(), ""),
        is_vegetarian: form.elements.is_vegetarian.checked,
        is_available: form.dataset.itemAvailable === "true",
        preparation_minutes: Number(data.get("preparation_minutes"))
    };
    const saveButton = form.querySelector(".admin-save-button");
    saveButton.disabled = true;
    menuFormMessage.textContent = "Saving menu item…";
    try {
        const itemId = form.dataset.itemId;
        if (itemId) await window.CravoraAPI.patch(`/manage/menu-items/${itemId}/`, payload);
        else await window.CravoraAPI.post("/manage/menu-items/", payload);
        form.reset();
        form.dataset.itemId = "";
        menuDialog.close();
        document.querySelector("#admin-action-note").textContent = itemId ? `${name} was updated.` : `${name} was added to the menu.`;
        await loadMenuInventory();
    } catch (error) {
        menuFormMessage.textContent = error.message;
    } finally {
        saveButton.disabled = false;
    }
});

document.querySelector("#category-form").addEventListener("submit", async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    const name = String(values.get("name")).trim();
    const button = form.querySelector(".admin-save-button");
    button.disabled = true;
    document.querySelector("#category-form-message").textContent = "Saving category…";
    try {
        const payload = {
            name,
            slug: slugFromName(name),
            description: String(values.get("description")).trim(),
            image_path: window.CravoraAPI.imagePath(String(values.get("image_path")).trim(), ""),
            is_active: form.dataset.categoryActive !== "false"
        };
        const categoryId = form.dataset.categoryId;
        if (categoryId) await window.CravoraAPI.patch(`/manage/categories/${categoryId}/`, payload);
        else await window.CravoraAPI.post("/manage/categories/", payload);
        form.reset();
        form.dataset.categoryId = "";
        form.dataset.categoryActive = "true";
        document.querySelector("#category-dialog").close();
        document.querySelector("#admin-action-note").textContent = categoryId ? `${name} category was updated.` : `${name} was added to the menu categories.`;
        await loadCategories();
    } catch (error) {
        document.querySelector("#category-form-message").textContent = error.message;
    } finally {
        button.disabled = false;
    }
});

document.querySelector("#restaurant-form").addEventListener("submit", async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    const name = String(values.get("name")).trim();
    const payload = {
        name,
        slug: slugFromName(name),
        cuisine_type: String(values.get("cuisine_type")).trim(),
        description: String(values.get("description")).trim(),
        street_address: String(values.get("street_address")).trim(),
        city: String(values.get("city")).trim(),
        postal_code: String(values.get("postal_code")).trim(),
        image_path: window.CravoraAPI.imagePath(String(values.get("image_path")).trim(), ""),
        manager: values.get("manager") ? Number(values.get("manager")) : null,
        rating: Number(values.get("rating")).toFixed(1),
        delivery_fee: Number(values.get("delivery_fee")).toFixed(2),
        minimum_delivery_minutes: Number(values.get("minimum_delivery_minutes")),
        maximum_delivery_minutes: Number(values.get("maximum_delivery_minutes")),
        is_available: form.elements.is_available.checked
    };
    const button = form.querySelector(".admin-save-button");
    button.disabled = true;
    document.querySelector("#restaurant-form-message").textContent = "Saving restaurant…";
    try {
        const restaurantId = form.dataset.restaurantId;
        if (restaurantId) await window.CravoraAPI.patch(`/manage/restaurants/${restaurantId}/`, payload);
        else await window.CravoraAPI.post("/manage/restaurants/", payload);
        form.reset();
        form.dataset.restaurantId = "";
        document.querySelector("#restaurant-dialog").close();
        document.querySelector("#admin-action-note").textContent = restaurantId ? `${name} was updated.` : `${name} was added.`;
        await loadRestaurants();
        await loadAdminDashboard();
    } catch (error) {
        document.querySelector("#restaurant-form-message").textContent = error.message;
    } finally {
        button.disabled = false;
    }
});

document.querySelector("#promotion-form").addEventListener("submit", async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    const button = form.querySelector(".admin-save-button");
    button.disabled = true;
    document.querySelector("#promotion-form-message").textContent = "Saving promotion…";
    const startsAt = new Date(String(values.get("starts_at"))).toISOString();
    const expiresAt = new Date(String(values.get("expires_at"))).toISOString();
    const payload = {
        code: String(values.get("code")).trim().toUpperCase(),
        discount_type: values.get("discount_type"),
        discount_value: Number(values.get("discount_value")).toFixed(2),
        minimum_order_amount: Number(values.get("minimum_order_amount") || 0).toFixed(2),
        maximum_discount: values.get("maximum_discount") ? Number(values.get("maximum_discount")).toFixed(2) : null,
        starts_at: startsAt,
        expires_at: expiresAt,
        usage_limit: values.get("usage_limit") ? Number(values.get("usage_limit")) : null,
        is_active: form.dataset.promotionActive !== "false"
    };
    try {
        const promotionId = form.dataset.promotionId;
        if (promotionId) await window.CravoraAPI.patch(`/manage/coupons/${promotionId}/`, payload);
        else await window.CravoraAPI.post("/manage/coupons/", payload);
        form.reset();
        form.dataset.promotionId = "";
        form.dataset.promotionActive = "true";
        document.querySelector("#promotion-dialog").close();
        document.querySelector("#admin-action-note").textContent = promotionId ? `${payload.code} promotion was updated.` : `${payload.code} promotion was created.`;
        await loadPromotions();
    } catch (error) {
        document.querySelector("#promotion-form-message").textContent = error.message;
    } finally {
        button.disabled = false;
    }
});

async function loadMenuInventory() {
    const container = document.querySelector("#admin-menu-inventory");
    const note = document.querySelector("#menu-inventory-note");
    if (!window.CravoraAPI.getToken()) return;
    note.textContent = "Loading menu items…";
    try {
        const items = await listAllItems("/manage/menu-items/?ordering=name");
        if (!items.length) {
            container.replaceChildren();
            note.textContent = "No menu items yet.";
            return;
        }
        const rows = items.map((item) => {
            const row = document.createElement("article");
            row.className = "admin-menu-row";
            const details = document.createElement("div");
            details.className = "admin-menu-row-details";
            const name = document.createElement("strong");
            name.textContent = item.name;
            const meta = document.createElement("small");
            meta.textContent = `₹${Number(item.price).toFixed(0)} · ${item.is_available ? "Available" : "Unavailable"}`;
            details.append(name, meta);

            const actions = document.createElement("div");
            actions.className = "admin-menu-row-actions";
            const editButton = document.createElement("button");
            editButton.type = "button";
            editButton.textContent = "Edit";
            editButton.addEventListener("click", () => openMenuItemDialog(item));
            const availabilityButton = document.createElement("button");
            availabilityButton.type = "button";
            availabilityButton.textContent = item.is_available ? "Pause" : "Make available";
            availabilityButton.addEventListener("click", async () => {
                availabilityButton.disabled = true;
                try {
                    await window.CravoraAPI.patch(`/manage/menu-items/${item.id}/`, { is_available: !item.is_available });
                    await loadMenuInventory();
                } catch (error) {
                    availabilityButton.disabled = false;
                    note.textContent = error.message;
                }
            });
            actions.append(editButton, availabilityButton);
            row.append(details, actions);
            return row;
        });
        container.replaceChildren(...rows);
        note.textContent = `${items.length} menu item${items.length === 1 ? "" : "s"}`;
    } catch (error) {
        note.textContent = error.message;
    }
}

async function loadRestaurants() {
    const container = document.querySelector("#admin-restaurant-inventory");
    const note = document.querySelector("#restaurant-inventory-note");
    if (!window.CravoraAPI.getToken()) return;
    note.textContent = "Loading restaurants…";
    try {
        const restaurants = await listAllItems("/manage/restaurants/?ordering=name");
        const rows = restaurants.map((restaurant) => {
            const row = document.createElement("article");
            row.className = "admin-menu-row";
            const details = document.createElement("div");
            details.className = "admin-menu-row-details";
            const name = document.createElement("strong");
            name.textContent = restaurant.name;
            const meta = document.createElement("small");
            meta.textContent = `${restaurant.cuisine_type} · ${restaurant.city} · ${restaurant.is_available ? "Open" : "Paused"}`;
            details.append(name, meta);

            const actions = document.createElement("div");
            actions.className = "admin-menu-row-actions";
            const editButton = document.createElement("button");
            editButton.type = "button";
            editButton.textContent = "Edit";
            editButton.addEventListener("click", () => openRestaurantDialog(restaurant));
            const button = document.createElement("button");
            button.type = "button";
            button.textContent = restaurant.is_available ? "Pause" : "Reopen";
            button.addEventListener("click", async () => {
                button.disabled = true;
                try {
                    await window.CravoraAPI.patch(`/manage/restaurants/${restaurant.id}/`, { is_available: !restaurant.is_available });
                    await loadRestaurants();
                } catch (error) {
                    button.disabled = false;
                    note.textContent = error.message;
                }
            });
            actions.append(editButton, button);
            row.append(details, actions);
            return row;
        });
        container.replaceChildren(...rows);
        note.textContent = `${restaurants.length} restaurant${restaurants.length === 1 ? "" : "s"}`;
    } catch (error) {
        note.textContent = error.message;
    }
}

async function openRestaurantDialog(restaurant = null) {
    const form = document.querySelector("#restaurant-form");
    document.querySelector("#restaurant-dialog-title").textContent = restaurant ? "Edit restaurant" : "Add restaurant";
    form.querySelector(".admin-save-button").textContent = restaurant ? "Save changes" : "Save restaurant";
    document.querySelector("#restaurant-form-message").textContent = "Loading managers…";
    document.querySelector("#restaurant-dialog").showModal();
    try {
        const managers = (await listAllItems("/manage/customers/?ordering=username")).filter((user) => user.role.toLowerCase() === "restaurant manager" && user.is_active);
        const managerSelect = document.querySelector("#restaurant-manager-select");
        managerSelect.replaceChildren();
        const noManager = document.createElement("option");
        noManager.value = "";
        noManager.textContent = "No manager assigned";
        managerSelect.appendChild(noManager);
        managers.forEach((manager) => {
            const option = document.createElement("option");
            option.value = manager.id;
            option.textContent = manager.first_name || manager.last_name ? `${manager.first_name} ${manager.last_name}`.trim() : manager.username;
            managerSelect.appendChild(option);
        });
        form.dataset.restaurantId = restaurant ? restaurant.id : "";
        form.elements.name.value = restaurant?.name || "";
        form.elements.cuisine_type.value = restaurant?.cuisine_type || "";
        form.elements.description.value = restaurant?.description || "";
        form.elements.street_address.value = restaurant?.street_address || "";
        form.elements.city.value = restaurant?.city || "";
        form.elements.postal_code.value = restaurant?.postal_code || "";
        form.elements.image_path.value = restaurant?.image_path || "";
        form.elements.manager.value = restaurant?.manager_id || "";
        form.elements.rating.value = restaurant?.rating || 0;
        form.elements.delivery_fee.value = restaurant?.delivery_fee || 0;
        form.elements.minimum_delivery_minutes.value = restaurant?.minimum_delivery_minutes || 20;
        form.elements.maximum_delivery_minutes.value = restaurant?.maximum_delivery_minutes || 40;
        form.elements.is_available.checked = restaurant ? restaurant.is_available : true;
        document.querySelector("#restaurant-form-message").textContent = "";
    } catch (error) {
        document.querySelector("#restaurant-form-message").textContent = error.message;
    }
}

async function loadCategories() {
    const container = document.querySelector("#admin-category-inventory");
    const note = document.querySelector("#category-inventory-note");
    if (!window.CravoraAPI.getToken()) return;
    note.textContent = "Loading categories…";
    try {
        const categories = await listAllItems("/manage/categories/?ordering=name");
        const rows = categories.map((category) => {
            const row = document.createElement("article");
            row.className = "admin-menu-row";
            const details = document.createElement("div");
            details.className = "admin-menu-row-details";
            const name = document.createElement("strong");
            name.textContent = category.name;
            const meta = document.createElement("small");
            meta.textContent = category.is_active ? "Active" : "Paused";
            details.append(name, meta);
            const button = document.createElement("button");
            button.type = "button";
            button.textContent = category.is_active ? "Pause" : "Activate";
            button.addEventListener("click", async () => {
                button.disabled = true;
                try {
                    await window.CravoraAPI.patch(`/manage/categories/${category.id}/`, { is_active: !category.is_active });
                    await loadCategories();
                } catch (error) {
                    button.disabled = false;
                    note.textContent = error.message;
                }
            });
            const actions = document.createElement("div");
            actions.className = "admin-menu-row-actions";
            const editButton = document.createElement("button");
            editButton.type = "button";
            editButton.textContent = "Edit";
            editButton.addEventListener("click", () => openCategoryDialog(category));
            actions.append(editButton, button);
            row.append(details, actions);
            return row;
        });
        container.replaceChildren(...rows);
        note.textContent = `${categories.length} category${categories.length === 1 ? "" : "ies"}`;
    } catch (error) {
        note.textContent = error.message;
    }
}

function openCategoryDialog(category = null) {
    const form = document.querySelector("#category-form");
    form.dataset.categoryId = category ? category.id : "";
    form.dataset.categoryActive = category ? String(category.is_active) : "true";
    form.elements.name.value = category?.name || "";
    form.elements.description.value = category?.description || "";
    form.elements.image_path.value = category?.image_path || "";
    document.querySelector("#category-dialog-title").textContent = category ? "Edit category" : "Add category";
    form.querySelector(".admin-save-button").textContent = category ? "Save changes" : "Save category";
    document.querySelector("#category-form-message").textContent = "";
    document.querySelector("#category-dialog").showModal();
}

function openPromotionDialog(promotion = null) {
    const form = document.querySelector("#promotion-form");
    form.reset();
    const now = new Date();
    const later = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
    const toLocalInput = (date) => new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
    form.elements.starts_at.value = toLocalInput(now);
    form.elements.expires_at.value = toLocalInput(later);
    form.dataset.promotionId = promotion ? promotion.id : "";
    form.dataset.promotionActive = promotion ? String(promotion.is_active) : "true";
    form.elements.code.value = promotion?.code || "";
    form.elements.discount_type.value = promotion?.discount_type || "percentage";
    form.elements.discount_value.value = promotion?.discount_value || "";
    form.elements.minimum_order_amount.value = promotion?.minimum_order_amount || 0;
    form.elements.maximum_discount.value = promotion?.maximum_discount || "";
    if (promotion) {
        form.elements.starts_at.value = toLocalInput(new Date(promotion.starts_at));
        form.elements.expires_at.value = toLocalInput(new Date(promotion.expires_at));
    }
    form.elements.usage_limit.value = promotion?.usage_limit || "";
    document.querySelector("#promotion-dialog-title").textContent = promotion ? "Edit promotion" : "Create promotion";
    form.querySelector(".admin-save-button").textContent = promotion ? "Save changes" : "Save promotion";
    document.querySelector("#promotion-form-message").textContent = "";
    document.querySelector("#promotion-dialog").showModal();
}

async function loadPromotions() {
    const container = document.querySelector("#admin-promotion-inventory");
    const note = document.querySelector("#promotion-inventory-note");
    if (!window.CravoraAPI.getToken()) return;
    note.textContent = "Loading promotions…";
    try {
        const promotions = await listAllItems("/manage/coupons/?ordering=-created_at");
        const rows = promotions.map((promotion) => {
            const row = document.createElement("article");
            row.className = "admin-menu-row";
            const details = document.createElement("div");
            details.className = "admin-menu-row-details";
            const name = document.createElement("strong");
            name.textContent = `${promotion.code} · ${promotion.discount_type === "percentage" ? `${Number(promotion.discount_value)}%` : `₹${Number(promotion.discount_value).toFixed(0)}`}`;
            const meta = document.createElement("small");
            meta.textContent = `${promotion.is_active ? "Active" : "Paused"} · used ${promotion.used_count}${promotion.usage_limit ? ` of ${promotion.usage_limit}` : ""}`;
            details.append(name, meta);
            const button = document.createElement("button");
            button.type = "button";
            button.textContent = promotion.is_active ? "Pause" : "Activate";
            button.addEventListener("click", async () => {
                button.disabled = true;
                try {
                    await window.CravoraAPI.patch(`/manage/coupons/${promotion.id}/`, { is_active: !promotion.is_active });
                    await loadPromotions();
                } catch (error) {
                    button.disabled = false;
                    note.textContent = error.message;
                }
            });
            const actions = document.createElement("div");
            actions.className = "admin-menu-row-actions";
            const editButton = document.createElement("button");
            editButton.type = "button";
            editButton.textContent = "Edit";
            editButton.addEventListener("click", () => openPromotionDialog(promotion));
            actions.append(editButton, button);
            row.append(details, actions);
            return row;
        });
        container.replaceChildren(...rows);
        note.textContent = `${promotions.length} promotion${promotions.length === 1 ? "" : "s"}`;
    } catch (error) {
        note.textContent = error.message;
    }
}

async function loadCustomers() {
    const container = document.querySelector("#admin-customer-inventory");
    const note = document.querySelector("#customer-inventory-note");
    if (!window.CravoraAPI.getToken()) return;
    note.textContent = "Loading customer accounts…";
    try {
        const customers = await listAllItems("/manage/customers/?ordering=-date_joined");
        const rows = customers.map((customer) => {
            const row = document.createElement("article");
            row.className = "admin-menu-row";
            const details = document.createElement("div");
            details.className = "admin-menu-row-details";
            const name = document.createElement("strong");
            name.textContent = customer.first_name || customer.last_name ? `${customer.first_name} ${customer.last_name}`.trim() : customer.username;
            const meta = document.createElement("small");
            meta.textContent = `${customer.email || "No email"} · ${customer.role} · ${customer.order_count} orders · ${customer.is_active ? "Active" : "Paused"}`;
            details.append(name, meta);
            const actions = document.createElement("div");
            actions.className = "admin-menu-row-actions";
            if (customer.role.toLowerCase() === "customer") {
                const button = document.createElement("button");
                button.type = "button";
                button.textContent = customer.is_active ? "Pause account" : "Reopen account";
                button.addEventListener("click", async () => {
                    button.disabled = true;
                    try {
                        await window.CravoraAPI.patch(`/manage/customers/${customer.id}/`, { is_active: !customer.is_active });
                        await loadCustomers();
                    } catch (error) {
                        button.disabled = false;
                        note.textContent = error.message;
                    }
                });
                actions.appendChild(button);
            }
            row.append(details, actions);
            return row;
        });
        container.replaceChildren(...rows);
        note.textContent = `${customers.length} account${customers.length === 1 ? "" : "s"}`;
    } catch (error) {
        note.textContent = error.message;
    }
}

async function loadPayments() {
    const tableBody = document.querySelector("#admin-payments-table");
    const note = document.querySelector("#payment-inventory-note");
    if (!window.CravoraAPI.getToken()) return;
    note.textContent = "Loading payment records…";
    try {
        const payments = await listAllItems("/manage/payments/?ordering=-created_at");
        const rows = payments.map((payment) => {
            const row = document.createElement("tr");
            row.append(
                adminCell(`#${payment.order_number}`),
                adminCell(payment.customer_name),
                adminCell(payment.method_label),
                adminCell(`₹${Number(payment.amount).toFixed(0)}`),
                adminCell(payment.status_label)
            );
            return row;
        });
        tableBody.replaceChildren(...rows);
        note.textContent = `${payments.length} simulated payment record${payments.length === 1 ? "" : "s"}`;
    } catch (error) {
        note.textContent = error.message;
    }
}

loadAdminDashboard();
