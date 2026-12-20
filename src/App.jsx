import { useEffect, useState } from "react";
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
import { getMenuItems } from "./api/menuApi";

function App() {
    const [path, setPath] = useState(window.location.pathname);
    const [cart, setCart] = useState([]);
    const [lastOrder, setLastOrder] = useState(null);
    const [menuItems, setMenuItems] = useState([]);
    const [menuLoading, setMenuLoading] = useState(true);
    const [menuError, setMenuError] = useState("");
    const [siteTheme, setSiteTheme] = useState(() => localStorage.getItem("site-theme") === "dark" ? "dark" : "light");

    useEffect(() => {
        let active = true;
        getMenuItems()
            .then((items) => {
                if (active) setMenuItems(items);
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

    useEffect(() => {
        function handlePopState() {
            setPath(window.location.pathname);
            window.scrollTo({ top: 0, behavior: "smooth" });
        }

        window.addEventListener("popstate", handlePopState);
        return () => window.removeEventListener("popstate", handlePopState);
    }, []);

    function navigate(nextPath) {
        if (nextPath !== window.location.pathname) {
            window.history.pushState({}, "", nextPath);
            setPath(nextPath);
        }
        window.scrollTo({ top: 0, behavior: "smooth" });
    }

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
        "/": <Home navigate={navigate} onAdd={addToCart} items={menuItems} loading={menuLoading} error={menuError} />,
        "/menu": <Menu onAdd={addToCart} items={menuItems} loading={menuLoading} error={menuError} />,
        "/about": <About navigate={navigate} />,
        "/contact": <Contact />,
        "/reservations": <Reservations />,
        "/catering": <Catering navigate={navigate} />,
        "/faq": <FAQ />,
        "/cart": <Cart items={cart} navigate={navigate} onQuantityChange={changeQuantity} onRemove={removeFromCart} />,
        "/checkout": <Checkout items={cart} navigate={navigate} onPlaceOrder={placeOrder} />,
        "/order-confirmation": <OrderConfirmation order={lastOrder} navigate={navigate} />,
        "/admin": <AdminDashboard navigate={navigate} />,
    };

    if (normalizedPath.startsWith("/admin")) {
        if (normalizedPath === "/admin/login.php") {
            window.history.replaceState({}, "", "/admin/login");
            return <AdminLogin navigate={navigate} />;
        }
        if (normalizedPath === "/admin/login") {
            return <AdminLogin navigate={navigate} />;
        }
        if (!window.sessionStorage.getItem("adminToken")) {
            window.history.replaceState({}, "", "/admin/login");
            return <AdminLogin navigate={navigate} />;
        }
        return <AdminDashboard navigate={navigate} />;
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
                {pages[normalizedPath] || (
                    <section className="page mx-auto max-w-250 px-5">
                        <h1>Page not found</h1>
                        <button type="button" className="button" onClick={() => navigate("/")}>
                            Go home
                        </button>
                    </section>
                )}
            </main>
            <Footer navigate={navigate} />
        </div>
    );
}

export default App;