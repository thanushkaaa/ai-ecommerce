const mysql = require("mysql2/promise");
const bcrypt = require("bcryptjs");
require("dotenv").config();

const dbConfig = process.env.DATABASE_URL || {
  host: process.env.DB_HOST || "localhost",
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "root",
  database: process.env.DB_DATABASE || "ai_ecommerce",
  port: process.env.DB_PORT || 3306
};

async function seed() {
  console.log("🌱 Starting Database Seeding...");
  let connection;
  try {
    connection = await mysql.createConnection(dbConfig);
    console.log("✅ Database connected successfully for seeding");

    // Disable foreign key checks to truncate tables safely
    await connection.query("SET FOREIGN_KEY_CHECKS = 0");

    const tables = [
      "cart_items",
      "cart",
      "order_items",
      "orders",
      "reviews",
      "user_interactions",
      "products",
      "categories",
      "users"
    ];

    for (const table of tables) {
      console.log(`🧹 Clearing table: ${table}`);
      await connection.query(`TRUNCATE TABLE ${table}`);
    }

    await connection.query("SET FOREIGN_KEY_CHECKS = 1");
    console.log("✅ Tables cleared and reset");

    // 1. Seed Categories
    console.log("📂 Seeding Categories...");
    const categories = [
      ["Electronics"],
      ["Fashion"],
      ["Home & Kitchen"],
      ["Books"],
      ["Beauty & Personal Care"]
    ];
    await connection.query("INSERT INTO categories (name) VALUES ?", [categories]);
    console.log("✅ Seeding Categories completed");

    // 2. Seed Products
    console.log("📦 Seeding Products...");
    const products = [
      // Electronics (Category ID: 1)
      [
        "Wireless Noise-Cancelling Headphones",
        "Experience pure sound with active noise-cancelling technology, 40-hour battery life, and plush memory foam earcups.",
        5999.0,
        1,
        50,
        "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=500"
      ],
      [
        "Smartwatch Fitness Tracker",
        "Track your heart rate, sleep quality, steps, and sports activities. Includes GPS tracking and is water-resistant up to 50m.",
        2999.0,
        1,
        120,
        "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=500"
      ],
      [
        "Mechanical Gaming Keyboard",
        "RGB backlit keyboard with tactile blue switches, 100% anti-ghosting, and a sturdy aluminum frame for pro gaming.",
        4500.0,
        1,
        35,
        "https://images.unsplash.com/photo-1587829741301-dc798b83add3?w=500"
      ],
      [
        "Portable Bluetooth Speaker",
        "Crisp sound with deep bass in a compact, waterproof design. Up to 15 hours of continuous playtime.",
        1999.0,
        1,
        80,
        "https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?w=500"
      ],
      // Fashion (Category ID: 2)
      [
        "Premium Leather Jacket",
        "Crafted from 100% genuine sheepskin leather, featuring classic biker styling and high-quality metallic zippers.",
        7999.0,
        2,
        20,
        "https://images.unsplash.com/photo-1551028719-00167b16eac5?w=500"
      ],
      [
        "Running Shoes",
        "Lightweight and breathable mesh upper with responsive foam cushioning for ultimate comfort during long distance runs.",
        3499.0,
        2,
        65,
        "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=500"
      ],
      [
        "Classic Aviator Sunglasses",
        "UV400 protective polarized lenses with a lightweight gold metal frame. Suitable for all face types.",
        1299.0,
        2,
        150,
        "https://images.unsplash.com/photo-1572635196237-14b3f281503f?w=500"
      ],
      [
        "Minimalist Wristwatch",
        "Sleek silver dial with a genuine black leather strap. Precise quartz movement and splash-resistant.",
        4999.0,
        2,
        40,
        "https://images.unsplash.com/photo-1524592094714-0f0654e20314?w=500"
      ],
      // Home & Kitchen (Category ID: 3)
      [
        "Ergonomic Office Chair",
        "High-back office chair with adjustable lumbar support, 3D armrests, breathable mesh back, and tilt mechanism.",
        12500.0,
        3,
        15,
        "https://images.unsplash.com/photo-1505797149-43b0069ec26b?w=500"
      ],
      [
        "Electric Drip Coffee Maker",
        "Brews up to 12 cups of hot, fresh coffee. Features a programmable timer, auto-pause, and keep-warm plate.",
        3800.0,
        3,
        25,
        "https://images.unsplash.com/photo-1517256064527-09c53b2d0bc6?w=500"
      ],
      [
        "Non-Stick Cookware Set",
        "12-piece cookware collection including frypans, saucepans, and casseroles. Durable non-stick coating for easy cleanup.",
        6499.0,
        3,
        18,
        "https://images.unsplash.com/photo-1584269600464-37b1b58a9fe7?w=500"
      ],
      [
        "Smart HEPA Air Purifier",
        "Removes 99.97% of airborne particles, dust, pollen, and smoke. Compatible with voice control and smart app tracking.",
        8999.0,
        3,
        30,
        "https://images.unsplash.com/photo-1585338107529-13afc5f02586?w=500"
      ],
      // Books (Category ID: 4)
      [
        "Dune (Sci-Fi Novel)",
        "Frank Herbert's masterpiece set on the desert planet Arrakis, a story of politics, religion, and human evolution.",
        499.0,
        4,
        200,
        "https://images.unsplash.com/photo-1543002588-bfa74002ed7e?w=500"
      ],
      [
        "Atomic Habits",
        "An easy and proven way to build good habits and break bad ones. James Clear provides practical guides to personal growth.",
        399.0,
        4,
        300,
        "https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=500"
      ],
      [
        "Introduction to Machine Learning",
        "A comprehensive textbook covering supervised learning, unsupervised learning, neural networks, and clustering algorithms.",
        999.0,
        4,
        90,
        "https://images.unsplash.com/photo-1497633762265-9d179a990aa6?w=500"
      ],
      [
        "The Hobbit",
        "J.R.R. Tolkien's classic prelude to the Lord of the Rings, following Bilbo Baggins on a dangerous quest.",
        450.0,
        4,
        150,
        "https://images.unsplash.com/photo-1629992101753-56d196c8aabb?w=500"
      ],
      // Beauty & Personal Care (Category ID: 5)
      [
        "Organic Hydrating Face Serum",
        "Infused with Hyaluronic Acid and Vitamin C. Replenishes moisture, brightens complexion, and reduces fine lines.",
        1499.0,
        5,
        110,
        "https://images.unsplash.com/photo-1620916566398-39f1143ab7be?w=500"
      ],
      [
        "Matte Lip Stain Set",
        "Pack of 4 long-lasting, smudge-proof, and waterproof lip colors with velvet finish and comfortable wear.",
        1999.0,
        5,
        75,
        "https://images.unsplash.com/photo-1586495777744-4413f21062fa?w=500"
      ],
      [
        "Charcoal Detox Face Wash",
        "Activated charcoal deep cleanses pores, extracts impurities, and regulates excess sebum control for oily skin types.",
        499.0,
        5,
        130,
        "https://images.unsplash.com/photo-1556228720-195a672e8a03?w=500"
      ],
      [
        "Hydrating Coconut Hair Oil",
        "Formulated with pure coconut oil and vitamin E to nourish dry, damaged hair strands and stimulate healthy growth.",
        599.0,
        5,
        85,
        "https://images.unsplash.com/photo-1608248597279-f99d160bfcbc?w=500"
      ]
    ];

    await connection.query(
      "INSERT INTO products (name, description, price, category_id, stock, image_url) VALUES ?",
      [products]
    );
    console.log("✅ Seeding Products completed");

    // 3. Seed Users
    console.log("👤 Seeding Users...");
    const salt = await bcrypt.genSalt(10);
    const userPass = await bcrypt.hash("password123", salt);
    const adminPass = await bcrypt.hash("admin123", salt);

    const users = [
      ["System Admin", "admin@admin.com", adminPass, "admin"],
      ["Aravind Sharma", "aravind@example.com", userPass, "user"],
      ["Bhavana Patel", "bhavana@example.com", userPass, "user"],
      ["Chaitanya Rao", "chaitanya@example.com", userPass, "user"],
      ["Divya Nair", "divya@example.com", userPass, "user"],
      ["Eshwar Reddy", "eshwar@example.com", userPass, "user"],
      ["Fathima Begum", "fathima@example.com", userPass, "user"],
      ["Ganesh Iyer", "ganesh@example.com", userPass, "user"],
      ["Harini Krishnan", "harini@example.com", userPass, "user"],
      ["Indrajit Sen", "indrajit@example.com", userPass, "user"],
      ["Jasmine D'Souza", "jasmine@example.com", userPass, "user"],
      ["Karthik Subramanian", "karthik@example.com", userPass, "user"],
      ["Lalitha Rao", "lalitha@example.com", userPass, "user"],
      ["Manoj Kumar", "manoj@example.com", userPass, "user"],
      ["Nisha Verma", "nisha@example.com", userPass, "user"]
    ];

    await connection.query(
      "INSERT INTO users (name, email, password, role) VALUES ?",
      [users]
    );
    console.log("✅ Seeding Users completed");

    // 4. Seed Reviews (creating data for ratings & review texts)
    console.log("💬 Seeding Reviews...");
    // Let's get actual IDs from database to map correctly
    const [dbUsers] = await connection.query("SELECT id, role FROM users");
    const [dbProducts] = await connection.query("SELECT id, category_id FROM products");

    const buyerUsers = dbUsers.filter((u) => u.role === "user");

    const reviews = [];
    const commentsGood = ["Excellent product! Highly recommended.", "Really good value for money.", "Very satisfied with this purchase.", "Build quality is top notch.", "Works exactly as described!"];
    const commentsOk = ["It is decent, but nothing spectacular.", "Average product, does the job.", "Okay quality, but price is slightly high."];
    const commentsBad = ["Disappointed. Quality is below average.", "Stopped working after a few uses.", "Would not recommend. Waste of money."];

    // Build systematic reviews so our recommender system works nicely.
    // Product rating bias:
    // Product 1 (Headphones) is liked by most users.
    // Product 5 (Leather Jacket) is liked by fashion lovers.
    // Let's insert reviews
    for (const prod of dbProducts) {
      // Seed reviews for 4-8 random users for each product
      const reviewCount = Math.floor(Math.random() * 5) + 4;
      const shuffledUsers = [...buyerUsers].sort(() => 0.5 - Math.random());
      
      for (let i = 0; i < reviewCount; i++) {
        const user = shuffledUsers[i];
        let rating = 4;
        let comment = commentsGood[Math.floor(Math.random() * commentsGood.length)];

        // Product category preference:
        // Users 1-4 (IDs 2-5) love Electronics (Category 1)
        // Users 5-7 (IDs 6-8) love Fashion (Category 2)
        // Users 8-10 (IDs 9-11) love Books (Category 4)
        if (prod.category_id === 1 && user.id <= 5) {
          rating = 5;
        } else if (prod.category_id === 2 && user.id >= 6 && user.id <= 8) {
          rating = 5;
        } else if (prod.category_id === 4 && user.id >= 9 && user.id <= 11) {
          rating = 5;
        } else {
          // General rating
          const rand = Math.random();
          if (rand < 0.6) {
            rating = Math.floor(Math.random() * 2) + 4; // 4 or 5
            comment = commentsGood[Math.floor(Math.random() * commentsGood.length)];
          } else if (rand < 0.85) {
            rating = 3;
            comment = commentsOk[Math.floor(Math.random() * commentsOk.length)];
          } else {
            rating = Math.floor(Math.random() * 2) + 1; // 1 or 2
            comment = commentsBad[Math.floor(Math.random() * commentsBad.length)];
          }
        }
        reviews.push([user.id, prod.id, rating, comment]);
      }
    }

    await connection.query(
      "INSERT INTO reviews (user_id, product_id, rating, comment) VALUES ?",
      [reviews]
    );
    console.log("✅ Seeding Reviews completed");

    // 5. Seed User Interactions (views, clicks, purchases)
    console.log("📈 Seeding User Interactions...");
    const interactions = [];

    // Let's create an explicit pattern of purchases, clicks and views
    // to build a strong KNN recommendation score matrix.
    for (const user of buyerUsers) {
      // Determine user preference category
      let preferredCategoryId = 1;
      if (user.id >= 2 && user.id <= 5) preferredCategoryId = 1; // Electronics
      else if (user.id >= 6 && user.id <= 8) preferredCategoryId = 2; // Fashion
      else if (user.id >= 9 && user.id <= 11) preferredCategoryId = 3; // Home & Kitchen
      else if (user.id >= 12 && user.id <= 13) preferredCategoryId = 4; // Books
      else preferredCategoryId = 5; // Beauty

      for (const prod of dbProducts) {
        // Higher probability of interacting with preferred category
        const isPreferred = prod.category_id === preferredCategoryId;
        const interactionChance = isPreferred ? 0.8 : 0.2;

        if (Math.random() < interactionChance) {
          // Add a view
          interactions.push([user.id, prod.id, "view"]);

          // 70% chance of click if viewed
          if (Math.random() < 0.7) {
            interactions.push([user.id, prod.id, "click"]);

            // 40% chance of purchase if clicked (higher if preferred)
            const purchaseChance = isPreferred ? 0.6 : 0.25;
            if (Math.random() < purchaseChance) {
              interactions.push([user.id, prod.id, "purchase"]);
            }
          }
        }
      }
    }

    await connection.query(
      "INSERT INTO user_interactions (user_id, product_id, interaction_type) VALUES ?",
      [interactions]
    );
    console.log("✅ Seeding User Interactions completed");

    console.log("🎉 Database seeding completed successfully!");
  } catch (error) {
    console.error("❌ Error seeding database:", error);
  } finally {
    if (connection) {
      await connection.end();
    }
  }
}

seed();
