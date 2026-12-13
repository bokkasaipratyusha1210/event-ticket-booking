const db = require("../database");

test("Database contains all three required tables", () => {
    const tables = db.prepare(
        "SELECT name FROM sqlite_master WHERE type='table'"
    ).all();

    const names = tables.map(table => table.name);

    expect(names).toContain("users");
    expect(names).toContain("events");
    expect(names).toContain("bookings");
});