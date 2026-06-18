const router = require("express").Router();
const db = require("../db");
const { authenticateToken, isAdmin } = require("../middleware/auth");

// Promise helper for database queries
const queryPromise = (sql, params = []) => {
  return new Promise((resolve, reject) => {
    db.query(sql, params, (err, results) => {
      if (err) reject(err);
      else resolve(results);
    });
  });
};

// GET Admin Dashboard Statistics
router.get("/stats", authenticateToken, isAdmin, async (req, res) => {
  try {
    const stats = {};

    // 1. Get total sales (exclude cancelled)
    const salesResult = await queryPromise("SELECT SUM(total_amount) as totalSales FROM orders WHERE status != 'cancelled'");
    stats.totalSales = salesResult[0].totalSales || 0;

    // 2. Get total orders count
    const ordersResult = await queryPromise("SELECT COUNT(*) as totalOrders FROM orders");
    stats.totalOrders = ordersResult[0].totalOrders || 0;

    // 3. Get total products count
    const productsResult = await queryPromise("SELECT COUNT(*) as totalProducts FROM products");
    stats.totalProducts = productsResult[0].totalProducts || 0;

    // 4. Get total customers count
    const customersResult = await queryPromise("SELECT COUNT(*) as totalCustomers FROM users WHERE role = 'user'");
    stats.totalCustomers = customersResult[0].totalCustomers || 0;

    // 5. Get low stock products (stock < 10)
    const stockResult = await queryPromise("SELECT id, name, stock, price FROM products WHERE stock < 10 ORDER BY stock ASC LIMIT 5");
    stats.lowStock = stockResult;

    // 6. Get category sales breakdown
    const categorySalesResult = await queryPromise(`
      SELECT c.name as category_name, SUM(oi.quantity * oi.price) as sales 
      FROM order_items oi 
      JOIN products p ON oi.product_id = p.id 
      JOIN categories c ON p.category_id = c.id 
      GROUP BY c.id
    `);
    stats.categorySales = categorySalesResult || [];

    // 7. Get user list (for admin table)
    const usersList = await queryPromise("SELECT id, name, email, role, created_at FROM users ORDER BY created_at DESC");
    stats.users = usersList;

    res.json(stats);
  } catch (error) {
    console.error("Dashboard stats error:", error);
    res.status(500).json({ message: "Failed to load admin statistics.", error: error.message });
  }
});

module.exports = router;
