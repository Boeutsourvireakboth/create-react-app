import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";
import multer from "multer";
import { v2 as cloudinary } from "cloudinary";
import { HttpError } from "../utils/httpError.js";

const backendRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const root = path.resolve(backendRoot, process.env.UPLOAD_DIR || "public/uploads");
const storageMode = process.env.IMAGE_STORAGE || "local";
const allowedTypes = new Set(["image/jpeg", "image/png", "image/webp", "image/avif", "image/gif"]);

if (storageMode === "cloudinary") {
    cloudinary.config({
        cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
        api_key: process.env.CLOUDINARY_API_KEY,
        api_secret: process.env.CLOUDINARY_API_SECRET,
        secure: true,
    });
}

const storage = storageMode === "cloudinary"
    ? multer.memoryStorage()
    : multer.diskStorage({
        destination: async (_req, _file, callback) => {
            try {
                await fs.mkdir(root, { recursive: true });
                callback(null, root);
            } catch (error) {
                callback(error);
            }
        },
        filename: (_req, file, callback) => {
            const extension = path.extname(file.originalname).toLowerCase().replace(/[^.a-z0-9]/g, "");
            callback(null, `${Date.now()}-${crypto.randomUUID()}${extension}`);
        },
    });

export const uploadImage = multer({
    storage,
    limits: { fileSize: 5 * 1024 * 1024, files: 1 },
    fileFilter: (_req, file, callback) => {
        if (!allowedTypes.has(file.mimetype)) {
            callback(new HttpError(400, "Upload a JPG, PNG, WebP, AVIF, or GIF image."));
            return;
        }
        callback(null, true);
    },
});

export async function storeUploadedImage(file) {
    if (!file) throw new HttpError(400, "Choose an image to upload.");
    if (storageMode !== "cloudinary") return `/uploads/${path.basename(file.path)}`;
    if (!process.env.CLOUDINARY_CLOUD_NAME || !process.env.CLOUDINARY_API_KEY || !process.env.CLOUDINARY_API_SECRET) {
        throw new Error("Cloudinary image storage is selected, but its credentials are not configured.");
    }

    return new Promise((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
            { folder: process.env.CLOUDINARY_FOLDER || "fb-restaurant/menu", resource_type: "image" },
            (error, result) => {
                if (error) reject(error);
                else resolve(result.secure_url);
            },
        );
        stream.end(file.buffer);
    });
}

export { root as uploadRoot, storageMode as imageStorageMode };

export function validateImageStorageConfiguration() {
    if (!["local", "cloudinary"].includes(storageMode)) {
        throw new Error("IMAGE_STORAGE must be either 'local' or 'cloudinary'.");
    }
    if (storageMode === "cloudinary" && (
        !process.env.CLOUDINARY_CLOUD_NAME
        || !process.env.CLOUDINARY_API_KEY
        || !process.env.CLOUDINARY_API_SECRET
    )) {
        throw new Error("Configure CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET.");
    }
}
