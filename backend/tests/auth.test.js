const request = require("supertest");
const app = require("../app");
const db = require("../database");

beforeEach(() => {
    db.prepare("DELETE FROM bookings").run();
    db.prepare("DELETE FROM users").run();
});

test("User can register successfully", async () => {
    const res = await request(app)
        .post("/api/auth/register")
        .send({
            name: "Test User",
            email: "test@example.com",
            password: "password123"
        });

    expect(res.statusCode).toBe(201);
    expect(res.body.message).toBe("Registration successful");
});

test("Duplicate email is rejected", async () => {
    const user = {
        name: "Test User",
        email: "test@example.com",
        password: "password123"
    };

    await request(app).post("/api/auth/register").send(user);

    const res = await request(app)
        .post("/api/auth/register")
        .send(user);

    expect(res.statusCode).toBe(409);
});

test("Missing fields are rejected", async () => {
    const res = await request(app)
        .post("/api/auth/register")
        .send({ name: "Test User" });

    expect(res.statusCode).toBe(400);
});