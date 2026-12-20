import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
    createMenuItem,
    createCategory,
    deleteCategory,
    deleteMenuItem,
    getCategories,
    getLabels,
    getSiteContent,
    getActivity,
    getMenuItems,
    adminLogout,
    createLabel,
    updateLabel,
    deleteLabel,
    updateSiteContent,
    restoreMenuItem,
    updateMenuItem,
    updateCategory,
    uploadMenuImage,
} from "../api/menuApi";
import { APP_CONFIG } from "../config/brand";
import { MENU_LABELS, MENU_TYPES } from "../config/menuOptions";
import { DEFAULT_SITE_CONTENT } from "@the-fb-restaurant/shared";

const emptyForm = {
    id: "",
    name: "",
    khmerName: "",
    price: "",
    description: "",
    image: "",
    category: "Main Courses",
    menuType: "Food",
    status: "Available",
    additionalInfo: "",
    specialLabels: [],
};

const pageLoadTime = Date.now();

function greetingFor(hour) {
    if (hour < 12) return "Good morning";
    if (hour < 18) return "Good afternoon";
    return "Good evening";
}

function relativeTime(timestamp) {
    const seconds = Math.round((new Date(timestamp).getTime() - Date.now()) / 1000);
    const formatter = new Intl.RelativeTimeFormat(undefined, { numeric: "auto" });
    if (Math.abs(seconds) < 60) return formatter.format(seconds, "second");
    if (Math.abs(seconds) < 3600) return formatter.format(Math.round(seconds / 60), "minute");
    if (Math.abs(seconds) < 86400) return formatter.format(Math.round(seconds / 3600), "hour");
    return formatter.format(Math.round(seconds / 86400), "day");
}

function isNoise(entry) {
    return /test|seed|system|demo/i.test(`${entry.name || ""} ${entry.type || ""} ${entry.actor || ""}`);
}

function activityVerb(type) {
    if (type === "Created") return "added";
    if (type === "Deleted") return "removed";
    if (type === "Restored") return "restored";
    if (type === "Category added") return "added category";
    if (type === "Category updated") return "updated category";
    if (type === "Category deleted") return "removed category";
    return "updated";
}

function itemLabels(item) {
    if (Array.isArray(item.specialLabels)) return item.specialLabels;
    const text = `${item.additionalInfo || ""} ${item.category || ""}`.toLowerCase();
    return MENU_LABELS.filter(({ value }) => {
        const key = value.toLowerCase();
        return text.includes(key) || (value === "Chef's Recommendation" && text.includes("chef recommendation"));
    }).map(({ value }) => value);
}

function priceWarning(items, form, editing) {
    const peers = items.filter((item) => item.category === form.category && item.id !== editing?.id);
    if (!peers.length || !Number(form.price)) return "";
    const average = peers.reduce((sum, item) => sum + Number(item.price || 0), 0) / peers.length;
    return Number(form.price) < average * 0.5
        ? `This is much lower than the ${form.category} average of $${average.toFixed(2)}. Double-check the price.`
        : "";
}

function timeSinceSync(timestamp) {
    if (!timestamp) return "Not synced yet";
    const minutes = Math.floor((Date.now() - timestamp.getTime()) / 60000);
    return minutes < 1 ? "Synced just now" : `Synced ${minutes} min ago`;
}

