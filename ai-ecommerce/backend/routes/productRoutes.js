const router = require("express").Router();
const db = require("../db");
const { authenticateToken, isAdmin } = require("../middleware/auth");

// GET all products with filtering, searching, and sorting
router.get("/", (req, res) => {
  const { search, category, sort } = req.query;

  let query = "SELECT p.*, c.name as category_name FROM products p LEFT JOIN categories c ON p.category_id = c.id WHERE 1=1";
  const params = [];

  if (search) {
    query += " AND (p.name LIKE ? OR p.description LIKE ?)";
    params.push(`%${search}%`, `%${search}%`);
  }

  if (category) {
    query += " AND p.category_id = ?";
    params.push(category);
  }

  if (sort === "price_asc") {
    query += " ORDER BY p.price ASC";
  } else if (sort === "price_desc") {
    query += " ORDER BY p.price DESC";
  } else {
    query += " ORDER BY p.created_at DESC";
  }

  db.query(query, params, (err, results) => {
    if (err) {
      return res.status(500).json({ message: "Failed to fetch products.", error: err });
    }
    res.json(results);
  });
});

// GET all categories
router.get("/categories", (req, res) => {
  db.query("SELECT * FROM categories", (err, results) => {
    if (err) {
      return res.status(500).json({ message: "Failed to fetch categories.", error: err });
    }
    res.json(results);
  });
});

// GET single product details along with its reviews and average rating
router.get("/:id", (req, res) => {
  const productId = req.params.id;

  // Track product view interaction (view event) for recommendation matrix
  const authHeader = req.headers["authorization"];
  if (authHeader) {
    const jwt = require("jsonwebtoken");
    const { JWT_SECRET } = require("../middleware/auth");
    const token = authHeader.split(" ")[1];
    try {
      const verified = jwt.verify(token, JWT_SECRET);
      // Insert a view interaction
      db.query(
        "INSERT INTO user_interactions (user_id, product_id, interaction_type) VALUES (?, ?, 'view')",
        [verified.id, productId],
        (err) => {
          if (err) console.log("Failed to insert view interaction:", err.message);
        }
      );
    } catch (e) {
      // Ignore token verification error for guest view
    }
  }

  // Get product
  db.query(
    "SELECT p.*, c.name as category_name FROM products p LEFT JOIN categories c ON p.category_id = c.id WHERE p.id = ?",
    [productId],
    (err, productResults) => {
      if (err) {
        return res.status(500).json({ message: "Failed to fetch product details.", error: err });
      }
      if (productResults.length === 0) {
        return res.status(404).json({ message: "Product not found." });
      }

      const product = productResults[0];

      // Get reviews
      db.query(
        "SELECT r.*, u.name as user_name FROM reviews r LEFT JOIN users u ON r.user_id = u.id WHERE r.product_id = ? ORDER BY r.created_at DESC",
        [productId],
        (err, reviewResults) => {
          if (err) {
            return res.status(500).json({ message: "Failed to fetch reviews.", error: err });
          }

          product.reviews = reviewResults;
          
          // Calculate average rating
          const totalRating = reviewResults.reduce((acc, curr) => acc + curr.rating, 0);
          product.avg_rating = reviewResults.length > 0 ? (totalRating / reviewResults.length).toFixed(1) : 0;

          res.json(product);
        }
      );
    }
  );
});

// POST a track click interaction (user clicked a product)
router.post("/:id/click", (req, res) => {
  const productId = req.params.id;
  const { userId } = req.body;

  if (userId) {
    db.query(
      "INSERT INTO user_interactions (user_id, product_id, interaction_type) VALUES (?, ?, 'click')",
      [userId, productId],
      (err) => {
        if (err) {
          return res.status(500).json({ message: "Failed to track click interaction.", error: err });
        }
        res.json({ message: "Click interaction tracked." });
      }
    );
  } else {
    res.status(400).json({ message: "User ID required." });
  }
});

// POST a review
router.post("/:id/review", authenticateToken, (req, res) => {
  const productId = req.params.id;
  const userId = req.user.id;
  const { rating, comment } = req.body;

  if (!rating || !comment) {
    return res.status(400).json({ message: "Rating and comment are required." });
  }

  db.query(
    "INSERT INTO reviews (user_id, product_id, rating, comment) VALUES (?, ?, ?, ?)",
    [userId, productId, rating, comment],
    (err, results) => {
      if (err) {
        return res.status(500).json({ message: "Failed to add review.", error: err });
      }
      res.status(201).json({ message: "Review added successfully.", reviewId: results.insertId });
    }
  );
});

// CREATE product (Admin only)
router.post("/", authenticateToken, isAdmin, (req, res) => {
  const { name, description, price, category_id, stock, image_url } = req.body;

  if (!name || !price || !category_id || stock === undefined) {
    return res.status(400).json({ message: "Name, price, category_id, and stock are required." });
  }

  const img = image_url || "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=500";

  db.query(
    "INSERT INTO products (name, description, price, category_id, stock, image_url) VALUES (?, ?, ?, ?, ?, ?)",
    [name, description, price, category_id, stock, img],
    (err, results) => {
      if (err) {
        return res.status(500).json({ message: "Failed to create product.", error: err });
      }
      res.status(201).json({ message: "Product created successfully.", productId: results.insertId });
    }
  );
});

// UPDATE product (Admin only)
router.put("/:id", authenticateToken, isAdmin, (req, res) => {
  const productId = req.params.id;
  const { name, description, price, category_id, stock, image_url } = req.body;

  db.query(
    "UPDATE products SET name = ?, description = ?, price = ?, category_id = ?, stock = ?, image_url = ? WHERE id = ?",
    [name, description, price, category_id, stock, image_url, productId],
    (err, results) => {
      if (err) {
        return res.status(500).json({ message: "Failed to update product.", error: err });
      }
      if (results.affectedRows === 0) {
        return res.status(404).json({ message: "Product not found." });
      }
      res.json({ message: "Product updated successfully." });
    }
  );
});

// DELETE product (Admin only)
router.delete("/:id", authenticateToken, isAdmin, (req, res) => {
  const productId = req.params.id;

  db.query("DELETE FROM products WHERE id = ?", [productId], (err, results) => {
    if (err) {
      return res.status(500).json({ message: "Failed to delete product. It might be referenced in orders.", error: err });
    }
    if (results.affectedRows === 0) {
      return res.status(404).json({ message: "Product not found." });
    }
    res.json({ message: "Product deleted successfully." });
  });
});

module.exports = router;