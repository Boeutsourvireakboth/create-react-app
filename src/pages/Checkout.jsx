import { RouteLink } from "../components/RouteLink";

export function Checkout({ items, navigate, onPlaceOrder }) {
    const total = items.reduce((sum, item) => sum + item.price * item.quantity, 0) + 3.5;

    if (items.length === 0) {
        return (
            <section className="page mx-auto max-w-[1000px] px-5">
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
        <section className="page mx-auto max-w-[1000px] px-5">
            <h1>Checkout</h1>
            <p className="page-intro">Enter your delivery details. This is a demo order and no payment will be taken.</p>
            <form onSubmit={handleSubmit} className="checkout-form">
                <label>
                    Name
                    <input name="name" autoComplete="name" required />
                </label>
                <label>
                    Delivery address
                    <textarea name="address" autoComplete="street-address" rows="3" required />
                </label>
                <p><strong>Total:</strong> ${total.toFixed(2)}</p>
                <button type="submit" className="button">Place demo order</button>
            </form>
        </section>
    );
}
