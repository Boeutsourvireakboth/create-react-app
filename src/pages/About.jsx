import { RouteLink } from "../components/RouteLink";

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
                        Basil &amp; Board is a neighborhood kitchen serving fresh, simple meals.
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
