import crypto from "node:crypto";
import { pool } from "../config/database.js";
import { HttpError } from "../utils/httpError.js";

const itemIdPattern = /^[A-Za-z0-9][A-Za-z0-9_-]{0,79}$/;
const allowedStatuses = new Set(["Available", "Unavailable"]);

function slug(value) {
    return String(value).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "entry";
}

function normalizeLabels(values) {
    return Array.isArray(values)
        ? [...new Set(values.map((value) => String(value).trim()).filter(Boolean))]
        : [];
}

function publicItem(row, labels = []) {
    return {
        id: row.id,
        name: row.name,
        khmerName: row.khmer_name,
        price: Number(row.price),
        description: row.description,
        image: row.image_url,
        category: row.category_name,
        menuType: row.menu_type,
        status: row.status,
        additionalInfo: row.additional_info,
        statusChangedAt: row.status_changed_at ? new Date(row.status_changed_at).toISOString() : null,
        specialLabels: labels.map((label) => label.name),
        specialLabelBadges: labels.map(({ id, name, badge }) => ({ id, name, badge })),
    };
}

async function getLabelsForProducts(connection, ids) {
    if (!ids.length) return new Map();
    const placeholders = ids.map(() => "?").join(",");
    const [rows] = await connection.execute(
        `SELECT pl.product_id, l.id, l.name, l.badge
         FROM product_labels pl JOIN labels l ON l.id = pl.label_id
         WHERE pl.product_id IN (${placeholders}) ORDER BY l.sort_order, l.name`,
        ids,
    );
    const result = new Map();
    for (const row of rows) {
        if (!result.has(row.product_id)) result.set(row.product_id, []);
        result.get(row.product_id).push({ id: row.id, name: row.name, badge: row.badge });
    }
    return result;
}

async function fetchProduct(connection, id) {
    const [rows] = await connection.execute(
        `SELECT p.*, c.name AS category_name
         FROM products p JOIN categories c ON c.id = p.category_id
         WHERE p.id = ?`,
        [id],
    );
    if (!rows.length) return null;
    const labels = await getLabelsForProducts(connection, [id]);
    return publicItem(rows[0], labels.get(id) || []);
}

async function appendActivity(connection, type, item, actor = "Restaurant Admin") {
    await connection.execute(
        `INSERT INTO activity (id, type, name, category, actor, occurred_at)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [crypto.randomUUID(), type, item.name, item.category || null, actor, new Date()],
    );
}

async function resolveCategory(connection, categoryName, menuType) {
    const type = menuType === "Drinks" ? "Drinks" : menuType === "Food" ? "Food" : null;
    const [categories] = type
        ? await connection.execute(
            "SELECT id, name, type FROM categories WHERE name = ? AND type = ? LIMIT 1",
            [String(categoryName || "").trim(), type],
        )
        : await connection.execute(
            "SELECT id, name, type FROM categories WHERE name = ? LIMIT 1",
            [String(categoryName || "").trim()],
        );
    if (!categories.length) throw new HttpError(400, "Choose an existing food or drink category.");
    return categories[0];
}

async function resolveLabelIds(connection, labelNames) {
    const names = normalizeLabels(labelNames);
    if (!names.length) return [];
    const placeholders = names.map(() => "?").join(",");
    const [rows] = await connection.execute(
        `SELECT id, name FROM labels WHERE name IN (${placeholders})`,
        names,
    );
    if (rows.length !== names.length) throw new HttpError(400, "One or more selected labels no longer exist.");
    return rows.map((row) => row.id);
}

function validateProduct(payload, fallbackId) {
    const id = String(payload.id === undefined ? fallbackId || "" : payload.id).trim();
    const name = String(payload.name || "").trim();
    const description = String(payload.description || "").trim();
    const image = String(payload.image || "").trim();
    const price = Number(payload.price);
    if (!itemIdPattern.test(id)) {
        throw new HttpError(400, "ID must start with a letter or number and contain only letters, numbers, hyphens, or underscores (up to 80 characters).");
    }
    if (!name || !description || !image || !Number.isFinite(price) || price <= 0) {
        throw new HttpError(400, "Name, description, image, and a valid price are required.");
    }
    return {
        id,
        name,
        khmerName: String(payload.khmerName || "").trim(),
        price,
        description,
        image,
        status: allowedStatuses.has(payload.status) ? payload.status : "Available",
        additionalInfo: String(payload.additionalInfo || "").trim(),
        specialLabels: normalizeLabels(payload.specialLabels),
    };
}

async function createProductWithConnection(connection, payload, activityType = "Created") {
    const item = validateProduct(payload);
    const category = await resolveCategory(connection, payload.category, payload.menuType);
    const labelIds = await resolveLabelIds(connection, item.specialLabels);
    const [existing] = await connection.execute("SELECT id FROM products WHERE id = ? LIMIT 1", [item.id]);
    if (existing.length) throw new HttpError(409, "An item with this ID already exists.");
    const statusChangedAt = payload.statusChangedAt ? new Date(payload.statusChangedAt) : new Date();
    await connection.execute(
        `INSERT INTO products
            (id, category_id, name, khmer_name, price, description, image_url, menu_type, status, additional_info, status_changed_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
            item.id,
            category.id,
            item.name,
            item.khmerName,
            item.price,
            item.description,
            item.image,
            category.type,
            item.status,
            item.additionalInfo,
            statusChangedAt,
        ],
    );
    for (const labelId of labelIds) {
        await connection.execute("INSERT INTO product_labels (product_id, label_id) VALUES (?, ?)", [item.id, labelId]);
    }
    await appendActivity(connection, activityType, { ...item, category: category.name });
    return item.id;
}

