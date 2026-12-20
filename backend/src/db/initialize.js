import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { pool } from "../config/database.js";
import { DEFAULT_SITE_CONTENT } from "@the-fb-restaurant/shared";

const here = path.dirname(fileURLToPath(import.meta.url));
const backendRoot = path.resolve(here, "../..");
const defaultCategories = [
    ["Khmer Food", "Food"], ["Asian Food", "Food"], ["Western Food", "Food"],
    ["Appetizers", "Food"], ["Main Courses", "Food"], ["Desserts", "Food"],
    ["Other Food", "Food"], ["Coffee", "Drinks"], ["Tea", "Drinks"],
    ["Fresh Juice", "Drinks"], ["Soft Drinks", "Drinks"],
    ["Cocktails / Mocktails", "Drinks"], ["Other Drinks", "Drinks"],
];
const defaultLabels = [
    ["chef-recommendation", "Chef's Recommendation", "CHEF'S PICK"],
    ["best-selling", "Best Selling", "BEST SELLER"],
    ["khmer-food", "Khmer Food", "KHMER FOOD"],
    ["popular-choice", "Popular Choice", "POPULAR CHOICE"],
    ["new-arrival", "New Arrival", "NEW ARRIVAL"],
];

function slug(value) {
    return String(value).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "category";
}

function inferMenuType(category) {
    return /^(drinks|coffee|tea|fresh juice|soft drinks|cocktails \/ mocktails|other drinks)$/i.test(String(category || ""))
        ? "Drinks"
        : "Food";
}

function normalizeLabel(value) {
    const normalized = String(value || "").trim().toLowerCase();
    return defaultLabels.find(([, name]) => name.toLowerCase() === normalized)?.[0]
        || (normalized === "chef's pick" || normalized === "chef recommendation" ? "chef-recommendation" : null);
}

async function seedReferenceData(connection) {
    for (const [name, type] of defaultCategories) {
        await connection.execute(
            "INSERT IGNORE INTO categories (id, name, type) VALUES (?, ?, ?)",
            [`${type.toLowerCase()}-${slug(name)}`, name, type],
        );
    }
    for (const [id, name, badge] of defaultLabels) {
        await connection.execute(
            "INSERT IGNORE INTO labels (id, name, badge, sort_order) VALUES (?, ?, ?, ?)",
            [id, name, badge, defaultLabels.findIndex(([labelId]) => labelId === id)],
        );
    }
}

