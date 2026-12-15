import { useEffect, useState } from "react";
import { Footer } from "./components/Footer";
import { Header } from "./components/Header";
import { About } from "./pages/About";
import { Cart } from "./pages/Cart";
import { Checkout } from "./pages/Checkout";
import { Contact } from "./pages/Contact";
import { Home } from "./pages/Home";
import { Menu } from "./pages/Menu";
import { OrderConfirmation } from "./pages/OrderConfirmation";

function App() {
    const [path, setPath] = useState(window.location.pathname);
    const [cart, setCart] = useState([]);
    const [lastOrder, setLastOrder] = useState(null);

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
        "/": <Home navigate={navigate} onAdd={addToCart} />,
        "/menu": <Menu onAdd={addToCart} />,
        "/about": <About navigate={navigate} />,
        "/contact": <Contact />,
        "/cart": <Cart items={cart} navigate={navigate} onQuantityChange={changeQuantity} onRemove={removeFromCart} />,
        "/checkout": <Checkout items={cart} navigate={navigate} onPlaceOrder={placeOrder} />,
        "/order-confirmation": <OrderConfirmation order={lastOrder} navigate={navigate} />,
    };

    return (
        <>
            <Header cartCount={cartCount} navigate={navigate} />
            <main key={normalizedPath}>
                {pages[normalizedPath] || (
                    <section className="page mx-auto max-w-[1000px] px-5">
                        <h1>Page not found</h1>
                        <button type="button" className="button" onClick={() => navigate("/")}>
                            Go home
                        </button>
                    </section>
                )}
            </main>
            <Footer navigate={navigate} />
        </>
    );
}

export default App;