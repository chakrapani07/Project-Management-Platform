// frontend\src\context\AuthContext.jsx
import { createContext, useCallback, useEffect, useMemo, useState } from "react";
import { UNAUTHORIZED_EVENT, authApi } from "../services/api";
import { tokenStore } from "../utils";

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(() => Boolean(tokenStore.get()));

    useEffect(() => {
        if (!tokenStore.get()) return undefined;
        let active = true;
        authApi
            .me()
            .then((profile) => {
                if (active) setUser(profile);
            })
            .catch(() => {
                if (active) setUser(null);
            })
            .finally(() => {
                if (active) setLoading(false);
            });
        return () => {
            active = false;
        };
    }, []);

    useEffect(() => {
        const onUnauthorized = () => setUser(null);
        window.addEventListener(UNAUTHORIZED_EVENT, onUnauthorized);
        return () => window.removeEventListener(UNAUTHORIZED_EVENT, onUnauthorized);
    }, []);

    const login = useCallback(async (credentials) => {
        const session = await authApi.login(credentials);
        tokenStore.set(session.token);
        const profile = session.user ?? (await authApi.me());
        setUser(profile);
        return profile;
    }, []);

    const register = useCallback(
        async ({ name, email, password }) => {
            await authApi.register({ name, email, password });
            return login({ email, password });
        },
        [login]
    );

    const logout = useCallback(() => {
        tokenStore.clear();
        setUser(null);
    }, []);

    const value = useMemo(
        () => ({ user, loading, isAuthenticated: Boolean(user), login, register, logout }),
        [user, loading, login, register, logout]
    );

    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}