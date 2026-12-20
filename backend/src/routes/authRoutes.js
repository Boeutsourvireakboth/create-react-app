import bcrypt from "bcryptjs";
import cookieParser from "cookie-parser";
import express from "express";
import jwt from "jsonwebtoken";
import { rateLimit } from "express-rate-limit";
import { pool } from "../config/database.js";
import { authCookieName, cookieOptions, jwtSecret, requireAdmin } from "../middleware/requireAdmin.js";
import { HttpError } from "../utils/httpError.js";

export const authRouter = express.Router();
const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: { error: "Too many sign-in attempts. Please try again later." },
});

authRouter.use(cookieParser());

authRouter.post("/login", loginLimiter, async (req, res, next) => {
    try {
        const username = String(req.body?.username || "").trim();
        const password = String(req.body?.password || "");
        if (!username || !password) throw new HttpError(400, "Username and password are required.");

        const [rows] = await pool.execute(
            "SELECT id, username, password_hash FROM admins WHERE username = ? LIMIT 1",
            [username],
        );
        const admin = rows[0];
        const valid = admin ? await bcrypt.compare(password, admin.password_hash) : false;
        if (!valid) throw new HttpError(401, "The username or password is incorrect.");

        const token = jwt.sign(
            { sub: String(admin.id), username: admin.username },
            jwtSecret(),
            { expiresIn: process.env.JWT_EXPIRES_IN || "8h" },
        );
        res.cookie(authCookieName, token, {
            ...cookieOptions(),
            maxAge: 8 * 60 * 60 * 1000,
        });
        res.json({ admin: { id: admin.id, username: admin.username } });
    } catch (error) {
        next(error);
    }
});

authRouter.post("/logout", (_req, res) => {
    res.clearCookie(authCookieName, cookieOptions());
    res.json({ success: true });
});

authRouter.get("/session", requireAdmin, (req, res) => {
    res.json({ admin: { id: req.admin.sub, username: req.admin.username } });
});
