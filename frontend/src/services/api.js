// frontend\src\services\api.js
import axios from "axios";
import { tokenStore } from "../utils";
export const UNAUTHORIZED_EVENT = "pm:unauthorized";
const api = axios.create({
    baseURL: import.meta.env.VITE_API_URL ?? "http://localhost:8000/api",
    timeout: 15000,
    headers: { "Content-Type": "application/json" },
});
api.interceptors.request.use((config) => {
    const token = tokenStore.get();
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
});
api.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response?.status === 401 && tokenStore.get()) {
            tokenStore.clear();
            window.dispatchEvent(new Event(UNAUTHORIZED_EVENT));
        }
        return Promise.reject(error);
    }
);
const describe = (payload) =>
    payload && typeof payload === "object" ? `keys: ${Object.keys(payload).join(", ") || "none"}` : typeof payload;
export const authApi = {
    async register({ name, email, password }) {
        const { data } = await api.post("/auth/register", { name, email, password });
        return data;
    },
    async login({ email, password }) {
        const { data } = await api.post("/auth/login", { email, password });
        const payload = data?.data && typeof data.data === "object" ? data.data : data;
        const token = payload?.access_token ?? payload?.accessToken ?? payload?.token ?? payload?.access ?? payload?.jwt;
        if (!token) throw new Error(`The server did not return an access token (${describe(payload)}).`);
        return { token, user: payload?.user ?? null };
    },
    async me() {
        const { data } = await api.get("/auth/me");
        return data;
    },
};