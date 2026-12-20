import express from "express";
import { rateLimit } from "express-rate-limit";
import { sendRestaurantNotification } from "../services/notificationEmail.js";
import {
    validateContactSubmission,
    validateReservationSubmission,
} from "../services/websiteSubmissionValidation.js";

export const websiteSubmissionRouter = express.Router();

const submissionLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 5,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: { error: "Too many submissions. Please try again later." },
});

websiteSubmissionRouter.use(submissionLimiter);

websiteSubmissionRouter.post("/contact", async (req, res) => {
    const submission = validateContactSubmission(req.body);
    await sendRestaurantNotification({
        subject: "New website contact message",
        replyTo: submission.email,
        text: [
            "New message from the restaurant website",
            "",
            `Name: ${submission.name}`,
            `Email: ${submission.email}`,
            `Topic: ${submission.topic}`,
            "",
            submission.message,
        ].join("\n"),
    });
    res.status(202).json({ success: true });
});

websiteSubmissionRouter.post("/reservations", async (req, res) => {
    const submission = validateReservationSubmission(req.body);
    await sendRestaurantNotification({
        subject: "New restaurant reservation request",
        replyTo: submission.email,
        text: [
            "New reservation request from the restaurant website",
            "",
            `Name: ${submission.name}`,
            `Email: ${submission.email}`,
            `Date: ${submission.date}`,
            `Time: ${submission.time}`,
            `Guests: ${submission.guests}`,
        ].join("\n"),
    });
    res.status(202).json({ success: true });
});
