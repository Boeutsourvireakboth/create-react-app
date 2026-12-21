import { Resend } from "resend";
import { HttpError } from "../utils/httpError.js";

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function sendRestaurantNotification({ subject, text, replyTo }) {
    const apiKey = process.env.RESEND_API_KEY?.trim();
    const sender = process.env.RESEND_FROM_EMAIL?.trim();
    const recipient = process.env.RESTAURANT_NOTIFY_EMAIL?.trim();

    if (!apiKey || !sender || !recipient) {
        throw new HttpError(503, "Online messages are temporarily unavailable. Please contact the restaurant directly.");
    }
    if (!emailPattern.test(sender) || !emailPattern.test(recipient)) {
        throw new HttpError(503, "Email delivery is not configured correctly. Please contact the restaurant directly.");
    }

    try {
        const resend = new Resend(apiKey);
        const { data, error } = await resend.emails.send({
            from: `The F&B Restaurant <${sender}>`,
            to: [recipient],
            replyTo,
            subject,
            text,
        });
        if (error || !data?.id) {
            console.error("Restaurant notification email failed:", {
                name: error?.name || "unknown email API error",
                message: error?.message || null,
                statusCode: error?.statusCode || null,
            });
            throw new HttpError(502, "We couldn't send your request right now. Please try again or email the restaurant directly.");
        }
    } catch (error) {
        if (error instanceof HttpError) throw error;
        console.error("Restaurant notification email request failed:", error?.name || "unknown network error");
        throw new HttpError(502, "We couldn't send your request right now. Please try again or email the restaurant directly.");
    }
}