export async function listProducts() {
    const [rows] = await pool.execute(
        `SELECT p.*, c.name AS category_name
         FROM products p JOIN categories c ON c.id = p.category_id
         ORDER BY p.created_at DESC, p.id`,
    );
    const labels = await getLabelsForProducts(pool, rows.map((row) => row.id));
    return rows.map((row) => publicItem(row, labels.get(row.id) || []));
}

export async function createProduct(payload, activityType = "Created") {
    const connection = await pool.getConnection();
    try {
        await connection.beginTransaction();
        const id = await createProductWithConnection(connection, payload, activityType);
        await connection.commit();
        return await fetchProduct(pool, id);
    } catch (error) {
        await connection.rollback();
        throw error;
    } finally {
        connection.release();
    }
}

export async function updateProduct(currentId, payload, actor) {
    const next = validateProduct(payload, currentId);
    const connection = await pool.getConnection();
    try {
        await connection.beginTransaction();
        const [currentRows] = await connection.execute(
            "SELECT id, status, status_changed_at FROM products WHERE id = ? FOR UPDATE",
            [currentId],
        );
        if (!currentRows.length) throw new HttpError(404, "Item not found.");
        const category = await resolveCategory(connection, payload.category, payload.menuType);
        const labelIds = await resolveLabelIds(connection, next.specialLabels);
        if (next.id !== currentId) {
            const [duplicates] = await connection.execute("SELECT id FROM products WHERE id = ? LIMIT 1", [next.id]);
            if (duplicates.length) throw new HttpError(409, "An item with this ID already exists.");
        }
        const statusChangedAt = next.status === currentRows[0].status
            ? currentRows[0].status_changed_at
            : new Date();
        await connection.execute(
            `UPDATE products
             SET id = ?, category_id = ?, name = ?, khmer_name = ?, price = ?, description = ?,
                 image_url = ?, menu_type = ?, status = ?, additional_info = ?, status_changed_at = ?
             WHERE id = ?`,
            [
                next.id,
                category.id,
                next.name,
                next.khmerName,
                next.price,
                next.description,
                next.image,
                category.type,
                next.status,
                next.additionalInfo,
                statusChangedAt,
                currentId,
            ],
        );
        await connection.execute("DELETE FROM product_labels WHERE product_id = ?", [next.id]);
        for (const labelId of labelIds) {
            await connection.execute("INSERT INTO product_labels (product_id, label_id) VALUES (?, ?)", [next.id, labelId]);
        }
        await appendActivity(connection, "Updated", { ...next, category: category.name }, actor);
        await connection.commit();
        return await fetchProduct(pool, next.id);
    } catch (error) {
        await connection.rollback();
        throw error;
    } finally {
        connection.release();
    }
}

export async function deleteProduct(id, actor) {
    const connection = await pool.getConnection();
    try {
        await connection.beginTransaction();
        const item = await fetchProduct(connection, id);
        if (!item) throw new HttpError(404, "Item not found.");
        await appendActivity(connection, "Deleted", item, actor);
        await connection.execute("DELETE FROM products WHERE id = ?", [id]);
        await connection.commit();
        return item;
    } catch (error) {
        await connection.rollback();
        throw error;
    } finally {
        connection.release();
    }
}

export async function listCategories() {
    const [rows] = await pool.execute("SELECT id, name, type FROM categories ORDER BY type, name");
    return rows;
}

export async function createCategory(payload, actor) {
    const name = String(payload.name || "").trim();
    const type = payload.type === "Drinks" ? "Drinks" : "Food";
    if (!name) throw new HttpError(400, "Category name is required.");
    const id = `${type.toLowerCase()}-${slug(name)}-${crypto.randomBytes(3).toString("hex")}`;
    try {
        await pool.execute("INSERT INTO categories (id, name, type) VALUES (?, ?, ?)", [id, name, type]);
    } catch (error) {
        if (error.code === "ER_DUP_ENTRY") throw new HttpError(409, "A category with this name and group already exists.");
        throw error;
    }
    await appendActivity(pool, "Category added", { name, category: type }, actor);
    return { id, name, type };
}

