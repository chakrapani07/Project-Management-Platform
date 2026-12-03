// frontend\src\pages\auth\Register.jsx
import { useRef, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { useAuth, useDocumentTitle, useForm, useToast } from "../../hooks";
import { AFTER_AUTH_PATH, APP_NAME, getErrorMessage, isEmail } from "../../utils";
import AuthLayout, { Field, FormAlert, SubmitButton } from "./AuthLayout";
const MIN_PASSWORD = 8;
const STRENGTH_BAR = ["", "bg-[#e5484d]", "bg-[#f5a524]", "bg-accent", "bg-[#30a46c]"];
const STRENGTH_TEXT = ["", "text-[#e5484d]", "text-[#f5a524]", "text-accent", "text-[#30a46c]"];
const STRENGTH_LABEL = ["", "Weak", "Fair", "Good", "Strong"];
function getStrength(password) {
    if (!password) return { score: 0, label: "" };
    if (password.length < MIN_PASSWORD) return { score: 1, label: "Too short" };
    let score = 1;
    if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score += 1;
    if (/\d/.test(password)) score += 1;
    if (/[^A-Za-z0-9]/.test(password) || password.length >= 12) score += 1;
    return { score, label: STRENGTH_LABEL[score] };
}
function StrengthMeter({ password }) {
    const { score, label } = getStrength(password);
    return (
        <div className="flex items-center gap-3">
            <div className="flex flex-1 gap-1" aria-hidden="true">
                {[1, 2, 3, 4].map((step) => (
                    <span
                        key={step}
                        className={`h-1.5 flex-1 rounded-full transition-colors ${step <= score ? STRENGTH_BAR[score] : "bg-ink/10"}`}
                    />
                ))}
            </div>
            <span className={`w-16 text-right text-xs font-medium ${STRENGTH_TEXT[score]}`}>{label}</span>
        </div>
    );
}
const validate = (values) => {
    const errors = {};
    if (values.name.trim().length < 2) errors.name = "Enter your name (at least 2 characters).";
    if (!values.email.trim()) errors.email = "Enter your email address.";
    else if (!isEmail(values.email.trim())) errors.email = "Enter a valid email address.";
    if (values.password.length < MIN_PASSWORD) errors.password = `Use at least ${MIN_PASSWORD} characters.`;
    if (values.confirm !== values.password) errors.confirm = "Passwords do not match.";
    return errors;
};
export default function Register() {
    useDocumentTitle("Create account");
    const { register, user } = useAuth();
    const toast = useToast();
    const formRef = useRef(null);
    const { values, onChange } = useForm({ name: "", email: "", password: "", confirm: "" });
    const [submitted, setSubmitted] = useState(false);
    const [formError, setFormError] = useState("");
    const [busy, setBusy] = useState(false);
    if (user) return <Navigate to={AFTER_AUTH_PATH} replace />;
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
            await register({
                name: values.name.trim(),
                email: values.email.trim(),
                password: values.password,
            });
            toast.success("Account created. Welcome aboard!");
        } catch (err) {
            setFormError(getErrorMessage(err, "Could not create your account. Please try again."));
            setBusy(false);
        }
    };
    return (
        <AuthLayout
            title="Create your account"
            subtitle={`Get started with ${APP_NAME} in a minute.`}
            footer={
                <>
                    Already have an account?{" "}
                    <Link to="/login" className="font-medium text-accent hover:underline">
                        Sign in
                    </Link>
                </>
            }
        >
            {formError && <FormAlert>{formError}</FormAlert>}
            <form ref={formRef} onSubmit={onSubmit} noValidate className="mt-5 space-y-4">
                <Field
                    id="name"
                    label="Full name"
                    autoComplete="name"
                    placeholder="Your name"
                    value={values.name}
                    onChange={handleChange}
                    error={visible("name")}
                />
                <Field
                    id="email"
                    label="Email"
                    type="email"
                    inputMode="email"
                    autoComplete="email"
                    autoCapitalize="none"
                    spellCheck={false}
                    placeholder="you@example.com"
                    value={values.email}
                    onChange={handleChange}
                    error={visible("email")}
                />
                <Field
                    id="password"
                    label="Password"
                    type="password"
                    autoComplete="new-password"
                    placeholder="Create a password"
                    hint={values.password ? <StrengthMeter password={values.password} /> : `At least ${MIN_PASSWORD} characters.`}
                    value={values.password}
                    onChange={handleChange}
                    error={visible("password")}
                />
                <Field
                    id="confirm"
                    label="Confirm password"
                    type="password"
                    autoComplete="new-password"
                    placeholder="Repeat your password"
                    value={values.confirm}
                    onChange={handleChange}
                    error={visible("confirm")}
                    success={values.confirm && !errors.confirm ? "Passwords match" : undefined}
                />
                <SubmitButton busy={busy} busyLabel="Creating account…">
                    Create account
                </SubmitButton>
            </form>
        </AuthLayout>
    );
}