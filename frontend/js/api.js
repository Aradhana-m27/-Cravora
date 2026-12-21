const CRAVORA_API_ROOT = "http://127.0.0.1:8000/api";
const CRAVORA_TOKEN_KEY = "cravoraAuthToken";

async function cravoraApiRequest(path, options = {}) {
    const headers = { Accept: "application/json", ...(options.headers || {}) };
    const token = localStorage.getItem(CRAVORA_TOKEN_KEY);
    if (token) headers.Authorization = `Token ${token}`;

    const requestOptions = { method: options.method || "GET", headers };
    if (options.body !== undefined) {
        headers["Content-Type"] = "application/json";
        requestOptions.body = JSON.stringify(options.body);
    }

    let response;
    try {
        response = await fetch(`${CRAVORA_API_ROOT}${path}`, requestOptions);
    } catch (error) {
        throw new Error("Could not reach the Cravora API. Make sure the Django server is running.");
    }

    if (response.status === 204) return null;
    const responseData = await response.json().catch(() => ({}));
    if (!response.ok) {
        const details = responseData.detail || Object.values(responseData).flat().join(" ");
        const apiError = new Error(details || `The Cravora API returned ${response.status}.`);
        apiError.code = responseData.code;
        apiError.status = response.status;
        throw apiError;
    }

    return responseData;
}

window.CravoraAPI = {
    get: (path) => cravoraApiRequest(path),
    post: (path, body) => cravoraApiRequest(path, { method: "POST", body }),
    patch: (path, body) => cravoraApiRequest(path, { method: "PATCH", body }),
    delete: (path) => cravoraApiRequest(path, { method: "DELETE" }),
    imagePath: (path, fallback = "assets/images/hero-cherry-tart.jpg") => {
        const value = String(path || fallback || "").trim();
        if (!value) return "";
        if (/^(https?:|data:|\/)/i.test(value) || value.includes("/")) return value;
        return `assets/images/${value}`;
    },
    getToken: () => localStorage.getItem(CRAVORA_TOKEN_KEY),
    saveToken: (token) => localStorage.setItem(CRAVORA_TOKEN_KEY, token),
    clearToken: () => localStorage.removeItem(CRAVORA_TOKEN_KEY)
};

function updateAccountNavigation() {
    if (!window.CravoraAPI.getToken()) return;

    document.querySelectorAll('.nav-actions a[href="login.html"], .nav-actions a[href="register.html"]').forEach((link) => {
        link.href = "my-orders.html";
        link.textContent = "My account";
    });

    const navigation = document.querySelector(".nav-actions");
    if (!navigation || navigation.querySelector(".sign-out-button")) return;

    const signOutButton = document.createElement("button");
    signOutButton.type = "button";
    signOutButton.className = "btn btn-outline sign-out-button";
    signOutButton.textContent = "Sign out";
    signOutButton.addEventListener("click", async () => {
        signOutButton.disabled = true;
        try {
            await window.CravoraAPI.post("/auth/logout/", {});
        } catch (error) {
            // Clear the local token even when the server is unreachable.
        }
        window.CravoraAPI.clearToken();
        window.location.href = "index.html";
    });
    navigation.appendChild(signOutButton);
}

updateAccountNavigation();
