import { RouteLink } from "../components/RouteLink";

export function OrderConfirmation({ order, navigate }) {
    return (
        <section className="page mx-auto max-w-250 px-5">
            {order ? (
                <div className="confirmation-card">
                    <div className="confirmation-check" aria-hidden="true">✓</div>
                    <h1>Thanks, {order.name}!</h1>
                    <p>We’ve received your demo order. It will be delivered to:</p>
                    <p className="confirmation-address">{order.address}</p>
                    <div className="summary-row confirmation-total"><span>Order total</span><strong>${order.total.toFixed(2)}</strong></div>
                    <RouteLink href="/menu" navigate={navigate} className="button">
                        Back to the menu
                    </RouteLink>
                </div>
            ) : (
                <div className="confirmation-card">
                    <h1>No recent order found.</h1>
                    <RouteLink href="/menu" navigate={navigate} className="button">
                        Back to the menu
                    </RouteLink>
                </div>
            )}
        </section>
    );
}
