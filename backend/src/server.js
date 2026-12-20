import "./config/loadEnv.js";
import app from "./app.js";
import { pool } from "./config/database.js";
import { initializeDatabase } from "./db/initialize.js";
import { jwtSecret } from "./middleware/requireAdmin.js";
import { validateImageStorageConfiguration } from "./config/imageStorage.js";

const port = Number(process.env.PORT || 3001);

async function startServer() {
    jwtSecret();
    validateImageStorageConfiguration();
    await pool.query("SELECT 1");
    await initializeDatabase();

    const server = app.listen(port, () => {
        console.log(`Restaurant API listening on port ${port}`);
    });

    const shutdown = async () => {
        server.close(async () => {
            await pool.end();
            process.exit(0);
        });
    };
    process.on("SIGINT", shutdown);
    process.on("SIGTERM", shutdown);
}

startServer().catch(async (error) => {
    console.error("Unable to start restaurant API:", error);
    await pool.end();
    process.exitCode = 1;
});
