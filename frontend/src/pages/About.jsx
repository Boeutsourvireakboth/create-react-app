import { RouteLink } from "../components/RouteLink";
import { APP_CONFIG } from "../config/brand";

export function About({ navigate, content }) {
    return (
        <section className="page mx-auto max-w-250 px-5">
            <div className="about-layout">
                <img
                    src="https://images.unsplash.com/photo-1556911220-e15b29be8c8f?auto=format&fit=crop&w=1000&q=85"
                    alt="A cook preparing fresh ingredients"
                />
                <div className="about-copy">
                    <p className="section-label">Our story</p>
                    <h1>{content.aboutLead}</h1>
                    <p>{APP_CONFIG.restaurantName} is {content.aboutIntro}</p>
                    <p>{content.aboutStory}</p>
                    <RouteLink href="/menu" navigate={navigate} className="button">
                        See the menu
                    </RouteLink>
                </div>
            </div>
        </section>
    );
}
