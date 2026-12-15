import { MenuItemCard } from "../components/MenuItemCard";
import { menuItems } from "../data/menuItems";

export function Menu({ onAdd }) {
    return (
        <section className="page mx-auto max-w-[1000px] px-5">
            <h1>Menu</h1>
            <p className="page-intro">Choose something you like and add it to your cart.</p>
            <div className="menu-grid">
                {menuItems.map((item) => (
                    <MenuItemCard key={item.id} item={item} onAdd={onAdd} />
                ))}
            </div>
        </section>
    );
}
