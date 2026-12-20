import { useState } from "react";

const faqs = [
    {
        question: "Do you offer delivery?",
        answer: "Yes. Delivery is available in the local area and may be shown at checkout if your address is within range.",
    },
    {
        question: "Can I place an order ahead?",
        answer: "Absolutely. Add items to your cart and choose pickup or delivery during checkout.",
    },
    {
        question: "Do you accommodate dietary needs?",
        answer: "We offer vegetarian dishes and can discuss common allergies. Please note that our kitchen handles nuts, dairy, gluten, and other allergens.",
    },
    {
        question: "Can I change or cancel a reservation?",
        answer: "Call or email us before 5 pm on the day of your reservation, and we’ll be happy to adjust it.",
    },
    {
        question: "Do you host private events?",
        answer: "Yes. Our team can help with private dining, catering, and staffed events for groups of different sizes.",
    },
];

export function FAQ() {
    const [openIndex, setOpenIndex] = useState(0);

    return (
        <section className="page faq-page">
            <div className="faq-heading">
                <p className="section-label">Frequently asked</p>
                <h1>A few useful answers.</h1>
                <p className="page-intro">Everything you might want to know before stopping by or placing an order.</p>
            </div>

            <div className="faq-list">
                {faqs.map((faq, index) => {
                    const isOpen = openIndex === index;
                    return (
                        <div className={`faq-item ${isOpen ? "open" : ""}`} key={faq.question}>
                            <button
                                type="button"
                                aria-expanded={isOpen}
                                onClick={() => setOpenIndex(isOpen ? -1 : index)}
                            >
                                <span>{faq.question}</span>
                                <span className="faq-toggle" aria-hidden="true">{isOpen ? "−" : "+"}</span>
                            </button>
                            {isOpen && <p>{faq.answer}</p>}
                        </div>
                    );
                })}
            </div>
        </section>
    );
}
