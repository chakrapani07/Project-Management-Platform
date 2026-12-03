// src/services/api.js
import axios from "axios";
import { API_ORIGIN, API_URL, getErrorMessage, isSafeId, isValidToken, noop, tokenStore } from "../utils";
export class ApiError extends Error {
    constructor(message, { status = 0, code = "UNKNOWN_ERROR", fieldErrors = {}, reasons = [] } = {}) {
        super(String(message || "Something went wrong."));
        this.name = "ApiError";
        this.status = status;
        this.code = code;
        this.fieldErrors = fieldErrors;
        this.reasons = reasons;
    }
}
let unauthorizedHandler = null;
export const setUnauthorizedHandler = (fn) => {
    unauthorizedHandler = fn;
};
const NO_REDIRECT_ON_401 = ["/auth/login", "/auth/register", "/auth/logout", "/auth/me", "/auth/refresh"];
function readIssues(data) {
    const fieldErrors = {};
    const reasons = [];
    const list = Array.isArray(data?.errors) ? data.errors : Array.isArray(data?.detail) ? data.detail : [];
    for (const item of list) {
        if (typeof item === "string") {
            reasons.push(item);
            continue;
        }
        const message = item?.message ?? item?.msg;
        if (!message) continue;
        const path = Array.isArray(item?.loc) ? item.loc.filter((p) => p !== "body" && p !== "query").join(".") : item?.field;
        const field = path ? String(path).split(".").pop() : "";
        if (field) fieldErrors[field] ??= String(message);
        else reasons.push(String(message));
    }
    return { fieldErrors, reasons };
}
function toApiError(error) {
    if (error instanceof ApiError) return error;
    if (error?.response) {
        const status = error.response.status;
        const { fieldErrors, reasons } = readIssues(error.response.data);
        const hasFields = Object.keys(fieldErrors).length > 0;
        const message =
            status >= 500
                ? "The server ran into a problem. Please try again in a moment."
                : status === 429
                    ? "Too many requests. Please wait a moment and try again."
                    : hasFields
                        ? "Please check the highlighted fields."
                        : getErrorMessage(error, `Request failed (${status}).`);
        return new ApiError(message, {
            status,
            code: "HTTP_ERROR",
            fieldErrors: status >= 500 ? {} : fieldErrors,
            reasons: status >= 500 ? [] : reasons,
        });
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
    responseType: "json",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
});
http.interceptors.request.use((config) => {
    let trusted = false;
    try {
        const base = new URL(`${config.baseURL}/`, window.location.origin);
        const target = new URL(config.url ?? "", base);
        const downgraded = window.location.protocol === "https:" && target.protocol !== "https:";
        trusted = target.origin === API_ORIGIN && !downgraded;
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
        if (apiError.status === 401 && guarded && sent && sent === `Bearer ${tokenStore.get()}`) {
            Promise.resolve(unauthorizedHandler?.(apiError)).catch(noop);
        }
        return Promise.reject(apiError);
    }
);
const unwrap = (response) => {
    const body = response?.data;
    return body && typeof body === "object" && !Array.isArray(body) && "data" in body ? body.data : body;
};
const clean = (params = {}) =>
    Object.fromEntries(Object.entries(params).filter(([, v]) => ![undefined, null, "", false].includes(v)));
const withSort = ({ sort, ...rest } = {}) => {
    if (!sort) return rest;
    const [sort_by, order] = String(sort).split(":");
    return { ...rest, sort_by, order };
};
const seg = (value) => {
    if (!isSafeId(value)) throw new ApiError("Invalid identifier.", { status: 400, code: "INVALID_ID" });
    return encodeURIComponent(value);
};
const get = (url, params, signal) => http.get(url, { params: clean(params), signal }).then(unwrap);
const send = (method) => (url, data, config) => http.request({ method, url, data, ...config }).then(unwrap);
const post = send("post");
const put = send("put");
const patch = send("patch");
const del = send("delete");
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
    async refresh() {
        const payload = await post("/auth/refresh");
        if (!isValidToken(payload?.access_token)) throw badResponse();
        return payload.access_token;
    },
    logout: (token) => post("/auth/logout", undefined, token ? { headers: { Authorization: `Bearer ${token}` } } : undefined),
};
export const dashboardApi = {
    stats: (signal) => get("/dashboard/stats", undefined, signal),
};
export const projectsApi = {
    list: (params, signal) => get("/projects", params, signal),
    get: (id, signal) => get(`/projects/${seg(id)}`, undefined, signal),
    create: (payload) => post("/projects", payload),
    update: (id, payload) => put(`/projects/${seg(id)}`, payload),
    remove: (id) => del(`/projects/${seg(id)}`),
    members: (id, signal) => get(`/projects/${seg(id)}/members`, undefined, signal),
    addMember: (id, payload) => post(`/projects/${seg(id)}/members`, payload),
    removeMember: (id, userId) => del(`/projects/${seg(id)}/members/${seg(userId)}`),
};
export const tasksApi = {
    list: (params, signal) => get("/tasks", withSort(params), signal),
    listForProject: (projectId, params, signal) => get(`/projects/${seg(projectId)}/tasks`, withSort(params), signal),
    get: (id, signal) => get(`/tasks/${seg(id)}`, undefined, signal),
    create: (projectId, payload) => post(`/projects/${seg(projectId)}/tasks`, payload),
    update: (id, payload) => patch(`/tasks/${seg(id)}`, payload),
    remove: (id) => del(`/tasks/${seg(id)}`),
};