export async function updateCategory(id, payload, actor) {
    const name = String(payload.name || "").trim();
    const type = payload.type === "Drinks" ? "Drinks" : "Food";
    if (!name) throw new HttpError(400, "Category name is required.");
    const connection = await pool.getConnection();
    try {
        await connection.beginTransaction();
        const [existing] = await connection.execute("SELECT id FROM categories WHERE id = ? LIMIT 1", [id]);
        if (!existing.length) throw new HttpError(404, "Category not found.");
        await connection.execute("UPDATE categories SET name = ?, type = ? WHERE id = ?", [name, type, id]);
        await connection.execute("UPDATE products SET menu_type = ? WHERE category_id = ?", [type, id]);
        await appendActivity(connection, "Category updated", { name, category: type }, actor);
        await connection.commit();
    } catch (error) {
        await connection.rollback();
        if (error.code === "ER_DUP_ENTRY") throw new HttpError(409, "A category with this name and group already exists.");
        throw error;
    } finally {
        connection.release();
    }
    return { id, name, type };
}

export async function deleteCategory(id, actor) {
    const [rows] = await pool.execute("SELECT id, name, type FROM categories WHERE id = ?", [id]);
    if (!rows.length) throw new HttpError(404, "Category not found.");
    const [counts] = await pool.execute("SELECT COUNT(*) AS count FROM products WHERE category_id = ?", [id]);
    if (Number(counts[0].count)) {
        throw new HttpError(409, "Move this category's menu items before deleting it.");
    }
    await pool.execute("DELETE FROM categories WHERE id = ?", [id]);
    await appendActivity(pool, "Category deleted", { name: rows[0].name, category: rows[0].type }, actor);
}

export async function listLabels() {
    const [rows] = await pool.execute("SELECT id, name, badge FROM labels ORDER BY sort_order, name");
    return rows;
}

export async function createLabel(payload, actor) {
    const name = String(payload.name || "").trim();
    const badge = String(payload.badge || name).trim();
    if (!name || !badge) throw new HttpError(400, "Label name and badge text are required.");
    const id = `${slug(name)}-${crypto.randomBytes(3).toString("hex")}`;
    try {
        await pool.execute("INSERT INTO labels (id, name, badge) VALUES (?, ?, ?)", [id, name, badge]);
    } catch (error) {
        if (error.code === "ER_DUP_ENTRY") throw new HttpError(409, "A label with this name already exists.");
        throw error;
    }
    await appendActivity(pool, "Label added", { name, category: "Special labels" }, actor);
    return { id, name, badge };
}

export async function updateLabel(id, payload, actor) {
    const name = String(payload.name || "").trim();
    const badge = String(payload.badge || name).trim();
    if (!name || !badge) throw new HttpError(400, "Label name and badge text are required.");
    try {
        const [existing] = await pool.execute("SELECT id FROM labels WHERE id = ? LIMIT 1", [id]);
        if (!existing.length) throw new HttpError(404, "Label not found.");
        await pool.execute("UPDATE labels SET name = ?, badge = ? WHERE id = ?", [name, badge, id]);
    } catch (error) {
        if (error.code === "ER_DUP_ENTRY") throw new HttpError(409, "A label with this name already exists.");
        throw error;
    }
    await appendActivity(pool, "Label updated", { name, category: "Special labels" }, actor);
    return { id, name, badge };
}

export async function deleteLabel(id, actor) {
    const [rows] = await pool.execute("SELECT id, name FROM labels WHERE id = ?", [id]);
    if (!rows.length) throw new HttpError(404, "Label not found.");
    const [counts] = await pool.execute("SELECT COUNT(*) AS count FROM product_labels WHERE label_id = ?", [id]);
    if (Number(counts[0].count)) {
        throw new HttpError(409, "Remove this label from menu items before deleting it.");
    }
    await pool.execute("DELETE FROM labels WHERE id = ?", [id]);
    await appendActivity(pool, "Label deleted", { name: rows[0].name, category: "Special labels" }, actor);
}

export async function listActivity() {
    const [rows] = await pool.execute(
        `SELECT id, type, name, category, actor, occurred_at
         FROM activity ORDER BY occurred_at DESC LIMIT 40`,
    );
    return rows.map((row) => ({
        id: row.id,
        type: row.type,
        name: row.name,
        category: row.category,
        actor: row.actor,
        time: new Date(row.occurred_at).toISOString(),
    }));
}

export async function appendActivityOnly(type, item, actor) {
    await appendActivity(pool, type, item, actor);
}

export async function restoreProduct(item) {
    return createProduct(item, "Restored");
}
