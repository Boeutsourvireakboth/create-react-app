import { RouteLink } from "./RouteLink";

const links = [
    { href: "/", label: "Home" },
    { href: "/menu", label: "Menu" },
    { href: "/about", label: "About" },
    { href: "/contact", label: "Contact" },
];

export function Header({ cartCount, navigate }) {
    return (
        <header className="site-header">
            <div className="header-inner">
                <RouteLink href="/" navigate={navigate} className="brand">
                    Basil &amp; Board
                </RouteLink>
                <nav className="main-nav" aria-label="Main navigation">
                    {links.map((link) => (
                        <RouteLink key={link.href} href={link.href} navigate={navigate}>
                            {link.label}
                        </RouteLink>
                    ))}
                </nav>
                <RouteLink href="/cart" navigate={navigate} className="cart-link">
                    Cart <span className="cart-count">{cartCount}</span>
                </RouteLink>
            </div>
        </header>
    );
}
