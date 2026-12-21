const checkoutForm = document.querySelector("#checkout-form");
const checkoutButton = document.querySelector("#checkout-submit");
const checkoutMessage = document.querySelector("#checkout-message");
let checkoutCartIsReady = false;

function money(amount) {
    return `₹${Number(amount).toFixed(0)}`;
}

function setCheckoutReady(ready) {
    checkoutCartIsReady = ready;
    checkoutButton.disabled = !ready;
    checkoutButton.setAttribute("aria-disabled", String(!ready));
}

function renderCheckoutSummary(cart) {
    const summaryItems = document.querySelector("#checkout-summary-items");
    const rows = (cart.items || []).map((item) => {
        const row = document.createElement("div");
        const name = document.createElement("span");
        name.textContent = `${item.name} × ${item.quantity}`;
        const linePrice = document.createElement("strong");
        linePrice.textContent = money(item.line_total);
        row.append(name, linePrice);
        return row;
    });
    summaryItems.replaceChildren(...rows);
    document.querySelector("#checkout-subtotal").textContent = money(cart.subtotal);
    document.querySelector("#checkout-delivery-fee").textContent = money(cart.delivery_fee);
    document.querySelector("#checkout-tax").textContent = "₹0";
    document.querySelector("#checkout-total").textContent = money(cart.total);
}

async function loadCheckoutCart() {
    if (!window.CravoraAPI.getToken()) {
        checkoutMessage.textContent = "Sign in and add items before you continue to checkout.";
        return;
    }

    try {
        const cart = await window.CravoraAPI.get("/cart/");
        if (!cart.items || cart.items.length === 0) {
            checkoutMessage.textContent = "Your cart is empty. Add something before placing an order.";
            return;
        }
        renderCheckoutSummary(cart);
        setCheckoutReady(true);
    } catch (error) {
        checkoutMessage.textContent = error.message;
    }
}

checkoutForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!checkoutCartIsReady) return;

    const formValues = Object.fromEntries(new FormData(checkoutForm).entries());
    const submitButtonText = checkoutButton.textContent;
    checkoutButton.disabled = true;
    checkoutMessage.textContent = "Placing your sample order…";

    try {
        const order = await window.CravoraAPI.post("/orders/", formValues);
        checkoutMessage.textContent = `Order ${order.order_number} was created. Opening your orders…`;
        window.setTimeout(() => {
            window.location.href = `my-orders.html?order=${encodeURIComponent(order.order_number)}`;
        }, 700);
    } catch (error) {
        checkoutMessage.textContent = error.message;
        checkoutButton.disabled = false;
        checkoutButton.textContent = submitButtonText;
    }
});

loadCheckoutCart();
