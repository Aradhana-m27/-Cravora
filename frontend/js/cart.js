const cartItemsList = document.querySelector("#cart-items-list");
const cartCount = document.querySelector("#cart-count");
const cartNote = document.querySelector("#cart-preview-note");
const checkoutLink = document.querySelector("#cart-checkout-button");

function makeElement(tagName, className, text) {
    const element = document.createElement(tagName);
    if (className) element.className = className;
    if (text !== undefined) element.textContent = text;
    return element;
}

function formatRupees(amount) {
    return `₹${Number(amount).toFixed(0)}`;
}

function setCheckoutEnabled(isEnabled) {
    checkoutLink.setAttribute("aria-disabled", String(!isEnabled));
    checkoutLink.href = isEnabled ? "checkout.html" : "#";
    checkoutLink.textContent = isEnabled ? "Proceed to checkout" : "Checkout unavailable";
}

function createCartItem(item) {
    const article = makeElement("article", "cart-item");
    const image = makeElement("img");
    image.src = window.CravoraAPI.imagePath(item.image_path);
    image.alt = item.name;

    const info = makeElement("div", "cart-item-info");
    info.append(
        makeElement("span", "menu-item-category", item.category || "MENU ITEM"),
        makeElement("h3", "", item.name),
        makeElement("p", "", item.description || "Made with care by the restaurant.")
    );

    const removeButton = makeElement("button", "cart-remove", "Remove");
    removeButton.type = "button";
    removeButton.addEventListener("click", async () => {
        try {
            await window.CravoraAPI.delete(`/cart/items/${item.id}/`);
            await loadCart();
        } catch (error) {
            cartNote.textContent = error.message;
        }
    });
    info.appendChild(removeButton);

    const actions = makeElement("div", "cart-item-actions");
    actions.appendChild(makeElement("strong", "", formatRupees(item.unit_price)));
    const quantity = makeElement("div", "quantity-control");
    quantity.setAttribute("aria-label", `Quantity ${item.quantity}`);

    const decreaseButton = makeElement("button", "", "−");
    decreaseButton.type = "button";
    decreaseButton.setAttribute("aria-label", `Decrease ${item.name} quantity`);
    decreaseButton.addEventListener("click", async () => {
        try {
            if (item.quantity <= 1) {
                await window.CravoraAPI.delete(`/cart/items/${item.id}/`);
            } else {
                await window.CravoraAPI.patch(`/cart/items/${item.id}/`, { quantity: item.quantity - 1 });
            }
            await loadCart();
        } catch (error) {
            cartNote.textContent = error.message;
        }
    });

    const increaseButton = makeElement("button", "", "+");
    increaseButton.type = "button";
    increaseButton.setAttribute("aria-label", `Increase ${item.name} quantity`);
    increaseButton.addEventListener("click", async () => {
        try {
            await window.CravoraAPI.patch(`/cart/items/${item.id}/`, { quantity: item.quantity + 1 });
            await loadCart();
        } catch (error) {
            cartNote.textContent = error.message;
        }
    });

    quantity.append(decreaseButton, makeElement("span", "", String(item.quantity)), increaseButton);
    actions.appendChild(quantity);
    article.append(image, info, actions);
    return article;
}

function renderCart(cart) {
    const items = cart.items || [];
    const totalQuantity = items.reduce((sum, item) => sum + item.quantity, 0);
    cartCount.textContent = `${totalQuantity} ${totalQuantity === 1 ? "item" : "items"}`;
    document.querySelector("#cart-subtotal").textContent = formatRupees(cart.subtotal);
    document.querySelector("#cart-delivery-label").textContent = "Delivery fee";
    document.querySelector("#cart-delivery-fee").textContent = formatRupees(cart.delivery_fee);
    document.querySelector("#cart-discount").textContent = "₹0";
    document.querySelector("#cart-total").textContent = formatRupees(cart.total);

    if (cart.restaurant) {
        document.querySelector("#cart-restaurant-name").textContent = cart.restaurant.name;
    }

    if (items.length) {
        cartItemsList.replaceChildren(...items.map(createCartItem));
        setCheckoutEnabled(true);
        cartNote.textContent = "This basket is loaded from your Cravora account.";
    } else {
        const emptyState = makeElement("div", "cart-empty-state");
        emptyState.append(
            makeElement("span", "cart-empty-icon", "♡"),
            makeElement("h3", "", "Your basket is empty"),
            makeElement("p", "", "Explore restaurants and add something you love."),
            makeElement("a", "btn btn-primary", "Browse restaurants")
        );
        emptyState.querySelector("a").href = "restaurants.html";
        cartItemsList.replaceChildren(emptyState);
        setCheckoutEnabled(false);
        cartNote.textContent = "This basket is loaded from your Cravora account.";
    }
}

async function loadCart() {
    if (!window.CravoraAPI.getToken()) {
        cartNote.textContent = "Sign in to load your account cart. The sample basket is shown below for preview.";
        setCheckoutEnabled(false);
        return;
    }

    try {
        const cart = await window.CravoraAPI.get("/cart/");
        renderCart(cart);
    } catch (error) {
        cartNote.textContent = `${error.message} The sample basket is shown below for preview.`;
        setCheckoutEnabled(false);
    }
}

checkoutLink.addEventListener("click", (event) => {
    if (checkoutLink.getAttribute("aria-disabled") === "true") event.preventDefault();
});

loadCart();
