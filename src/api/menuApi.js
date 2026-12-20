export async function getMenuItems() {
    const response = await fetch("/api/items");
    if (!response.ok) throw new Error("Could not load menu items.");
    return response.json();
}

export async function getCategories() {
    const response = await fetch("/api/categories");
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Could not load categories.");
    return data;
}

function authHeaders() {
    const token = window.sessionStorage.getItem("adminToken");
    return token ? { Authorization: `Bearer ${token}` } : {};
}

export async function adminLogin(username, password) {
    const response = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Login failed.");
    return data.token;
}

export async function createMenuItem(item) {
    const response = await fetch("/api/items", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...authHeaders() },
        body: JSON.stringify(item),
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Could not create item.");
    return data;
}

export async function updateMenuItem(id, item) {
    const response = await fetch(`/api/items/${encodeURIComponent(id)}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json", ...authHeaders() },
        body: JSON.stringify(item),
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Could not update item.");
    return data;
}

export async function createCategory(category) {
    const response = await fetch("/api/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...authHeaders() },
        body: JSON.stringify(category),
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Could not create category.");
    return data;
}

export async function updateCategory(id, category) {
    const response = await fetch(`/api/categories/${encodeURIComponent(id)}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json", ...authHeaders() },
        body: JSON.stringify(category),
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Could not update category.");
    return data;
}

export async function deleteCategory(id) {
    const response = await fetch(`/api/categories/${encodeURIComponent(id)}`, {
        method: "DELETE",
        headers: authHeaders(),
    });
    const data = response.status === 204 ? null : await response.json();
    if (!response.ok) throw new Error(data?.error || "Could not delete category.");
}

export async function deleteMenuItem(id) {
    const response = await fetch(`/api/items/${encodeURIComponent(id)}`, { method: "DELETE", headers: authHeaders() });
    if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || "Could not delete item.");
    }
}

export async function restoreMenuItem(id) {
    const response = await fetch(`/api/items/${encodeURIComponent(id)}/restore`, {
        method: "POST",
        headers: authHeaders(),
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Could not restore item.");
    return data;
}

export async function getActivity() {
    const response = await fetch("/api/activity");
    if (!response.ok) throw new Error("Could not load recent activity.");
    return response.json();
}

export async function uploadMenuImage(file) {
    const formData = new FormData();
    formData.append("image", file);
    const response = await fetch("/api/upload", { method: "POST", headers: authHeaders(), body: formData });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Could not upload image.");
    return data.url;
}
