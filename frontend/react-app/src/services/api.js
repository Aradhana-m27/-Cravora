const API_ROOT = import.meta.env.VITE_CRAVORA_API_ROOT || "http://127.0.0.1:8000/api";
export const AUTH_TOKEN_KEY = "cravoraAuthToken";

export async function apiRequest(path, options = {}) {
  const headers = { Accept: "application/json", ...(options.headers || {}) };
  const token = localStorage.getItem(AUTH_TOKEN_KEY);
  if (token) headers.Authorization = `Token ${token}`;

  const requestOptions = { method: options.method || "GET", headers };
  if (options.body !== undefined) {
    headers["Content-Type"] = "application/json";
    requestOptions.body = JSON.stringify(options.body);
  }

  let response;
  try {
    response = await fetch(`${API_ROOT}${path}`, requestOptions);
  } catch {
    throw new Error("Could not reach the Cravora API. Make sure the Django server is running.");
  }

  if (response.status === 204) return null;
  const responseData = await response.json().catch(() => ({}));
  if (!response.ok) {
    const details = responseData.detail || Object.values(responseData).flat().join(" ");
    const error = new Error(details || `The Cravora API returned ${response.status}.`);
    error.code = responseData.code;
    error.status = response.status;
    throw error;
  }
  return responseData;
}

export const api = {
  get: (path) => apiRequest(path),
  post: (path, body) => apiRequest(path, { method: "POST", body }),
  patch: (path, body) => apiRequest(path, { method: "PATCH", body }),
  delete: (path) => apiRequest(path, { method: "DELETE" }),
  getToken: () => localStorage.getItem(AUTH_TOKEN_KEY),
  saveToken: (token) => localStorage.setItem(AUTH_TOKEN_KEY, token),
  clearToken: () => localStorage.removeItem(AUTH_TOKEN_KEY)
};
