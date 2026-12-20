import { useState } from "react";
import { sendContactMessage } from "../api/menuApi";

export function Contact({ content }) {
    const [sent, setSent] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState("");

    async function handleSubmit(event) {
        event.preventDefault();
        const form = event.currentTarget;
        const submission = Object.fromEntries(new FormData(form).entries());
        setSent(false);
        setError("");
        setSubmitting(true);
        try {
            await sendContactMessage(submission);
            setSent(true);
            form.reset();
        } catch (submitError) {
            setError(submitError.message || "We couldn't send your message. Please try again.");
        } finally {
            setSubmitting(false);
        }
    }

    return (
        <section className="page contact-page mx-auto max-w-250 px-5">
            <div className="contact-hero">
                <div className="contact-intro">
                    <p className="section-label">Come say hello</p>
                    <h1>Good conversations<br />start here.</h1>
                    <p>Planning a group meal, asking about an order, or just stopping by? Send us a note.</p>
                </div>
                <div className="contact-photo">
                    <img
                        src="https://images.unsplash.com/photo-1414235077428-338989a2e8c0?auto=format&fit=crop&w=1000&q=85"
                        alt="A welcoming restaurant table"
                    />
                </div>
            </div>

            <div className="contact-layout">
                <aside className="contact-details">
                    <div className="contact-item">
                        <span className="contact-icon" aria-hidden="true">⌖</span>
                        <div>
                            <h2>Visit us</h2>
                            <p style={{ whiteSpace: "pre-line" }}>{content.contactAddress}</p>
                            <a href={`https://maps.google.com/?q=${encodeURIComponent(content.contactAddress.replace(/\n/g, " "))}`} target="_blank" rel="noreferrer">Get directions →</a>
                        </div>
                    </div>
                    <div className="contact-item">
                        <span className="contact-icon" aria-hidden="true">◷</span>
                        <div>
                            <h2>Kitchen hours</h2>
                            <p style={{ whiteSpace: "pre-line" }}>{content.contactHours}</p>
                        </div>
                    </div>
                    <div className="contact-item">
                        <span className="contact-icon" aria-hidden="true">✉</span>
                        <div>
                            <h2>Write or call</h2>
                            <a href={`mailto:${content.contactEmail}`}>{content.contactEmail}</a>
                            <a href={`tel:${content.contactPhone.replace(/[^\d+]/g, "")}`}>{content.contactPhone}</a>
                        </div>
                    </div>
                </aside>

                <form className="contact-form" onSubmit={handleSubmit}>
                    <h2>Send a message</h2>
                    {sent && <p className="form-success" role="status">Thanks—we’ll get back to you soon.</p>}
                    {error && <p className="form-error" role="alert">{error}</p>}
                    <div className="contact-form-row">
                        <label>
                            Name
                            <input name="name" autoComplete="name" required />
                        </label>
                        <label>
                            Email
                            <input name="email" type="email" autoComplete="email" required />
                        </label>
                    </div>
                    <label>
                        What can we help with?
                        <select name="topic" defaultValue="General question">
                            <option>General question</option>
                            <option>Order question</option>
                            <option>Group dining</option>
                            <option>Private event</option>
                        </select>
                    </label>
                    <label>
                        Message
                        <textarea name="message" rows="5" required />
                    </label>
                    <button type="submit" className="button" disabled={submitting}>
                        {submitting ? "Sending..." : "Send message"} <span aria-hidden="true">→</span>
                    </button>
                </form>
            </div>
        </section>
    );
}
