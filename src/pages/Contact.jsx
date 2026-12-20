import { useState } from "react";

export function Contact() {
    const [sent, setSent] = useState(false);

    function handleSubmit(event) {
        event.preventDefault();
        setSent(true);
        event.currentTarget.reset();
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
                            <p>124 Market Street<br />Siem Reap</p>
                            <a href="https://maps.google.com/?q=124+Market+Street+Siem+Reap" target="_blank" rel="noreferrer">Get directions →</a>
                        </div>
                    </div>
                    <div className="contact-item">
                        <span className="contact-icon" aria-hidden="true">◷</span>
                        <div>
                            <h2>Kitchen hours</h2>
                            <p>Monday–Thursday, 11–9<br />Friday–Sunday, 11–10</p>
                        </div>
                    </div>
                    <div className="contact-item">
                        <span className="contact-icon" aria-hidden="true">✉</span>
                        <div>
                            <h2>Write or call</h2>
                            <a href="mailto:hello@thehideoutsr.com">hello@thehideoutsr.com</a>
                            <a href="tel:+15035550148">+1 (503) 555-0148</a>
                        </div>
                    </div>
                </aside>

                <form className="contact-form" onSubmit={handleSubmit}>
                    <h2>Send a message</h2>
                    {sent && <p className="form-success" role="status">Thanks—we’ll get back to you soon.</p>}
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
                    <button type="submit" className="button">Send message <span aria-hidden="true">→</span></button>
                </form>
            </div>
        </section>
    );
}
