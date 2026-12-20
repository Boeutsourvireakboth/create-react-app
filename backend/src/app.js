import cookieParser from "cookie-parser";
import cors from "cors";
import express from "express";
import path from "node:path";
import { authRouter } from "./routes/authRoutes.js";
import { menuRouter } from "./routes/menuRoutes.js";
import { websiteSubmissionRouter } from "./routes/websiteSubmissionRoutes.js";
import { uploadRoot } from "./config/imageStorage.js";
import { HttpError } from "./utils/httpError.js";

const app = express();
app.set("trust proxy", 1);
const allowedOrigins = (process.env.FRONTEND_ORIGINS || "http://localhost:5173")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);

app.disable("x-powered-by");
app.use(cors({
    credentials: true,
    origin(origin, callback) {
        if (!origin || allowedOrigins.includes(origin)) {
            callback(null, true);
            return;
        }
        callback(new HttpError(403, "This website is not allowed to access the API."));
    },
}));
app.use(express.json({ limit: "1mb" }));
app.use(cookieParser());
app.use("/uploads", express.static(path.resolve(uploadRoot), { maxAge: "1d" }));

app.get("/api/health", (_req, res) => res.json({ status: "ok" }));
app.use("/api/admin", authRouter);
app.use("/api", websiteSubmissionRouter);
app.use("/api", menuRouter);

app.use((req, _res, next) => {
    next(new HttpError(404, `Route not found: ${req.method} ${req.path}`));
});

app.use((error, _req, res, _next) => {
    if (error instanceof HttpError) {
        res.status(error.status).json({ error: error.message });
        return;
    }
    if (error.code === "LIMIT_FILE_SIZE") {
        res.status(400).json({ error: "Images must be 5 MB or smaller." });
        return;
    }
    if (error.name === "MulterError") {
        res.status(400).json({ error: error.message });
        return;
    }
    console.error("API request failed:", error);
    res.status(500).json({ error: "An unexpected server error occurred." });
});

export default app;
