const { authenticate, adminOnly } = require("./middleware");
require("dotenv").config({ quiet: true });
const jwt = require("jsonwebtoken");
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
app.post("/api/auth/login", async (req, res) => {
    const { email, password } = req.body || {};

    if (
        typeof email !== "string" ||
        !email.trim() ||
        typeof password !== "string" ||
        !password
    ) {
        return res.status(400).json({
            message: "Email and password are required"
        });
    }

    const user = db.prepare(
        "SELECT * FROM users WHERE email = ?"
    ).get(email.trim().toLowerCase());

    if (!user) {
        return res.status(401).json({
            message: "Invalid email or password"
        });
    }

    const validPassword = await bcrypt.compare(
        password,
        user.password
    );

    if (!validPassword) {
        return res.status(401).json({
            message: "Invalid email or password"
        });
    }

    const token = jwt.sign(
        {
            id: user.id,
            role: user.role
        },
        process.env.JWT_SECRET,
        { expiresIn: "24h" }
    );

    res.status(200).json({
        message: "Login successful",
        token,
        user: {
            id: user.id,
            name: user.name,
            email: user.email,
            role: user.role
        }
    });
});
app.post("/api/events", authenticate, adminOnly, (req, res) => {
    const {
        event_code,
        name,
        venue,
        category,
        date_time,
        ticket_price,
        seats_available
    } = req.body || {};

    if (
        ![event_code, name, venue, category, date_time]
            .every(value => typeof value === "string" && value.trim()) ||
        !Number.isFinite(ticket_price) ||
        ticket_price < 0 ||
        !Number.isInteger(seats_available) ||
        seats_available < 0 ||
        !Number.isFinite(Date.parse(date_time))
    ) {
        return res.status(400).json({
            message: "Invalid or missing event details"
        });
    }

    const existingEvent = db.prepare(
        "SELECT id FROM events WHERE event_code = ?"
    ).get(event_code.trim());

    if (existingEvent) {
        return res.status(409).json({
            message: "Event code already exists"
        });
    }

    const result = db.prepare(`
        INSERT INTO events (
            event_code, name, venue, category,
            date_time, ticket_price, seats_available
        )
        VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(
        event_code.trim(),
        name.trim(),
        venue.trim(),
        category.trim(),
        new Date(date_time).toISOString(),
        ticket_price,
        seats_available
    );

    res.status(201).json({
        message: "Event created successfully",
        id: result.lastInsertRowid
    });
});
app.get("/api/events", authenticate, (req, res) => {
    const events = db.prepare(`
        SELECT * FROM events
        WHERE date_time > ?
        ORDER BY date_time ASC
    `).all(new Date().toISOString());

    res.json(events);
});
app.get("/api/events/search", authenticate, (req, res) => {
    const {
        name,
        venue,
        category,
        startDate,
        endDate,
        minPrice,
        maxPrice
    } = req.query;

    let query = "SELECT * FROM events WHERE date_time > ?";
    const params = [new Date().toISOString()];

    if (name) {
        query += " AND name LIKE ?";
        params.push(`%${name}%`);
    }

    if (venue) {
        query += " AND venue LIKE ?";
        params.push(`%${venue}%`);
    }

    if (category) {
        query += " AND category LIKE ?";
        params.push(`%${category}%`);
    }

    if (startDate) {
        if (!Number.isFinite(Date.parse(startDate))) {
            return res.status(400).json({
                message: "Invalid start date"
            });
        }

        query += " AND date_time >= ?";
        params.push(new Date(startDate).toISOString());
    }

    if (endDate) {
        if (!Number.isFinite(Date.parse(endDate))) {
            return res.status(400).json({
                message: "Invalid end date"
            });
        }

        query += " AND date_time <= ?";
        params.push(new Date(endDate).toISOString());
    }

    if (minPrice !== undefined) {
        if (!Number.isFinite(Number(minPrice)) || Number(minPrice) < 0) {
            return res.status(400).json({
                message: "Invalid minimum price"
            });
        }

        query += " AND ticket_price >= ?";
        params.push(Number(minPrice));
    }

    if (maxPrice !== undefined) {
        if (!Number.isFinite(Number(maxPrice)) || Number(maxPrice) < 0) {
            return res.status(400).json({
                message: "Invalid maximum price"
            });
        }

        query += " AND ticket_price <= ?";
        params.push(Number(maxPrice));
    }

    query += " ORDER BY date_time ASC";

    const events = db.prepare(query).all(...params);

    res.json(events);
});
app.put("/api/events/:id", authenticate, adminOnly, (req, res) => {
    const event = db.prepare(
        "SELECT * FROM events WHERE id = ?"
    ).get(req.params.id);

    if (!event) {
        return res.status(404).json({
            message: "Event not found"
        });
    }

    const updated = { ...event, ...req.body };

    if (
        ![updated.event_code, updated.name, updated.venue,
          updated.category, updated.date_time]
            .every(value => typeof value === "string" && value.trim()) ||
        !Number.isFinite(updated.ticket_price) ||
        updated.ticket_price < 0 ||
        !Number.isFinite(Date.parse(updated.date_time))
    ) {
        return res.status(400).json({
            message: "Invalid event details"
        });
    }

    const duplicate = db.prepare(`
        SELECT id FROM events
        WHERE event_code = ? AND id != ?
    `).get(updated.event_code.trim(), event.id);

    if (duplicate) {
        return res.status(409).json({
            message: "Event code already exists"
        });
    }

    db.prepare(`
        UPDATE events
        SET event_code = ?, name = ?, venue = ?,
            category = ?, date_time = ?, ticket_price = ?
        WHERE id = ?
    `).run(
        updated.event_code.trim(),
        updated.name.trim(),
        updated.venue.trim(),
        updated.category.trim(),
        new Date(updated.date_time).toISOString(),
        updated.ticket_price,
        event.id
    );

    res.json({
        message: "Event updated successfully"
    });
});
app.delete("/api/events/:id", authenticate, adminOnly, (req, res) => {
    const event = db.prepare(
        "SELECT id FROM events WHERE id = ?"
    ).get(req.params.id);

    if (!event) {
        return res.status(404).json({
            message: "Event not found"
        });
    }

    const booking = db.prepare(
        "SELECT id FROM bookings WHERE event_id = ?"
    ).get(event.id);

    if (booking) {
        return res.status(409).json({
            message: "Cannot delete an event with booking history"
        });
    }

    db.prepare(
        "DELETE FROM events WHERE id = ?"
    ).run(event.id);

    res.json({
        message: "Event deleted successfully"
    });
});
const bookTickets = db.transaction((eventId, userId, tickets) => {
    const event = db.prepare(
        "SELECT * FROM events WHERE id = ?"
    ).get(eventId);

    if (!event) {
        return { status: 404, message: "Event not found" };
    }

    if (new Date(event.date_time) <= new Date()) {
        return { status: 400, message: "Event has already started" };
    }

    if (tickets > event.seats_available) {
        return { status: 400, message: "Not enough seats available" };
    }

    const totalPrice = Math.round(
        event.ticket_price * tickets * 100
    ) / 100;

    db.prepare(`
        UPDATE events
        SET seats_available = seats_available - ?
        WHERE id = ?
    `).run(tickets, eventId);

    const booking = db.prepare(`
        INSERT INTO bookings (
            user_id, event_id, tickets, total_price
        )
        VALUES (?, ?, ?, ?)
    `).run(userId, eventId, tickets, totalPrice);

    return {
        status: 201,
        message: "Booking successful",
        bookingId: booking.lastInsertRowid,
        totalPrice
    };
});

app.post("/api/events/:id/book", authenticate, (req, res) => {
    const { tickets } = req.body || {};

    if (!Number.isInteger(tickets) || tickets < 1) {
        return res.status(400).json({
            message: "Tickets must be a positive whole number"
        });
    }

    try {
        const result = bookTickets.immediate(
            req.params.id,
            req.user.id,
            tickets
        );

        res.status(result.status).json(result);

    } catch (error) {
        res.status(500).json({
            message: "Booking failed"
        });
    }
});
app.get("/api/bookings/me", authenticate, (req, res) => {
    const bookings = db.prepare(`
        SELECT
            bookings.*,
            events.name AS event_name,
            events.venue,
            events.category,
            events.date_time
        FROM bookings
        JOIN events ON bookings.event_id = events.id
        WHERE bookings.user_id = ?
        ORDER BY bookings.booked_at DESC
    `).all(req.user.id);

    res.json(bookings);
});
const cancelBooking = db.transaction((bookingId, userId) => {
    const booking = db.prepare(`
        SELECT bookings.*, events.date_time
        FROM bookings
        JOIN events ON bookings.event_id = events.id
        WHERE bookings.id = ?
    `).get(bookingId);

    if (!booking) {
        return {
            status: 404,
            message: "Booking not found"
        };
    }

    if (booking.user_id !== userId) {
        return {
            status: 403,
            message: "You cannot cancel this booking"
        };
    }

    if (booking.status === "cancelled") {
        return {
            status: 400,
            message: "Booking already cancelled"
        };
    }

    if (new Date(booking.date_time) <= new Date()) {
        return {
            status: 400,
            message: "Event has already started"
        };
    }

    db.prepare(`
        UPDATE bookings
        SET status = 'cancelled'
        WHERE id = ?
    `).run(bookingId);

    db.prepare(`
        UPDATE events
        SET seats_available = seats_available + ?
        WHERE id = ?
    `).run(booking.tickets, booking.event_id);

    return {
        status: 200,
        message: "Booking cancelled successfully"
    };
});

app.post("/api/bookings/:id/cancel", authenticate, (req, res) => {
    try {
        const result = cancelBooking.immediate(
            req.params.id,
            req.user.id
        );

        res.status(result.status).json(result);

    } catch (error) {
        res.status(500).json({
            message: "Cancellation failed"
        });
    }
});
app.post("/api/events/:id/add-seats", authenticate, adminOnly, (req, res) => {
    const { seats } = req.body || {};

    if (!Number.isSafeInteger(seats) || seats < 1) {
        return res.status(400).json({
            message: "Seats must be a positive whole number"
        });
    }

    const result = db.prepare(`
        UPDATE events
        SET seats_available = seats_available + ?
        WHERE id = ?
    `).run(seats, req.params.id);

    if (result.changes === 0) {
        return res.status(404).json({
            message: "Event not found"
        });
    }

    const event = db.prepare(
        "SELECT * FROM events WHERE id = ?"
    ).get(req.params.id);

    res.json({
        message: "Seats added successfully",
        seats_available: event.seats_available
    });
});
module.exports = app;