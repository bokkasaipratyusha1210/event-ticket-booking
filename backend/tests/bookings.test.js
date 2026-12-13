const request = require("supertest");
const jwt = require("jsonwebtoken");
const app = require("../app");
const db = require("../database");

let userToken;
let eventId;
let userId;

beforeEach(() => {
    db.prepare("DELETE FROM bookings").run();
    db.prepare("DELETE FROM events").run();
    db.prepare("DELETE FROM users").run();

    const user = db.prepare(`
        INSERT INTO users (name, email, password)
        VALUES (?, ?, ?)
    `).run("Test User", "test@example.com", "testpassword");

    userId = user.lastInsertRowid;

    userToken = jwt.sign(
        { id: userId, role: "user" },
        process.env.JWT_SECRET
    );

    const event = db.prepare(`
        INSERT INTO events (
            event_code, name, venue, category,
            date_time, ticket_price, seats_available
        )
        VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(
        "EVT001",
        "Music Festival",
        "Hyderabad",
        "Concert",
        new Date(Date.now() + 86400000).toISOString(),
        500,
        10
    );

    eventId = event.lastInsertRowid;
});

function book(tickets) {
    return request(app)
        .post(`/api/events/${eventId}/book`)
        .set("Authorization", `Bearer ${userToken}`)
        .send({ tickets });
}

test("User can book tickets successfully", async () => {
    const res = await book(2);

    expect(res.statusCode).toBe(201);

    const event = db.prepare(
        "SELECT * FROM events WHERE id = ?"
    ).get(eventId);

    expect(event.seats_available).toBe(8);

    const booking = db.prepare(
        "SELECT * FROM bookings WHERE event_id = ?"
    ).get(eventId);

    expect(booking.tickets).toBe(2);
    expect(booking.total_price).toBe(1000);
    expect(booking.status).toBe("confirmed");
    expect(booking.user_id).toBe(userId);
});

test("Cannot book more tickets than available", async () => {
    const res = await book(11);

    expect(res.statusCode).toBe(400);

    const event = db.prepare(
        "SELECT * FROM events WHERE id = ?"
    ).get(eventId);

    expect(event.seats_available).toBe(10);
});

test.each([0, -2, 1.5, "2"])(
    "Invalid ticket quantity %s is rejected",
    async (tickets) => {
        const res = await book(tickets);

        expect(res.statusCode).toBe(400);

        const event = db.prepare(
            "SELECT * FROM events WHERE id = ?"
        ).get(eventId);

        expect(event.seats_available).toBe(10);
    }
);

test("Cannot book a past event", async () => {
    db.prepare(`
        UPDATE events SET date_time = ? WHERE id = ?
    `).run("2020-01-01T10:00:00Z", eventId);

    const res = await book(2);

    expect(res.statusCode).toBe(400);
});

test("Cannot book a sold-out event", async () => {
    await book(10);

    const res = await book(1);

    expect(res.statusCode).toBe(400);
});

test("Concurrent bookings cannot exceed available seats", async () => {
    const results = await Promise.all([
        book(7),
        book(7)
    ]);

    expect(results.map(r => r.statusCode).sort())
        .toEqual([201, 400]);

    const event = db.prepare(
        "SELECT * FROM events WHERE id = ?"
    ).get(eventId);

    expect(event.seats_available).toBe(3);
});
test("User can view their bookings", async () => {
    await book(2);

    const res = await request(app)
        .get("/api/bookings/me")
        .set("Authorization", `Bearer ${userToken}`);

    expect(res.statusCode).toBe(200);
    expect(res.body.length).toBe(1);
    expect(res.body[0].tickets).toBe(2);
});

function cancel(bookingId, token = userToken) {
    return request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set("Authorization", `Bearer ${token}`);
}

test("User can cancel a booking and restore seats", async () => {
    const booked = await book(2);

    const res = await cancel(booked.body.bookingId);

    expect(res.statusCode).toBe(200);

    const event = db.prepare(
        "SELECT * FROM events WHERE id = ?"
    ).get(eventId);

    expect(event.seats_available).toBe(10);

    const booking = db.prepare(
        "SELECT * FROM bookings WHERE id = ?"
    ).get(booked.body.bookingId);

    expect(booking.status).toBe("cancelled");
});

test("Booking cannot be cancelled twice", async () => {
    const booked = await book(2);

    await cancel(booked.body.bookingId);

    const res = await cancel(booked.body.bookingId);

    expect(res.statusCode).toBe(400);

    const event = db.prepare(
        "SELECT * FROM events WHERE id = ?"
    ).get(eventId);

    expect(event.seats_available).toBe(10);
});

test("User cannot cancel another user's booking", async () => {
    const booked = await book(2);

    const otherToken = jwt.sign(
        { id: userId + 1, role: "user" },
        process.env.JWT_SECRET
    );

    const res = await cancel(
        booked.body.bookingId,
        otherToken
    );

    expect(res.statusCode).toBe(403);
});

test("Cannot cancel after event has started", async () => {
    const booked = await book(2);

    db.prepare(`
        UPDATE events SET date_time = ? WHERE id = ?
    `).run("2020-01-01T10:00:00Z", eventId);

    const res = await cancel(booked.body.bookingId);

    expect(res.statusCode).toBe(400);
});
test("Cannot book a nonexistent event", async () => {
    const res = await request(app)
        .post("/api/events/999999/book")
        .set("Authorization", `Bearer ${userToken}`)
        .send({ tickets: 2 });

    expect(res.statusCode).toBe(404);
});

test("Cannot cancel a nonexistent booking", async () => {
    const res = await cancel(999999);

    expect(res.statusCode).toBe(404);
});

test("User without bookings receives an empty array", async () => {
    const res = await request(app)
        .get("/api/bookings/me")
        .set("Authorization", `Bearer ${userToken}`);

    expect(res.statusCode).toBe(200);
    expect(res.body).toEqual([]);
});