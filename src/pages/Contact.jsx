export function Contact() {
    return (
        <section className="page contact-page mx-auto max-w-250 px-5">
            <div className="contact-intro">
                <p className="section-label">Get in touch</p>
                <h1>We’d love to hear from you.</h1>
                <p>Questions about an order or just want to say hello? Here’s how to reach us.</p>
            </div>
            <div className="contact-details">
                <div className="contact-item">
                    <h2>Visit</h2>
                    <p>124 Market Street<br />Siem Reap</p>
                </div>
                <div className="contact-item">
                    <h2>Hours</h2>
                    <p>Every day<br />11 am–9 pm</p>
                </div>
                <div className="contact-item">
                    <h2>Call or email</h2>
                    <a href="tel:+15035550148">(503) 555-0148</a>
                    <a href="mailto:hello@basilandboard.example">hello@basilandboard.example</a>
                </div>
            </div>
        </section>
    );
}
