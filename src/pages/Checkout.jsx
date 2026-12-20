import { RouteLink } from "../components/RouteLink";

export function Checkout({ items, navigate, onPlaceOrder }) {
    const total = items.reduce((sum, item) => sum + item.price * item.quantity, 0) + 3.5;

    if (items.length === 0) {
        return (
            <section className="page mx-auto max-w-250 px-5">
                <h1>Your cart is empty.</h1>
                <RouteLink href="/menu" navigate={navigate} className="button">
                    Browse the menu
                </RouteLink>
            </section>
        );
    }

    function handleSubmit(event) {
        event.preventDefault();
        const formData = new FormData(event.currentTarget);
        onPlaceOrder({
            name: formData.get("name"),
            address: formData.get("address"),
        });
    }

    return (
        <section className="page mx-auto max-w-250 px-5">
            <h1>Checkout</h1>
            <p className="page-intro">Enter your delivery details below. No payment is taken in this demo.</p>
            <div className="checkout-layout">
                <form onSubmit={handleSubmit} className="checkout-form">
                    <h2>Delivery details</h2>
                    <label>
                        Name
                        <input name="name" autoComplete="name" placeholder="Your name" required />
                    </label>
                    <label>
                        Delivery address
                        <textarea name="address" autoComplete="street-address" rows="3" placeholder="Street, building, and area" required />
                    </label>
                    <button type="submit" className="button">Place demo order</button>
                </form>
                <aside className="checkout-summary">
                    <p className="section-label">Order summary</p>
                    {items.map((item) => (
                        <div className="summary-row" key={item.id}>
                            <span>{item.quantity} × {item.name}</span>
                            <span>${(item.price * item.quantity).toFixed(2)}</span>
                        </div>
                    ))}
                    <div className="summary-row summary-total"><span>Total</span><span>${total.toFixed(2)}</span></div>
                </aside>
            </div>
        </section>
    );
}
