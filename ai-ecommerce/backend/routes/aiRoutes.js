const router = require("express").Router();
const { exec } = require("child_process");
const path = require("path");
const db = require("../db");
const { authenticateToken, isAdmin } = require("../middleware/auth");
require("dotenv").config();

// GET Custom Recommendations for Logged-in User
router.get("/recommendations", authenticateToken, (req, res) => {
  const userId = req.user.id;
  const scriptPath = path.join(__dirname, "..", "..", "ml", "recommend.py");

  // Run the Python recommendation script
  exec(`python "${scriptPath}" ${userId}`, (error, stdout, stderr) => {
    let recommendedIds = [];

    if (error) {
      console.error(`Recommendation script error: ${error.message}`);
      // Fallback is handled inside script (it prints popular products) or here
    }

    try {
      recommendedIds = JSON.parse(stdout.trim());
    } catch (e) {
      console.error("Failed to parse recommendation output:", stdout);
      // Fallback IDs
      recommendedIds = [1, 2, 3, 4, 5];
    }

    if (!recommendedIds || recommendedIds.length === 0) {
      recommendedIds = [1, 2, 3, 4, 5];
    }

    // Query database for product details of these IDs
    db.query(
      "SELECT p.*, c.name as category_name FROM products p LEFT JOIN categories c ON p.category_id = c.id WHERE p.id IN (?)",
      [recommendedIds],
      (err, products) => {
        if (err) {
          return res.status(500).json({ message: "Failed to load recommended products.", error: err });
        }
        
        // Sort products in the exact order recommended by the script
        const sortedProducts = [];
        recommendedIds.forEach(id => {
          const match = products.find(p => p.id === id);
          if (match) sortedProducts.push(match);
        });
        
        res.json(sortedProducts);
      }
    );
  });
});

// POST Generate Product Copy & Insights using Gemini AI (with local fallback)
router.post("/generate-description", async (req, res) => {
  const { productId } = req.body;

  if (!productId) {
    return res.status(400).json({ message: "Product ID is required." });
  }

  // Fetch product info from DB to build prompt
  db.query(
    "SELECT p.*, c.name as category_name FROM products p LEFT JOIN categories c ON p.category_id = c.id WHERE p.id = ?",
    [productId],
    async (err, results) => {
      if (err) return res.status(500).json({ message: "Database error.", error: err });
      if (results.length === 0) return res.status(404).json({ message: "Product not found." });

      const product = results[0];
      const apiKey = process.env.GEMINI_API_KEY;

      const fallbackContent = generateLocalFallback(product);

      if (!apiKey) {
        console.log("ℹ No GEMINI_API_KEY found, using local fallback generator");
        return res.json(fallbackContent);
      }

      // Query real Gemini API using fetch
      try {
        const prompt = `You are a professional e-commerce copywriter. Generate product copy and insights for:
        Product Name: ${product.name}
        Category: ${product.category_name}
        Price: Rs. ${product.price}
        Original Description: ${product.description}

        Generate the following and return strictly in JSON format (do NOT wrap the response in markdown blocks like \`\`\`json, return raw JSON string only):
        {
          "description": "An engaging, professional, 2-3 paragraph product marketing description.",
          "highlights": ["Highlight point 1", "Highlight point 2", "Highlight point 3", "Highlight point 4"],
          "insights": "A shopping recommendation/insight explaining who this product is best suited for."
        }`;

        const response = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json"
            },
            body: JSON.stringify({
              contents: [
                {
                  parts: [
                    {
                      text: prompt
                    }
                  ]
                }
              ]
            })
          }
        );

        if (!response.ok) {
          throw new Error(`Gemini API returned status ${response.status}`);
        }

        const data = await response.json();
        const responseText = data.candidates[0].content.parts[0].text.trim();

        // Clean up markdown wrapper if any
        let cleanText = responseText;
        if (cleanText.startsWith("```json")) {
          cleanText = cleanText.substring(7);
        }
        if (cleanText.endsWith("```")) {
          cleanText = cleanText.substring(0, cleanText.length - 3);
        }
        cleanText = cleanText.trim();

        const aiResponse = JSON.parse(cleanText);
        res.json(aiResponse);

      } catch (error) {
        console.error("❌ Gemini API query failed, falling back to local generator:", error.message);
        res.json(fallbackContent);
      }
    }
  );
});

