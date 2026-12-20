import jwt from "jsonwebtoken";

export const authCookieName = "fb_admin_session";

export function jwtSecret() {
    const secret = process.env.JWT_SECRET || (process.env.NODE_ENV === "production" ? "" : "local-development-secret-change-me");
    if (!secret) throw new Error("Set JWT_SECRET before starting the API.");
    if (process.env.NODE_ENV === "production" && secret.length < 32) {
        throw new Error("JWT_SECRET must contain at least 32 characters in production.");
    }
    return secret;
}

export function cookieOptions() {
    const sameSite = process.env.COOKIE_SAME_SITE || (process.env.NODE_ENV === "production" ? "none" : "lax");
    return {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production" || process.env.COOKIE_SECURE === "true",
        sameSite,
        path: "/",
    };
}

export function requireAdmin(req, res, next) {
    const token = req.cookies?.[authCookieName];
    if (!token) return res.status(401).json({ error: "Authentication required." });
    try {
        req.admin = jwt.verify(token, jwtSecret());
        return next();
    } catch (error) {
        if (error.name === "TokenExpiredError" || error.name === "JsonWebTokenError") {
            return res.status(401).json({ error: "Your admin session has expired. Please sign in again." });
        }
        return next(error);
    }
}
