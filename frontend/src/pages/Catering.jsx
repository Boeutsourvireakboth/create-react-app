import { RouteLink } from "../components/RouteLink";

export function Catering({ navigate }) {
    return (
        <section className="page catering-page">
            <div className="catering-hero">
                <img
                    src="https://images.unsplash.com/photo-1555244162-803834f70033?auto=format&fit=crop&w=1600&q=85"
                    alt="A generous catered table"
                />
                <div className="catering-hero-copy">
                    <p className="section-label">Catering &amp; events</p>
                    <h1>Good food for good company.</h1>
                    <p>Thoughtful menus for workplace lunches, celebrations, and gatherings around the table.</p>
                </div>
            </div>

            <div className="catering-intro">
                <p className="section-label">How it works</p>
                <h2>Tell us the crowd, the occasion, and the feeling.</h2>
                <p>We’ll take care of the menu, pickup or delivery, and the little details that make it easy.</p>
            </div>

            <div className="catering-options">
                <article>
                    <span>01</span>
                    <h3>Office lunches</h3>
                    <p>Fresh salads, sandwiches, and shareable sides for 10–50 guests.</p>
                </article>
                <article>
                    <span>02</span>
                    <h3>Private gatherings</h3>
                    <p>Family-style spreads for birthdays, showers, and neighborhood celebrations.</p>
                </article>
                <article>
                    <span>03</span>
                    <h3>Event service</h3>
                    <p>Set menus and staffed service for dinners and receptions in the local area.</p>
                </article>
            </div>

            <div className="catering-action">
                <div>
                    <p className="section-label">Planning something</p>
                    <h2>Let’s build your menu.</h2>
                </div>
                <RouteLink href="/contact" navigate={navigate} className="button">
                    Start a conversation
                </RouteLink>
            </div>
        </section>
    );
}
