const router = require("express").Router();
const db = require("../db");
const { authenticateToken, isAdmin } = require("../middleware/auth");

// POST Checkout Route (Place Order)
router.post("/checkout", authenticateToken, (req, res) => {
  const userId = req.user.id;

  // 1. Get user's cart items
  db.query(
    `SELECT ci.product_id, ci.quantity, p.price, p.stock, p.name 
     FROM cart c 
     JOIN cart_items ci ON c.id = ci.cart_id 
     JOIN products p ON ci.product_id = p.id 
     WHERE c.user_id = ?`,
    [userId],
    (err, cartItems) => {
      if (err) return res.status(500).json({ message: "Failed to process checkout.", error: err });
      if (cartItems.length === 0) return res.status(400).json({ message: "Your cart is empty." });

      // 2. Validate stock for all items
      for (const item of cartItems) {
        if (item.stock < item.quantity) {
          return res.status(400).json({ 
            message: `Insufficient stock for ${item.name}. Only ${item.stock} left in stock, but you requested ${item.quantity}.` 
          });
        }
      }

      // 3. Calculate total amount
      const totalAmount = cartItems.reduce((acc, curr) => acc + (curr.price * curr.quantity), 0);

      // 4. Create Order
      db.query(
        "INSERT INTO orders (user_id, total_amount, status) VALUES (?, ?, 'pending')",
        [userId, totalAmount],
        (err, orderResult) => {
          if (err) return res.status(500).json({ message: "Failed to create order.", error: err });
          const orderId = orderResult.insertId;

          // 5. Insert order items & update product stock & record interactions
          let processedItems = 0;
          const errors = [];

          cartItems.forEach((item) => {
            // Insert into order_items
            db.query(
              "INSERT INTO order_items (order_id, product_id, quantity, price) VALUES (?, ?, ?, ?)",
              [orderId, item.product_id, item.quantity, item.price],
              (err) => {
                if (err) errors.push(err);

                // Deduct stock from products
                db.query(
                  "UPDATE products SET stock = stock - ? WHERE id = ?",
                  [item.quantity, item.product_id],
                  (err) => {
                    if (err) errors.push(err);

                    // Insert purchase interaction for Recommendation algorithm
                    db.query(
                      "INSERT INTO user_interactions (user_id, product_id, interaction_type) VALUES (?, ?, 'purchase')",
                      [userId, item.product_id],
                      (err) => {
                        if (err) errors.push(err);

                        processedItems++;
                        if (processedItems === cartItems.length) {
                          if (errors.length > 0) {
                            return res.status(500).json({ message: "Order processed with some errors.", errors });
                          }
                          
                          // 6. Clear user's cart items
                          db.query(
                            "DELETE ci FROM cart_items ci JOIN cart c ON ci.cart_id = c.id WHERE c.user_id = ?",
                            [userId],
                            (err) => {
                              if (err) {
                                return res.status(500).json({ message: "Order placed, but failed to clear cart.", error: err });
                              }
                              res.status(201).json({ 
                                message: "Order placed successfully!", 
                                orderId, 
                                total_amount: totalAmount 
                              });
                            }
                          );
                        }
                      }
                    );
                  }
                );
              }
            );
          });
        }
      );
    }
  );
});

// GET Logged-in User's Orders
router.get("/user", authenticateToken, (req, res) => {
  const userId = req.user.id;

  db.query(
    "SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC",
    [userId],
    (err, orders) => {
      if (err) return res.status(500).json({ message: "Failed to load orders.", error: err });
      if (orders.length === 0) return res.json([]);

      // Fetch items for each order
      let processed = 0;
      const ordersWithItems = [];

      orders.forEach((order) => {
        db.query(
          `SELECT oi.id, oi.quantity, oi.price, p.name as product_name, p.image_url, p.id as product_id 
           FROM order_items oi 
           JOIN products p ON oi.product_id = p.id 
           WHERE oi.order_id = ?`,
          [order.id],
          (err, items) => {
            if (err) return res.status(500).json({ message: "Failed to load order items.", error: err });
            
            ordersWithItems.push({
              ...order,
              items
            });

            processed++;
            if (processed === orders.length) {
              // Sort by date desc
              ordersWithItems.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
              res.json(ordersWithItems);
            }
          }
        );
      });
    }
  );
});

// GET All Orders in system (Admin only)
router.get("/all", authenticateToken, isAdmin, (req, res) => {
  db.query(
    `SELECT o.*, u.name as user_name, u.email as user_email 
     FROM orders o 
     JOIN users u ON o.user_id = u.id 
     ORDER BY o.created_at DESC`,
    (err, orders) => {
      if (err) return res.status(500).json({ message: "Failed to fetch orders.", error: err });
      if (orders.length === 0) return res.json([]);

      let processed = 0;
      const ordersWithItems = [];

      orders.forEach((order) => {
        db.query(
          `SELECT oi.id, oi.quantity, oi.price, p.name as product_name, p.image_url, p.id as product_id 
           FROM order_items oi 
           JOIN products p ON oi.product_id = p.id 
           WHERE oi.order_id = ?`,
          [order.id],
          (err, items) => {
            if (err) return res.status(500).json({ message: "Failed to load order items.", error: err });
            
            ordersWithItems.push({
              ...order,
              items
            });

            processed++;
            if (processed === orders.length) {
              ordersWithItems.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
              res.json(ordersWithItems);
            }
          }
        );
      });
    }
  );
});

// PUT Update Order Status (Admin only)
router.put("/:id/status", authenticateToken, isAdmin, (req, res) => {
  const orderId = req.params.id;
  const { status } = req.body;

  if (!status) {
    return res.status(400).json({ message: "Status field is required." });
  }

  db.query(
    "UPDATE orders SET status = ? WHERE id = ?",
    [status, orderId],
    (err, results) => {
      if (err) return res.status(500).json({ message: "Failed to update order status.", error: err });
      if (results.affectedRows === 0) return res.status(404).json({ message: "Order not found." });
      
      res.json({ message: `Order status updated to '${status}'.` });
    }
  );
});

module.exports = router;
