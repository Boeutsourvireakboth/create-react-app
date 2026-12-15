import { MenuItemCard } from "../components/MenuItemCard";
import { RouteLink } from "../components/RouteLink";
import { menuItems } from "../data/menuItems";

export function Home({ navigate, onAdd }) {
    return (
        <section className="page mx-auto max-w-[1000px] px-5">
            <div className="hero">
                <div>
                    <h1>Fresh food, made daily.</h1>
                    <p className="page-intro">
                        Simple, tasty meals made with fresh ingredients. Order online for pickup or delivery.
                    </p>
                    <RouteLink href="/menu" navigate={navigate} className="button">
                        View the menu
                    </RouteLink>
                </div>
                <img
                    src="https://images.unsplash.com/photo-1498837167922-ddd27525d352?auto=format&fit=crop&w=1200&q=85"
                    alt="A table with fresh food"
                />
            </div>

            <h2 className="section-heading">Popular dishes</h2>
            <div className="menu-grid">
                {menuItems.slice(0, 3).map((item) => (
                    <MenuItemCard key={item.id} item={item} onAdd={onAdd} />
                ))}
            </div>
        </section>
    );
}
