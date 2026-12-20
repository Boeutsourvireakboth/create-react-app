import crypto from "node:crypto";
import express from "express";
import {
    appendActivityOnly,
    createCategory,
    createLabel,
    createProduct,
    deleteCategory,
    deleteLabel,
    deleteProduct,
    listActivity,
    listCategories,
    listLabels,
    listProducts,
    restoreProduct,
    updateCategory,
    updateLabel,
    updateProduct,
} from "../models/menuModel.js";
import { requireAdmin } from "../middleware/requireAdmin.js";
import { storeUploadedImage, uploadImage } from "../config/imageStorage.js";
import { HttpError } from "../utils/httpError.js";
import { getSiteContent, updateSiteContent } from "../models/siteContentModel.js";

export const menuRouter = express.Router();
const recentlyDeleted = new Map();
const undoWindowMs = 30 * 60 * 1000;

function actorName(req) {
    return req.admin?.username || "Restaurant Admin";
}

menuRouter.get("/items", async (_req, res) => {
    res.json(await listProducts());
});

menuRouter.post("/items", requireAdmin, async (req, res) => {
    res.status(201).json(await createProduct(req.body, "Created"));
});

menuRouter.put("/items/:id", requireAdmin, async (req, res) => {
    res.json(await updateProduct(req.params.id, req.body, actorName(req)));
});

menuRouter.delete("/items/:id", requireAdmin, async (req, res) => {
    const item = await deleteProduct(req.params.id, actorName(req));
    recentlyDeleted.set(item.id, { item, expiresAt: Date.now() + undoWindowMs });
    res.json({ success: true, item });
});

menuRouter.post("/items/:id/restore", requireAdmin, async (req, res) => {
    const entry = recentlyDeleted.get(req.params.id);
    if (!entry || entry.expiresAt < Date.now()) {
        recentlyDeleted.delete(req.params.id);
        throw new HttpError(404, "This item is no longer available to restore.");
    }
    const item = await restoreProduct(entry.item);
    recentlyDeleted.delete(req.params.id);
    res.status(201).json(item);
});

menuRouter.get("/categories", async (_req, res) => {
    res.json(await listCategories());
});

menuRouter.post("/categories", requireAdmin, async (req, res) => {
    res.status(201).json(await createCategory(req.body, actorName(req)));
});

menuRouter.put("/categories/:id", requireAdmin, async (req, res) => {
    res.json(await updateCategory(req.params.id, req.body, actorName(req)));
});

menuRouter.delete("/categories/:id", requireAdmin, async (req, res) => {
    await deleteCategory(req.params.id, actorName(req));
    res.json({ success: true });
});

menuRouter.get("/labels", async (_req, res) => {
    res.json(await listLabels());
});

menuRouter.get("/site-content", async (_req, res) => {
    res.json(await getSiteContent());
});

menuRouter.put("/site-content", requireAdmin, async (req, res) => {
    res.json(await updateSiteContent(req.body, actorName(req)));
});

menuRouter.post("/labels", requireAdmin, async (req, res) => {
    res.status(201).json(await createLabel(req.body, actorName(req)));
});

menuRouter.put("/labels/:id", requireAdmin, async (req, res) => {
    res.json(await updateLabel(req.params.id, req.body, actorName(req)));
});

menuRouter.delete("/labels/:id", requireAdmin, async (req, res) => {
    await deleteLabel(req.params.id, actorName(req));
    res.json({ success: true });
});

menuRouter.get("/activity", requireAdmin, async (_req, res) => {
    res.json(await listActivity());
});

menuRouter.post("/upload", requireAdmin, uploadImage.single("image"), async (req, res) => {
    const image = await storeUploadedImage(req.file);
    res.status(201).json({ image });
});

menuRouter.post("/activity", requireAdmin, async (req, res) => {
    const type = String(req.body?.type || "Updated").trim();
    const name = String(req.body?.name || "Menu").trim();
    await appendActivityOnly(type, { name, category: req.body?.category || null }, actorName(req));
    res.status(201).json({ id: crypto.randomUUID(), type, name });
});
