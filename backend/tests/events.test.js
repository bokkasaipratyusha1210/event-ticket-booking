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
test("User can view upcoming events", async () => {
    await request(app)
        .post("/api/events")
        .set("Authorization", `Bearer ${adminToken}`)
        .send(event);

    const res = await request(app)
        .get("/api/events")
        .set("Authorization", `Bearer ${userToken}`);

    expect(res.statusCode).toBe(200);
    expect(res.body.length).toBe(1);
});

test("User can search events by name", async () => {
    await request(app)
        .post("/api/events")
        .set("Authorization", `Bearer ${adminToken}`)
        .send(event);

    const res = await request(app)
        .get("/api/events/search?name=Music")
        .set("Authorization", `Bearer ${userToken}`);

    expect(res.statusCode).toBe(200);
    expect(res.body.length).toBe(1);
});

test("Search returns empty array when no events match", async () => {
    const res = await request(app)
        .get("/api/events/search?name=Unknown")
        .set("Authorization", `Bearer ${userToken}`);

    expect(res.statusCode).toBe(200);
    expect(res.body.length).toBe(0);
});

test("Unauthenticated user cannot view events", async () => {
    const res = await request(app).get("/api/events");

    expect(res.statusCode).toBe(401);
});
test("Admin can update an event", async () => {
    const created = await request(app)
        .post("/api/events")
        .set("Authorization", `Bearer ${adminToken}`)
        .send(event);

    const res = await request(app)
        .put(`/api/events/${created.body.id}`)
        .set("Authorization", `Bearer ${adminToken}`)
        .send({ name: "Updated Music Festival" });

    expect(res.statusCode).toBe(200);
});

test("Admin can delete an event", async () => {
    const created = await request(app)
        .post("/api/events")
        .set("Authorization", `Bearer ${adminToken}`)
        .send(event);

    const res = await request(app)
        .delete(`/api/events/${created.body.id}`)
        .set("Authorization", `Bearer ${adminToken}`);

    expect(res.statusCode).toBe(200);
});

test("Normal user cannot delete an event", async () => {
    const res = await request(app)
        .delete("/api/events/1")
        .set("Authorization", `Bearer ${userToken}`);

    expect(res.statusCode).toBe(403);
});

test("Updating to a duplicate event code is rejected", async () => {
    await request(app)
        .post("/api/events")
        .set("Authorization", `Bearer ${adminToken}`)
        .send(event);

    const second = await request(app)
        .post("/api/events")
        .set("Authorization", `Bearer ${adminToken}`)
        .send({ ...event, event_code: "EVT002" });

    const res = await request(app)
        .put(`/api/events/${second.body.id}`)
        .set("Authorization", `Bearer ${adminToken}`)
        .send({ event_code: "EVT001" });

    expect(res.statusCode).toBe(409);
});