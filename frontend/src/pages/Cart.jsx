import { RouteLink } from "../components/RouteLink";

export function Cart({ items, navigate, onQuantityChange, onRemove }) {
    const subtotal = items.reduce((total, item) => total + item.price * item.quantity, 0);
    const delivery = items.length > 0 ? 3.5 : 0;
    const total = subtotal + delivery;

    return (
        <section className="page mx-auto max-w-[1000px] px-5">
            <h1>Your cart</h1>
            {items.length === 0 ? (
                <div className="simple-card">
                    <p>Your cart is empty.</p>
                    <RouteLink href="/menu" navigate={navigate} className="button">
                        Browse the menu
                    </RouteLink>
                </div>
            ) : (
                <div className="cart-layout">
                    <div className="cart-items">
                        {items.map((item) => (
                            <div key={item.id} className="cart-row">
                                <img src={item.image} alt="" />
                                <div className="cart-item-info">
                                    <strong>{item.name}</strong>
                                    <button type="button" className="remove-button" onClick={() => onRemove(item.id)}>
                                        Remove
                                    </button>
                                </div>
                                <div className="quantity-controls">
                                    <button
                                        type="button"
                                        aria-label={`Remove one ${item.name}`}
                                        onClick={() => onQuantityChange(item.id, -1)}
                                    >
                                        −
                                    </button>
                                    <span>{item.quantity}</span>
                                    <button
                                        type="button"
                                        aria-label={`Add one ${item.name}`}
                                        onClick={() => onQuantityChange(item.id, 1)}
                                    >
                                        +
                                    </button>
                                </div>
                                <span className="cart-line-price">${(item.price * item.quantity).toFixed(2)}</span>
                            </div>
                        ))}
                    </div>
                    <div className="order-summary">
                        <div className="summary-row"><span>Subtotal</span><span>${subtotal.toFixed(2)}</span></div>
                        <div className="summary-row"><span>Delivery</span><span>${delivery.toFixed(2)}</span></div>
                        <div className="summary-row summary-total"><span>Total</span><span>${total.toFixed(2)}</span></div>
                        <RouteLink href="/checkout" navigate={navigate} className="button">
                            Checkout
                        </RouteLink>
                    </div>
                </div>
            )}
        </section>
    );
}
