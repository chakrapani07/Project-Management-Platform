// src/context/AuthContext.jsx
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { authApi, setUnauthorizedHandler } from "../services/api";
import { IDLE_TIMEOUT_MS, activity, noop, queryCache, tokenStore } from "../utils";
import { ToastContext } from "./ToastContext";
export const AuthContext = createContext(null);
const ANONYMOUS = { user: null, error: null, status: "anonymous" };
const CHECK_INTERVAL_MS = 30_000;
const ACTIVITY_EVENTS = ["pointerdown", "pointermove", "keydown", "touchstart", "scroll"];
const MESSAGES = {
    expired: "Your session has expired. Please sign in again.",
    idle: "You were signed out after a period of inactivity.",
};
export function AuthProvider({ children }) {
    const toast = useContext(ToastContext);
    const seq = useRef(0);
    const verifying = useRef(false);
    const [session, setSession] = useState(() => (tokenStore.get() ? { ...ANONYMOUS, status: "loading" } : ANONYMOUS));
    const isAuthenticated = session.status === "authenticated";
    const clearSession = useCallback(() => {
        seq.current += 1;
        tokenStore.clear();
        activity.clear();
        queryCache.clear();
        setSession(ANONYMOUS);
    }, []);
    const endSession = useCallback(
        (message) => {
            const token = tokenStore.get();
            clearSession();
            if (token) authApi.logout(token).catch(noop);
            if (message) toast?.info(message);
        },
        [clearSession, toast]
    );
    const enforceLimits = useCallback(() => {
        if (!tokenStore.get()) {
            clearSession();
            toast?.info(MESSAGES.expired);
            return true;
        }
        if (Date.now() - activity.last() > IDLE_TIMEOUT_MS) {
            endSession(MESSAGES.idle);
            return true;
        }
        return false;
    }, [clearSession, endSession, toast]);
    const loadSession = useCallback(async () => {
        const id = ++seq.current;
        setSession((s) => ({ ...s, error: null, status: s.status === "authenticated" ? s.status : "loading" }));
        try {
            const user = await authApi.me();
            if (id === seq.current) setSession({ user, error: null, status: "authenticated" });
        } catch (error) {
            if (id !== seq.current) return;
            if (error?.status === 401 || !tokenStore.get()) clearSession();
            else setSession((s) => (s.status === "authenticated" ? s : { ...s, error, status: "error" }));
        }
    }, [clearSession]);
    useEffect(() => {
        const resume = () => {
            if (!tokenStore.get()) {
                clearSession();
                return;
            }
            if (!enforceLimits()) loadSession();
        };
        const onStorage = (e) => {
            if (e.key !== null && e.key !== tokenStore.key) return;
            queryCache.clear();
            if (tokenStore.get()) loadSession();
            else clearSession();
        };
        const onPageShow = (e) => {
            if (e.persisted) resume();
        };
        setUnauthorizedHandler(async () => {
            const token = tokenStore.get();
            if (!token || verifying.current) return;
            verifying.current = true;
            try {
                await authApi.me();
            } catch (error) {
                if (error?.status === 401 && tokenStore.get() === token) {
                    clearSession();
                    toast?.info(MESSAGES.expired);
                }
            } finally {
                verifying.current = false;
            }
        });
        window.addEventListener("storage", onStorage);
        window.addEventListener("pageshow", onPageShow);
        if (tokenStore.get()) {
            if (!activity.last()) activity.touch(true);
            if (!enforceLimits()) loadSession();
        }
        return () => {
            setUnauthorizedHandler(null);
            window.removeEventListener("storage", onStorage);
            window.removeEventListener("pageshow", onPageShow);
        };
    }, [loadSession, clearSession, enforceLimits, toast]);
    useEffect(() => {
        if (!isAuthenticated) return undefined;
        const touch = () => activity.touch();
        const onVisible = () => {
            if (document.visibilityState === "visible") enforceLimits();
        };
        ACTIVITY_EVENTS.forEach((name) => window.addEventListener(name, touch, { passive: true, capture: true }));
        document.addEventListener("visibilitychange", onVisible);
        const timer = setInterval(enforceLimits, CHECK_INTERVAL_MS);
        return () => {
            ACTIVITY_EVENTS.forEach((name) => window.removeEventListener(name, touch, { capture: true }));
            document.removeEventListener("visibilitychange", onVisible);
            clearInterval(timer);
        };
    }, [isAuthenticated, enforceLimits]);
    const login = useCallback(async (credentials) => {
        const { token, user } = await authApi.login(credentials);
        seq.current += 1;
        queryCache.clear();
        if (!tokenStore.set(token)) throw new Error("Could not start a session. Check that browser storage is enabled.");
        try {
            const profile = user ?? (await authApi.me());
            activity.touch(true);
            setSession({ user: profile, error: null, status: "authenticated" });
            return profile;
        } catch (error) {
            tokenStore.clear();
            activity.clear();
            queryCache.clear();
            throw error;
        }
    }, []);
    const register = useCallback(
        async ({ name, email, password }) => {
            await authApi.register({ name, email, password });
            try {
                return await login({ email, password });
            } catch (cause) {
                throw Object.assign(new Error("Your account was created, but we couldn't sign you in. Please sign in to continue."), { cause });
            }
        },
        [login]
    );
    const logout = useCallback(async () => {
        endSession();
    }, [endSession]);
    const value = useMemo(
        () => ({
            user: session.user,
            status: session.status,
            sessionError: session.error,
            loading: session.status === "loading",
            isAuthenticated,
            login,
            register,
            logout,
            retrySession: loadSession,
        }),
        [session, isAuthenticated, login, register, logout, loadSession]
    );
    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}