const Database = require("better-sqlite3");

const db = new Database(
    process.env.NODE_ENV === "test" ? "test.db" : "events.db"
);

db.pragma("foreign_keys = ON");

db.exec(`
    CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        email TEXT UNIQUE NOT NULL,
        password TEXT NOT NULL,
        role TEXT DEFAULT 'user'
            CHECK(role IN ('user', 'admin'))
    );

    CREATE TABLE IF NOT EXISTS events (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        event_code TEXT UNIQUE NOT NULL,
        name TEXT NOT NULL,
        venue TEXT NOT NULL,
        category TEXT NOT NULL,
        date_time TEXT NOT NULL,
        ticket_price REAL NOT NULL CHECK(ticket_price >= 0),
        seats_available INTEGER NOT NULL
            CHECK(seats_available >= 0)
    );

    CREATE TABLE IF NOT EXISTS bookings (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        event_id INTEGER NOT NULL,
        tickets INTEGER NOT NULL CHECK(tickets >= 1),
        total_price REAL NOT NULL,
        booked_at TEXT DEFAULT CURRENT_TIMESTAMP,
        status TEXT DEFAULT 'confirmed'
            CHECK(status IN ('confirmed', 'cancelled')),
        FOREIGN KEY (user_id) REFERENCES users(id),
        FOREIGN KEY (event_id) REFERENCES events(id)
    );
`);

module.exports = db;