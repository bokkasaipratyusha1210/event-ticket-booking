const express = require("express");
const cors = require("cors");
const bcrypt = require("bcryptjs");
const db = require("./database");

const app = express();

app.use(cors());
app.use(express.json());

app.post("/api/auth/register", async (req, res) => {
    const { name, email, password } = req.body || {};

    if (
        typeof name !== "string" || !name.trim() ||
        typeof email !== "string" || !email.trim() ||
        typeof password !== "string" || password.length < 8
    ) {
        return res.status(400).json({
            message: "Valid name, email and password are required"
        });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const existingUser = db.prepare(
        "SELECT id FROM users WHERE email = ?"
    ).get(normalizedEmail);

    if (existingUser) {
        return res.status(409).json({
            message: "Email already registered"
        });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    try {
        db.prepare(`
            INSERT INTO users (name, email, password)
            VALUES (?, ?, ?)
        `).run(name.trim(), normalizedEmail, hashedPassword);

        return res.status(201).json({
            message: "Registration successful"
        });
    } catch (error) {
        if (error.code === "SQLITE_CONSTRAINT_UNIQUE") {
            return res.status(409).json({
                message: "Email already registered"
            });
        }

        return res.status(500).json({
            message: "Registration failed"
        });
    }
});

module.exports = app;