import { RouteLink } from "./RouteLink";
import { APP_CONFIG } from "../config/brand";

const footerLinks = [
    { href: "/menu", label: "Menu" },
    { href: "/about", label: "About us" },
    { href: "/reservations", label: "Reservations" },
    { href: "/catering", label: "Catering" },
    { href: "/contact", label: "Contact" },
    { href: "/faq", label: "FAQs" },
];

export function Footer({ navigate }) {
    return (
        <footer className="site-footer">
            <div className="footer-callout">
                <div>
                    <p className="section-label">From our kitchen</p>
                    <h2>Make a reservation.</h2>
                </div>
                <RouteLink href="/menu" navigate={navigate} className="footer-order-button">
                    Order for pickup <span aria-hidden="true">→</span>
                </RouteLink>
            </div>
            <div className="footer-inner">
                <div className="footer-brand">
                    <RouteLink href="/" navigate={navigate} className="brand">
                        <span className="brand-mark" aria-hidden="true">F&amp;B</span>
                        <span className="brand-name">
                            <strong>{APP_CONFIG.restaurantName}</strong>
                            <small>Siem Reap</small>
                        </span>
                    </RouteLink>
                    <p className="footer-tagline">Simple food, good ingredients, and a place at the table.</p>
                </div>
                <nav aria-label="Footer navigation" className="footer-nav">
                    <strong>Explore</strong>
                    {footerLinks.map((link) => (
                        <RouteLink key={link.href} href={link.href} navigate={navigate}>
                            {link.label}
                        </RouteLink>
                    ))}
                </nav>
                <address className="footer-address">
                    <strong>Visit</strong>
                    <span>124 Market Street<br />Siem Reap</span>
                    <a href="tel:+15035550148">+1 (503) 555-0148</a>
                </address>
                <div className="footer-hours">
                    <strong>Kitchen hours</strong>
                    <span>Mon–Thu <b>11–9</b></span>
                    <span>Fri–Sun <b>11–10</b></span>
                </div>
            </div>
            <div className="footer-bottom">
                <span>© 2026 {APP_CONFIG.restaurantName}</span>
                <span>Asian &amp; Western kitchen · Siem Reap</span>
            </div>
        </footer>
    );
}
