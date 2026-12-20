import { RouteLink } from "../components/RouteLink";
import { APP_CONFIG } from "../config/brand";

export function About({ navigate }) {
    return (
        <section className="page mx-auto max-w-250 px-5">
            <div className="about-layout">
                <img
                    src="https://images.unsplash.com/photo-1556911220-e15b29be8c8f?auto=format&fit=crop&w=1000&q=85"
                    alt="A cook preparing fresh ingredients"
                />
                <div className="about-copy">
                    <p className="section-label">Our story</p>
                    <h1>Good food, made close to home.</h1>
                    <p>
                        {APP_CONFIG.restaurantName} is a neighborhood restaurant serving Asian and Western favorites.
                    </p>
                    <p>
                        We prepare our food daily and choose local ingredients whenever we can. Thanks for supporting a local business.
                    </p>
                    <RouteLink href="/menu" navigate={navigate} className="button">
                        See the menu
                    </RouteLink>
                </div>
            </div>
        </section>
    );
}
