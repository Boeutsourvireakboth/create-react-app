import { useState } from "react";
import { APP_CONFIG } from "../config/brand";
import { requestReservation } from "../api/menuApi";

export function Reservations() {
    const [confirmed, setConfirmed] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState("");

    async function handleSubmit(event) {
        event.preventDefault();
        const form = event.currentTarget;
        const submission = Object.fromEntries(new FormData(form).entries());
        setConfirmed(false);
        setError("");
        setSubmitting(true);
        try {
            await requestReservation(submission);
            setConfirmed(true);
            form.reset();
        } catch (submitError) {
            setError(submitError.message || "We couldn't send your request. Please try again.");
        } finally {
            setSubmitting(false);
        }
    }

    return (
        <section className="page reservations-page">
            <div className="reservations-hero">
                <div>
                    <p className="section-label">Reservations</p>
                    <h1>Make yourself at home.</h1>
                    <p className="page-intro">
                        Join us for dinner, drinks, or a long lunch. We keep a few tables open for walk-ins every day.
                    </p>
                </div>
                <div className="reservation-image">
                    <img
                        src="https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=1100&q=85"
                        alt={`The warm dining room at ${APP_CONFIG.restaurantName}`}
                    />
                </div>
            </div>

            <div className="reservation-layout">
                <aside className="reservation-details">
                    <p className="section-label">Before you arrive</p>
                    <h2>What to know</h2>
                    <dl>
                        <div><dt>Reservations</dt><dd>Available for parties of 1–8</dd></div>
                        <div><dt>Large groups</dt><dd>Please contact us for 9 or more</dd></div>
                        <div><dt>Holding tables</dt><dd>For 15 minutes past your time</dd></div>
                        <div><dt>Cancellations</dt><dd>Call or email by 5 pm</dd></div>
                    </dl>
                </aside>

                <form className="reservation-form" onSubmit={handleSubmit}>
                    <div className="reservation-form-heading">
                        <div>
                            <p className="section-label">Find a table</p>
                            <h2>Book your visit</h2>
                        </div>
                        {confirmed && <span className="form-success" role="status">Request sent. The restaurant will confirm by email.</span>}
                    </div>
                    {error && <p className="form-error" role="alert">{error}</p>}
                    <div className="reservation-fields">
                        <label>
                            Date
                            <input name="date" type="date" required />
                        </label>
                        <label>
                            Time
                            <select name="time" defaultValue="6:30 pm">
                                <option>12:00 pm</option>
                                <option>1:30 pm</option>
                                <option>5:30 pm</option>
                                <option>6:30 pm</option>
                                <option>7:30 pm</option>
                                <option>8:30 pm</option>
                            </select>
                        </label>
                        <label>
                            Guests
                            <select name="guests" defaultValue="2">
                                {[1, 2, 3, 4, 5, 6, 7, 8].map((count) => (
                                    <option key={count} value={count}>{count} {count === 1 ? "guest" : "guests"}</option>
                                ))}
                            </select>
                        </label>
                    </div>
                    <label>
                        Name
                        <input name="name" autoComplete="name" required />
                    </label>
                    <label>
                        Email
                        <input name="email" type="email" autoComplete="email" required />
                    </label>
                    <button type="submit" className="button" disabled={submitting}>
                        {submitting ? "Sending..." : "Request table"} <span aria-hidden="true">→</span>
                    </button>
                </form>
            </div>
        </section>
    );
}