export function AdminDashboard({ navigate, onSessionEnd }) {
    const [items, setItems] = useState([]);
    const [categories, setCategories] = useState([]);
    const [labels, setLabels] = useState([]);
    const [siteContent, setSiteContent] = useState(DEFAULT_SITE_CONTENT);
    const [activity, setActivity] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");
    const [undoItem, setUndoItem] = useState(null);
    const [view, setView] = useState("overview");
    const [search, setSearch] = useState("");
    const [category, setCategory] = useState("All categories");
    const [menuTypeFilter, setMenuTypeFilter] = useState("All");
    const [availabilityFilter, setAvailabilityFilter] = useState("All");
    const [sort, setSort] = useState("Newest");
    const [showNoise, setShowNoise] = useState(false);
    const [drawerOpen, setDrawerOpen] = useState(false);
    const [editing, setEditing] = useState(null);
    const [deleting, setDeleting] = useState(null);
    const [categoryEditor, setCategoryEditor] = useState(null);
    const [categoryError, setCategoryError] = useState("");
    const [labelEditor, setLabelEditor] = useState(null);
    const [labelError, setLabelError] = useState("");
    const [settingsSaving, setSettingsSaving] = useState(false);
    const [settingsError, setSettingsError] = useState("");
    const [deletingCategory, setDeletingCategory] = useState(null);
    const [form, setForm] = useState(emptyForm);
    const [saving, setSaving] = useState(false);
    const [busyItem, setBusyItem] = useState("");
    const [uploading, setUploading] = useState(false);
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
    const [userMenuOpen, setUserMenuOpen] = useState(false);
    const [darkMode, setDarkMode] = useState(() => localStorage.getItem("admin-theme") === "dark");
    const [lastSynced, setLastSynced] = useState(null);
    const [lowResolutionIds, setLowResolutionIds] = useState(() => new Set());
    const searchRef = useRef(null);
    const restoreTimerRef = useRef(null);
    const openCreateRef = useRef(null);

    useEffect(() => {
        let mounted = true;
        Promise.all([getMenuItems(), getActivity(), getCategories(), getLabels(), getSiteContent()])
            .then(([nextItems, nextActivity, nextCategories, nextLabels, nextContent]) => {
                if (!mounted) return;
                setItems(nextItems);
                setActivity(nextActivity);
                setCategories(nextCategories);
                setLabels(nextLabels);
                setSiteContent(nextContent);
                setLastSynced(new Date());
                setError("");
            })
            .catch((loadError) => {
                if (mounted) setError(loadError.message);
            })
            .finally(() => {
                if (mounted) setLoading(false);
            });
        return () => { mounted = false; };
    }, []);

    useEffect(() => {
        if (!notice) return undefined;
        const timer = window.setTimeout(() => setNotice(""), undoItem ? 9000 : 4500);
        return () => window.clearTimeout(timer);
    }, [notice, undoItem]);

    useEffect(() => () => window.clearTimeout(restoreTimerRef.current), []);

    useEffect(() => {
        function handleShortcut(event) {
            const target = event.target;
            const isTyping = target instanceof HTMLElement
                && (target.isContentEditable || /INPUT|TEXTAREA|SELECT/.test(target.tagName));
            if (event.key === "Escape") {
                setDrawerOpen(false);
                setDeleting(null);
                setUserMenuOpen(false);
                return;
            }
            if (isTyping || event.metaKey || event.ctrlKey || event.altKey) return;
            if (event.key.toLowerCase() === "n") {
                event.preventDefault();
                openCreateRef.current?.();
            } else if (event.key === "/") {
                event.preventDefault();
                searchRef.current?.focus();
            }
        }
        window.addEventListener("keydown", handleShortcut);
        return () => window.removeEventListener("keydown", handleShortcut);
    }, []);

    useEffect(() => {
        localStorage.setItem("admin-theme", darkMode ? "dark" : "light");
    }, [darkMode]);

    const categoryNames = useMemo(
        () => ["All categories", ...new Set(items.map((item) => item.category).filter(Boolean))],
        [items],
    );

    const filteredItems = useMemo(() => items.filter((item) => {
        const searchable = `${item.name} ${item.khmerName} ${item.id} ${item.category}`.toLowerCase();
        const matchesSearch = searchable.includes(search.toLowerCase().trim());
        const matchesCategory = category === "All categories" || item.category === category;
        const matchesMenuType = menuTypeFilter === "All" || item.menuType === menuTypeFilter;
        const matchesAvailability = availabilityFilter === "All" || item.status === availabilityFilter;
        return matchesSearch && matchesCategory && matchesMenuType && matchesAvailability;
    }), [items, search, category, menuTypeFilter, availabilityFilter]);

    const sortedItems = useMemo(() => {
        const result = [...filteredItems];
        if (sort === "Name A–Z") return result.sort((a, b) => a.name.localeCompare(b.name));
        if (sort === "Price low") return result.sort((a, b) => Number(a.price) - Number(b.price));
        if (sort === "Price high") return result.sort((a, b) => Number(b.price) - Number(a.price));
        return result;
    }, [filteredItems, sort]);

    async function refreshData(showLoading = false) {
        if (showLoading) setLoading(true);
        setError("");
        try {
            const [nextItems, nextActivity, nextCategories, nextLabels, nextContent] = await Promise.all([getMenuItems(), getActivity(), getCategories(), getLabels(), getSiteContent()]);
            setItems(nextItems);
            setActivity(nextActivity);
            setCategories(nextCategories);
            setLabels(nextLabels);
            setSiteContent(nextContent);
            setLastSynced(new Date());
        } catch (loadError) {
            setError(loadError.message);
        } finally {
            if (showLoading) setLoading(false);
        }
    }

    function openItems(filters = {}) {
        setView("items");
        setAvailabilityFilter(filters.status || "All");
        setCategory(filters.category || "All categories");
        setMenuTypeFilter("All");
        setSidebarOpen(false);
    }

    const openCreate = useCallback(() => {
        setEditing(null);
        const menuType = "Food";
        const firstCategory = categories.find((entry) => entry.type === menuType && entry.name === "Main Courses")
            || categories.find((entry) => entry.type === menuType);
        setForm({ ...emptyForm, id: `item-${crypto.randomUUID().slice(0, 8)}`, category: firstCategory?.name || "Other Food" });
        setDrawerOpen(true);
        setError("");
    }, [categories]);

    useEffect(() => {
        openCreateRef.current = openCreate;
    }, [openCreate]);

    function openEdit(item) {
        setEditing(item);
        setForm({ ...item, specialLabels: itemLabels(item), menuType: item.menuType || "Food", price: String(item.price) });
        setDrawerOpen(true);
        setError("");
    }

    function closeDrawer() {
        if (saving || uploading) return;
        setDrawerOpen(false);
        setEditing(null);
        setForm(emptyForm);
        setError("");
    }

    async function handleUpload(event) {
        const file = event.target.files?.[0];
        if (!file) return;
        setUploading(true);
        setError("");
        try {
            const url = await uploadMenuImage(file);
            setForm((current) => ({ ...current, image: url }));
        } catch (uploadError) {
            setError(uploadError.message);
        } finally {
            setUploading(false);
        }
    }

    async function handleSubmit(event) {
        event.preventDefault();
        setSaving(true);
        setError("");
        try {
            const payload = { ...form, price: Number(form.price) };
            if (editing) {
                await updateMenuItem(editing.id, payload);
                setNotice(`${form.name} updated.`);
            } else {
                await createMenuItem(payload);
                setNotice(`${form.name} added to the menu.`);
            }
            setDrawerOpen(false);
            setEditing(null);
            setForm(emptyForm);
            await refreshData();
        } catch (saveError) {
            setError(saveError.message);
        } finally {
            setSaving(false);
        }
    }

    async function toggleAvailability(item) {
        const status = item.status === "Available" ? "Unavailable" : "Available";
        setBusyItem(item.id);
        setError("");
        try {
            await updateMenuItem(item.id, { ...item, status });
            setNotice(`${item.name} marked ${status.toLowerCase()}.`);
            await refreshData();
        } catch (updateError) {
            setError(updateError.message);
        } finally {
            setBusyItem("");
        }
    }

    async function confirmDelete() {
        if (!deleting) return;
        setSaving(true);
        setError("");
        try {
            const removedItem = deleting;
            await deleteMenuItem(removedItem.id);
            setDeleting(null);
            setUndoItem(removedItem);
            setNotice(`${removedItem.name} removed. You can undo this for 10 seconds.`);
            window.clearTimeout(restoreTimerRef.current);
            restoreTimerRef.current = window.setTimeout(() => setUndoItem(null), 9000);
            await refreshData();
        } catch (deleteError) {
            setError(deleteError.message);
        } finally {
            setSaving(false);
        }
    }

    async function undoDelete() {
        if (!undoItem) return;
        try {
            await restoreMenuItem(undoItem.id);
            setUndoItem(null);
            window.clearTimeout(restoreTimerRef.current);
            setNotice(`${undoItem.name} restored.`);
            await refreshData();
        } catch (restoreError) {
            setError(restoreError.message);
            setUndoItem(null);
        }
    }

    function openCategoryEditor(categoryToEdit = null, type = "Food") {
        setCategoryError("");
        setCategoryEditor(categoryToEdit
            ? { id: categoryToEdit.id, name: categoryToEdit.name, type: categoryToEdit.type }
            : { id: "", name: "", type });
    }

    async function handleCategorySubmit(event) {
        event.preventDefault();
        setCategoryError("");
        try {
            if (categoryEditor.id) {
                await updateCategory(categoryEditor.id, { name: categoryEditor.name, type: categoryEditor.type });
                setNotice(`${categoryEditor.name} category updated.`);
            } else {
                await createCategory({ name: categoryEditor.name, type: categoryEditor.type });
                setNotice(`${categoryEditor.name} category added.`);
            }
            setCategoryEditor(null);
            await refreshData();
        } catch (saveError) {
            setCategoryError(saveError.message);
        }
    }

    async function handleCategoryDelete() {
        if (!deletingCategory) return;
        try {
            await deleteCategory(deletingCategory.id);
            setNotice(`${deletingCategory.name} category deleted.`);
            setDeletingCategory(null);
            await refreshData();
        } catch (deleteError) {
            setCategoryError(deleteError.message);
        }
    }

    async function handleLabelSubmit(event) {
        event.preventDefault();
        setLabelError("");
        try {
            if (labelEditor.id) {
                await updateLabel(labelEditor.id, labelEditor);
                setNotice(`${labelEditor.name} label updated.`);
            } else {
                await createLabel(labelEditor);
                setNotice(`${labelEditor.name} label added.`);
            }
            setLabelEditor(null);
            await refreshData();
        } catch (saveError) {
            setLabelError(saveError.message);
        }
    }

    async function handleLabelDelete(label) {
        try {
            await deleteLabel(label.id);
            setNotice(`${label.name} label deleted.`);
            await refreshData();
        } catch (deleteError) {
            setLabelError(deleteError.message);
        }
    }

    async function handleSettingsSubmit(event) {
        event.preventDefault();
        setSettingsSaving(true);
        setSettingsError("");
        try {
            const updated = await updateSiteContent(siteContent);
            setSiteContent(updated);
            setNotice("Website content saved.");
        } catch (saveError) {
            setSettingsError(saveError.message);
        } finally {
            setSettingsSaving(false);
        }
    }

    async function logout() {
        try {
            await adminLogout();
            onSessionEnd?.();
            sessionStorage.removeItem("adminToken");
            sessionStorage.removeItem("adminSession");
            sessionStorage.removeItem("adminName");
            navigate("/admin/login");
        } catch (logoutError) {
            setError(`Could not sign out: ${logoutError.message}`);
        }
    }

    function handleImageLoad(itemId, event) {
        if (event.currentTarget.naturalWidth >= 720) return;
        setLowResolutionIds((current) => new Set(current).add(itemId));
    }

    function handleImageError(itemId) {
        setLowResolutionIds((current) => new Set(current).add(itemId));
    }

    const availableCount = items.filter((item) => item.status === "Available").length;
    const unavailableCount = items.length - availableCount;
    const averagePrice = items.length
        ? items.reduce((sum, item) => sum + Number(item.price || 0), 0) / items.length
        : 0;
    const cheapestItem = [...items].sort((a, b) => Number(a.price) - Number(b.price))[0];
    const expensiveItem = [...items].sort((a, b) => Number(b.price) - Number(a.price))[0];
    const missingImageCount = items.filter((item) => !item.image || lowResolutionIds.has(item.id)).length;
    const missingDescriptionCount = items.filter((item) => !item.description?.trim() || item.description.trim().length < 15).length;
    const hiddenActivityCount = activity.filter(isNoise).length;
    const displayedActivity = activity.filter((entry) => showNoise || !isNoise(entry));
    const adminName = sessionStorage.getItem("adminName") || "Restaurant Admin";
    const currentHour = new Date(pageLoadTime).getHours();
    const completionFields = items.reduce((count, item) => count + [
        item.name?.trim(),
        item.image?.trim(),
        item.description?.trim().length >= 15,
        item.category?.trim(),
        item.additionalInfo?.trim(),
    ].filter(Boolean).length, 0);
    const completionTotal = items.length * 5;
    const completeness = completionTotal ? Math.round((completionFields / completionTotal) * 100) : 100;
    const attention = items.flatMap((item) => {
        const reasons = [];
        if (!item.image) reasons.push("Image missing");
        else if (lowResolutionIds.has(item.id)) reasons.push("Low-resolution image");
        if (!item.description?.trim()) reasons.push("Description missing");
        else if (item.description.trim().length < 15) reasons.push("Description is very short");
        if (!item.additionalInfo?.trim()) reasons.push("Dietary/allergen notes missing");
        if (item.status === "Unavailable" && item.statusChangedAt
            && pageLoadTime - new Date(item.statusChangedAt).getTime() > 7 * 86400000) {
            reasons.push("Unavailable for over 7 days");
        }
        return reasons.length ? [{ item, reasons }] : [];
    });
    const categoryCounts = categories.map((entry) => ({
        ...entry,
        count: items.filter((item) => item.category === entry.name).length,
    })).filter((entry) => entry.count > 0).sort((a, b) => b.count - a.count);
    const priceWarningMessage = priceWarning(items, form, editing);

    function handleGlobalSearch(value) {
        setSearch(value);
        if (value) setView("items");
    }

    const shellClass = `admin-shell${sidebarCollapsed ? " sidebar-collapsed" : ""}`;

    return (
        <div className={shellClass} data-theme={darkMode ? "dark" : "light"}>
            <aside className={`admin-sidebar ${sidebarOpen ? "open" : ""}`}>
                <button type="button" className="admin-brand" onClick={() => navigate("/")}>
                    <span>F&amp;B</span>
                    <strong>{APP_CONFIG.appName}</strong>
                </button>
                <nav className="admin-nav" aria-label="Admin navigation">
                    <p>Workspace</p>
                    <button type="button" className={view === "overview" ? "active" : ""} onClick={() => { setView("overview"); setSidebarOpen(false); }}>
                        <i aria-hidden="true">⌂</i><span className="admin-nav-label">Overview</span>
                    </button>
                    <button type="button" className={view === "items" ? "active" : ""} onClick={() => openItems()}>
                        <i aria-hidden="true">≡</i><span className="admin-nav-label">Menu items</span><span>{items.length}</span>
                    </button>
                    <button type="button" className={view === "categories" ? "active" : ""} onClick={() => { setView("categories"); setSidebarOpen(false); }}>
                        <i aria-hidden="true">▦</i><span className="admin-nav-label">Categories</span><span>{categories.length}</span>
                    </button>
                    <button type="button" className={view === "labels" ? "active" : ""} onClick={() => { setView("labels"); setSidebarOpen(false); }}>
                        <i aria-hidden="true">✦</i><span className="admin-nav-label">Special labels</span><span>{labels.length}</span>
                    </button>
                    <button type="button" className={view === "settings" ? "active" : ""} onClick={() => { setView("settings"); setSidebarOpen(false); }}>
                        <i aria-hidden="true">⚙</i><span className="admin-nav-label">Website settings</span>
                    </button>
                </nav>
                <div className="admin-sidebar-footer">
                    <span className="admin-avatar">{adminName.slice(0, 2).toUpperCase()}</span>
                    <div><strong>{adminName}</strong><small>Menu manager</small></div>
                </div>
            </aside>

            {sidebarOpen && <button type="button" className="admin-backdrop" aria-label="Close navigation" onClick={() => setSidebarOpen(false)} />}

            <div className="admin-main">
                <header className="admin-topbar">
                    <button
                        type="button"
                        className="admin-menu-button"
                        aria-label={sidebarOpen ? "Close navigation" : "Open navigation"}
                        onClick={() => setSidebarOpen((open) => !open)}
                    >☰</button>
                    <button
                        type="button"
                        className="admin-collapse-button"
                        aria-label={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
                        onClick={() => setSidebarCollapsed((collapsed) => !collapsed)}
                    >☰</button>
                    <div className="admin-breadcrumb"><small>{APP_CONFIG.appName}</small><strong>{view === "overview" ? "Overview" : view === "categories" ? "Categories" : view === "labels" ? "Special labels" : view === "settings" ? "Website settings" : "Menu items"}</strong></div>
                    <label className="admin-global-search">
                        <span aria-hidden="true">⌕</span>
                        <input
                            ref={searchRef}
                            aria-label="Search menu items"
                            value={search}
                            onChange={(event) => handleGlobalSearch(event.target.value)}
                            placeholder="Search menu items"
                        />
                        <kbd>/</kbd>
                    </label>
                    <span className="admin-sync-status" title={lastSynced?.toLocaleString() || "Not synced yet"}><i />{timeSinceSync(lastSynced)}</span>
                    <button
                        type="button"
                        className="admin-theme-toggle"
                        aria-label={darkMode ? "Switch to light mode" : "Switch to dark mode"}
                        aria-pressed={darkMode}
                        title={darkMode ? "Switch to light mode" : "Switch to dark mode"}
                        onClick={() => setDarkMode((dark) => !dark)}
                    >
                        {darkMode ? (
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                <circle cx="12" cy="12" r="4" />
                                <path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42" />
                            </svg>
                        ) : (
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                <path d="M20.985 12.486A9 9 0 1 1 11.514 3.015a7 7 0 0 0 9.471 9.471Z" />
                            </svg>
                        )}
                    </button>
                    <a className="admin-view-site" href="/menu" target="_blank" rel="noreferrer">Preview menu ↗</a>
                    <details className="admin-user-menu" open={userMenuOpen} onToggle={(event) => setUserMenuOpen(event.currentTarget.open)}>
                        <summary aria-label="Open user menu"><span className="admin-avatar">{adminName.slice(0, 2).toUpperCase()}</span><span className="admin-user-name">{adminName}</span><b aria-hidden="true">⌄</b></summary>
                        <div className="admin-user-popover">
                            <strong>{adminName}</strong>
                            <button type="button" onClick={logout}>Sign out</button>
                        </div>
                    </details>
                </header>

                <main className="admin-content">
                    {notice && (
                        <div className="admin-toast success" role="status">
                            <span>{notice}</span>
                            {undoItem && <button type="button" onClick={undoDelete}>Undo</button>}
                            <button type="button" aria-label="Dismiss notification" onClick={() => setNotice("")}>×</button>
                        </div>
                    )}
                    {error && (
                        <div className="admin-error-state" role="alert">
                            <div><strong>We couldn’t load the menu data.</strong><p>{error}</p></div>
                            <button type="button" onClick={() => refreshData(true)}>Try again</button>
                        </div>
                    )}

                    {view === "overview" ? (
                        <>
                            <div className="admin-page-heading">
                                <div><p>Restaurant overview</p><h1>{greetingFor(currentHour)}, {adminName.split(/\s+/)[0]}.</h1><span>Here’s how your menu is looking today.</span></div>
                                <button type="button" className="admin-primary" onClick={openCreate}><span aria-hidden="true">+</span> Add menu item <kbd>N</kbd></button>
                            </div>

                            {loading ? (
                                <div className="admin-stats" aria-label="Loading menu summary">
                                    {[0, 1, 2, 3].map((card) => <div className="admin-skeleton-stat" key={card}><i /><span /><b /></div>)}
                                </div>
                            ) : (
                                <section className="admin-stats" aria-label="Menu summary">
                                    <button type="button" className="admin-stat" onClick={() => openItems()}>
                                        <span className="stat-icon">▤</span>
                                        <span><small>Total menu items</small><strong>{items.length}</strong><em>Avg. price ${averagePrice.toFixed(2)}</em></span>
                                    </button>
                                    <button type="button" className="admin-stat" onClick={() => openItems({ category: categoryCounts[0]?.name || "All categories" })}>
                                        <span className="stat-icon">⌗</span>
                                        <span><small>Categories</small><strong>{categoryCounts.length}</strong><em>{categoryCounts[0]?.name || "No categories"} leads</em></span>
                                    </button>
                                    <button type="button" className="admin-stat" onClick={() => openItems({ status: "Available" })}>
                                        <span className="stat-icon available">✓</span>
                                        <span><small>Available</small><strong>{availableCount}</strong><em>Ready to order</em></span>
                                    </button>
                                    <button type="button" className={`admin-stat ${unavailableCount ? "has-unavailable" : ""}`} onClick={() => openItems({ status: "Unavailable" })}>
                                        <span className="stat-icon unavailable">–</span>
                                        <span><small>Unavailable</small><strong>{unavailableCount}</strong><em>{unavailableCount ? "Needs a quick review" : "Everything is on"}</em></span>
                                    </button>
                                </section>
                            )}

                            <div className="admin-metric-strip">
                                <div><small>Lowest priced</small><strong>{cheapestItem ? `${cheapestItem.name} · $${Number(cheapestItem.price).toFixed(2)}` : "—"}</strong></div>
                                <div><small>Highest priced</small><strong>{expensiveItem ? `${expensiveItem.name} · $${Number(expensiveItem.price).toFixed(2)}` : "—"}</strong></div>
                                <div><small>Needs a refresh</small><strong>{missingImageCount} image{missingImageCount === 1 ? "" : "s"} · {missingDescriptionCount} description{missingDescriptionCount === 1 ? "" : "s"}</strong></div>
                            </div>

                            <section className="admin-overview-grid">
                                <div className="admin-panel admin-recent-panel">
                                    <div className="admin-panel-heading">
                                        <div><small>Your current menu</small><h2>Recently added</h2></div>
                                        <button type="button" onClick={() => openItems()}>All menu items <span>→</span></button>
                                    </div>
                                    {loading ? (
                                        <div className="admin-list-skeleton">{[0, 1, 2, 3].map((row) => <i key={row} />)}</div>
                                    ) : items.length ? (
                                        <div className="admin-recent">
                                            {items.slice(0, 5).map((item) => (
                                                <div className="admin-recent-row" key={item.id}>
                                                    <img src={item.image} alt="" onLoad={(event) => handleImageLoad(item.id, event)} onError={() => handleImageError(item.id)} />
                                                    <button type="button" className="admin-recent-item" onClick={() => openEdit(item)}>
                                                        <strong>{item.name}</strong><small>{item.category} · ${Number(item.price).toFixed(2)}</small>
                                                    </button>
                                                    <button
                                                        type="button"
                                                        role="switch"
                                                        aria-checked={item.status === "Available"}
                                                        aria-label={`${item.name}: ${item.status}. Toggle availability`}
                                                        className={`admin-switch ${item.status === "Available" ? "on" : ""}`}
                                                        disabled={busyItem === item.id}
                                                        onClick={() => toggleAvailability(item)}
                                                    ><i /></button>
                                                    <details className="admin-row-menu">
                                                        <summary aria-label={`Actions for ${item.name}`}>···</summary>
                                                        <div><button type="button" onClick={() => openEdit(item)}>Quick edit</button><button type="button" onClick={() => setDeleting(item)}>Delete item</button></div>
                                                    </details>
                                                </div>
                                            ))}
                                        </div>
                                    ) : <div className="admin-empty-state"><strong>Your menu is ready to grow.</strong><p>Add your first dish to get started.</p><button type="button" onClick={openCreate}>Add a menu item</button></div>}
                                </div>

                                <div className="admin-panel admin-activity-panel">
                                    <div className="admin-panel-heading">
                                        <div><small>Updates</small><h2>Recent activity</h2></div>
                                        <label className="admin-activity-filter"><input type="checkbox" checked={showNoise} onChange={(event) => setShowNoise(event.target.checked)} />Show test/system</label>
                                    </div>
                                    {displayedActivity.length ? (
                                        <div className="admin-activity">
                                            {displayedActivity.slice(0, 7).map((entry) => (
                                                <div key={entry.id}>
                                                    <span className={entry.type.toLowerCase()}>{entry.type === "Created" ? "+" : entry.type === "Deleted" ? "−" : "↻"}</span>
                                                    <p><strong>{entry.name}</strong> {activityVerb(entry.type)}{entry.category ? ` to ${entry.category}` : ""} by {entry.actor || "Restaurant Admin"}<time dateTime={entry.time} title={new Date(entry.time).toLocaleString()}>{relativeTime(entry.time)}</time></p>
                                                </div>
                                            ))}
                                        </div>
                                    ) : (
                                        <div className="admin-empty-state compact"><strong>No activity yet</strong><p>Menu changes will appear here.</p>{hiddenActivityCount > 0 && !showNoise && <button type="button" onClick={() => setShowNoise(true)}>Show {hiddenActivityCount} hidden test entr{hiddenActivityCount === 1 ? "y" : "ies"}</button>}</div>
                                    )}
                                </div>

                                <section className="admin-panel admin-category-panel">
                                    <div className="admin-panel-heading"><div><small>Menu mix</small><h2>Items by category</h2></div><span className="panel-caption">{items.length} total</span></div>
                                    <div className="admin-category-chart">
                                        {categoryCounts.length ? categoryCounts.map((entry) => (
                                            <button type="button" key={entry.name} onClick={() => openItems({ category: entry.name })}>
                                                <span><strong>{entry.name}</strong><small>{entry.count}</small></span>
                                                <i><b style={{ width: `${items.length ? (entry.count / items.length) * 100 : 0}%` }} /></i>
                                            </button>
                                        )) : <p className="admin-empty">Add an item to see your menu mix.</p>}
                                    </div>
                                </section>

                                <section className="admin-panel admin-completeness-panel">
                                    <div className="admin-panel-heading"><div><small>Content quality</small><h2>Menu completeness</h2></div><strong className="completeness-score">{completeness}%</strong></div>
                                    <div className="completeness-track"><i style={{ width: `${completeness}%` }} /></div>
                                    <p className="completeness-caption">{attention.length ? `${attention.length} item${attention.length === 1 ? "" : "s"} could use attention.` : "All menu details are filled in."}</p>
                                    <button type="button" className="text-action" onClick={() => document.getElementById("needs-attention")?.scrollIntoView({ behavior: "smooth" })}>Review suggestions ↓</button>
                                </section>

                                <section className="admin-panel admin-attention-panel" id="needs-attention">
                                    <div className="admin-panel-heading"><div><small>Quality checks</small><h2>Needs attention</h2></div><span className="panel-caption">{attention.length} items</span></div>
                                    {attention.length ? (
                                        <div className="admin-attention-list">
                                            {attention.slice(0, 6).map(({ item, reasons }) => (
                                                <button type="button" key={item.id} onClick={() => openEdit(item)}>
                                                    <span className="attention-mark">!</span>
                                                    <span><strong>{item.name}</strong><small>{reasons.join(" · ")}</small></span>
                                                    <b>→</b>
                                                </button>
                                            ))}
                                            {attention.length > 6 && <button type="button" className="text-action" onClick={() => openItems()}>See all {attention.length} items →</button>}
                                        </div>
                                    ) : <p className="admin-empty">Everything looks complete. Nice work.</p>}
                                </section>

                                <section className="admin-panel admin-preview-panel">
                                    <div className="admin-panel-heading"><div><small>Customer view</small><h2>Public menu preview</h2></div><a href="/menu" target="_blank" rel="noreferrer">Open ↗</a></div>
                                    <a className="admin-preview-card" href="/menu" target="_blank" rel="noreferrer">
                                        <div>{items.slice(0, 2).map((item) => <img key={item.id} src={item.image} alt="" />)}</div>
                                        <span><strong>{APP_CONFIG.restaurantName}</strong><small>See how your dishes appear to guests</small></span>
                                        <b>↗</b>
                                    </a>
                                </section>
                            </section>
                        </>
                    ) : view === "categories" ? (
                        <>
                            <div className="admin-page-heading">
                                <div><p>Menu organization</p><h1>Food &amp; drink categories</h1><span>Keep food and drinks organized in their own sections.</span></div>
                                <button type="button" className="admin-primary" onClick={() => openCategoryEditor(null, "Food")}><span aria-hidden="true">+</span> Add category</button>
                            </div>
                            <div className="admin-category-management">
                                {MENU_TYPES.map((type) => (
                                    <section className="admin-panel" key={type}>
                                        <div className="admin-panel-heading">
                                            <div><small>{type === "Food" ? "Kitchen menu" : "Bar menu"}</small><h2>{type} categories</h2></div>
                                            <button type="button" onClick={() => openCategoryEditor(null, type)}>+ Add {type === "Food" ? "food" : "drink"} category</button>
                                        </div>
                                        <div className="admin-category-list">
                                            {categories.filter((entry) => entry.type === type).map((entry) => {
                                                const itemCount = items.filter((item) => item.category === entry.name).length;
                                                return (
                                                    <div className="admin-category-row" key={entry.id}>
                                                        <div><strong>{entry.name}</strong><small>{itemCount} menu item{itemCount === 1 ? "" : "s"}</small></div>
                                                        <button type="button" onClick={() => openCategoryEditor(entry)}>Edit</button>
                                                        <button type="button" disabled={itemCount > 0} title={itemCount ? "Move or reassign items before deleting this category." : "Delete category"} onClick={() => { setCategoryError(""); setDeletingCategory(entry); }}>Delete</button>
                                                    </div>
                                                );
                                            })}
                                            {!categories.some((entry) => entry.type === type) && <p className="admin-empty">No categories yet. Add one to organize this menu.</p>}
                                        </div>
                                    </section>
                                ))}
                            </div>
                        </>
                    ) : view === "labels" ? (
                        <>
                            <div className="admin-page-heading">
                                <div><p>Menu organization</p><h1>Special labels</h1><span>Manage the badges that highlight dishes on the customer menu.</span></div>
                                <button type="button" className="admin-primary" onClick={() => { setLabelError(""); setLabelEditor({ id: "", name: "", badge: "" }); }}><span aria-hidden="true">+</span> Add label</button>
                            </div>
                            <section className="admin-panel">
                                <div className="admin-panel-heading"><div><small>Menu highlights</small><h2>{labels.length} label{labels.length === 1 ? "" : "s"}</h2></div></div>
                                <div className="admin-category-list">
                                    {labels.map((label) => {
                                        const itemCount = items.filter((item) => itemLabels(item).includes(label.name)).length;
                                        return (
                                            <div className="admin-category-row" key={label.id}>
                                                <div><strong>{label.name}</strong><small>Badge: {label.badge} · {itemCount} menu item{itemCount === 1 ? "" : "s"}</small></div>
                                                <button type="button" onClick={() => { setLabelError(""); setLabelEditor({ ...label }); }}>Edit</button>
                                                <button type="button" disabled={itemCount > 0} title={itemCount ? "Remove this label from menu items before deleting it." : "Delete label"} onClick={() => handleLabelDelete(label)}>Delete</button>
                                            </div>
                                        );
                                    })}
                                    {!labels.length && <p className="admin-empty">No special labels yet. Add one to highlight menu items.</p>}
                                </div>
                                {labelError && <p className="drawer-error" role="alert">{labelError}</p>}
                            </section>
                        </>
                    ) : view === "settings" ? (
                        <>
                            <div className="admin-page-heading">
                                <div><p>Customer website</p><h1>Website content</h1><span>Update the home, about, and contact page details.</span></div>
                            </div>
                            <section className="admin-panel admin-settings-panel">
                                <form onSubmit={handleSettingsSubmit}>
                                    {settingsError && <p className="drawer-error" role="alert">{settingsError}</p>}
                                    {[
                                        ["homeHeadline", "Home headline", "text"],
                                        ["homeIntro", "Home introduction", "textarea"],
                                        ["openingNote", "Opening note", "text"],
                                        ["todaySpecial", "Featured special", "text"],
                                        ["aboutLead", "About headline", "text"],
                                        ["aboutIntro", "About introduction", "textarea"],
                                        ["aboutStory", "About story", "textarea"],
                                        ["contactAddress", "Contact address", "textarea"],
                                        ["contactHours", "Opening hours", "textarea"],
                                        ["contactEmail", "Contact email", "email"],
                                        ["contactPhone", "Contact phone", "tel"],
                                    ].map(([key, label, type]) => (
                                        <label key={key}>{label}
                                            {type === "textarea"
                                                ? <textarea rows="3" maxLength={2000} value={siteContent[key]} onChange={(event) => setSiteContent({ ...siteContent, [key]: event.target.value })} required />
                                                : <input type={type} maxLength={2000} value={siteContent[key]} onChange={(event) => setSiteContent({ ...siteContent, [key]: event.target.value })} required />}
                                        </label>
                                    ))}
                                    <button type="submit" className="admin-primary" disabled={settingsSaving}>{settingsSaving ? "Saving…" : "Save website content"}</button>
                                </form>
                            </section>
                        </>
                    ) : (
                        <>
                            <div className="admin-page-heading">
                                <div><p>Content management</p><h1>Menu items</h1><span>{filteredItems.length} of {items.length} items shown</span></div>
                                <button type="button" className="admin-primary" onClick={openCreate}><span aria-hidden="true">+</span> Add menu item <kbd>N</kbd></button>
                            </div>
                            <section className="admin-table-panel">
                                <div className="admin-table-toolbar">
                                    <label className="admin-search"><span>⌕</span><input ref={searchRef} value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search by name, Khmer name, or ID" /><kbd>/</kbd></label>
                                    <select value={category} onChange={(event) => setCategory(event.target.value)} aria-label="Filter by category">
                                        {categoryNames.map((value) => <option key={value}>{value}</option>)}
                                    </select>
                                    <select value={menuTypeFilter} onChange={(event) => setMenuTypeFilter(event.target.value)} aria-label="Filter by food or drink">
                                        <option>All</option><option>Food</option><option>Drinks</option>
                                    </select>
                                    <select value={availabilityFilter} onChange={(event) => setAvailabilityFilter(event.target.value)} aria-label="Filter by availability">
                                        <option>All</option><option>Available</option><option>Unavailable</option>
                                    </select>
                                    <select value={sort} onChange={(event) => setSort(event.target.value)} aria-label="Sort menu items">
                                        <option>Newest</option><option>Name A–Z</option><option>Price low</option><option>Price high</option>
                                    </select>
                                </div>
                                {loading ? (
                                    <div className="admin-table-skeleton">{[0, 1, 2, 3, 4].map((row) => <i key={row} />)}</div>
                                ) : error ? (
                                    <div className="admin-empty-state"><strong>Menu items could not be loaded.</strong><p>{error}</p><button type="button" onClick={() => refreshData(true)}>Try again</button></div>
                                ) : (
                                    <div className="admin-table-wrap">
                                        <table className="admin-table">
                                            <thead><tr><th>Food / drink</th><th>ID</th><th>Menu group</th><th>Category</th><th>Price</th><th>Availability</th><th>Actions</th></tr></thead>
                                            <tbody>
                                                {sortedItems.map((item) => (
                                                    <tr key={item.id}>
                                                        <td><div className="admin-item-cell"><img src={item.image} alt="" onLoad={(event) => handleImageLoad(item.id, event)} onError={() => handleImageError(item.id)} /><div><strong>{item.name}</strong><small className="admin-khmer-name">{item.khmerName || "Khmer name not set"}</small></div></div></td>
                                                        <td><code>{item.id}</code></td>
                                                        <td>{item.menuType}</td>
                                                        <td>{item.category}</td>
                                                        <td><strong>${Number(item.price).toFixed(2)}</strong></td>
                                                        <td><button type="button" role="switch" aria-checked={item.status === "Available"} aria-label={`${item.name}: ${item.status}. Toggle availability`} className={`admin-switch ${item.status === "Available" ? "on" : ""}`} disabled={busyItem === item.id} onClick={() => toggleAvailability(item)}><i /></button><span className={`status-pill ${item.status.toLowerCase()}`}>{item.status}</span></td>
                                                        <td><details className="admin-row-menu"><summary aria-label={`Actions for ${item.name}`}>···</summary><div><button type="button" onClick={() => openEdit(item)}>Quick edit</button><button type="button" onClick={() => setDeleting(item)}>Delete item</button></div></details></td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                        {!sortedItems.length && <div className="admin-empty-state"><strong>No menu items match these filters.</strong><p>Try clearing a filter or add a new dish.</p><button type="button" onClick={() => { setSearch(""); setCategory("All categories"); setMenuTypeFilter("All"); setAvailabilityFilter("All"); }}>Clear filters</button></div>}
                                    </div>
                                )}
                            </section>
                        </>
                    )}
                </main>
            </div>

            {drawerOpen && (
                <div className="admin-drawer-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) closeDrawer(); }}>
                    <section className="admin-drawer" role="dialog" aria-modal="true" aria-labelledby="item-form-title">
                        <header><div><p>{editing ? "Edit menu item" : "New menu item"}</p><h2 id="item-form-title">{editing ? "Update dish details" : "Add a dish"}</h2></div><button type="button" aria-label="Close form" onClick={closeDrawer}>×</button></header>
                        {error && <p className="drawer-error" role="alert">{error}</p>}
                        <form onSubmit={handleSubmit}>
                            <label htmlFor="menu-item-id">Menu item ID <span>Unique · letters, numbers, hyphens, and underscores</span><input id="menu-item-id" value={form.id} onChange={(event) => setForm({ ...form, id: event.target.value })} required maxLength={80} pattern="[A-Za-z0-9][A-Za-z0-9_-]*" title="Start with a letter or number; use only letters, numbers, hyphens, or underscores." /></label>
                            <label>English name<input value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} required autoFocus /></label>
                            <label>Khmer name <span>Optional</span><input className="admin-khmer-name" value={form.khmerName} onChange={(event) => setForm({ ...form, khmerName: event.target.value })} /></label>
                            <div className="admin-form-row">
                                <label>Price (USD)<input type="number" min="0.01" step="0.01" value={form.price} onChange={(event) => setForm({ ...form, price: event.target.value })} required /></label>
                                <label>Menu group<select value={form.menuType} onChange={(event) => {
                                    const menuType = event.target.value;
                                    const firstCategory = categories.find((entry) => entry.type === menuType);
                                    setForm((current) => ({ ...current, menuType, category: firstCategory?.name || (menuType === "Drinks" ? "Other Drinks" : "Other Food") }));
                                }}>{MENU_TYPES.map((type) => <option key={type}>{type}</option>)}</select></label>
                            </div>
                            <label>Category<select value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })} required>
                                {categories.filter((entry) => entry.type === form.menuType).map((entry) => <option key={entry.id} value={entry.name}>{entry.name}</option>)}
                            </select></label>
                            {priceWarningMessage && <p className="price-warning" role="status">Check price: {priceWarningMessage}</p>}
                            <label>Description<textarea rows="3" value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} required /></label>
                            <label>Dietary &amp; allergen notes <span>Optional, but helpful to guests</span><textarea rows="2" value={form.additionalInfo} onChange={(event) => setForm({ ...form, additionalInfo: event.target.value })} placeholder="e.g. vegetarian, contains peanuts" /></label>
                            <fieldset className="admin-special-labels">
                                <legend>Special Labels <span>Optional · choose any that apply</span></legend>
                                <div>{labels.map(({ id, name }) => (
                                    <label key={id}>
                                        <input
                                            type="checkbox"
                                            checked={form.specialLabels.includes(name)}
                                            onChange={(event) => setForm((current) => ({
                                                ...current,
                                                specialLabels: event.target.checked
                                                    ? [...current.specialLabels, name]
                                                    : current.specialLabels.filter((label) => label !== name),
                                            }))}
                                        />
                                        <span>{name}</span>
                                    </label>
                                ))}</div>
                            </fieldset>
                            <label>Availability<select value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value })}><option>Available</option><option>Unavailable</option></select></label>
                            <div className="admin-image-editor">
                                <strong>Food photo</strong>
                                {form.image ? <img src={form.image} alt="Dish preview" /> : <div className="image-placeholder">Image preview · 4:3 crop</div>}
                                <label className="admin-upload"><input type="file" accept="image/jpeg,image/png,image/webp,image/gif" onChange={handleUpload} /><span>{uploading ? "Uploading…" : "Upload image"}</span></label>
                                <label>Or paste image URL<input value={form.image} onChange={(event) => setForm({ ...form, image: event.target.value })} placeholder="https://…" required /></label>
                            </div>
                            <div className="admin-drawer-actions"><button type="button" onClick={closeDrawer} disabled={saving}>Cancel</button><button type="submit" className="admin-primary" disabled={saving || uploading}>{saving ? "Saving…" : editing ? "Save changes" : "Add to menu"}</button></div>
                        </form>
                    </section>
                </div>
            )}

            {categoryEditor && (
                <div className="admin-modal-backdrop" role="presentation">
                    <section className="admin-category-dialog" role="dialog" aria-modal="true" aria-labelledby="category-dialog-title">
                        <form onSubmit={handleCategorySubmit}>
                            <header><div><p>Menu organization</p><h2 id="category-dialog-title">{categoryEditor.id ? "Edit category" : "Add a category"}</h2></div><button type="button" aria-label="Close category form" onClick={() => setCategoryEditor(null)}>×</button></header>
                            {categoryError && <p className="drawer-error" role="alert">{categoryError}</p>}
                            <label>Category name<input autoFocus required value={categoryEditor.name} onChange={(event) => setCategoryEditor({ ...categoryEditor, name: event.target.value })} /></label>
                            <label>Menu group<select value={categoryEditor.type} onChange={(event) => setCategoryEditor({ ...categoryEditor, type: event.target.value })}>{MENU_TYPES.map((type) => <option key={type}>{type}</option>)}</select></label>
                            {categoryEditor.id && <p className="category-edit-note">Existing menu items will be updated to use the new category name.</p>}
                            <div className="admin-drawer-actions"><button type="button" onClick={() => setCategoryEditor(null)}>Cancel</button><button type="submit" className="admin-primary">{categoryEditor.id ? "Save category" : "Add category"}</button></div>
                        </form>
                    </section>
                </div>
            )}

            {labelEditor && (
                <div className="admin-modal-backdrop" role="presentation">
                    <section className="admin-category-dialog" role="dialog" aria-modal="true" aria-labelledby="label-dialog-title">
                        <form onSubmit={handleLabelSubmit}>
                            <header><div><p>Menu highlights</p><h2 id="label-dialog-title">{labelEditor.id ? "Edit label" : "Add a label"}</h2></div><button type="button" aria-label="Close label form" onClick={() => setLabelEditor(null)}>×</button></header>
                            {labelError && <p className="drawer-error" role="alert">{labelError}</p>}
                            <label>Label name<input autoFocus required maxLength={120} value={labelEditor.name} onChange={(event) => setLabelEditor({ ...labelEditor, name: event.target.value })} /></label>
                            <label>Badge text<input required maxLength={80} value={labelEditor.badge} onChange={(event) => setLabelEditor({ ...labelEditor, badge: event.target.value })} placeholder="Shown on the menu card" /></label>
                            <div className="admin-drawer-actions"><button type="button" onClick={() => setLabelEditor(null)}>Cancel</button><button type="submit" className="admin-primary">{labelEditor.id ? "Save label" : "Add label"}</button></div>
                        </form>
                    </section>
                </div>
            )}

            {deletingCategory && (
                <div className="admin-modal-backdrop" role="presentation">
                    <div className="admin-confirm" role="alertdialog" aria-modal="true" aria-labelledby="delete-category-title">
                        <span aria-hidden="true">!</span><h2 id="delete-category-title">Delete {deletingCategory.name}?</h2>
                        <p>This category has no menu items. This cannot be undone.</p>
                        {categoryError && <p className="drawer-error" role="alert">{categoryError}</p>}
                        <div><button type="button" onClick={() => { setDeletingCategory(null); setCategoryError(""); }}>Cancel</button><button type="button" className="delete-confirm" onClick={handleCategoryDelete}>Delete category</button></div>
                    </div>
                </div>
            )}

            {deleting && (
                <div className="admin-modal-backdrop" role="presentation">
                    <div className="admin-confirm" role="alertdialog" aria-modal="true" aria-labelledby="delete-title">
                        <span aria-hidden="true">!</span><h2 id="delete-title">Remove {deleting.name}?</h2>
                        <p>The dish will disappear from the public menu. You can undo this for 10 seconds.</p>
                        <div><button type="button" onClick={() => setDeleting(null)}>Cancel</button><button type="button" className="delete-confirm" onClick={confirmDelete} disabled={saving}>{saving ? "Removing…" : "Remove item"}</button></div>
                    </div>
                </div>
            )}
        </div>
    );
}
