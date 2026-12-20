import { useEffect, useState } from "react";
import { RouteLink } from "./RouteLink";
import { APP_CONFIG } from "../config/brand";

const links = [
    { href: "/", label: "Home" },
    { href: "/menu", label: "Menu" },
    { href: "/about", label: "About" },
    { href: "/reservations", label: "Reservations" },
    { href: "/catering", label: "Catering" },
    { href: "/contact", label: "Contact" },
    { href: "/faq", label: "FAQs" },
];

export function Header({ cartCount, navigate, darkMode, onToggleTheme }) {
    const currentPath = window.location.pathname.replace(/\/+$/, "") || "/";
    const [menuOpen, setMenuOpen] = useState(false);

    useEffect(() => {
        function handleEscape(event) {
            if (event.key === "Escape") setMenuOpen(false);
        }
        window.addEventListener("keydown", handleEscape);
        return () => window.removeEventListener("keydown", handleEscape);
    }, []);

    function navigateFromHeader(nextPath) {
        setMenuOpen(false);
        navigate(nextPath);
    }

    return (
        <header className="site-header">
            <div className="header-announcement">
                <div className="header-announcement-inner">
                    <span>Asia · Western kitchen</span>
                    <span>Open daily · 11 am–9 pm</span>
                </div>
            </div>
            <div className="header-inner">
                <RouteLink href="/" navigate={navigate} className="brand">
                    <span className="brand-mark" aria-hidden="true">F&amp;B</span>
                    <span className="brand-name">
                        <strong>{APP_CONFIG.restaurantName}</strong>
                        <small>Siem Reap</small>
                    </span>
                </RouteLink>
                <nav id="site-navigation" className={`main-nav ${menuOpen ? "open" : ""}`} aria-label="Main navigation">
                    {links.map((link) => (
                        <RouteLink
                            key={link.href}
                            href={link.href}
                            navigate={navigateFromHeader}
                            className={currentPath === link.href ? "active" : ""}
                            aria-current={currentPath === link.href ? "page" : undefined}
                        >
                            {link.label}
                        </RouteLink>
                    ))}
                </nav>
                <div className="header-actions">
                    <button
                        type="button"
                        className="menu-toggle"
                        aria-label={menuOpen ? "Close navigation" : "Open navigation"}
                        aria-controls="site-navigation"
                        aria-expanded={menuOpen}
                        onClick={() => setMenuOpen((open) => !open)}
                    >{menuOpen ? "×" : "☰"}</button>
                    <button
                        type="button"
                        className="site-theme-toggle"
                        aria-label={darkMode ? "Switch to light mode" : "Switch to dark mode"}
                        aria-pressed={darkMode}
                        title={darkMode ? "Switch to light mode" : "Switch to dark mode"}
                        onClick={onToggleTheme}
                    >
                        {darkMode ? (
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                <circle cx="12" cy="12" r="4" />
                                <path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42" />
                            </svg>
                        ) : (
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                <path d="M20.985 12.486A9 9 0 1 1 11.514 3.015a7 7 0 0 0 9.471 9.471Z" />
                            </svg>
                        )}
                    </button>
                    <RouteLink href="/cart" navigate={navigateFromHeader} className="cart-link">
                        <span className="cart-icon" aria-hidden="true">⌑</span>
                        <span>Cart</span>
                        <span className="cart-count">{cartCount}</span>
                    </RouteLink>
                </div>
            </div>
        </header>
    );
}
