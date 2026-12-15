import { RouteLink } from "./RouteLink";

const footerLinks = [
    { href: "/menu", label: "Menu" },
    { href: "/about", label: "About us" },
    { href: "/contact", label: "Contact" },
];

export function Footer({ navigate }) {
    return (
        <footer className="site-footer">
            <div className="footer-inner">
                <div>
                    <RouteLink href="/" navigate={navigate} className="brand">
                        Basil &amp; Board
                    </RouteLink>
                    <p className="footer-tagline">Fresh food, made every day.</p>
                </div>
                <nav aria-label="Footer navigation" className="footer-nav">
                    {footerLinks.map((link) => (
                        <RouteLink key={link.href} href={link.href} navigate={navigate}>
                            {link.label}
                        </RouteLink>
                    ))}
                </nav>
                <address className="footer-address">
                    <strong>Find us</strong>
                    <span>124 Market Street, Siem Reap</span>
                    <a href="tel:+15035550148">(503) 555-0148</a>
                </address>
            </div>
            <p className="footer-bottom">© 2026 Basil &amp; Board</p>
        </footer>
    );
}
