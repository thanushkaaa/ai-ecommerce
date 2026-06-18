const router = require("express").Router();
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const db = require("../db");
const { authenticateToken, JWT_SECRET } = require("../middleware/auth");

// Register Route
router.post("/register", (req, res) => {
  const { name, email, password } = req.body;

  if (!name || !email || !password) {
    return res.status(400).json({ message: "Please enter all fields." });
  }

  // Check if user already exists
  db.query("SELECT * FROM users WHERE email = ?", [email], async (err, results) => {
    if (err) {
      return res.status(500).json({ message: "Database error.", error: err });
    }
    if (results.length > 0) {
      return res.status(400).json({ message: "User with this email already exists." });
    }

    try {
      // Hash password
      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash(password, salt);

      // Determine role: default is 'user', unless it is admin@admin.com
      const role = email === "admin@admin.com" ? "admin" : "user";

      db.query(
        "INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)",
        [name, email, hashedPassword, role],
        (err, results) => {
          if (err) {
            return res.status(500).json({ message: "Failed to register user.", error: err });
          }

          // Create token
          const token = jwt.sign(
            { id: results.insertId, email: email, role: role },
            JWT_SECRET,
            { expiresIn: "1d" }
          );

          res.status(201).json({
            token,
            user: {
              id: results.insertId,
              name,
              email,
              role
            }
          });
        }
      );
    } catch (e) {
      res.status(500).json({ message: "Server error during registration.", error: e.message });
    }
  });
});

// Login Route
router.post("/login", (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ message: "Please enter all fields." });
  }

  db.query("SELECT * FROM users WHERE email = ?", [email], async (err, results) => {
    if (err) {
      return res.status(500).json({ message: "Database error.", error: err });
    }
    if (results.length === 0) {
      return res.status(400).json({ message: "Invalid email or password." });
    }

    const user = results[0];

    // Validate password
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ message: "Invalid email or password." });
    }

    // Sign Token
    const token = jwt.sign(
      { id: user.id, email: user.email, role: user.role },
      JWT_SECRET,
      { expiresIn: "1d" }
    );

    res.json({
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role
      }
    });
  });
});

// Get Current User Session Route
router.get("/me", authenticateToken, (req, res) => {
  db.query("SELECT id, name, email, role, created_at FROM users WHERE id = ?", [req.user.id], (err, results) => {
    if (err) {
      return res.status(500).json({ message: "Database error.", error: err });
    }
    if (results.length === 0) {
      return res.status(404).json({ message: "User not found." });
    }
    res.json(results[0]);
  });
});

module.exports = router;