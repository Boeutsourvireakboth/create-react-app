import { useState } from "react";
import { adminLogin } from "../api/menuApi";
import { APP_CONFIG } from "../config/brand";

export function AdminLogin({ navigate }) {
    const [error, setError] = useState("");

    const [loading, setLoading] = useState(false);

    async function handleSubmit(event) {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        const username = String(form.get("username") || "").trim();
        const password = String(form.get("password") || "");
        setLoading(true);
        setError("");
        try {
            const token = await adminLogin(username, password);
            window.sessionStorage.setItem("adminToken", token);
            window.sessionStorage.setItem("adminSession", "true");
            window.sessionStorage.setItem("adminName", username === "admin" ? "Admin" : username);
            navigate("/admin");
        } catch (loginError) {
            setError(loginError.message);
        } finally {
            setLoading(false);
        }
    }

    return (
        <main className="admin-login-page">
            <section className="admin-login-card" aria-labelledby="admin-login-title">
                <div className="admin-login-brand">
                    <span aria-hidden="true">H</span>
                    <div>
                        <strong>{APP_CONFIG.appName}</strong>
                        <small>Admin management panel</small>
                    </div>
                </div>
                <form onSubmit={handleSubmit}>
                    {error && <p className="admin-login-error" role="alert">{error}</p>}
                    <label>
                        Username
                        <input name="username" autoComplete="username" required />
                    </label>
                    <label>
                        Password
                        <input name="password" type="password" autoComplete="current-password" required />
                    </label>
                    <button type="submit" disabled={loading}>{loading ? "Signing in…" : "Sign in"}</button>
                </form>
                <button type="button" className="admin-login-back" onClick={() => navigate("/")}>← Back to website</button>
            </section>
        </main>
    );
}
