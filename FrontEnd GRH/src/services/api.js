import axios from "axios";

const api = axios.create({
  baseURL: "http://localhost:3000/api",
  headers: { "Content-Type": "application/json" },
});

// ── Injecter le token automatiquement ────────────────────────
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("grh_token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// ── Gérer les erreurs 401 globalement ────────────────────────
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem("grh_token");
      localStorage.removeItem("grh_user");
      window.location.href = "/login";
    }
    return Promise.reject(error);
  },
);

export default api;
