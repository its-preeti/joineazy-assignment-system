require("dotenv").config();
const pool = require("./src/config/db");
const bcrypt = require("bcryptjs");

const createAdmin = async () => {
  try {
    const name = "Joineazy Admin";
    const email = "admin@joineazy.com";
    const password = "Admin@12345";

    const existing = await pool.query(
      "SELECT id FROM users WHERE email = $1",
      [email]
    );

    if (existing.rows.length > 0) {
      console.log("Admin account already exists.");
      return;
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    await pool.query(
      `INSERT INTO users (name, email, password, role)
       VALUES ($1, $2, $3, 'admin')`,
      [name, email, hashedPassword]
    );

    console.log("Admin account created successfully!");
  } catch (error) {
    console.error("Admin creation failed:", error.message);
  } finally {
    await pool.end();
  }
};

createAdmin();