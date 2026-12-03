// frontend\src\services\api.js
import axios from "axios";
import { API_ORIGIN, API_URL, getErrorMessage, isValidToken, tokenStore } from "../utils";

export class ApiError extends Error {
    constructor(message, { status = 0, code = "UNKNOWN_ERROR" } = {}) {
        super(String(message || "Something went wrong."));
        this.name = "ApiError";
        this.status = status;
        this.code = code;
    }
}

let unauthorizedHandler = null;
export const setUnauthorizedHandler = (fn) => {
    unauthorizedHandler = fn;
};

const NO_REDIRECT_ON_401 = ["/auth/login", "/auth/register", "/auth/logout"];

function toApiError(error) {
    if (error instanceof ApiError) return error;
    if (error?.response) {
        const status = error.response.status;
        const message =
            status >= 500
                ? "The server ran into a problem. Please try again in a moment."
                : getErrorMessage(error, `Request failed (${status}).`);
        return new ApiError(message, { status, code: "HTTP_ERROR" });
    }
    if (error?.code === "ECONNABORTED" || error?.code === "ETIMEDOUT") {
        return new ApiError("The request timed out. Please try again.", { code: "TIMEOUT" });
    }
    if (error?.isAxiosError) {
        return new ApiError("Cannot reach the server. Check your connection and try again.", { code: "NETWORK_ERROR" });
    }
    return new ApiError(error?.message || "Unexpected error.");
}

const http = axios.create({
    baseURL: API_URL,
    timeout: 15000,
    withCredentials: false,
    headers: { "Content-Type": "application/json", Accept: "application/json" },
});

http.interceptors.request.use((config) => {
    let trusted = false;
    try {
        const base = new URL(`${config.baseURL}/`, window.location.origin);
        trusted = new URL(config.url ?? "", base).origin === API_ORIGIN;
    } catch {
        trusted = false;
    }
    if (!trusted) return Promise.reject(new ApiError("Blocked a request to an untrusted address.", { code: "BLOCKED" }));
    const token = tokenStore.get();
    if (token && !config.headers.Authorization) config.headers.Authorization = `Bearer ${token}`;
    return config;
});

http.interceptors.response.use(
    (response) => response,
    (error) => {
        if (axios.isCancel(error)) return Promise.reject(error);
        const apiError = toApiError(error);
        const sent = error?.config?.headers?.Authorization;
        const url = error?.config?.url ?? "";
        const guarded = !NO_REDIRECT_ON_401.some((p) => url.startsWith(p));
        if (apiError.status === 401 && guarded && sent && sent === `Bearer ${tokenStore.get()}`) unauthorizedHandler?.(apiError);
        return Promise.reject(apiError);
    }
);

const unwrap = (response) => {
    const body = response?.data;
    return body && typeof body === "object" && !Array.isArray(body) && "data" in body ? body.data : body;
};

const clean = (params = {}) =>
    Object.fromEntries(Object.entries(params).filter(([, v]) => ![undefined, null, "", false].includes(v)));

const get = (url, params, signal) => http.get(url, { params: clean(params), signal }).then(unwrap);
const post = (url, data, config) => http.post(url, data, config).then(unwrap);

const badResponse = () => new ApiError("The server returned an unexpected response.", { code: "BAD_RESPONSE" });

export const authApi = {
    register: ({ name, email, password }) => post("/auth/register", { name, email, password }),
    async login({ email, password }) {
        const payload = await post("/auth/login", { email, password });
        const token = [payload?.access_token, payload?.accessToken, payload?.token, payload?.access, payload?.jwt].find(
            (t) => typeof t === "string"
        );
        if (!isValidToken(token)) throw badResponse();
        return { token, user: payload?.user && typeof payload.user === "object" ? payload.user : null };
    },
    async me(signal) {
        const payload = await get("/auth/me", undefined, signal);
        const profile = payload?.user && typeof payload.user === "object" ? payload.user : payload;
        if (!profile || typeof profile !== "object") throw badResponse();
        return profile;
    },
    logout: (token) => post("/auth/logout", undefined, token ? { headers: { Authorization: `Bearer ${token}` } } : undefined),
};

export const dashboardApi = {
    stats: (signal) => get("/dashboard/stats", undefined, signal),
};

export const projectsApi = {
    list: (params, signal) => get("/projects", params, signal),
};