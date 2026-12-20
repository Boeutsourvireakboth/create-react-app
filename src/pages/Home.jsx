import { MenuItemCard } from "../components/MenuItemCard";
import { RouteLink } from "../components/RouteLink";
import { APP_CONFIG } from "../config/brand";
export function Home({ navigate, onAdd, items = [], loading, error }) {
    const featured = items.filter((item) => item.status !== "Unavailable").slice(0, 3);

    return (
        <section className="page">
            <div className="hero">
                <div className="hero-copy">
                    <p className="section-label">{APP_CONFIG.restaurantName} · Siem Reap</p>
                    <h1>Welcome to the table.</h1>
                    <p className="page-intro">
                        Asian soul, Western ease. Seasonal ingredients, bold flavors, and a relaxed dining room in the heart of the city.
                    </p>
                    <div className="hero-actions">
                        <RouteLink href="/menu" navigate={navigate} className="button">
                            View the menu
                        </RouteLink>
                        <span className="open-note"><i /> Open daily, 11–9</span>
                    </div>
                </div>
                <div className="hero-photo">
                    <img
                        src="https://images.unsplash.com/photo-1498837167922-ddd27525d352?auto=format&fit=crop&w=1200&q=85"
                        alt="A table with fresh food"
                    />
                    <div className="hero-note">
                        <span>Today’s special</span>
                        <strong>Garden flatbread</strong>
                    </div>
                </div>
            </div>

            <h2 className="section-heading">From the kitchen</h2>
            {loading && <p className="page-intro">Loading today’s menu…</p>}
            {error && <p className="page-intro">{error}</p>}
            <div className="menu-grid">
                {featured.map((item) => (
                    <MenuItemCard key={item.id} item={item} onAdd={onAdd} />
                ))}
            </div>
        </section>
    );
}
