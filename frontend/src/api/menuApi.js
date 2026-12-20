const API_BASE = (import.meta.env.VITE_API_BASE_URL || "").replace(/\/+$/, "");

function apiUrl(path) {
    return `${API_BASE}${path}`;
}

async function request(path, options = {}) {
    const response = await fetch(apiUrl(path), {
        ...options,
        credentials: "include",
        headers: options.body instanceof FormData
            ? options.headers
            : { ...(options.body ? { "Content-Type": "application/json" } : {}), ...options.headers },
    });
    const data = response.status === 204 ? null : await response.json();
    if (!response.ok) throw new Error(data?.error || "The request could not be completed.");
    return data;
}

function normalizeItems(items) {
    return items.map((item) => ({
        ...item,
        image: API_BASE && item.image?.startsWith("/uploads/")
            ? `${API_BASE}${item.image}`
            : item.image,
    }));
}

export async function getMenuItems() {
    return normalizeItems(await request("/api/items"));
}

export function getCategories() {
    return request("/api/categories");
}

export function getLabels() {
    return request("/api/labels");
}

export function getSiteContent() {
    return request("/api/site-content");
}

export function sendContactMessage(submission) {
    return request("/api/contact", {
        method: "POST",
        body: JSON.stringify(submission),
    });
}

export function requestReservation(submission) {
    return request("/api/reservations", {
        method: "POST",
        body: JSON.stringify(submission),
    });
}

export function getActivity() {
    return request("/api/activity");
}

export async function getAdminSession() {
    try {
        return await request("/api/admin/session");
    } catch (error) {
        if (error.message === "Authentication required." || error.message.includes("session has expired")) return null;
        throw error;
    }
}

export function adminLogin(username, password) {
    return request("/api/admin/login", {
        method: "POST",
        body: JSON.stringify({ username, password }),
    });
}

export function adminLogout() {
    return request("/api/admin/logout", { method: "POST" });
}

export function createMenuItem(item) {
    return request("/api/items", { method: "POST", body: JSON.stringify(item) });
}

export function updateMenuItem(id, item) {
    return request(`/api/items/${encodeURIComponent(id)}`, {
        method: "PUT",
        body: JSON.stringify(item),
    });
}

export function deleteMenuItem(id) {
    return request(`/api/items/${encodeURIComponent(id)}`, { method: "DELETE" });
}

export function restoreMenuItem(id) {
    return request(`/api/items/${encodeURIComponent(id)}/restore`, { method: "POST" });
}

export function createCategory(category) {
    return request("/api/categories", { method: "POST", body: JSON.stringify(category) });
}

export function updateCategory(id, category) {
    return request(`/api/categories/${encodeURIComponent(id)}`, {
        method: "PUT",
        body: JSON.stringify(category),
    });
}

export function deleteCategory(id) {
    return request(`/api/categories/${encodeURIComponent(id)}`, { method: "DELETE" });
}

export function createLabel(label) {
    return request("/api/labels", { method: "POST", body: JSON.stringify(label) });
}

export function updateLabel(id, label) {
    return request(`/api/labels/${encodeURIComponent(id)}`, {
        method: "PUT",
        body: JSON.stringify(label),
    });
}

export function deleteLabel(id) {
    return request(`/api/labels/${encodeURIComponent(id)}`, { method: "DELETE" });
}

export function updateSiteContent(content) {
    return request("/api/site-content", { method: "PUT", body: JSON.stringify(content) });
}

export async function uploadMenuImage(file) {
    const formData = new FormData();
    formData.append("image", file);
    const result = await request("/api/upload", { method: "POST", body: formData });
    return result.image;
}
