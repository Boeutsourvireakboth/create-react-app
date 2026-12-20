import { useEffect, useState } from "react";
import { BrowserRouter, Navigate, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import { Footer } from "./components/Footer";
import { Header } from "./components/Header";
import { About } from "./pages/About";
import { Cart } from "./pages/Cart";
import { Checkout } from "./pages/Checkout";
import { Contact } from "./pages/Contact";
import { Reservations } from "./pages/Reservations";
import { Catering } from "./pages/Catering";
import { FAQ } from "./pages/FAQ";
import { Home } from "./pages/Home";
import { Menu } from "./pages/Menu";
import { OrderConfirmation } from "./pages/OrderConfirmation";
import { AdminDashboard } from "./pages/AdminDashboard";
import { AdminLogin } from "./pages/AdminLogin";
import { getAdminSession, getLabels, getMenuItems, getSiteContent } from "./api/menuApi";
import { DEFAULT_SITE_CONTENT } from "@the-fb-restaurant/shared";

function RestaurantApp() {
    const location = useLocation();
    const routerNavigate = useNavigate();
    const path = location.pathname;
    const [cart, setCart] = useState([]);
    const [lastOrder, setLastOrder] = useState(null);
    const [menuItems, setMenuItems] = useState([]);
    const [menuLabels, setMenuLabels] = useState([]);
    const [siteContent, setSiteContent] = useState(DEFAULT_SITE_CONTENT);
    const [menuLoading, setMenuLoading] = useState(true);
    const [menuError, setMenuError] = useState("");
    const [adminCheck, setAdminCheck] = useState(null);
    const [siteTheme, setSiteTheme] = useState(() => localStorage.getItem("site-theme") === "dark" ? "dark" : "light");

    useEffect(() => {
        let active = true;
        Promise.all([getMenuItems(), getLabels(), getSiteContent()])
            .then(([items, labels, content]) => {
                if (!active) return;
                setMenuItems(items);
                setMenuLabels(labels);
                setSiteContent(content);
            })
            .catch((error) => {
                if (active) setMenuError(error.message);
            })
            .finally(() => {
                if (active) setMenuLoading(false);
            });
        return () => { active = false; };
    }, []);

    useEffect(() => {
        localStorage.setItem("site-theme", siteTheme);
    }, [siteTheme]);

    function navigate(nextPath) {
        if (nextPath !== location.pathname) routerNavigate(nextPath);
        window.scrollTo({ top: 0, behavior: "smooth" });
    }

    const needsAdminSession = path.startsWith("/admin") && path !== "/admin/login" && path !== "/admin/login.php";
    const adminRouteKey = `${path}:${location.key}`;
    const currentAdminCheck = adminCheck?.routeKey === adminRouteKey ? adminCheck : null;
    const adminSessionLoading = needsAdminSession && !currentAdminCheck;

    useEffect(() => {
        if (!needsAdminSession) return undefined;
        let active = true;
        getAdminSession()
            .then((session) => {
                if (active) setAdminCheck({ routeKey: adminRouteKey, admin: session?.admin || null, error: "" });
            })
            .catch((error) => {
                if (active) setAdminCheck({ routeKey: adminRouteKey, admin: null, error: error.message });
            });
        return () => { active = false; };
    }, [needsAdminSession, adminRouteKey]);

    useEffect(() => {
        if (path === "/admin/login.php") routerNavigate("/admin/login", { replace: true });
    }, [path, routerNavigate]);

    function addToCart(item) {
        setLastOrder(null);
        setCart((currentCart) => {
            const existingItem = currentCart.find((cartItem) => cartItem.id === item.id);
            if (existingItem) return currentCart.map((cartItem) =>
                cartItem.id === item.id ? { ...cartItem, quantity: cartItem.quantity + 1 } : cartItem
            );
            return [...currentCart, { ...item, quantity: 1 }];
        });
    }

    function changeQuantity(itemId, amount) {
        setCart((currentCart) =>
            currentCart
                .map((item) => item.id === itemId
                    ? { ...item, quantity: item.quantity + amount }
                    : item
                )
                .filter((item) => item.quantity > 0)
        );
    }

    function removeFromCart(itemId) {
        setCart((currentCart) => currentCart.filter((item) => item.id !== itemId));
    }

    function placeOrder(customer) {
        setLastOrder({
            ...customer,
            total: cart.reduce((sum, item) => sum + item.price * item.quantity, 3.5),
        });
        setCart([]);
        navigate("/order-confirmation");
    }

    const normalizedPath = path.replace(/\/+$/, "") || "/";
    const cartCount = cart.reduce((count, item) => count + item.quantity, 0);
    const pages = {
        "/": <Home navigate={navigate} onAdd={addToCart} items={menuItems} content={siteContent} loading={menuLoading} error={menuError} />,
        "/menu": <Menu onAdd={addToCart} items={menuItems} labels={menuLabels} loading={menuLoading} error={menuError} />,
        "/about": <About navigate={navigate} content={siteContent} />,
        "/contact": <Contact content={siteContent} />,
        "/reservations": <Reservations />,
        "/catering": <Catering navigate={navigate} />,
        "/faq": <FAQ />,
        "/cart": <Cart items={cart} navigate={navigate} onQuantityChange={changeQuantity} onRemove={removeFromCart} />,
        "/checkout": <Checkout items={cart} navigate={navigate} onPlaceOrder={placeOrder} />,
        "/order-confirmation": <OrderConfirmation order={lastOrder} navigate={navigate} />,
        "/admin": <AdminDashboard navigate={navigate} />,
    };

    if (normalizedPath.startsWith("/admin")) {
        if (normalizedPath === "/admin/login") {
            return <AdminLogin navigate={navigate} />;
        }
        if (adminSessionLoading) return <main className="admin-login-page"><p>Checking admin session…</p></main>;
        if (currentAdminCheck?.error) return <main className="admin-login-page"><p role="alert">{currentAdminCheck.error}</p><button type="button" onClick={() => routerNavigate("/admin/login")}>Return to sign in</button></main>;
        if (!currentAdminCheck?.admin) return <Navigate to="/admin/login" replace />;
        return <AdminDashboard navigate={navigate} onSessionEnd={() => setAdminCheck(null)} />;
    }

    return (
        <div className="site-shell" data-theme={siteTheme}>
            <Header
                cartCount={cartCount}
                navigate={navigate}
                darkMode={siteTheme === "dark"}
                onToggleTheme={() => setSiteTheme((theme) => theme === "dark" ? "light" : "dark")}
            />
            <main key={normalizedPath}>
                <Routes>
                    <Route path="*" element={pages[normalizedPath] || (
                    <section className="page mx-auto max-w-250 px-5">
                        <h1>Page not found</h1>
                        <button type="button" className="button" onClick={() => navigate("/")}>
                            Go home
                        </button>
                    </section>
                    )} />
                </Routes>
            </main>
            <Footer navigate={navigate} />
        </div>
    );
}

function App() {
    return <BrowserRouter><RestaurantApp /></BrowserRouter>;
}

export default App;