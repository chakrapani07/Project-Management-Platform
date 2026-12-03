// src/pages/auth/Login.jsx
import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { FormError } from "../../components/common";
import { useAuth, useDocumentTitle, useForm, useToast } from "../../hooks";
import { APP_NAME, LIMITS, getErrorMessage, isEmail } from "../../utils";
import AuthLayout, { Field, SubmitButton } from "./AuthLayout";
const validate = (values) => {
    const errors = {};
    if (!values.email.trim()) errors.email = "Enter your email address.";
    else if (!isEmail(values.email.trim())) errors.email = "Enter a valid email address.";
    if (!values.password) errors.password = "Enter your password.";
    return errors;
};
export default function Login() {
    useDocumentTitle("Sign in");
    const { login } = useAuth();
    const toast = useToast();
    const formRef = useRef(null);
    const { values, onChange } = useForm({ email: "", password: "" });
    const [submitted, setSubmitted] = useState(false);
    const [formError, setFormError] = useState("");
    const [busy, setBusy] = useState(false);
    const errors = validate(values);
    const visible = (name) => (submitted ? errors[name] : undefined);
    const handleChange = (e) => {
        onChange(e);
        if (formError) setFormError("");
    };
    const onSubmit = async (e) => {
        e.preventDefault();
        if (busy) return;
        setSubmitted(true);
        setFormError("");
        const firstInvalid = Object.keys(errors)[0];
        if (firstInvalid) {
            formRef.current?.elements[firstInvalid]?.focus();
            return;
        }
        setBusy(true);
        try {
            const profile = await login({ email: values.email.trim(), password: values.password });
            toast.success(profile?.name ? `Welcome back, ${profile.name}!` : "Welcome back!");
        } catch (err) {
            setFormError(getErrorMessage(err, "Could not sign in. Please try again."));
            setBusy(false);
        }
    };
    return (
        <AuthLayout
            title="Sign in"
            subtitle={`Enter your details to continue to ${APP_NAME}.`}
            footer={
                <>
                    Don&apos;t have an account?{" "}
                    <Link to="/register" className="font-medium text-accent hover:underline">
                        Sign up
                    </Link>
                </>
            }
        >
            <FormError error={formError} className="mt-5" />
            <form ref={formRef} onSubmit={onSubmit} noValidate className="mt-5 space-y-4">
                <Field
                    id="email"
                    label="Email"
                    type="email"
                    inputMode="email"
                    autoComplete="email"
                    autoCapitalize="none"
                    spellCheck={false}
                    maxLength={LIMITS.email}
                    placeholder="you@example.com"
                    value={values.email}
                    onChange={handleChange}
                    error={visible("email")}
                />
                <Field
                    id="password"
                    label="Password"
                    type="password"
                    autoComplete="current-password"
                    maxLength={LIMITS.password}
                    placeholder="Your password"
                    value={values.password}
                    onChange={handleChange}
                    error={visible("password")}
                />
                <SubmitButton busy={busy} busyLabel="Signing in…">
                    Sign in
                </SubmitButton>
            </form>
        </AuthLayout>
    );
}