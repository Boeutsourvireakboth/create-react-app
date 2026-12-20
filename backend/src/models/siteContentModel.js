import { pool } from "../config/database.js";
import { DEFAULT_SITE_CONTENT } from "@the-fb-restaurant/shared";
import { HttpError } from "../utils/httpError.js";

export async function getSiteContent() {
    const [rows] = await pool.execute(
        "SELECT content_value FROM site_content WHERE content_key = 'public' LIMIT 1",
    );
    if (!rows.length) return { ...DEFAULT_SITE_CONTENT };
    try {
        return { ...DEFAULT_SITE_CONTENT, ...JSON.parse(rows[0].content_value) };
    } catch (error) {
        console.error("Could not parse saved website content:", error);
        throw new Error("Saved website content is invalid.");
    }
}

export async function updateSiteContent(payload, actor) {
    if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
        throw new HttpError(400, "Website content must be an object.");
    }
    const content = {};
    for (const [key, defaultValue] of Object.entries(DEFAULT_SITE_CONTENT)) {
        const value = payload[key];
        if (typeof value !== "string" || value.trim().length > 2000) {
            throw new HttpError(400, `The ${key} field must be text no longer than 2,000 characters.`);
        }
        content[key] = value.trim();
        if (defaultValue && !content[key]) {
            throw new HttpError(400, `The ${key} field cannot be empty.`);
        }
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(content.contactEmail)) {
        throw new HttpError(400, "Enter a valid contact email address.");
    }

    await pool.execute(
        `INSERT INTO site_content (content_key, content_value) VALUES ('public', ?)
         ON DUPLICATE KEY UPDATE content_value = VALUES(content_value)`,
        [JSON.stringify(content)],
    );
    await pool.execute(
        `INSERT INTO activity (id, type, name, category, actor, occurred_at)
         VALUES (UUID(), 'Website content updated', 'Public website', 'Website settings', ?, NOW(3))`,
        [actor || "Restaurant Admin"],
    );
    return content;
}
