export function MenuItemCard({ item, onAdd }) {
    return (
        <article className="menu-card">
            <div className="menu-card-image">
                <img src={item.image} alt={item.name} loading="lazy" />
            </div>
            <div className="menu-card-content">
                <div className="menu-item-heading">
                    <h2>{item.name}</h2>
                    <span>${item.price.toFixed(2)}</span>
                </div>
                <p>{item.description}</p>
                <button type="button" className="button" onClick={() => onAdd(item)}>
                    Add to cart
                </button>
            </div>
        </article>
    );
}
