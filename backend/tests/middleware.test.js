const express = require("express");
const request = require("supertest");
const jwt = require("jsonwebtoken");
require("dotenv").config({ quiet: true });

const { authenticate, adminOnly } = require("../middleware");

const app = express();

app.get("/protected", authenticate, (req, res) => {
    res.json({ message: "Access granted" });
});

app.get("/admin", authenticate, adminOnly, (req, res) => {
    res.json({ message: "Admin access granted" });
});

function createToken(role) {
    return jwt.sign(
        { id: 1, role },
        process.env.JWT_SECRET
    );
}

test("Request without token is rejected", async () => {
    const res = await request(app).get("/protected");

    expect(res.statusCode).toBe(401);
});

test("Invalid token is rejected", async () => {
    const res = await request(app)
        .get("/protected")
        .set("Authorization", "Bearer invalidtoken");

    expect(res.statusCode).toBe(401);
});

test("Valid token allows access", async () => {
    const res = await request(app)
        .get("/protected")
        .set("Authorization", `Bearer ${createToken("user")}`);

    expect(res.statusCode).toBe(200);
});

test("Normal user cannot access admin route", async () => {
    const res = await request(app)
        .get("/admin")
        .set("Authorization", `Bearer ${createToken("user")}`);

    expect(res.statusCode).toBe(403);
});

test("Admin can access admin route", async () => {
    const res = await request(app)
        .get("/admin")
        .set("Authorization", `Bearer ${createToken("admin")}`);

    expect(res.statusCode).toBe(200);
});