// POST Retrain Recommendation Model (Admin only)
router.post("/retrain", authenticateToken, isAdmin, (req, res) => {
  const scriptPath = path.join(__dirname, "..", "..", "ml", "train_knn.py");

  console.log(`Starting retraining process for script: ${scriptPath}`);
  
  exec(`python "${scriptPath}"`, (error, stdout, stderr) => {
    if (error) {
      console.error(`Retraining failed: ${error.message}`);
      return res.status(500).json({ 
        message: "Model training script failed.", 
        error: error.message,
        details: stderr 
      });
    }

    res.json({ 
      message: "Model retrained successfully!", 
      logs: stdout 
    });
  });
});

// Helper for local rule-based fallback content generation
function generateLocalFallback(product) {
  const name = product.name;
  const category = product.category_name || "General";
  const price = product.price;

  let description = `Introducing the all-new ${name}, a premium addition to our ${category} catalog. Crafted with meticulous attention to detail and engineered for peak performance, this product delivers exceptional quality without compromise. Experience the difference today and elevate your lifestyle with products designed for modern demands.`;
  
  let highlights = [
    `Designed for premium quality and durable longevity.`,
    `Optimized for ease of use and maximum comfort in its category.`,
    `Unmatched value at an accessible price point of Rs. ${price}.`,
    `A verified top-performing selection in our ${category} range.`
  ];

  let insights = `Highly recommended for customers who value premium aesthetics and dependable durability. Fits perfectly into your daily routine.`;

  // Tailored descriptions based on name categories
  if (name.includes("Headphones") || name.includes("Speaker")) {
    description = `Immerse yourself in rich, high-fidelity sound with the ${name}. Specifically engineered with advanced acoustic drivers, it delivers crystal-clear highs and powerful bass notes. Perfect for audio enthusiasts, travelers, and home entertainment setups, its comfortable design ensures hours of fatigue-free listening.`;
    highlights = [
      `Crystal-clear audio signature with deep, responsive bass.`,
      `Extended battery life and rapid charging capabilities for on-the-go utility.`,
      `Ergonomic fit with ultra-soft cushioning for long listening sessions.`,
      `Seamless wireless connectivity with universal device compatibility.`
    ];
    insights = `An absolute must-have for music lovers, remote workers, or gamers seeking rich, latency-free audio and comfort.`;
  } else if (name.includes("Shoes") || name.includes("Jacket") || name.includes("Sunglasses") || name.includes("Watch")) {
    description = `Upgrade your wardrobe with the elegant ${name}. Blending timeless design with modern functional fashion, this piece is crafted from premium materials that look stunning and stand the test of time. Whether dressing up for a special occasion or keeping it casual, it serves as the perfect styling statement.`;
    highlights = [
      `Premium material choices for unmatched wearability and comfort.`,
      `Classic, versatile styling that seamlessly transitions from day to night.`,
      `Crafted with robust hardware and reinforced stitching for durability.`,
      `Tailored, comfortable fit designed to complement all body types.`
    ];
    insights = `Perfect for style-conscious individuals wanting to elevate their appearance with a durable, high-fashion statement item.`;
  } else if (name.includes("Chair") || name.includes("Maker") || name.includes("Purifier") || name.includes("Cookware")) {
    description = `Transform your living space with the high-performance ${name}. Designed to make daily tasks effortless, it combines state-of-the-art functionality with space-saving, sleek aesthetics. Experience the perfect blend of household efficiency and luxurious comfort.`;
    highlights = [
      `Ergonomically sound layout that saves physical effort and energy.`,
      `Intuitive, user-friendly controls with modern smart capability features.`,
      `Constructed using sustainable, premium materials for eco-safe usage.`,
      `Easy to clean, store, and maintain, saving you precious home hours.`
    ];
    insights = `Ideal for homeowners, office workers, or families looking to streamline their daily routine and upgrade their environment.`;
  } else if (name.includes("Dune") || name.includes("Habits") || name.includes("Learning") || name.includes("Hobbit")) {
    description = `Dive into the pages of the bestseller '${name}'. An essential read for expansion of knowledge, personal growth, or imaginative escape. Written by acclaimed minds, it offers deep, meaningful content that is both educational and highly engaging from the first page to the last.`;
    highlights = [
      `Highly engaging content that is widely acclaimed and universally praised.`,
      `Filled with actionable insights, rich narratives, and extensive details.`,
      `Beautifully printed and bound edition, perfect for collection shelves.`,
      `Suitable for general readers, students, and enthusiasts alike.`
    ];
    insights = `Recommended for avid readers, learners, or gift-givers seeking high-quality intellectual enrichment and entertainment.`;
  }

  return { description, highlights, insights };
}

module.exports = router;