import { MENU_LABELS } from "../config/menuOptions";

export function MenuItemCard({ item, onAdd }) {
    const price = Number(item.price || 0);
    const rielPrice = Math.round(price * 4000).toLocaleString("en-US");
    const labels = Array.isArray(item.specialLabels) ? item.specialLabels : [];
    const visibleBadges = Array.isArray(item.specialLabelBadges) && item.specialLabelBadges.length
        ? item.specialLabelBadges.slice(0, 2).map(({ name, badge }) => ({ value: name, badge }))
        : MENU_LABELS
            .filter(({ value }) => labels.includes(value) || (value === "Khmer Food" && item.category === "Khmer Food"))
            .slice(0, 2);

    return (
        <article className="hideout-food-card">
            <div className="hideout-food-image">
                <img src={item.image} alt={item.name} loading="lazy" />
                {visibleBadges.length > 0 && (
                    <div className="hideout-food-image-top">
                        {visibleBadges.map(({ value, badge }) => (
                            <span className={`hideout-food-badge ${value === "Chef's Recommendation" ? "chef" : ""}`} key={value}>
                                {badge}
                            </span>
                        ))}
                    </div>
                )}
                <div className="hideout-food-price">
                    <strong>{rielPrice}៛</strong>
                    <small>${price.toFixed(2)}</small>
                </div>
                <button type="button" className="hideout-food-add" onClick={() => onAdd(item)} aria-label={`Add ${item.name} to cart`}>+</button>
            </div>
            <div className="hideout-food-content">
                <p className="hideout-food-category">{item.category || "Menu"}</p>
                <small className="hideout-food-id" title={`Menu item ID: ${item.id}`}>ID: {item.id}</small>
                {item.khmerName && <h3 className="hideout-khmer-name">{item.khmerName}</h3>}
                <h2>{item.name}</h2>
                <p className="hideout-food-description">{item.description}</p>
            </div>
        </article>
    );
}
