import express from "express";
import multer from "multer";
import path from "node:path";
import fs from "node:fs";
import crypto from "node:crypto";

const app = express();
const port = process.env.PORT || 3001;
const dataDirectory = path.resolve("data");
const uploadDirectory = path.resolve("public/uploads");
const databaseFile = path.join(dataDirectory, "menu.json");
const adminSessions = new Set();
const recentlyDeleted = new Map();
const adminUsername = process.env.ADMIN_USERNAME || "admin";
const adminPassword = process.env.ADMIN_PASSWORD || "123";
const itemIdPattern = /^[A-Za-z0-9][A-Za-z0-9_-]{0,79}$/;

fs.mkdirSync(dataDirectory, { recursive: true });
fs.mkdirSync(uploadDirectory, { recursive: true });

const seedItems = [
    { id: "garden-flatbread", name: "Garden Flatbread", khmerName: "", price: 16, description: "Tomatoes, ricotta, basil, and chili honey.", image: "https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=900&q=85", category: "Mains", status: "Available", additionalInfo: "" },
    { id: "crispy-chicken", name: "Crispy Chicken Sandwich", khmerName: "", price: 15, description: "Crispy chicken, slaw, pickles, and lemon mayo.", image: "https://images.unsplash.com/photo-1606755962773-d324e0a13086?auto=format&fit=crop&w=900&q=85", category: "Mains", status: "Available", additionalInfo: "" },
    { id: "green-goddess-bowl", name: "Green Goddess Bowl", khmerName: "", price: 14, description: "Avocado, grains, cucumber, herbs, and green dressing.", image: "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=900&q=85", category: "Bowls", status: "Available", additionalInfo: "" },
    { id: "sunday-rigatoni", name: "Sunday Rigatoni", khmerName: "", price: 18, description: "Pasta with tomato sauce, parmesan, and basil.", image: "https://images.unsplash.com/photo-1473093295043-cdd812d0e601?auto=format&fit=crop&w=900&q=85", category: "Mains", status: "Available", additionalInfo: "" },
    { id: "crispy-potatoes", name: "Crispy Potatoes", khmerName: "", price: 7, description: "Golden potatoes with rosemary salt and garlic aioli.", image: "https://images.unsplash.com/photo-1518013431117-eb1465fa5752?auto=format&fit=crop&w=900&q=85", category: "Sides", status: "Available", additionalInfo: "" },
    { id: "brown-butter-cookie", name: "Chocolate Chip Cookie", khmerName: "", price: 5, description: "A warm cookie with chocolate chunks and sea salt.", image: "https://images.unsplash.com/photo-1499636136210-6f4ee915583e?auto=format&fit=crop&w=900&q=85", category: "Desserts", status: "Available", additionalInfo: "" },
];

const defaultCategories = [
    ["Khmer Food", "Food"],
    ["Asian Food", "Food"],
    ["Western Food", "Food"],
    ["Appetizers", "Food"],
    ["Main Courses", "Food"],
    ["Desserts", "Food"],
    ["Other Food", "Food"],
    ["Coffee", "Drinks"],
    ["Tea", "Drinks"],
    ["Fresh Juice", "Drinks"],
    ["Soft Drinks", "Drinks"],
    ["Cocktails / Mocktails", "Drinks"],
    ["Other Drinks", "Drinks"],
].map(([name, type]) => ({ id: `${type.toLowerCase()}-${name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}`, name, type }));

const specialLabels = [
    "Chef's Recommendation",
    "Best Selling",
    "Khmer Food",
    "Popular Choice",
    "New Arrival",
];

function inferMenuType(categoryName) {
    const drinkCategories = ["drinks", "coffee", "tea", "fresh juice", "soft drinks", "cocktails / mocktails", "other drinks"];
    return drinkCategories.includes(String(categoryName || "").toLowerCase()) ? "Drinks" : "Food";
}

