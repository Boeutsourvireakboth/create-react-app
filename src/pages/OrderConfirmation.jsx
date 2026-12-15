import { RouteLink } from "../components/RouteLink";

export function OrderConfirmation({ order, navigate }) {
    return (
        <section className="page mx-auto max-w-250 px-5">
            {order ? (
                <>
                    <h1>Thanks, {order.name}!</h1>
                    <p>Your demo order will be delivered to {order.address}.</p>
                    <p><strong>Total:</strong> ${order.total.toFixed(2)}</p>
                </>
            ) : (
                <h1>No recent order found.</h1>
            )}
            <RouteLink href="/menu" navigate={navigate} className="button">
                Back to the menu
            </RouteLink>
        </section>
    );
}
