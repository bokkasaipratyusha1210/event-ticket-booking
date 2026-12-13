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

test("Admin can add seats to an event", async () => {
    const created = await request(app)
        .post("/api/events")
        .set("Authorization", `Bearer ${adminToken}`)
        .send(event);

    const res = await request(app)
        .post(`/api/events/${created.body.id}/add-seats`)
        .set("Authorization", `Bearer ${adminToken}`)
        .send({ seats: 50 });

    expect(res.statusCode).toBe(200);

    const updated = db.prepare(
        "SELECT * FROM events WHERE id = ?"
    ).get(created.body.id);

    expect(updated.seats_available).toBe(150);
});

test("Normal user cannot add seats", async () => {
    const res = await request(app)
        .post("/api/events/1/add-seats")
        .set("Authorization", `Bearer ${userToken}`)
        .send({ seats: 50 });

    expect(res.statusCode).toBe(403);
});

test.each([0, -5, 2.5, "10"])(
    "Invalid seat quantity %s is rejected",
    async (seats) => {
        const created = await request(app)
            .post("/api/events")
            .set("Authorization", `Bearer ${adminToken}`)
            .send(event);

        const res = await request(app)
            .post(`/api/events/${created.body.id}/add-seats`)
            .set("Authorization", `Bearer ${adminToken}`)
            .send({ seats });

        expect(res.statusCode).toBe(400);

        const updated = db.prepare(
            "SELECT * FROM events WHERE id = ?"
        ).get(created.body.id);

        expect(updated.seats_available).toBe(100);
    }
);

test("Cannot add seats to nonexistent event", async () => {
    const res = await request(app)
        .post("/api/events/999999/add-seats")
        .set("Authorization", `Bearer ${adminToken}`)
        .send({ seats: 50 });

    expect(res.statusCode).toBe(404);
});
test("Updating a nonexistent event returns 404", async () => {
    const res = await request(app)
        .put("/api/events/999999")
        .set("Authorization", `Bearer ${adminToken}`)
        .send({ name: "Updated Event" });

    expect(res.statusCode).toBe(404);
});

test("Deleting a nonexistent event returns 404", async () => {
    const res = await request(app)
        .delete("/api/events/999999")
        .set("Authorization", `Bearer ${adminToken}`);

    expect(res.statusCode).toBe(404);
});

test("Normal user cannot update an event", async () => {
    const res = await request(app)
        .put("/api/events/1")
        .set("Authorization", `Bearer ${userToken}`)
        .send({ name: "Updated Event" });

    expect(res.statusCode).toBe(403);
});

test("Negative ticket price is rejected during update", async () => {
    const created = await request(app)
        .post("/api/events")
        .set("Authorization", `Bearer ${adminToken}`)
        .send(event);

    const res = await request(app)
        .put(`/api/events/${created.body.id}`)
        .set("Authorization", `Bearer ${adminToken}`)
        .send({ ticket_price: -100 });

    expect(res.statusCode).toBe(400);
});

test("Search events by venue", async () => {
    await request(app)
        .post("/api/events")
        .set("Authorization", `Bearer ${adminToken}`)
        .send(event);

    const res = await request(app)
        .get("/api/events/search?venue=Hyderabad")
        .set("Authorization", `Bearer ${userToken}`);

    expect(res.statusCode).toBe(200);
    expect(res.body.length).toBe(1);
});

test("Search events by category", async () => {
    await request(app)
        .post("/api/events")
        .set("Authorization", `Bearer ${adminToken}`)
        .send(event);

    const res = await request(app)
        .get("/api/events/search?category=Concert")
        .set("Authorization", `Bearer ${userToken}`);

    expect(res.statusCode).toBe(200);
    expect(res.body.length).toBe(1);
});

test("Search events by price range", async () => {
    await request(app)
        .post("/api/events")
        .set("Authorization", `Bearer ${adminToken}`)
        .send(event);

    const res = await request(app)
        .get("/api/events/search?minPrice=100&maxPrice=600")
        .set("Authorization", `Bearer ${userToken}`);

    expect(res.statusCode).toBe(200);
    expect(res.body.length).toBe(1);
});

test("Invalid minimum price filter is rejected", async () => {
    const res = await request(app)
        .get("/api/events/search?minPrice=-100")
        .set("Authorization", `Bearer ${userToken}`);

    expect(res.statusCode).toBe(400);
});

test("Invalid date filter is rejected", async () => {
    const res = await request(app)
        .get("/api/events/search?startDate=invalid")
        .set("Authorization", `Bearer ${userToken}`);

    expect(res.statusCode).toBe(400);
});