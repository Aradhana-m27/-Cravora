
import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext.jsx";
import { api } from "../services/api.js";

const ORDER_STATUSES = [
  ["placed", "Placed"],
  ["confirmed", "Confirmed"],
  ["preparing", "Preparing"],
  ["ready", "Ready"],
  ["out_for_delivery", "Out for delivery"],
  ["delivered", "Delivered"],
  ["cancelled", "Cancelled"],
];

const MANAGEMENT_CONFIG = [
  ["Restaurants", "restaurants", "/manage/restaurants/?ordering=name", "is_available", "Open", "Paused"],
  ["Menu items", "menu-items", "/manage/menu-items/?ordering=name", "is_available", "Available", "Unavailable"],
  ["Categories", "categories", "/manage/categories/?ordering=name", "is_active", "Active", "Paused"],
  ["Promotions", "coupons", "/manage/coupons/?ordering=-created_at", "is_active", "Active", "Paused"],
  ["Customers", "customers", "/manage/customers/?ordering=-date_joined", "is_active", "Active", "Paused"],
  ["Payments", "payments", "/manage/payments/?ordering=-created_at", null, "", ""],
];

const FORM_ENDPOINTS = {
  Restaurants: "restaurants",
  "Menu items": "menu-items",
  Categories: "categories",
  Promotions: "coupons",
};

const FORM_FIELDS = {
  Restaurants: [
    ["name", "Name", "text", true],
    ["cuisine_type", "Cuisine", "text", true],
    ["description", "Description", "textarea"],
    ["street_address", "Street address", "text"],
    ["city", "City", "text"],
    ["postal_code", "Postal code", "text"],
    ["image_path", "Image path", "text"],
    ["manager", "Manager user ID", "number"],
    ["rating", "Rating", "number"],
    ["delivery_fee", "Delivery fee (₹)", "number"],
    ["minimum_delivery_minutes", "Minimum delivery minutes", "number"],
    ["maximum_delivery_minutes", "Maximum delivery minutes", "number"],
    ["is_available", "Open for orders", "checkbox"],
  ],
  "Menu items": [
    ["restaurant", "Restaurant ID", "number", true],
    ["category", "Category ID", "number"],
    ["name", "Item name", "text", true],
    ["description", "Description", "textarea"],
    ["price", "Price (₹)", "number", true],
    ["preparation_minutes", "Prep time (minutes)", "number", true],
    ["image_path", "Image path", "text"],
    ["is_vegetarian", "Vegetarian", "checkbox"],
    ["is_available", "Available", "checkbox"],
  ],
  Categories: [
    ["name", "Category name", "text", true],
    ["description", "Description", "textarea"],
    ["image_path", "Image path", "text"],
    ["is_active", "Active", "checkbox"],
  ],
  Promotions: [
    ["code", "Coupon code", "text", true],
    ["discount_type", "Discount type", "select", true],
    ["discount_value", "Discount value", "number", true],
    ["minimum_order_amount", "Minimum order amount", "number"],
    ["maximum_discount", "Maximum discount", "number"],
    ["starts_at", "Starts at", "datetime-local", true],
    ["expires_at", "Expires at", "datetime-local", true],
    ["usage_limit", "Usage limit", "number"],
    ["is_active", "Active", "checkbox"],
  ],
};

function toList(response) {
  return Array.isArray(response) ? response : response?.results || [];
}

function formatCurrency(value) {
  return `₹${Number(value || 0).toFixed(0)}`;
}

function toDateTimeLocal(value) {
  if (!value) return "";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";

  date.setMinutes(date.getMinutes() - date.getTimezoneOffset());
  return date.toISOString().slice(0, 16);
}

