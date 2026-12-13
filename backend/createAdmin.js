const bcrypt = require("bcryptjs");
const db = require("./database");

const email = process.argv[2];
const password = process.argv[3];

if (!email || !password || password.length < 8) {
    console.log("Provide an email and password of at least 8 characters");
    process.exit(1);
}

const hashedPassword = bcrypt.hashSync(password, 10);

db.prepare(`
    INSERT INTO users (name, email, password, role)
    VALUES (?, ?, ?, ?)
`).run(
    "Admin",
    email.trim().toLowerCase(),
    hashedPassword,
    "admin"
);

console.log("Admin created successfully");