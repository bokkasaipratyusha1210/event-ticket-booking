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
test("User can login successfully", async () => {
    const user = {
        name: "Test User",
        email: "test@example.com",
        password: "password123"
    };

    await request(app)
        .post("/api/auth/register")
        .send(user);

    const res = await request(app)
        .post("/api/auth/login")
        .send({
            email: user.email,
            password: user.password
        });

    expect(res.statusCode).toBe(200);
    expect(res.body.token).toBeDefined();
});

test("Incorrect password is rejected", async () => {
    await request(app)
        .post("/api/auth/register")
        .send({
            name: "Test User",
            email: "test@example.com",
            password: "password123"
        });

    const res = await request(app)
        .post("/api/auth/login")
        .send({
            email: "test@example.com",
            password: "wrongpassword"
        });

    expect(res.statusCode).toBe(401);
});

test("Unregistered user cannot login", async () => {
    const res = await request(app)
        .post("/api/auth/login")
        .send({
            email: "unknown@example.com",
            password: "password123"
        });

    expect(res.statusCode).toBe(401);
});