function getCategories(database) {
    if (Array.isArray(database.categories)) return database.categories;
    const categories = new Map(defaultCategories.map((category) => [category.name.toLowerCase(), category]));
    for (const item of database.items) {
        const name = String(item.category || "").trim();
        if (name && !categories.has(name.toLowerCase())) {
            const type = inferMenuType(name);
            const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "category";
            categories.set(name.toLowerCase(), { id: `${type.toLowerCase()}-${slug}`, name, type });
        }
    }
    return [...categories.values()];
}

function normalizeLabels(labels) {
    if (!Array.isArray(labels)) return [];
    return [...new Set(labels.map((label) => {
        const value = String(label).trim().toLowerCase();
        if (value === "chef recommendation" || value === "chef's recommendation" || value === "chef's pick") return "Chef's Recommendation";
        return specialLabels.find((knownLabel) => knownLabel.toLowerCase() === value);
    }).filter(Boolean))];
}

function getItemLabels(item) {
    if (Array.isArray(item.specialLabels)) return normalizeLabels(item.specialLabels);
    const legacy = String(item.additionalInfo || "");
    return specialLabels.filter((label) => {
        const searchTerm = label === "Chef's Recommendation" ? /chef/i : new RegExp(label.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
        return searchTerm.test(legacy) || (label === "Khmer Food" && String(item.category || "").toLowerCase() === "khmer food");
    });
}

function readDatabase() {
    if (!fs.existsSync(databaseFile)) {
        const initial = { items: seedItems, activity: [] };
        fs.writeFileSync(databaseFile, JSON.stringify(initial, null, 2));
        return initial;
    }
    return JSON.parse(fs.readFileSync(databaseFile, "utf8"));
}

function writeDatabase(database) {
    fs.writeFileSync(databaseFile, JSON.stringify(database, null, 2));
}

app.use(express.json({ limit: "10mb" }));
app.use("/uploads", express.static(uploadDirectory));

app.post("/api/admin/login", (request, response) => {
    const username = String(request.body.username || "");
    const password = String(request.body.password || "");
    if (username !== adminUsername || password !== adminPassword) {
        return response.status(401).json({ error: "Incorrect username or password." });
    }
    const token = crypto.randomUUID();
    adminSessions.add(token);
    response.json({ token });
});

app.post("/api/admin/logout", (request, response) => {
    adminSessions.delete(String(request.headers.authorization || "").replace(/^Bearer\s+/i, ""));
    response.status(204).end();
});

function requireAdmin(request, response, next) {
    const token = String(request.headers.authorization || "").replace(/^Bearer\s+/i, "");
    if (!adminSessions.has(token)) return response.status(401).json({ error: "Please sign in again." });
    next();
}

app.get("/api/items", (_request, response) => {
    const database = readDatabase();
    const categories = getCategories(database);
    response.json(database.items.map((item) => ({
        ...item,
        menuType: item.menuType || categories.find((category) => category.name === item.category)?.type || inferMenuType(item.category),
        specialLabels: getItemLabels(item),
    })));
});

app.get("/api/categories", (_request, response) => {
    response.json(getCategories(readDatabase()));
});

function addActivity(database, type, item) {
    database.activity.unshift({
        id: crypto.randomUUID(),
        type,
        name: item.name,
        category: item.category,
        actor: "Restaurant Admin",
        time: new Date().toISOString(),
    });
    database.activity = database.activity.slice(0, 40);
}

app.post("/api/categories", requireAdmin, (request, response) => {
    const name = String(request.body.name || "").trim();
    const type = request.body.type === "Drinks" ? "Drinks" : "Food";
    if (!name) return response.status(400).json({ error: "Category name is required." });
    const database = readDatabase();
    database.categories = getCategories(database);
    if (database.categories.some((category) => category.name.toLowerCase() === name.toLowerCase())) {
        return response.status(409).json({ error: "A category with this name already exists." });
    }
    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "category";
    const category = { id: `${type.toLowerCase()}-${slug}-${crypto.randomBytes(3).toString("hex")}`, name, type };
    database.categories.push(category);
    addActivity(database, "Category added", { name, category: type });
    writeDatabase(database);
    response.status(201).json(category);
});

app.put("/api/categories/:id", requireAdmin, (request, response) => {
    const name = String(request.body.name || "").trim();
    const type = request.body.type === "Drinks" ? "Drinks" : "Food";
    if (!name) return response.status(400).json({ error: "Category name is required." });
    const database = readDatabase();
    database.categories = getCategories(database);
    const index = database.categories.findIndex((category) => category.id === request.params.id);
    if (index === -1) return response.status(404).json({ error: "Category not found." });
    if (database.categories.some((category) => category.id !== request.params.id && category.name.toLowerCase() === name.toLowerCase())) {
        return response.status(409).json({ error: "A category with this name already exists." });
    }
    const previousName = database.categories[index].name;
    const updated = { ...database.categories[index], name, type };
    database.categories[index] = updated;
    database.items = database.items.map((item) => item.category === previousName
        ? { ...item, category: name, menuType: type }
        : item);
    for (const [itemId, deleted] of recentlyDeleted) {
        if (deleted.item.category === previousName) {
            recentlyDeleted.set(itemId, { ...deleted, item: { ...deleted.item, category: name, menuType: type } });
        }
    }
    addActivity(database, "Category updated", { name, category: type });
    writeDatabase(database);
    response.json(updated);
});

app.delete("/api/categories/:id", requireAdmin, (request, response) => {
    const database = readDatabase();
    database.categories = getCategories(database);
    const category = database.categories.find((entry) => entry.id === request.params.id);
    if (!category) return response.status(404).json({ error: "Category not found." });
    const assignedItems = database.items.some((item) => item.category === category.name);
    const pendingUndo = [...recentlyDeleted.values()].some((deleted) => deleted.item.category === category.name);
    if (assignedItems || pendingUndo) {
        return response.status(409).json({ error: "Move this category's menu items and finish any pending undo before deleting it." });
    }
    database.categories = database.categories.filter((entry) => entry.id !== category.id);
    addActivity(database, "Category deleted", { name: category.name, category: category.type });
    writeDatabase(database);
    response.status(204).end();
});

app.post("/api/items", requireAdmin, (request, response) => {
    const database = readDatabase();
    const category = getCategories(database).find((entry) => entry.name === String(request.body.category || "").trim());
    const item = {
        id: String(request.body.id || "").trim(),
        name: String(request.body.name || "").trim(),
        khmerName: String(request.body.khmerName || "").trim(),
        price: Number(request.body.price),
        description: String(request.body.description || "").trim(),
        image: String(request.body.image || "").trim(),
        category: String(request.body.category || "Other").trim(),
        menuType: category?.type || "Food",
        specialLabels: normalizeLabels(request.body.specialLabels),
        status: request.body.status === "Unavailable" ? "Unavailable" : "Available",
        additionalInfo: String(request.body.additionalInfo || "").trim(),
    };
    if (!item.id || !item.name || !item.description || !item.image || !Number.isFinite(item.price) || item.price <= 0 || !category) {
        return response.status(400).json({ error: "ID, name, category, description, image, and a valid price are required." });
    }
    if (!itemIdPattern.test(item.id)) {
        return response.status(400).json({ error: "ID must start with a letter or number and contain only letters, numbers, hyphens, or underscores (up to 80 characters)." });
    }
    if (database.items.some((existing) => existing.id === item.id)) {
        return response.status(409).json({ error: "An item with this ID already exists." });
    }
    item.statusChangedAt = new Date().toISOString();
    database.items.unshift(item);
    addActivity(database, "Created", item);
    writeDatabase(database);
    response.status(201).json(item);
});

app.put("/api/items/:id", requireAdmin, (request, response) => {
    const database = readDatabase();
    const index = database.items.findIndex((item) => item.id === request.params.id);
    if (index === -1) return response.status(404).json({ error: "Item not found." });
    const nextId = request.body.id === undefined ? request.params.id : String(request.body.id).trim();
    const category = getCategories(database).find((entry) => entry.name === String(request.body.category || "").trim());
    if (!category) return response.status(400).json({ error: "Choose an existing food or drink category." });
    if (!itemIdPattern.test(nextId)) {
        return response.status(400).json({ error: "ID must start with a letter or number and contain only letters, numbers, hyphens, or underscores (up to 80 characters)." });
    }
    if (nextId !== request.params.id && database.items.some((item) => item.id === nextId)) {
        return response.status(409).json({ error: "An item with this ID already exists." });
    }
    const updated = {
        ...database.items[index],
        id: nextId,
        name: String(request.body.name || "").trim(),
        khmerName: String(request.body.khmerName || "").trim(),
        price: Number(request.body.price),
        description: String(request.body.description || "").trim(),
        image: String(request.body.image || "").trim(),
        category: String(request.body.category || "Other").trim(),
        menuType: category.type,
        specialLabels: normalizeLabels(request.body.specialLabels),
        status: request.body.status === "Unavailable" ? "Unavailable" : "Available",
        additionalInfo: String(request.body.additionalInfo || "").trim(),
        statusChangedAt: request.body.status === database.items[index].status
            ? database.items[index].statusChangedAt
            : new Date().toISOString(),
    };
    database.items[index] = updated;
    addActivity(database, "Updated", updated);
    writeDatabase(database);
    response.json(updated);
});

app.delete("/api/items/:id", requireAdmin, (request, response) => {
    const database = readDatabase();
    const item = database.items.find((entry) => entry.id === request.params.id);
    if (!item) return response.status(404).json({ error: "Item not found." });
    recentlyDeleted.set(request.params.id, { item, expiresAt: Date.now() + 10000 });
    database.items = database.items.filter((entry) => entry.id !== request.params.id);
    addActivity(database, "Deleted", item);
    writeDatabase(database);
    response.status(204).end();
});

app.post("/api/items/:id/restore", requireAdmin, (request, response) => {
    const deleted = recentlyDeleted.get(request.params.id);
    if (!deleted || deleted.expiresAt < Date.now()) {
        recentlyDeleted.delete(request.params.id);
        return response.status(410).json({ error: "This item can no longer be restored." });
    }
    const database = readDatabase();
    if (database.items.some((item) => item.id === request.params.id)) {
        return response.status(409).json({ error: "An item with this ID already exists." });
    }
    database.items.unshift(deleted.item);
    addActivity(database, "Restored", deleted.item);
    writeDatabase(database);
    recentlyDeleted.delete(request.params.id);
    response.status(201).json(deleted.item);
});

app.get("/api/activity", (_request, response) => {
    response.json(readDatabase().activity);
});

const upload = multer({
    dest: uploadDirectory,
    limits: { fileSize: 5 * 1024 * 1024 },
    fileFilter: (_request, file, callback) => {
        if (!/^image\/(jpeg|png|webp|gif)$/.test(file.mimetype)) {
            callback(new Error("Only JPG, PNG, WEBP, or GIF images are accepted."));
            return;
        }
        callback(null, true);
    },
});

app.post("/api/upload", requireAdmin, upload.single("image"), (request, response) => {
    if (!request.file) return response.status(400).json({ error: "No image uploaded." });
    const extension = path.extname(request.file.originalname).toLowerCase() || ".jpg";
    const filename = `${crypto.randomUUID()}${extension}`;
    fs.renameSync(request.file.path, path.join(uploadDirectory, filename));
    response.status(201).json({ url: `/uploads/${filename}` });
});

app.use((error, _request, response, _next) => {
    response.status(400).json({ error: error.message || "Request could not be completed." });
});

app.listen(port, () => {
    console.log(`Restaurant API running at http://localhost:${port}`);
});
