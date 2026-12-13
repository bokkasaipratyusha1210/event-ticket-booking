const request = require("supertest");
const jwt = require("jsonwebtoken");
const app = require("../app");
const db = require("../database");

const adminToken = jwt.sign(
    { id: 1, role: "admin" },
    process.env.JWT_SECRET
);

const userToken = jwt.sign(
    { id: 2, role: "user" },
    process.env.JWT_SECRET
);

const event = {
    event_code: "EVT001",
    name: "Music Festival",
    venue: "Hyderabad",
    category: "Concert",
    date_time: "2028-06-20T18:00:00Z",
    ticket_price: 500,
    seats_available: 100
};

beforeEach(() => {
    db.prepare("DELETE FROM bookings").run();
    db.prepare("DELETE FROM events").run();
});

test("Admin can create an event", async () => {
    const res = await request(app)
        .post("/api/events")
        .set("Authorization", `Bearer ${adminToken}`)
        .send(event);

    expect(res.statusCode).toBe(201);
});

test("Normal user cannot create an event", async () => {
    const res = await request(app)
        .post("/api/events")
        .set("Authorization", `Bearer ${userToken}`)
        .send(event);

    expect(res.statusCode).toBe(403);
});

test("Duplicate event code is rejected", async () => {
    await request(app)
        .post("/api/events")
        .set("Authorization", `Bearer ${adminToken}`)
        .send(event);

    const res = await request(app)
        .post("/api/events")
        .set("Authorization", `Bearer ${adminToken}`)
        .send(event);

    expect(res.statusCode).toBe(409);
});

test("Missing event details are rejected", async () => {
    const res = await request(app)
        .post("/api/events")
        .set("Authorization", `Bearer ${adminToken}`)
        .send({ name: "Music Festival" });

    expect(res.statusCode).toBe(400);
});