function createSlug(value) {
  return String(value || "")
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function ManagementPanel({
  title,
  data,
  onRefresh,
  onToggle,
  onEdit,
  onCreate,
}) {
  const nameField =
    title === "Promotions"
      ? "code"
      : title === "Customers"
        ? "username"
        : "name";

  const eyebrow = {
    Restaurants: "RESTAURANT MANAGEMENT",
    Categories: "MENU ORGANIZATION",
    Promotions: "OFFERS & DISCOUNTS",
    Customers: "CUSTOMER ACCOUNTS",
  }[title] || "MANAGEMENT";

  function getDescription(item) {
    if (title === "Restaurants") {
      return `${item.cuisine_type} · ${item.city} · ${
        item.is_available ? "Open" : "Paused"
      }`;
    }

    if (title === "Categories") {
      return item.is_active ? "Active" : "Paused";
    }

    if (title === "Promotions") {
      return `${item.is_active ? "Active" : "Paused"} · used ${
        item.used_count
      }${item.usage_limit ? ` of ${item.usage_limit}` : ""}`;
    }

    if (title === "Customers") {
      return `${item.email || "No email"} · ${item.role} · ${
        item.order_count
      } orders · ${item.is_active ? "Active" : "Paused"}`;
    }

    return "";
  }

  function getName(item) {
    if (
      title === "Customers" &&
      (item.first_name || item.last_name)
    ) {
      return `${item.first_name || ""} ${item.last_name || ""}`.trim();
    }

    if (title === "Promotions") {
      return `${item.code} · ${
        item.discount_type === "percentage"
          ? `${Number(item.discount_value)}%`
          : formatCurrency(item.discount_value)
      }`;
    }

    return item[nameField] || item.name || "";
  }

  return (
    <section
      className="admin-panel"
      id={title.toLowerCase().replaceAll(" ", "-")}
    >
      <div className="admin-panel-heading">
        <div>
          <span className="eyebrow">{eyebrow}</span>
          <h2>{title}</h2>
        </div>

        <div className="admin-panel-actions">
          {onCreate && (
            <button
              className="admin-refresh-button"
              type="button"
              onClick={() => onCreate(title)}
            >
              {title === "Restaurants"
                ? "Add restaurant"
                : title === "Categories"
                  ? "Add category"
                  : "Create promotion"}
            </button>
          )}

          <button
            className="admin-refresh-button"
            type="button"
            onClick={onRefresh}
          >
            Refresh
          </button>
        </div>
      </div>

      <div className="admin-menu-inventory">
        {data.map((item) => {
          const canToggleCustomer =
            title !== "Customers" ||
            item.role?.toLowerCase() === "customer";

          return (
            <article className="admin-menu-row" key={item.id}>
              <div className="admin-menu-row-details">
                <strong>{getName(item)}</strong>
                <small>{getDescription(item)}</small>
              </div>

              {(onEdit || onToggle) && (
                <div className="admin-menu-row-actions">
                  {onEdit && (
                    <button
                      type="button"
                      onClick={() => onEdit(title, item)}
                    >
                      Edit
                    </button>
                  )}

                  {onToggle &&
                    canToggleCustomer &&
                    (item.is_active !== undefined ||
                      item.is_available !== undefined) && (
                      <button
                        type="button"
                        onClick={() => onToggle(item)}
                      >
                        {item.is_active ?? item.is_available
                          ? "Pause"
                          : "Activate"}
                      </button>
                    )}
                </div>
              )}
            </article>
          );
        })}
      </div>

      <p className="admin-menu-note">
        {data.length}{" "}
        {title === "Customers"
          ? `account${data.length === 1 ? "" : "s"}`
          : title === "Promotions"
            ? `promotion${data.length === 1 ? "" : "s"}`
            : title === "Categories"
              ? `categor${data.length === 1 ? "y" : "ies"}`
              : `restaurant${data.length === 1 ? "" : "s"}`}
      </p>
    </section>
  );
}

function OrderRow({ order, statusClass, onSaved, onError }) {
  const [status, setStatus] = useState(order.status);
  const [saving, setSaving] = useState(false);

  async function saveStatus() {
    setSaving(true);

    try {
      await api.patch(
        `/manage/orders/${encodeURIComponent(order.order_number)}/`,
        { status }
      );

      await onSaved();
    } catch (error) {
      onError(error.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <tr>
      <td>#{order.order_number}</td>
      <td>{order.customer_name || "Cravora customer"}</td>
      <td>{order.restaurant_name}</td>
      <td>{formatCurrency(order.total_amount)}</td>
      <td>
        <span className={`badge ${statusClass(order.status)}`}>
          {order.status_label}
        </span>
      </td>
      <td className="admin-order-update">
        <select
          aria-label={`New status for order ${order.order_number}`}
          value={status}
          onChange={(event) => setStatus(event.target.value)}
        >
          {ORDER_STATUSES.map(([value, label]) => (
            <option value={value} key={value}>
              {label}
            </option>
          ))}
        </select>

        <button
          className="admin-save-order"
          type="button"
          disabled={saving}
          onClick={saveStatus}
        >
          {saving ? "Saving…" : "Save"}
        </button>
      </td>
    </tr>
  );
}

function PaymentsPanel({ data, onRefresh }) {
  return (
    <section className="admin-panel" id="payments">
      <div className="admin-panel-heading">
        <div>
          <span className="eyebrow">SIMULATED PAYMENT RECORDS</span>
          <h2>Payments</h2>
        </div>

        <button
          className="admin-refresh-button"
          type="button"
          onClick={onRefresh}
        >
          Refresh
        </button>
      </div>

      <p className="admin-menu-note">
        {data.length} simulated payment record
        {data.length === 1 ? "" : "s"}
      </p>

      <div className="admin-table-wrap">
        <table className="admin-orders-table">
          <thead>
            <tr>
              <th>Order</th>
              <th>Customer</th>
              <th>Method</th>
              <th>Amount</th>
              <th>Status</th>
            </tr>
          </thead>

          <tbody>
            {data.map((payment) => (
              <tr key={payment.id}>
                <td>#{payment.order_number}</td>
                <td>{payment.customer_name}</td>
                <td>{payment.method_label}</td>
                <td>{formatCurrency(payment.amount)}</td>
                <td>{payment.status_label}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export default function AdminDashboardPage() {
  const { token, signOut } = useAuth();

  const [dashboard, setDashboard] = useState(null);
  const [admin, setAdmin] = useState(null);
  const [collections, setCollections] = useState({});
  const [dialog, setDialog] = useState(null);
  const [formMessage, setFormMessage] = useState("");
  const [statusMessage, setStatusMessage] = useState(
    "Loading administrator access…"
  );
  const [errorMessage, setErrorMessage] = useState("");


async function loadCollection(key, endpoint) {
  try {
    let allResults = [];
    let page = 1;

    while (true) {
      const separator = endpoint.includes("?") ? "&" : "?";
      const response = await api.get(
        `${endpoint}${separator}page=${page}`
      );

      if (Array.isArray(response)) {
        allResults = response;
        break;
      }

      const pageResults = response?.results || [];
      allResults.push(...pageResults);

      if (!response?.next || pageResults.length === 0) {
        break;
      }

      page += 1;
    }

    setCollections((previous) => ({
      ...previous,
      [key]: allResults,
    }));
  } catch (error) {
    setErrorMessage(error.message);
  }
}


  async function loadDashboard() {
    try {
      const currentAdmin = await api.get("/auth/me/");

      if (currentAdmin.role !== "admin") {
        setAdmin(currentAdmin);
        setStatusMessage(
          "You do not have permission to access the Cravora administration dashboard."
        );
        return;
      }

      const dashboardData = await api.get("/admin/dashboard/");

      setAdmin(currentAdmin);
      setDashboard(dashboardData);
      setStatusMessage("Live database data");

      await Promise.all(
        MANAGEMENT_CONFIG.map(([, key, endpoint]) =>
          loadCollection(key, endpoint)
        )
      );
    } catch (error) {
      if (error.status === 401) {
        api.clearToken();
        window.location.replace("login.html");
        return;
      }

      setErrorMessage(error.message);
      setStatusMessage("Unable to verify administrator access.");
    }
  }

  useEffect(() => {
    if (!token) {
      window.location.replace("login.html");
      return;
    }

    loadDashboard();
  }, [token]);

  async function toggleAvailability(key, item, field, endpoint) {
    try {
      await api.patch(`${endpoint}${item.id}/`, {
        [field]: !item[field],
      });

      const config = MANAGEMENT_CONFIG.find(
        (entry) => entry[1] === key
      );

      if (config) {
        await loadCollection(key, config[2]);
      }
    } catch (error) {
      setErrorMessage(error.message);
    }
  }

  function openForm(title, row = null) {
    setDialog({ title, row });
    setFormMessage("");
  }

  async function saveForm(event) {
    event.preventDefault();

    if (!dialog) return;

    const { title, row } = dialog;
    const endpoint = FORM_ENDPOINTS[title];
    const fields = FORM_FIELDS[title];
    const formData = new FormData(event.currentTarget);
    const payload = {};

    for (const [name, label, type] of fields) {
      if (type === "checkbox") {
        payload[name] = formData.has(name);
      } else if (name === "name" || name === "code") {
        payload[name] = String(formData.get(name) || "").trim();
      } else if (type === "select") {
        payload[name] = formData.get(name);
      } else if (type === "number") {
        payload[name] =
          formData.get(name) === ""
            ? null
            : Number(formData.get(name));
      } else if (type === "datetime-local") {
        const value = formData.get(name);

        payload[name] = value
          ? new Date(value).toISOString()
          : null;
      } else {
        payload[name] = String(formData.get(name) || "").trim();
      }
    }

    if (payload.image_path) {
      const imagePath = payload.image_path;

      if (
        !/^(https?:|data:|\/)/i.test(imagePath) &&
        !imagePath.includes("/")
      ) {
        payload.image_path = `assets/images/${imagePath}`;
      }
    }

    if (
      title === "Restaurants" ||
      title === "Categories" ||
      title === "Menu items"
    ) {
      payload.slug = createSlug(payload.name);
    }

    if (title === "Promotions") {
      payload.code = payload.code.toUpperCase();
    }

    try {
      const url = `/manage/${endpoint}/${row ? `${row.id}/` : ""}`;

      if (row) {
        await api.patch(url, payload);
      } else {
        await api.post(`/manage/${endpoint}/`, payload);
      }

      setDialog(null);

      const config = MANAGEMENT_CONFIG.find(
        (entry) => entry[1] === endpoint
      );

      if (config) {
        await loadCollection(endpoint, config[2]);
      }

      if (title === "Restaurants") {
        await loadDashboard();
      }
    } catch (error) {
      setFormMessage(error.message);
    }
  }

  function getStatusClass(status) {
    if (["delivered", "confirmed", "ready"].includes(status)) {
      return "badge-delivered";
    }

    if (status === "cancelled") {
      return "badge-error";
    }

    return "badge-preparing";
  }

  if (admin && admin.role !== "admin") {
    return (
      <main className="admin-access-message">
        <h1>Access Denied</h1>
        <p>{statusMessage}</p>
        <a href="index.html">Return to Cravora</a>
      </main>
    );
  }

  const recentOrders = dashboard?.recent_orders || [];
  const restaurants = collections.restaurants || [];
  const menuItems = collections["menu-items"] || [];
  const categories = collections.categories || [];
  const promotions = collections.coupons || [];
  const customers = collections.customers || [];
  const payments = collections.payments || [];

  const greeting =
    new Date().getHours() < 12
      ? "Good morning"
      : new Date().getHours() < 17
        ? "Good afternoon"
        : "Good evening";

  const dateLabel = new Date().toLocaleDateString("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  return (
    <div className="admin-page">
      <header className="admin-topbar">
        <a href="index.html" className="logo">
          Cravora<span>.</span>
        </a>

        <span className="admin-preview-label">ADMIN</span>

        <a href="index.html" className="admin-site-link">
          ← View customer site
        </a>
      </header>

      <div className="admin-shell">
        <aside className="admin-sidebar">
          <div className="admin-profile">
            <span className="admin-avatar">C</span>

            <span>
              <strong>{admin?.username || "Cravora Admin"}</strong>
              <small>System overview</small>
            </span>
          </div>

          <nav className="admin-nav" aria-label="Admin navigation">
            {[
              ["overview", "⌂", "Overview"],
              ["orders", "▣", "Orders"],
              ["restaurants", "⌖", "Restaurants"],
              ["menu-management", "☷", "Menu items"],
              ["customers", "♙", "Customers"],
              ["categories", "▤", "Categories"],
              ["promotions", "✦", "Promotions"],
              ["payments", "₹", "Payments"],
            ].map(([id, icon, label], index) => (
              <a
                className={index === 0 ? "active" : ""}
                href={`#${id}`}
                key={id}
              >
                <span>{icon}</span>
                {label}
              </a>
            ))}
          </nav>

          <div className="admin-sidebar-footer">
            <p>
              Manage orders, restaurants, and menu availability.
            </p>

            <a
              href="login.html"
              onClick={(event) => {
                event.preventDefault();

                signOut().finally(() => {
                  window.location.href = "login.html";
                });
              }}
            >
              Sign out
            </a>
          </div>
        </aside>

        <main className="admin-main" id="overview">
          <div className="admin-page-heading">
            <div>
              <span className="eyebrow">{dateLabel}</span>
              <h1>{greeting}, Admin.</h1>
              <p>
                Track orders and manage the restaurants on Cravora.
              </p>
            </div>

            <span
              className={`admin-preview-pill ${
                dashboard ? "is-live" : ""
              }`}
            >
              {statusMessage}
            </span>
          </div>

          {errorMessage && (
            <p className="admin-menu-note" role="alert">
              {errorMessage}
            </p>
          )}

          <section
            className="admin-stats-grid"
            aria-label="Business statistics"
          >
            {[
              [
                "▣",
                "Orders today",
                dashboard?.orders_today,
                "cherry-icon",
              ],
              [
                "₹",
                "Sales today",
                formatCurrency(dashboard?.sales_today),
                "gold-icon",
              ],
              [
                "⌖",
                "Restaurants",
                dashboard?.restaurants,
                "green-icon",
              ],
              [
                "♙",
                "Customers",
                dashboard?.customers,
                "rose-icon",
              ],
            ].map(([icon, label, value, colorClass]) => (
              <article className="admin-stat-card" key={label}>
                <span className={`admin-stat-icon ${colorClass}`}>
                  {icon}
                </span>

                <span className="admin-stat-label">{label}</span>

                <strong>{value ?? "—"}</strong>

                <small>Live database value</small>
              </article>
            ))}
          </section>

          <section className="admin-panel" id="orders">
            <div className="admin-panel-heading">
              <div>
                <span className="eyebrow">WHAT’S HAPPENING</span>
                <h2>Recent orders</h2>
              </div>

              <span className="admin-panel-note">
                {recentOrders.length} recent orders
              </span>
            </div>

            <div className="admin-table-wrap">
              <table className="admin-orders-table">
                <thead>
                  <tr>
                    <th>Order</th>
                    <th>Customer</th>
                    <th>Restaurant</th>
                    <th>Amount</th>
                    <th>Status</th>
                    <th>Update</th>
                  </tr>
                </thead>

                <tbody>
                  {recentOrders.map((order) => (
                    <OrderRow
                      key={order.order_number}
                      order={order}
                      statusClass={getStatusClass}
                      onSaved={loadDashboard}
                      onError={setErrorMessage}
                    />
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <div className="admin-lower-grid">
            <ManagementPanel
              title="Restaurants"
              data={restaurants}
              onRefresh={() =>
                loadCollection(
                  "restaurants",
                  "/manage/restaurants/?ordering=name"
                )
              }
              onToggle={(item) =>
                toggleAvailability(
                  "restaurants",
                  item,
                  "is_available",
                  "/manage/restaurants/"
                )
              }
              onEdit={openForm}
              onCreate={openForm}
            />

            <section
              className="admin-panel admin-quick-panel"
              id="menu-management"
            >
              <div className="admin-panel-heading">
                <div>
                  <span className="eyebrow">MANAGE YOUR MENU</span>
                  <h2>Quick actions</h2>
                </div>
              </div>

              <button
                type="button"
                className="admin-action-button"
                onClick={() => openForm("Menu items")}
              >
                Add a menu item
                <span aria-hidden="true">＋</span>
              </button>

              <button
                type="button"
                className="admin-action-button"
                onClick={() =>
                  document
                    .querySelector("#orders")
                    ?.scrollIntoView({ behavior: "smooth" })
                }
              >
                Review new orders
                <span aria-hidden="true">→</span>
              </button>

              <button
                type="button"
                className="admin-action-button"
                onClick={() => openForm("Promotions")}
              >
                Create a promotion
                <span aria-hidden="true">✦</span>
              </button>

              <p id="admin-action-note">
                Manage menu items, orders, restaurants, categories,
                customers, promotions, and payments.
              </p>

              <div className="admin-menu-inventory-heading">
                <h3>Menu items</h3>

                <button
                  type="button"
                  id="refresh-menu-items"
                  onClick={() =>
                    loadCollection(
                      "menu-items",
                      "/manage/menu-items/?ordering=name"
                    )
                  }
                >
                  Refresh
                </button>
              </div>

              <p className="admin-menu-note">
                {menuItems.length} menu items
              </p>

              <div className="admin-menu-inventory">
                {menuItems.map((item) => (
                  <article className="admin-menu-row" key={item.id}>
                    <div className="admin-menu-row-details">
                      <strong>{item.name}</strong>
                      <small>
                        ₹{Number(item.price).toFixed(0)} ·{" "}
                        {item.is_available ? "Available" : "Unavailable"}
                      </small>
                    </div>

                    <div className="admin-menu-row-actions">
                      <button
                        type="button"
                        onClick={() => openForm("Menu items", item)}
                      >
                        Edit
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          toggleAvailability(
                            "menu-items",
                            item,
                            "is_available",
                            "/manage/menu-items/"
                          )
                        }
                      >
                        {item.is_available
                          ? "Pause"
                          : "Make available"}
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          </div>

          <div className="admin-lower-grid admin-management-grid">
            <ManagementPanel
              title="Categories"
              data={categories}
              onRefresh={() =>
                loadCollection(
                  "categories",
                  "/manage/categories/?ordering=name"
                )
              }
              onToggle={(item) =>
                toggleAvailability(
                  "categories",
                  item,
                  "is_active",
                  "/manage/categories/"
                )
              }
              onEdit={openForm}
              onCreate={openForm}
            />

            <ManagementPanel
              title="Promotions"
              data={promotions}
              onRefresh={() =>
                loadCollection(
                  "coupons",
                  "/manage/coupons/?ordering=-created_at"
                )
              }
              onToggle={(item) =>
                toggleAvailability(
                  "coupons",
                  item,
                  "is_active",
                  "/manage/coupons/"
                )
              }
              onEdit={openForm}
              onCreate={openForm}
            />

            <ManagementPanel
              title="Customers"
              data={customers}
              onRefresh={() =>
                loadCollection(
                  "customers",
                  "/manage/customers/?ordering=-date_joined"
                )
              }
              onToggle={(item) =>
                toggleAvailability(
                  "customers",
                  item,
                  "is_active",
                  "/manage/customers/"
                )
              }
            />

            <PaymentsPanel
              data={payments}
              onRefresh={() =>
                loadCollection(
                  "payments",
                  "/manage/payments/?ordering=-created_at"
                )
              }
            />
          </div>

          {dialog && (
            <div className="admin-dialog-overlay">
              <dialog className="admin-dialog" open>
                <form className="admin-form" onSubmit={saveForm}>
                  <div className="admin-dialog-heading">
                    <div>
                      <span className="eyebrow">MANAGEMENT</span>

                      <h2>
                        {dialog.row
                          ? `Edit ${
                              dialog.title === "Menu items"
                                ? "menu item"
                                : dialog.title.slice(0, -1).toLowerCase()
                            }`
                          : `Add ${
                              dialog.title === "Promotions"
                                ? "promotion"
                                : dialog.title.slice(0, -1).toLowerCase()
                            }`}
                      </h2>
                    </div>

                    <button
                      className="admin-dialog-close"
                      type="button"
                      onClick={() => setDialog(null)}
                      aria-label="Close"
                    >
                      ×
                    </button>
                  </div>

                  {FORM_FIELDS[dialog.title].map(
                    ([name, label, type, required]) => {
                      const value = dialog.row?.[name];

                      let options = null;

                      if (name === "restaurant") {
                        options = restaurants;
                      } else if (name === "category") {
                        options = categories;
                      } else if (name === "manager") {
                        options = customers.filter(
                          (customer) =>
                            customer.role?.toLowerCase() ===
                              "restaurant manager" &&
                            customer.is_active
                        );
                      }

                      return (
                        <label
                          className={
                            type === "checkbox" ? "admin-checkbox" : ""
                          }
                          key={name}
                        >
                          {type === "checkbox" ? (
                            <>
                              <input
                                name={name}
                                type="checkbox"
                                defaultChecked={
                                  value ??
                                  ["is_available", "is_active"].includes(name)
                                }
                              />
                              {label}
                            </>
                          ) : (
                            <>
                              {label}

                              {type === "textarea" ? (
                                <textarea
                                  name={name}
                                  rows="3"
                                  defaultValue={value || ""}
                                />
                              ) : type === "select" ? (
                                <select
                                  name={name}
                                  defaultValue={value || "percentage"}
                                  required={required}
                                >
                                  <option value="percentage">
                                    Percentage
                                  </option>
                                  <option value="fixed">
                                    Fixed amount (₹)
                                  </option>
                                </select>
                              ) : options ? (
                                <select
                                  name={name}
                                  required={required}
                                  defaultValue={value || ""}
                                >
                                  <option value="">
                                    {name === "category"
                                      ? "No category"
                                      : name === "manager"
                                        ? "No manager assigned"
                                        : "Choose one"}
                                  </option>

                                  {options.map((option) => (
                                    <option
                                      value={option.id}
                                      key={option.id}
                                    >
                                      {option.name || option.username}
                                    </option>
                                  ))}
                                </select>
                              ) : (
                                <input
                                  name={name}
                                  type={type}
                                  required={required}
                                  step={
                                    type === "number" ? "0.01" : undefined
                                  }
                                  defaultValue={
                                    type === "datetime-local"
                                      ? toDateTimeLocal(value)
                                      : value ??
                                        (name === "preparation_minutes" ||
                                        name === "minimum_delivery_minutes"
                                          ? 20
                                          : name === "maximum_delivery_minutes"
                                            ? 40
                                            : "")
                                  }
                                />
                              )}
                            </>
                          )}
                        </label>
                      );
                    }
                  )}

                  {formMessage && (
                    <p className="admin-form-message" role="status">
                      {formMessage}
                    </p>
                  )}

                  <div className="admin-dialog-actions">
                    <button
                      type="button"
                      className="admin-cancel-button"
                      onClick={() => setDialog(null)}
                    >
                      Cancel
                    </button>

                    <button
                      type="submit"
                      className="admin-save-button"
                    >
                      {dialog.row ? "Save changes" : "Save"}
                    </button>
                  </div>
                </form>
              </dialog>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
