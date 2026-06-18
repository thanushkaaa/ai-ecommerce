const router = require("express").Router();
const db = require("../db");
const { authenticateToken } = require("../middleware/auth");

// Helper to get or create a cart for a user
function getOrCreateCart(userId, callback) {
  db.query("SELECT id FROM cart WHERE user_id = ?", [userId], (err, results) => {
    if (err) return callback(err);
    
    if (results.length > 0) {
      return callback(null, results[0].id);
    } else {
      db.query("INSERT INTO cart (user_id) VALUES (?)", [userId], (err, insertResult) => {
        if (err) return callback(err);
        callback(null, insertResult.insertId);
      });
    }
  });
}

// GET the active user's cart items
router.get("/", authenticateToken, (req, res) => {
  const userId = req.user.id;

  getOrCreateCart(userId, (err, cartId) => {
    if (err) {
      return res.status(500).json({ message: "Error loading cart.", error: err });
    }

    db.query(
      `SELECT ci.id as cart_item_id, ci.quantity, p.id as product_id, p.name, p.price, p.stock, p.image_url 
       FROM cart_items ci 
       JOIN products p ON ci.product_id = p.id 
       WHERE ci.cart_id = ?`,
      [cartId],
      (err, results) => {
        if (err) {
          return res.status(500).json({ message: "Failed to retrieve cart items.", error: err });
        }
        res.json({ cartId, items: results });
      }
    );
  });
});

// POST Add product to cart
router.post("/add", authenticateToken, (req, res) => {
  const userId = req.user.id;
  const { product_id, quantity } = req.body;

  if (!product_id || !quantity || quantity <= 0) {
    return res.status(400).json({ message: "Product ID and valid quantity required." });
  }

  // Check if product exists and has enough stock
  db.query("SELECT stock FROM products WHERE id = ?", [product_id], (err, prodResults) => {
    if (err) return res.status(500).json({ message: "Database error.", error: err });
    if (prodResults.length === 0) return res.status(404).json({ message: "Product not found." });

    const stock = prodResults[0].stock;
    if (stock < quantity) {
      return res.status(400).json({ message: `Insufficient stock. Only ${stock} items available.` });
    }

    getOrCreateCart(userId, (err, cartId) => {
      if (err) return res.status(500).json({ message: "Database error.", error: err });

      // Check if product already in cart
      db.query(
        "SELECT id, quantity FROM cart_items WHERE cart_id = ? AND product_id = ?",
        [cartId, product_id],
        (err, itemResults) => {
          if (err) return res.status(500).json({ message: "Database error.", error: err });

          if (itemResults.length > 0) {
            // Update quantity
            const newQty = itemResults[0].quantity + quantity;
            if (stock < newQty) {
              return res.status(400).json({ message: `Insufficient stock. Cannot add more items. Max available: ${stock}` });
            }

            db.query(
              "UPDATE cart_items SET quantity = ? WHERE id = ?",
              [newQty, itemResults[0].id],
              (err) => {
                if (err) return res.status(500).json({ message: "Failed to update item quantity.", error: err });
                res.json({ message: "Cart item updated." });
              }
            );
          } else {
            // Insert new item
            db.query(
              "INSERT INTO cart_items (cart_id, product_id, quantity) VALUES (?, ?, ?)",
              [cartId, product_id, quantity],
              (err) => {
                if (err) return res.status(500).json({ message: "Failed to add product to cart.", error: err });
                res.status(201).json({ message: "Product added to cart." });
              }
            );
          }
        }
      );
    });
  });
});

// PUT Update cart item quantity
router.put("/update", authenticateToken, (req, res) => {
  const { cart_item_id, quantity } = req.body;

  if (!cart_item_id || quantity === undefined || quantity <= 0) {
    return res.status(400).json({ message: "Cart item ID and a positive quantity are required." });
  }

  // Check product stock first
  db.query(
    "SELECT p.stock, p.name FROM cart_items ci JOIN products p ON ci.product_id = p.id WHERE ci.id = ?",
    [cart_item_id],
    (err, results) => {
      if (err) return res.status(500).json({ message: "Database error.", error: err });
      if (results.length === 0) return res.status(404).json({ message: "Cart item not found." });

      const { stock, name } = results[0];
      if (stock < quantity) {
        return res.status(400).json({ message: `Only ${stock} items available for ${name}.` });
      }

      db.query(
        "UPDATE cart_items SET quantity = ? WHERE id = ?",
        [quantity, cart_item_id],
        (err) => {
          if (err) return res.status(500).json({ message: "Failed to update cart quantity.", error: err });
          res.json({ message: "Cart quantity updated successfully." });
        }
      );
    }
  );
});

// DELETE remove item from cart
router.delete("/remove/:itemId", authenticateToken, (req, res) => {
  const cartItemId = req.params.itemId;

  db.query("DELETE FROM cart_items WHERE id = ?", [cartItemId], (err, results) => {
    if (err) {
      return res.status(500).json({ message: "Failed to remove item from cart.", error: err });
    }
    res.json({ message: "Item removed from cart successfully." });
  });
});

module.exports = router;
