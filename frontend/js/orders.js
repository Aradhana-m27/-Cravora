const currentOrdersList = document.querySelector("#current-orders-list");
const pastOrdersList = document.querySelector("#past-orders-list");
const pastOrdersSection = document.querySelector(".past-orders-section");
const ordersNote = document.querySelector("#orders-sample-note");
const ordersIntro = document.querySelector("#orders-intro");

function element(tagName, className, text) {
    const node = document.createElement(tagName);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
}

function orderDate(value) {
    return new Intl.DateTimeFormat(undefined, {
        dateStyle: "medium",
        timeStyle: "short"
    }).format(new Date(value));
}

function statusClass(status) {
    if (["delivered", "confirmed", "ready"].includes(status)) return "badge-delivered";
    if (status === "cancelled") return "badge-error";
    return "badge-preparing";
}

function createProgress(status) {
    const stages = [
        ["placed", "Order placed"],
        ["confirmed", "Confirmed"],
        ["preparing", "Preparing"],
        ["out_for_delivery", "On the way"],
        ["delivered", "Delivered"]
    ];
    const progressIndex = status === "ready" ? 3 : stages.findIndex(([key]) => key === status);
    const list = element("ol", "order-progress");
    list.setAttribute("aria-label", "Order progress");

    stages.forEach(([key, label], index) => {
        const step = element("li");
        if (index < progressIndex || status === "delivered") step.classList.add("is-complete");
        if (index === progressIndex && status !== "delivered") {
            step.classList.add("is-current");
            step.setAttribute("aria-current", "step");
        }
        step.append(element("span", "progress-dot", index < progressIndex ? "✓" : String(index + 1)));
        step.append(element("span", "", label));
        list.appendChild(step);
    });

    return list;
}

function createCurrentOrder(order) {
    const card = element("section", "current-order-card");
    card.dataset.orderNumber = order.order_number;

    const heading = element("div", "order-card-heading");
    const restaurantInfo = element("div");
    restaurantInfo.append(
        element("span", "restaurant-cuisine", `ORDER · ${order.order_number}`),
        element("h2", "", order.restaurant_name),
        element("p", "", `Placed ${orderDate(order.created_at)}`)
    );
    heading.append(restaurantInfo, element("span", `badge ${statusClass(order.status)}`, order.status_label));

    const details = element("div", "current-order-details");
    const orderItemsText = order.items.map((item) => `${item.name_snapshot} × ${item.quantity}`).join(" · ");
    details.append(
        createOrderDetail("IN THIS ORDER", orderItemsText),
        createOrderDetail("DELIVERY ADDRESS", formatAddress(order.address_snapshot)),
        createOrderTotal(order.total_amount)
    );

    card.append(heading, createProgress(order.status), details);
    return card;
}

function createOrderDetail(label, value) {
    const detail = element("div");
    detail.append(element("span", "order-detail-label", label), element("p", "", value || "Address saved with order"));
    return detail;
}

function createOrderTotal(total) {
    const detail = element("div", "current-order-total");
    detail.append(element("span", "order-detail-label", "ORDER TOTAL"), element("strong", "", `₹${Number(total).toFixed(0)}`));
    return detail;
}

function formatAddress(address) {
    if (!address) return "Address saved with order";
    return [address.street_address, address.city, address.postal_code].filter(Boolean).join(", ");
}

function createPastOrder(order) {
    const card = element("article", "past-order-card");
    card.dataset.orderNumber = order.order_number;
    const image = element("img");
    image.src = window.CravoraAPI.imagePath(order.items[0]?.image_path);
    image.alt = order.items[0]?.name_snapshot || "Food from a past order";

    const info = element("div", "past-order-info");
    const heading = element("div", "past-order-heading");
    const nameGroup = element("div");
    nameGroup.append(
        element("span", "restaurant-cuisine", `ORDER · ${order.order_number}`),
        element("h3", "", order.restaurant_name)
    );
    heading.append(nameGroup, element("span", `badge ${statusClass(order.status)}`, order.status_label));
    info.append(
        heading,
        element("p", "", order.items.map((item) => `${item.name_snapshot} × ${item.quantity}`).join(" · ")),
        element("span", "past-order-date", `${orderDate(order.created_at)} · ₹${Number(order.total_amount).toFixed(0)}`)
    );

    const actions = element("div", "past-order-actions");
    const reorderButton = element("button", "btn btn-outline", "Reorder coming soon");
    reorderButton.type = "button";
    reorderButton.disabled = true;
    actions.appendChild(reorderButton);
    card.append(image, info, actions);
    return card;
}

function renderOrders(orders) {
    const activeOrders = orders.filter((order) => !["delivered", "cancelled"].includes(order.status));
    const completedOrders = orders.filter((order) => ["delivered", "cancelled"].includes(order.status));

    if (activeOrders.length) {
        currentOrdersList.replaceChildren(...activeOrders.map(createCurrentOrder));
    } else {
        const empty = element("div", "orders-empty-state");
        empty.append(
            element("h2", "", "No current orders"),
            element("p", "", "When you place an order, you can follow its progress here."),
            element("a", "btn btn-primary", "Explore restaurants")
        );
        empty.querySelector("a").href = "restaurants.html";
        currentOrdersList.replaceChildren(empty);
    }

    if (completedOrders.length) {
        pastOrdersList.replaceChildren(...completedOrders.map(createPastOrder));
        pastOrdersSection.hidden = false;
    } else {
        pastOrdersSection.hidden = true;
    }

    const requestedOrder = new URLSearchParams(window.location.search).get("order");
    if (requestedOrder) {
        const orderCard = [...document.querySelectorAll("[data-order-number]")]
            .find((card) => card.dataset.orderNumber === requestedOrder);
        orderCard?.scrollIntoView({ behavior: "smooth", block: "center" });
    }
    ordersNote.textContent = "Orders loaded from your Cravora account.";
}

async function loadOrders() {
    if (!window.CravoraAPI.getToken()) {
        ordersNote.textContent = "Sign in to see your account’s order history. The orders above are sample previews.";
        return;
    }

    try {
        const [orders, user] = await Promise.all([
            window.CravoraAPI.get("/orders/"),
            window.CravoraAPI.get("/auth/me/")
        ]);
        ordersIntro.textContent = `Welcome back, ${user.full_name}. Here are your orders.`;
        renderOrders(orders);
    } catch (error) {
        ordersNote.textContent = `${error.message} Sample orders are shown for preview.`;
    }
}

loadOrders();
