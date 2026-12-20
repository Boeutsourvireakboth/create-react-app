import { HttpError } from "../utils/httpError.js";

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const contactTopics = new Set([
    "General question",
    "Order question",
    "Group dining",
    "Private event",
]);
const reservationTimes = new Set([
    "12:00 pm",
    "1:30 pm",
    "5:30 pm",
    "6:30 pm",
    "7:30 pm",
    "8:30 pm",
]);

function submissionBody(body) {
    if (!body || typeof body !== "object" || Array.isArray(body)) {
        throw new HttpError(400, "Submission details are required.");
    }
    return body;
}

function requiredText(value, label, maxLength) {
    if (typeof value !== "string") {
        throw new HttpError(400, `${label} is required.`);
    }
    const text = value.trim();
    if (!text || text.length > maxLength) {
        throw new HttpError(400, `${label} must be between 1 and ${maxLength} characters.`);
    }
    return text;
}

function emailAddress(value) {
    const email = requiredText(value, "Email", 254);
    if (!emailPattern.test(email)) {
        throw new HttpError(400, "Enter a valid email address.");
    }
    return email;
}

export function validateContactSubmission(body) {
    const submission = submissionBody(body);
    const topic = requiredText(submission.topic, "Topic", 60);
    if (!contactTopics.has(topic)) {
        throw new HttpError(400, "Choose a valid message topic.");
    }
    return {
        name: requiredText(submission.name, "Name", 100),
        email: emailAddress(submission.email),
        topic,
        message: requiredText(submission.message, "Message", 3000),
    };
}

export function validateReservationSubmission(body) {
    const submission = submissionBody(body);
    const date = requiredText(submission.date, "Date", 10);
    const parsedDate = new Date(`${date}T00:00:00.000Z`);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)
        || Number.isNaN(parsedDate.getTime())
        || parsedDate.toISOString().slice(0, 10) !== date) {
        throw new HttpError(400, "Enter a valid reservation date.");
    }

    const time = requiredText(submission.time, "Time", 20);
    if (!reservationTimes.has(time)) {
        throw new HttpError(400, "Choose a valid reservation time.");
    }

    const guests = Number(submission.guests);
    if (!Number.isInteger(guests) || guests < 1 || guests > 8) {
        throw new HttpError(400, "Reservations are available for 1 to 8 guests.");
    }

    return {
        name: requiredText(submission.name, "Name", 100),
        email: emailAddress(submission.email),
        date,
        time,
        guests,
    };
}