async function importLegacyJson(connection) {
    const [existing] = await connection.execute("SELECT COUNT(*) AS count FROM products");
    if (Number(existing[0].count) > 0) return;

    let legacy;
    try {
        legacy = JSON.parse(await fs.readFile(path.join(backendRoot, "data", "menu.json"), "utf8"));
    } catch (error) {
        if (error.code === "ENOENT") return;
        throw error;
    }

    const [existingCategories] = await connection.execute("SELECT id, name, type FROM categories");
    const categories = new Map(existingCategories.map((category) => [
        `${category.type}:${category.name.toLowerCase()}`,
        category,
    ]));
    for (const [name, type] of defaultCategories) {
        const key = `${type}:${name.toLowerCase()}`;
        if (!categories.has(key)) {
            categories.set(key, { id: `${type.toLowerCase()}-${slug(name)}`, name, type });
        }
    }
    for (const category of legacy.categories || []) {
        const type = category.type === "Drinks" ? "Drinks" : "Food";
        const key = `${type}:${category.name.toLowerCase()}`;
        if (!categories.has(key)) {
            categories.set(key, {
                id: category.id || `${type.toLowerCase()}-${slug(category.name)}`,
                name: category.name,
                type,
            });
        }
    }
    for (const item of legacy.items || []) {
        const name = String(item.category || "Other Food").trim();
        const type = item.menuType === "Drinks" ? "Drinks" : item.menuType === "Food" ? "Food" : inferMenuType(name);
        const key = `${type}:${name.toLowerCase()}`;
        if (!categories.has(key)) {
            categories.set(key, { id: `${type.toLowerCase()}-${slug(name)}`, name, type });
        }
    }
    for (const category of categories.values()) {
        await connection.execute(
            "INSERT IGNORE INTO categories (id, name, type) VALUES (?, ?, ?)",
            [category.id, category.name, category.type],
        );
    }

    for (const item of legacy.items || []) {
        const name = String(item.category || "Other Food").toLowerCase();
        const type = item.menuType === "Drinks" ? "Drinks" : item.menuType === "Food" ? "Food" : inferMenuType(name);
        const category = categories.get(`${type}:${name}`);
        await connection.execute(
            `INSERT IGNORE INTO products
                (id, category_id, name, khmer_name, price, description, image_url, menu_type, status, additional_info, status_changed_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                String(item.id),
                category.id,
                item.name || "",
                item.khmerName || "",
                Number(item.price || 0),
                item.description || "",
                item.image || "",
                item.menuType || category.type,
                item.status === "Unavailable" ? "Unavailable" : "Available",
                item.additionalInfo || "",
                item.statusChangedAt ? new Date(item.statusChangedAt) : null,
            ],
        );
        for (const label of item.specialLabels || []) {
            const labelId = normalizeLabel(label);
            if (labelId) {
                const definition = defaultLabels.find(([id]) => id === labelId);
                const [matchingLabels] = await connection.execute(
                    "SELECT id FROM labels WHERE name = ? LIMIT 1",
                    [definition[1]],
                );
                await connection.execute(
                    "INSERT IGNORE INTO product_labels (product_id, label_id) VALUES (?, ?)",
                    [String(item.id), matchingLabels[0]?.id || labelId],
                );
            }
        }
    }
    
    for (const entry of legacy.activity || []) {
        await connection.execute(
            `INSERT IGNORE INTO activity (id, type, name, category, actor, occurred_at)
                VALUES (?, ?, ?, ?, ?, ?)`,
            [
                entry.id || crypto.randomUUID(),
                entry.type || "Updated",
                entry.name || "Menu",
                entry.category || null,
                entry.actor || "Restaurant Admin",
                Number.isNaN(new Date(entry.time || Date.now()).getTime()) ? new Date() : new Date(entry.time || Date.now()),
            ],
        );
    }
}

export async function initializeDatabase() {
    const schema = await fs.readFile(path.join(here, "schema.sql"), "utf8");
    for (const statement of schema.split(";").map((part) => part.trim()).filter(Boolean)) {
        await pool.query(statement);
    }

    const connection = await pool.getConnection();
    try {
        await connection.beginTransaction();
        await seedReferenceData(connection);
        await importLegacyJson(connection);
        await connection.execute(
            "INSERT IGNORE INTO site_content (content_key, content_value) VALUES ('public', ?)",
            [JSON.stringify(DEFAULT_SITE_CONTENT)],
        );
        await connection.commit();
    } catch (error) {
        await connection.rollback();
        throw error;
    } finally {
        connection.release();
    }

    const production = process.env.NODE_ENV === "production";
    const username = process.env.ADMIN_USERNAME || (production ? "" : "admin");
    const password = process.env.ADMIN_PASSWORD || (production ? "" : "123");
    if (!username || !password) {
        throw new Error("Set ADMIN_USERNAME and ADMIN_PASSWORD before starting the API.");
    }
    if (production && password.length < 12) {
        throw new Error("ADMIN_PASSWORD must contain at least 12 characters in production.");
    }

    const [admins] = await pool.execute("SELECT id FROM admins WHERE username = ? LIMIT 1", [username]);
    if (!admins.length) {
        const hash = await bcrypt.hash(password, 12);
        await pool.execute("INSERT INTO admins (username, password_hash) VALUES (?, ?)", [username, hash]);
    }
}
