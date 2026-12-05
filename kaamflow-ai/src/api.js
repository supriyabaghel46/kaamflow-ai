const API_BASE = import.meta.env.VITE_API_URL || "";
const TOKEN_KEY = "kaamflow_token";

let authToken = "";
try {
  authToken = localStorage.getItem(TOKEN_KEY) || "";
} catch {
  // localStorage can be unavailable in private/embedded contexts.
}

export function getToken() {
  return authToken;
}

export function setToken(token) {
  authToken = token || "";
  try {
    if (authToken) localStorage.setItem(TOKEN_KEY, authToken);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    // Ignore storage failures; the in-memory token still works for this session.
  }
}

async function request(path, options = {}) {
  const headers = { "Content-Type": "application/json", ...(options.headers || {}) };
  if (authToken) headers.Authorization = `Bearer ${authToken}`;

  let response;
  try {
    response = await fetch(`${API_BASE}${path}`, { ...options, headers });
  } catch {
    throw new Error(
      "Network error: could not reach the API. Make sure the backend is running."
    );
  }

  if (!response.ok) {
    let message = `Request failed (${response.status})`;
    try {
      const data = await response.json();
      if (data.detail) {
        message = typeof data.detail === "string" ? data.detail : JSON.stringify(data.detail);
      }
    } catch {
      // Response had no JSON body.
    }
    const error = new Error(message);
    error.status = response.status;
    throw error;
  }

  if (response.status === 204) return null;
  return response.json();
}

export const api = {
  login: async (username, password) => {
    const data = await request("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ username, password }),
    });
    setToken(data.access_token);
    return data;
  },
  logout: () => setToken(""),
  me: () => request("/api/auth/me"),
  parseJob: (text) =>
    request("/api/parse-job", { method: "POST", body: JSON.stringify({ text }) }),
  listJobs: () => request("/api/jobs"),
  getStats: () => request("/api/stats"),
  createJob: (job) => request("/api/jobs", { method: "POST", body: JSON.stringify(job) }),
  updateJob: (id, job) => request(`/api/jobs/${id}`, { method: "PUT", body: JSON.stringify(job) }),
  updateStatus: (id, status) =>
    request(`/api/jobs/${id}/status`, { method: "PATCH", body: JSON.stringify({ status }) }),
  addPayment: (id, amount) =>
    request(`/api/jobs/${id}/payments`, { method: "POST", body: JSON.stringify({ amount }) }),
  deleteJob: (id) => request(`/api/jobs/${id}`, { method: "DELETE" }),
  resetDemo: () => request("/api/reset-demo", { method: "POST" }),
};
