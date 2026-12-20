import mysql from "mysql2/promise";

function databaseConfig() {
    if (process.env.DATABASE_URL) {
        const url = new URL(process.env.DATABASE_URL);
        const config = {
            host: url.hostname,
            port: Number(url.port || 3306),
            user: decodeURIComponent(url.username),
            password: decodeURIComponent(url.password),
            database: decodeURIComponent(url.pathname.slice(1)),
            waitForConnections: true,
            connectionLimit: Number(process.env.DB_CONNECTION_LIMIT || 10),
            charset: "utf8mb4",
        };
        if (process.env.DB_SSL === "true") config.ssl = { rejectUnauthorized: true };
        return config;
    }

    const config = {
        host: process.env.DB_HOST || "127.0.0.1",
        port: Number(process.env.DB_PORT || 3306),
        user: process.env.DB_USER || "root",
        password: process.env.DB_PASSWORD || "",
        database: process.env.DB_NAME || "fb_restaurant",
        waitForConnections: true,
        connectionLimit: Number(process.env.DB_CONNECTION_LIMIT || 10),
        charset: "utf8mb4",
    };
    if (process.env.DB_SSL === "true") config.ssl = { rejectUnauthorized: true };
    return config;
}

export const pool = mysql.createPool(databaseConfig());
