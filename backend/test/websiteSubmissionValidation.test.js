import assert from "node:assert/strict";
import test from "node:test";
import {
    validateContactSubmission,
    validateReservationSubmission,
} from "../src/services/websiteSubmissionValidation.js";

test("validates and trims contact submissions", () => {
    assert.deepEqual(validateContactSubmission({
        name: "  Sam  ",
        email: " sam@example.com ",
        topic: "General question",
        message: "  Is the patio open?  ",
    }), {
        name: "Sam",
        email: "sam@example.com",
        topic: "General question",
        message: "Is the patio open?",
    });
});

test("rejects invalid contact email addresses", () => {
    assert.throws(
        () => validateContactSubmission({
            name: "Sam",
            email: "not-an-email",
            topic: "General question",
            message: "Hello",
        }),
        { status: 400 },
    );
});

test("validates reservation dates and guest counts", () => {
    assert.deepEqual(validateReservationSubmission({
        name: "Sam",
        email: "sam@example.com",
        date: "2026-12-25",
        time: "6:30 pm",
        guests: "4",
    }), {
        name: "Sam",
        email: "sam@example.com",
        date: "2026-12-25",
        time: "6:30 pm",
        guests: 4,
    });
});

test("rejects unsupported reservation dates, times, and guest counts", () => {
    const submission = {
        name: "Sam",
        email: "sam@example.com",
        date: "2026-02-30",
        time: "6:30 pm",
        guests: "4",
    };
    assert.throws(() => validateReservationSubmission(submission), { status: 400 });
    assert.throws(() => validateReservationSubmission({ ...submission, date: "2026-12-25", time: "9:00 pm" }), { status: 400 });
    assert.throws(() => validateReservationSubmission({ ...submission, date: "2026-12-25", guests: "9" }), { status: 400 });
});
