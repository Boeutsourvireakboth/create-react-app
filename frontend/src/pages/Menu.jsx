import { useMemo, useState } from "react";
import { MenuItemCard } from "../components/MenuItemCard";
import { MENU_LABELS } from "../config/menuOptions";

function itemLabels(item) {
    if (Array.isArray(item.specialLabels)) return item.specialLabels;
    const text = `${item.additionalInfo || ""} ${item.category || ""}`.toLowerCase();
    return MENU_LABELS.filter(({ value }) => {
        const key = value.toLowerCase();
        return text.includes(key) || (value === "Chef's Recommendation" && text.includes("chef recommendation"));
    }).map(({ value }) => value);
}

function itemType(item) {
    return item.menuType || (String(item.category).toLowerCase() === "drinks" ? "Drinks" : "Food");
}

export function Menu({ onAdd, items = [], labels = [], loading, error }) {
    const [menuFilter, setMenuFilter] = useState("All Menu");
    const [category, setCategory] = useState("All");
    const [search, setSearch] = useState("");
    const availableLabels = labels.length ? labels : MENU_LABELS.map(({ value, badge }) => ({ name: value, badge }));
    const menuFilters = ["All Menu", "Food", "Drinks", ...availableLabels.map(({ name }) => name)];
    const availableItems = items.filter((item) => item.status !== "Unavailable");
    const categories = useMemo(() => ({
        Food: [...new Set(availableItems.filter((item) => itemType(item) === "Food").map((item) => item.category || "Other Food"))],
        Drinks: [...new Set(availableItems.filter((item) => itemType(item) === "Drinks").map((item) => item.category || "Other Drinks"))],
    }), [availableItems]);

    const visibleItems = availableItems.filter((item) => {
        const labels = itemLabels(item);
        const typeMatches = menuFilter === "Food"
            ? itemType(item) === "Food"
            : menuFilter === "Drinks"
                ? itemType(item) === "Drinks"
                : true;
        const labelMatches = !availableLabels.some(({ name }) => name === menuFilter)
            || labels.includes(menuFilter)
            || (menuFilter === "Khmer Food" && String(item.category).toLowerCase() === "khmer food");
        const categoryMatches = category === "All"
            || (category === "Food" && itemType(item) === "Food")
            || (category === "Drinks" && itemType(item) === "Drinks")
            || item.category === category;
        const searchable = `${item.name} ${item.khmerName} ${item.description} ${item.additionalInfo} ${item.category} ${labels.join(" ")}`.toLowerCase();
        return typeMatches && labelMatches && categoryMatches && searchable.includes(search.toLowerCase().trim());
    });

    return (
        <section className="hideout-menu-page">
            <div className="hideout-menu-tools">
                <div className="hideout-quick-filters" aria-label="Menu sections">
                    {menuFilters.map((filter) => (
                        <button
                            type="button"
                            key={filter}
                            className={menuFilter === filter ? "active" : ""}
                            aria-pressed={menuFilter === filter}
                            onClick={() => {
                                setMenuFilter(filter);
                                if (filter === "Food" || filter === "Drinks") setCategory("All");
                            }}
                        >
                            {filter === "Chef's Recommendation" && <span aria-hidden="true">✦</span>}
                            {filter === "Best Selling" && <span aria-hidden="true">★</span>}
                            {filter === "Khmer Food" && <span aria-hidden="true">◆</span>}
                            {filter}
                        </button>
                    ))}
                </div>
                <div className="hideout-menu-selectors">
                    <label>
                        <span aria-hidden="true">⌗</span>
                        <select value={category} onChange={(event) => setCategory(event.target.value)} aria-label="Filter menu category">
                            <option value="All">All categories</option>
                            <optgroup label="Food">
                                <option value="Food">All food</option>
                                {categories.Food.map((value) => <option key={value} value={value}>{value}</option>)}
                            </optgroup>
                            <optgroup label="Drinks">
                                <option value="Drinks">All drinks</option>
                                {categories.Drinks.map((value) => <option key={value} value={value}>{value}</option>)}
                            </optgroup>
                        </select>
                    </label>
                    <label className="hideout-menu-search">
                        <span aria-hidden="true">⌕</span>
                        <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search menu..." aria-label="Search menu" />
                    </label>
                </div>
            </div>
            {loading && <p className="page-intro">Loading today’s menu…</p>}
            {error && <p className="page-intro" role="alert">{error}</p>}
            <div className="hideout-menu-grid">
                {visibleItems.map((item) => (
                    <MenuItemCard key={item.id} item={item} onAdd={onAdd} />
                ))}
            </div>
            {!loading && visibleItems.length === 0 && (
                <p className="hideout-menu-empty">No menu items match your selection.</p>
            )}
        </section>
    );
}
