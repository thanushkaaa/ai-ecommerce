import React, { useState, useEffect } from "react";
import "./App.css";
const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

// Inline SVG Icons
const SparklesIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="ai-sparkle-icon">
    <path d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364-6.364l-.707.707M6.343 17.657l-.707.707m0-12.728l.707.707m11.314 11.314l.707.707M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z" strokeLinecap="round" strokeLinejoin="round"/>
  </svg>
);
const CartIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="9" cy="21" r="1" /><circle cx="20" cy="21" r="1" />
    <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" />
  </svg>
);
const SearchIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="search-icon">
    <circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
  </svg>
);
const TrashIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="3 6 5 6 21 6" /><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
  </svg>
);

function App() {
  // Auth State
  const [token, setToken] = useState(localStorage.getItem("token") || null);
  const [user, setUser] = useState(null);
  const [authMode, setAuthMode] = useState("login"); // 'login' or 'register'
  const [authEmail, setAuthEmail] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [authName, setAuthName] = useState("");
  const [authError, setAuthError] = useState("");

  // Navigation state
  const [activeTab, setActiveTab] = useState("shop"); // 'shop', 'cart', 'orders', 'admin'

  // Shop Catalog State
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [recommendations, setRecommendations] = useState([]);
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("");
  const [sortOrder, setSortOrder] = useState("recent");

  // Cart State
  const [cart, setCart] = useState({ items: [] });

  // Detail Modal State
  const [selectedProductId, setSelectedProductId] = useState(null);
  const [detailProduct, setDetailProduct] = useState(null);
  const [detailQty, setDetailQty] = useState(1);
  const [aiContent, setAiContent] = useState(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [newReviewRating, setNewReviewRating] = useState(5);
  const [newReviewComment, setNewReviewComment] = useState("");
  const [reviewError, setReviewError] = useState("");

  // Admin Dashboard State
  const [adminStats, setAdminStats] = useState(null);
  const [adminOrders, setAdminOrders] = useState([]);
  const [retrainLoading, setRetrainLoading] = useState(false);
  const [retrainLogs, setRetrainLogs] = useState("");
  const [isAdminFormOpen, setIsAdminFormOpen] = useState(false);
  const [adminFormMode, setAdminFormMode] = useState("create"); // 'create' or 'edit'
  const [formProductId, setFormProductId] = useState(null);
  const [formName, setFormName] = useState("");
  const [formDesc, setFormDesc] = useState("");
  const [formPrice, setFormPrice] = useState("");
  const [formStock, setFormStock] = useState("");
  const [formCategory, setFormCategory] = useState("1");
  const [formImage, setFormImage] = useState("");

  // --- Fetch Operations ---

  // Re-auth on mount
  useEffect(() => {
    if (token) {
      fetchUserSession();
    }
  }, [token]);

  // Load shop products and categories
  useEffect(() => {
    fetchProducts();
    fetchCategories();
  }, [search, selectedCategory, sortOrder]);

  // Load recommendations when logged in
  useEffect(() => {
    if (user) {
      fetchRecommendations();
    } else {
      setRecommendations([]);
    }
  }, [user]);

  // Load active tab specific stats
  useEffect(() => {
    if (activeTab === "cart" && token) {
      fetchCart();
    }
    if (activeTab === "orders" && token) {
      fetchUserOrders();
    }
    if (activeTab === "admin" && token && user?.role === "admin") {
      fetchAdminStats();
      fetchAdminOrders();
    }
  }, [activeTab, token, user]);

  const fetchUserSession = async () => {
    try {
      const res = await fetch(`${API_URL}/auth/me`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setUser(data);
      } else {
        handleLogout();
      }
    } catch (e) {
      console.error("Session fetch error:", e);
    }
  };

  const fetchProducts = async () => {
    try {
      const params = new URLSearchParams();
      if (search) params.append("search", search);
      if (selectedCategory) params.append("category", selectedCategory);
      if (sortOrder) params.append("sort", sortOrder);

      const res = await fetch(`${API_URL}/products?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setProducts(data);
      }
    } catch (e) {
      console.error("Products fetch error:", e);
    }
  };

  const fetchCategories = async () => {
    try {
      const res = await fetch(`${API_URL}/products/categories`);
      if (res.ok) {
        const data = await res.json();
        setCategories(data);
      }
    } catch (e) {
      console.error("Categories fetch error:", e);
    }
  };

  const fetchRecommendations = async () => {
    try {
      const res = await fetch(`${API_URL}/ai/recommendations`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setRecommendations(data);
      }
    } catch (e) {
      console.error("Recommendations fetch error:", e);
    }
  };

  const fetchCart = async () => {
    try {
      const res = await fetch(`${API_URL}/cart`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setCart(data);
      }
    } catch (e) {
      console.error("Cart fetch error:", e);
    }
  };

  const fetchUserOrders = async () => {
    try {
      const res = await fetch(`${API_URL}/orders/user`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setCart(prev => ({ ...prev, orders: data })); // store in a state or separate state
      }
    } catch (e) {
      console.error("Orders fetch error:", e);
    }
  };

  const fetchAdminStats = async () => {
    try {
      const res = await fetch(`${API_URL}/dashboard/stats`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setAdminStats(data);
      }
    } catch (e) {
      console.error("Admin stats fetch error:", e);
    }
  };

  const fetchAdminOrders = async () => {
    try {
      const res = await fetch(`${API_URL}/orders/all`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setAdminOrders(data);
      }
    } catch (e) {
      console.error("Admin orders fetch error:", e);
    }
  };

  // --- Auth Handlers ---

  const handleLogin = async (e) => {
    if (e) e.preventDefault();
    setAuthError("");
    try {
      const res = await fetch(`${API_URL}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: authEmail, password: authPassword })
      });
      const data = await res.json();
      if (res.ok) {
        localStorage.setItem("token", data.token);
        setToken(data.token);
        setUser(data.user);
        setAuthEmail("");
        setAuthPassword("");
      } else {
        setAuthError(data.message || "Login failed.");
      }
    } catch (e) {
      setAuthError("Server unavailable.");
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setAuthError("");
    try {
      const res = await fetch(`${API_URL}/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: authName, email: authEmail, password: authPassword })
      });
      const data = await res.json();
      if (res.ok) {
        localStorage.setItem("token", data.token);
        setToken(data.token);
        setUser(data.user);
        setAuthName("");
        setAuthEmail("");
        setAuthPassword("");
      } else {
        setAuthError(data.message || "Registration failed.");
      }
    } catch (e) {
      setAuthError("Server unavailable.");
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    setToken(null);
    setUser(null);
    setActiveTab("shop");
  };

  // --- Cart Operations ---

  const addToCart = async (productId, quantity) => {
    if (!token) {
      alert("Please log in to add items to your cart.");
      return;
    }
    try {
      const res = await fetch(`${API_URL}/cart/add`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ product_id: productId, quantity })
      });
      const data = await res.json();
      if (res.ok) {
        alert(data.message || "Item added to cart.");
        fetchCart();
      } else {
        alert(data.message || "Failed to add to cart.");
      }
    } catch (e) {
      console.error(e);
    }
  };

  const updateCartItemQty = async (cartItemId, quantity) => {
    try {
      const res = await fetch(`${API_URL}/cart/update`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ cart_item_id: cartItemId, quantity })
      });
      if (res.ok) {
        fetchCart();
      } else {
        const data = await res.json();
        alert(data.message);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const removeCartItem = async (cartItemId) => {
    try {
      const res = await fetch(`${API_URL}/cart/remove/${cartItemId}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        fetchCart();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const triggerCheckout = async () => {
    try {
      const res = await fetch(`${API_URL}/orders/checkout`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (res.ok) {
        alert("Success! Your order has been placed.");
        fetchCart();
        setActiveTab("orders");
      } else {
        alert(data.message || "Checkout failed.");
      }
    } catch (e) {
      console.error(e);
    }
  };

  // --- Product Details & AI generation ---

  const handleOpenDetail = async (productId) => {
    setSelectedProductId(productId);
    setDetailQty(1);
    setAiContent(null);
    setDetailProduct(null);

    // Call API to track click interaction
    if (user) {
      try {
        fetch(`${API_URL}/products/${productId}/click`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ userId: user.id })
        });
      } catch (e) {
        console.error(e);
      }
    }

    try {
      const headers = {};
      if (token) headers.Authorization = `Bearer ${token}`;

      const res = await fetch(`${API_URL}/products/${productId}`, { headers });
      if (res.ok) {
        const data = await res.json();
        setDetailProduct(data);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const generateAICopy = async () => {
    setAiLoading(true);
    setAiContent(null);
    try {
      const res = await fetch(`${API_URL}/ai/generate-description`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId: selectedProductId })
      });
      if (res.ok) {
        const data = await res.json();
        setAiContent(data);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setAiLoading(false);
    }
  };

  const submitReview = async (e) => {
    e.preventDefault();
    setReviewError("");
    try {
      const res = await fetch(`${API_URL}/products/${selectedProductId}/review`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ rating: newReviewRating, comment: newReviewComment })
      });
      if (res.ok) {
        setNewReviewComment("");
        handleOpenDetail(selectedProductId); // reload product
      } else {
        const data = await res.json();
        setReviewError(data.message || "Failed to submit review.");
      }
    } catch (e) {
      setReviewError("Server unavailable.");
    }
  };

  // --- Admin Operations ---

  const handleUpdateOrderStatus = async (orderId, status) => {
    try {
      const res = await fetch(`${API_URL}/orders/${orderId}/status`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ status })
      });
      if (res.ok) {
        fetchAdminOrders();
        fetchAdminStats();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleRetrainModel = async () => {
    setRetrainLoading(true);
    setRetrainLogs("");
    try {
      const res = await fetch(`${API_URL}/ai/retrain`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (res.ok) {
        setRetrainLogs(data.logs || data.message);
        alert("Recommendation KNN model updated successfully!");
        fetchRecommendations(); // reload suggestions
      } else {
        setRetrainLogs(`Error: ${data.message}\n${data.details || ""}`);
      }
    } catch (e) {
      setRetrainLogs("Connection timed out or failed.");
    } finally {
      setRetrainLoading(false);
    }
  };

  const handleDeleteProduct = async (prodId) => {
    if (!confirm("Are you sure you want to delete this product?")) return;
    try {
      const res = await fetch(`${API_URL}/products/${prodId}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (res.ok) {
        alert("Product deleted successfully.");
        fetchProducts();
        if (activeTab === "admin") fetchAdminStats();
      } else {
        alert(data.message);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleOpenProductForm = (product = null) => {
    if (product) {
      setAdminFormMode("edit");
      setFormProductId(product.id);
      setFormName(product.name);
      setFormDesc(product.description || "");
      setFormPrice(product.price);
      setFormStock(product.stock);
      setFormCategory(product.category_id.toString());
      setFormImage(product.image_url || "");
    } else {
      setAdminFormMode("create");
      setFormProductId(null);
      setFormName("");
      setFormDesc("");
      setFormPrice("");
      setFormStock("");
      setFormCategory("1");
      setFormImage("");
    }
    setIsAdminFormOpen(true);
  };

  const handleSaveProduct = async (e) => {
    e.preventDefault();
    const payload = {
      name: formName,
      description: formDesc,
      price: parseFloat(formPrice),
      category_id: parseInt(formCategory),
      stock: parseInt(formStock),
      image_url: formImage
    };

    const method = adminFormMode === "create" ? "POST" : "PUT";
    const endpoint = adminFormMode === "create" ? `${API_URL}/products` : `${API_URL}/products/${formProductId}`;

    try {
      const res = await fetch(endpoint, {
        method,
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      });
      if (res.ok) {
        alert(`Product ${adminFormMode === "create" ? "created" : "updated"} successfully.`);
        setIsAdminFormOpen(false);
        fetchProducts();
        if (activeTab === "admin") fetchAdminStats();
      } else {
        const data = await res.json();
        alert(data.message);
      }
    } catch (e) {
      console.error(e);
    }
  };

  // --- Sub-components rendering ---

  const renderAuth = () => (
    <div className="auth-container">
      <div className="glass-card auth-box fade-in">
        <h2 className="auth-title">AURA E-COMMERCE</h2>
        <p className="auth-subtitle">Welcome to the AI-enhanced shopping experience</p>
        
        {authError && <div style={{ color: "var(--danger)", marginBottom: "15px", fontSize: "14px", textAlign: "center" }}>{authError}</div>}

        <form onSubmit={authMode === "login" ? handleLogin : handleRegister}>
          {authMode === "register" && (
            <div className="input-group">
              <label className="input-label">Full Name</label>
              <input
                type="text"
                className="input-field"
                placeholder="Enter your name"
                required
                value={authName}
                onChange={(e) => setAuthName(e.target.value)}
              />
            </div>
          )}

          <div className="input-group">
            <label className="input-label">Email Address</label>
            <input
              type="email"
              className="input-field"
              placeholder="e.g. buyer@example.com"
              required
              value={authEmail}
              onChange={(e) => setAuthEmail(e.target.value)}
            />
          </div>

          <div className="input-group">
            <label className="input-label">Password</label>
            <input
              type="password"
              className="input-field"
              placeholder="••••••••"
              required
              value={authPassword}
              onChange={(e) => setAuthPassword(e.target.value)}
            />
          </div>

          <button type="submit" className="btn-primary" style={{ width: "100%", padding: "12px", marginTop: "10px" }}>
            {authMode === "login" ? "Sign In" : "Create Account"}
          </button>
        </form>

        <div className="auth-switch">
          {authMode === "login" ? (
            <>
              Don't have an account?{" "}
              <button className="auth-switch-btn" onClick={() => setAuthMode("register")}>
                Register here
              </button>
            </>
          ) : (
            <>
              Already registered?{" "}
              <button className="auth-switch-btn" onClick={() => setAuthMode("login")}>
                Sign In
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );

  const renderShop = () => (
    <div className="shop-container fade-in">
      {/* Hero Header */}
      <div className="glass-card hero-section">
        <h1 className="hero-title">
          Discover <span>Next-Gen</span> Shopping
        </h1>
        <p className="hero-subtitle">
          Experience personal collaborative filtering recommendation arrays and a real-time Generative AI Copywriter.
        </p>
      </div>

      {/* AI Recommendations (KNN Collaborative Filtering) */}
      {user && recommendations.length > 0 && (
        <div className="glass-card ai-recommendation-container fade-in">
          <div className="section-header-ai">
            <SparklesIcon />
            <h3 className="section-title">Sparked by Your Interests (AI Recommendation)</h3>
          </div>
          <div className="ai-recommendation-slider">
            {recommendations.map((prod) => (
              <div key={`rec-${prod.id}`} className="glass-card product-card ai-product-card">
                <span className="ai-badge">AI Pick</span>
                <div className="product-image-wrapper" onClick={() => handleOpenDetail(prod.id)}>
                  <img src={prod.image_url} className="product-img" alt={prod.name} />
                </div>
                <div className="product-card-body">
                  <span className="product-category">{prod.category_name}</span>
                  <h4 className="product-name" onClick={() => handleOpenDetail(prod.id)}>{prod.name}</h4>
                  <div className="product-card-footer">
                    <span className="product-price">Rs. {prod.price}</span>
                    <button className="btn-primary" onClick={() => addToCart(prod.id, 1)}>
                      <CartIcon />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Catalog Filters */}
      <div className="glass-card filter-bar">
        <div className="search-wrapper">
          <SearchIcon />
          <input
            type="text"
            className="search-input"
            placeholder="Search products..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="category-pills">
          <button className={`pill ${selectedCategory === "" ? "active" : ""}`} onClick={() => setSelectedCategory("")}>
            All Categories
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              className={`pill ${selectedCategory === cat.id.toString() ? "active" : ""}`}
              onClick={() => setSelectedCategory(cat.id.toString())}
            >
              {cat.name}
            </button>
          ))}
        </div>

        <select className="sort-select" value={sortOrder} onChange={(e) => setSortOrder(e.target.value)}>
          <option value="recent">Newest Arrivals</option>
          <option value="price_asc">Price: Low to High</option>
          <option value="price_desc">Price: High to Low</option>
        </select>
      </div>

      {/* Product Grid */}
      {products.length === 0 ? (
        <div style={{ textAlign: "center", padding: "40px", color: "var(--text-muted)" }}>
          No products match your search/filter criteria.
        </div>
      ) : (
        <div className="product-grid">
          {products.map((prod) => (
            <div key={prod.id} className="glass-card product-card">
              <div className="product-image-wrapper" onClick={() => handleOpenDetail(prod.id)}>
                <img src={prod.image_url} className="product-img" alt={prod.name} />
              </div>
              <div className="product-card-body">
                <span className="product-category">{prod.category_name}</span>
                <h4 className="product-name" onClick={() => handleOpenDetail(prod.id)}>{prod.name}</h4>
                <p className="product-desc">{prod.description}</p>
                <div className="product-card-footer">
                  <span className="product-price">Rs. {prod.price}</span>
                  <span
                    className={`product-stock ${
                      prod.stock > 10 ? "in-stock" : prod.stock > 0 ? "low-stock" : "out-of-stock"
                    }`}
                  >
                    {prod.stock > 10 ? "In Stock" : prod.stock > 0 ? `Only ${prod.stock} Left` : "Out of Stock"}
                  </span>
                </div>
                <div className="card-actions">
                  <button
                    className="btn-primary btn-card-buy"
                    onClick={() => addToCart(prod.id, 1)}
                    disabled={prod.stock === 0}
                  >
                    Add to Cart
                  </button>
                  <button className="btn-card-ai" title="Query AI Insights" onClick={() => handleOpenDetail(prod.id)}>
                    <SparklesIcon />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );

  const renderCart = () => {
    const items = cart?.items || [];
    const totalAmount = items.reduce((acc, curr) => acc + curr.price * curr.quantity, 0);

    return (
      <div className="cart-grid fade-in">
        <div className="glass-card cart-items-panel">
          <h2 className="section-title" style={{ marginBottom: "20px" }}>Your Shopping Cart</h2>
          {items.length === 0 ? (
            <div style={{ textAlign: "center", padding: "40px", color: "var(--text-muted)" }}>
              Your cart is empty. Go add some awesome products!
            </div>
          ) : (
            <div>
              {items.map((item) => (
                <div key={item.cart_item_id} className="cart-item-row">
                  <img src={item.image_url} className="cart-item-img" alt={item.name} />
                  <div className="cart-item-info">
                    <h4 className="cart-item-name">{item.name}</h4>
                    <span className="cart-item-price">Rs. {item.price}</span>
                  </div>
                  <div className="cart-item-qty">
                    <button
                      className="qty-btn"
                      onClick={() => updateCartItemQty(item.cart_item_id, item.quantity - 1)}
                      disabled={item.quantity <= 1}
                    >
                      -
                    </button>
                    <span className="qty-value">{item.quantity}</span>
                    <button
                      className="qty-btn"
                      onClick={() => updateCartItemQty(item.cart_item_id, item.quantity + 1)}
                      disabled={item.quantity >= item.stock}
                    >
                      +
                    </button>
                  </div>
                  <button className="cart-item-remove" onClick={() => removeCartItem(item.cart_item_id)}>
                    <TrashIcon />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {items.length > 0 && (
          <div className="glass-card cart-summary-panel">
            <h3 className="section-title" style={{ marginBottom: "20px" }}>Order Summary</h3>
            <div className="summary-row">
              <span>Subtotal</span>
              <span>Rs. {totalAmount.toFixed(2)}</span>
            </div>
            <div className="summary-row">
              <span>Shipping</span>
              <span style={{ color: "var(--accent)" }}>FREE</span>
            </div>
            <div className="summary-row total">
              <span>Total Amount</span>
              <span>Rs. {totalAmount.toFixed(2)}</span>
            </div>
            <button className="btn-primary btn-checkout" onClick={triggerCheckout}>
              Proceed to Secure Checkout
            </button>
          </div>
        )}
      </div>
    );
  };

  const renderOrders = () => {
    const orders = cart?.orders || [];

    return (
      <div className="orders-list fade-in">
        <h2 className="section-title">Your Order History</h2>
        {orders.length === 0 ? (
          <div className="glass-card" style={{ padding: "40px", textAlign: "center", color: "var(--text-muted)" }}>
            You haven't placed any orders yet.
          </div>
        ) : (
          orders.map((ord) => (
            <div key={ord.id} className="glass-card order-card">
              <div className="order-header">
                <div className="order-meta-item">
                  <span className="order-meta-label">Order Number</span>
                  <span className="order-meta-value">#AURA-ORD-{ord.id}</span>
                </div>
                <div className="order-meta-item">
                  <span className="order-meta-label">Date Placed</span>
                  <span className="order-meta-value">{new Date(ord.created_at).toLocaleDateString()}</span>
                </div>
                <div className="order-meta-item">
                  <span className="order-meta-label">Total Payment</span>
                  <span className="order-meta-value" style={{ color: "var(--accent)" }}>Rs. {ord.total_amount}</span>
                </div>
                <div className="order-meta-item">
                  <span className="order-meta-label">Status</span>
                  <span className={`status-badge ${ord.status}`}>{ord.status}</span>
                </div>
              </div>

              <div className="order-items-list">
                {ord.items?.map((item) => (
                  <div key={item.id} className="order-item-detail">
                    <img src={item.image_url} className="order-item-img" alt={item.product_name} />
                    <div className="order-item-info">
                      <span className="order-item-name">{item.product_name}</span>
                      <div className="order-item-qty-price">
                        Qty: {item.quantity} | Unit Price: Rs. {item.price}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))
        )}
      </div>
    );
  };

  const renderAdmin = () => {
    if (!adminStats) return <div style={{ color: "var(--text-muted)" }}>Loading analytics...</div>;

    return (
      <div className="admin-grid fade-in">
        {/* KPI Row */}
        <div className="admin-stats-row">
          <div className="glass-card stat-card">
            <span className="stat-card-label">Total Sales Volume</span>
            <div className="stat-card-value sales-value">Rs. {adminStats.totalSales}</div>
            <div className="stat-card-decor">₨</div>
          </div>
          <div className="glass-card stat-card">
            <span className="stat-card-label">Total Orders Placed</span>
            <div className="stat-card-value">{adminStats.totalOrders}</div>
            <div className="stat-card-decor">📋</div>
          </div>
          <div className="glass-card stat-card">
            <span className="stat-card-label">Active Catalog Items</span>
            <div className="stat-card-value">{adminStats.totalProducts}</div>
            <div className="stat-card-decor">📦</div>
          </div>
          <div className="glass-card stat-card">
            <span className="stat-card-label">Registered Buyers</span>
            <div className="stat-card-value">{adminStats.totalCustomers}</div>
            <div className="stat-card-decor">👤</div>
          </div>
        </div>

        {/* Sections: Recommender Retraining & Category Sales */}
        <div className="admin-sections-grid">
          <div className="glass-card admin-section">
            <div className="admin-section-header">
              <h3 className="admin-section-title">KNN Recommendation Model Control</h3>
            </div>
            <p style={{ fontSize: "14px", lineHeight: "1.4", margin: "0 0 16px 0" }}>
              The recommendation engine trains a K-Nearest Neighbors (KNN) matrix based on user click habits, item ratings, and order purchases. As users interact with items, trigger model updates below.
            </p>
            <button className="btn-primary" onClick={handleRetrainModel} disabled={retrainLoading} style={{ alignSelf: "flex-start" }}>
              {retrainLoading ? "Executing Python ML Script..." : "Retrain Recommendation Model Now"}
            </button>
            {retrainLogs && (
              <div>
                <div style={{ fontSize: "11px", fontWeight: "600", marginTop: "14px", textTransform: "uppercase" }}>Training Output Log</div>
                <div className="ml-console">{retrainLogs}</div>
              </div>
            )}
          </div>

          <div className="glass-card admin-section">
            <h3 className="admin-section-title" style={{ marginBottom: "16px" }}>Sales Split by Category</h3>
            {adminStats.categorySales?.length === 0 ? (
              <div style={{ color: "var(--text-muted)" }}>No category sales data yet.</div>
            ) : (
              adminStats.categorySales?.map((cat) => (
                <div key={cat.category_name} className="cat-sales-row">
                  <div>
                    <span style={{ fontWeight: "600", color: "var(--text-bright)" }}>{cat.category_name}</span>
                    <div className="cat-sales-bar" style={{ width: "120px" }}></div>
                  </div>
                  <span style={{ fontWeight: "700", color: "var(--accent)" }}>Rs. {cat.sales}</span>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Product Catalog Management */}
        <div className="glass-card admin-section">
          <div className="admin-section-header">
            <h3 className="admin-section-title">Catalog Inventory Management</h3>
            <button className="btn-primary" onClick={() => handleOpenProductForm()}>
              + Add Product
            </button>
          </div>
          <div className="admin-table-wrapper">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Category</th>
                  <th>Price</th>
                  <th>Stock</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {products.map((prod) => (
                  <tr key={`adm-p-${prod.id}`}>
                    <td>
                      <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                        <img src={prod.image_url} style={{ width: "40px", height: "40px", objectFit: "cover", borderRadius: "4px" }} alt="" />
                        <span style={{ fontWeight: "600", color: "var(--text-bright)" }}>{prod.name}</span>
                      </div>
                    </td>
                    <td>{prod.category_name}</td>
                    <td style={{ color: "var(--accent)", fontWeight: "600" }}>Rs. {prod.price}</td>
                    <td>
                      <span className={`status-badge ${prod.stock < 10 ? "pending" : "delivered"}`}>
                        {prod.stock} items
                      </span>
                    </td>
                    <td>
                      <div className="admin-actions">
                        <button className="btn-action-edit" onClick={() => handleOpenProductForm(prod)}>
                          Edit
                        </button>
                        <button className="btn-action-delete" onClick={() => handleDeleteProduct(prod.id)}>
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Customer Orders Tracking */}
        <div className="glass-card admin-section">
          <h3 className="admin-section-title" style={{ marginBottom: "20px" }}>Customer Orders Tracker</h3>
          <div className="admin-table-wrapper">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Order</th>
                  <th>Customer</th>
                  <th>Total</th>
                  <th>Status</th>
                  <th>Change Status</th>
                </tr>
              </thead>
              <tbody>
                {adminOrders.map((ord) => (
                  <tr key={`adm-o-${ord.id}`}>
                    <td>
                      <span style={{ fontWeight: "600", color: "var(--text-bright)" }}>#AURA-{ord.id}</span>
                      <div style={{ fontSize: "11px", color: "var(--text-muted)" }}>
                        {ord.items?.map(i => `${i.product_name} (x${i.quantity})`).join(", ")}
                      </div>
                    </td>
                    <td>
                      <div>{ord.user_name}</div>
                      <div style={{ fontSize: "11px", color: "var(--text-muted)" }}>{ord.user_email}</div>
                    </td>
                    <td style={{ color: "var(--accent)", fontWeight: "600" }}>Rs. {ord.total_amount}</td>
                    <td>
                      <span className={`status-badge ${ord.status}`}>{ord.status}</span>
                    </td>
                    <td>
                      <select
                        className="sort-select"
                        style={{ padding: "6px 12px", fontSize: "12px" }}
                        value={ord.status}
                        onChange={(e) => handleUpdateOrderStatus(ord.id, e.target.value)}
                      >
                        <option value="pending">Pending</option>
                        <option value="shipped">Shipped</option>
                        <option value="delivered">Delivered</option>
                        <option value="cancelled">Cancelled</option>
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  };

  const renderProductDetailModal = () => {
    if (!selectedProductId || !detailProduct) return null;

    return (
      <div className="modal-overlay" onClick={() => setSelectedProductId(null)}>
        <div className="glass-card modal-content fade-in" onClick={(e) => e.stopPropagation()}>
          <button className="modal-close" onClick={() => setSelectedProductId(null)}>✕</button>
          
          <div className="product-detail-grid">
            <div className="detail-img-wrapper">
              <img src={detailProduct.image_url} className="detail-img" alt={detailProduct.name} />
            </div>

            <div className="detail-info">
              <span className="product-category">{detailProduct.category_name}</span>
              <h2 className="detail-name">{detailProduct.name}</h2>
              
              <div className="detail-rating">
                <span className="rating-stars">{"★".repeat(Math.round(detailProduct.avg_rating || 0)) + "☆".repeat(5 - Math.round(detailProduct.avg_rating || 0))}</span>
                <span style={{ fontSize: "13px" }}>({detailProduct.avg_rating} avg / {detailProduct.reviews?.length || 0} reviews)</span>
              </div>

              <div className="detail-price">Rs. {detailProduct.price}</div>
              <p className="detail-desc">{detailProduct.description}</p>

              {detailProduct.stock > 0 ? (
                <>
                  <div className="qty-selector">
                    <span style={{ fontSize: "14px", fontWeight: "600" }}>Quantity:</span>
                    <button className="qty-btn" onClick={() => setDetailQty(q => Math.max(1, q - 1))}>-</button>
                    <span className="qty-value">{detailQty}</span>
                    <button className="qty-btn" onClick={() => setDetailQty(q => Math.min(detailProduct.stock, q + 1))}>+</button>
                    <span style={{ fontSize: "12px", color: "var(--text-muted)" }}>({detailProduct.stock} left)</span>
                  </div>
                  <button className="btn-primary" style={{ alignSelf: "flex-start" }} onClick={() => addToCart(detailProduct.id, detailQty)}>
                    Add to Shopping Cart
                  </button>
                </>
              ) : (
                <div style={{ color: "var(--danger)", fontWeight: "600", marginBottom: "20px" }}>Out of Stock</div>
              )}
            </div>
          </div>

          {/* AI Description Assistant Card */}
          <div className="ai-copilot-panel">
            <div className="ai-copilot-header">
              <h4 className="ai-copilot-title">
                <SparklesIcon />
                Generative AI Shopping Assistant
              </h4>
              <button className="btn-secondary" onClick={generateAICopy} disabled={aiLoading} style={{ fontSize: "12px", padding: "6px 12px" }}>
                {aiLoading ? "Consulting AI..." : "Generate AI Insights"}
              </button>
            </div>
            
            {aiLoading && (
              <div style={{ marginTop: "12px" }}>
                <div className="ai-shimmer"></div>
                <div className="ai-shimmer"></div>
                <div className="ai-shimmer"></div>
              </div>
            )}

            {!aiLoading && !aiContent && (
              <p style={{ margin: 0, color: "var(--text-muted)", fontSize: "13px" }}>
                Click "Generate AI Insights" to command the Gemini LLM engine to synthesize a professional sales copy, highlights, and personalized customer recommendations.
              </p>
            )}

            {!aiLoading && aiContent && (
              <div className="ai-copilot-body fade-in">
                <div style={{ fontWeight: "600", color: "var(--text-bright)", marginBottom: "4px" }}>Engaging Sales Pitch:</div>
                <p style={{ margin: "0 0 12px 0" }}>{aiContent.description}</p>
                
                <div style={{ fontWeight: "600", color: "var(--text-bright)", marginBottom: "4px" }}>Product Highlights:</div>
                <ul className="ai-highlights-list">
                  {aiContent.highlights?.map((h, i) => <li key={`h-${i}`}>{h}</li>)}
                </ul>

                <div style={{ fontWeight: "600", color: "var(--text-bright)", marginBottom: "4px" }}>Shopping Recommendation:</div>
                <div style={{ color: "var(--accent)", fontStyle: "italic" }}>{aiContent.insights}</div>
              </div>
            )}
          </div>

          {/* Customer Reviews Section */}
          <div className="reviews-section">
            <h3 className="section-title">Customer Reviews</h3>
            
            {token && (
              <form onSubmit={submitReview} className="review-form">
                <div style={{ fontSize: "14px", fontWeight: "600", marginBottom: "8px" }}>Write a Review</div>
                {reviewError && <div style={{ color: "var(--danger)", fontSize: "13px", marginBottom: "8px" }}>{reviewError}</div>}
                
                <div className="rating-input">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <span
                      key={star}
                      className={`star-input ${newReviewRating >= star ? "active" : ""}`}
                      onClick={() => setNewReviewRating(star)}
                    >
                      ★
                    </span>
                  ))}
                </div>

                <div className="input-group">
                  <textarea
                    rows="3"
                    className="input-field"
                    style={{ resize: "none" }}
                    placeholder="Share your thoughts on this product..."
                    required
                    value={newReviewComment}
                    onChange={(e) => setNewReviewComment(e.target.value)}
                  />
                </div>
                <button type="submit" className="btn-secondary" style={{ padding: "8px 16px" }}>Submit Review</button>
              </form>
            )}

            <div className="reviews-list">
              {(!detailProduct.reviews || detailProduct.reviews.length === 0) ? (
                <div style={{ color: "var(--text-muted)", fontSize: "13px" }}>No reviews written for this product yet.</div>
              ) : (
                detailProduct.reviews.map((rev) => (
                  <div key={rev.id} className="review-item">
                    <div className="review-header">
                      <span className="review-user">{rev.user_name}</span>
                      <span className="rating-stars">{"★".repeat(rev.rating) + "☆".repeat(5 - rev.rating)}</span>
                    </div>
                    <p className="review-comment" style={{ margin: 0 }}>{rev.comment}</p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    );
  };

  const renderAdminProductModal = () => {
    if (!isAdminFormOpen) return null;

    return (
      <div className="modal-overlay" onClick={() => setIsAdminFormOpen(false)}>
        <div className="glass-card modal-content admin-modal fade-in" onClick={(e) => e.stopPropagation()}>
          <button className="modal-close" onClick={() => setIsAdminFormOpen(false)}>✕</button>
          
          <h2 className="section-title" style={{ marginBottom: "20px" }}>
            {adminFormMode === "create" ? "Add New Catalog Product" : "Edit Product Details"}
          </h2>

          <form onSubmit={handleSaveProduct}>
            <div className="input-group">
              <label className="input-label">Product Name</label>
              <input
                type="text"
                className="input-field"
                required
                value={formName}
                onChange={(e) => setFormName(e.target.value)}
              />
            </div>

            <div className="input-group">
              <label className="input-label">Category</label>
              <select className="sort-select" style={{ width: "100%" }} value={formCategory} onChange={(e) => setFormCategory(e.target.value)}>
                {categories.map(cat => <option key={`form-cat-${cat.id}`} value={cat.id}>{cat.name}</option>)}
              </select>
            </div>

            <div className="input-group">
              <label className="input-label">Pricing (Rs.)</label>
              <input
                type="number"
                step="0.01"
                className="input-field"
                required
                value={formPrice}
                onChange={(e) => setFormPrice(e.target.value)}
              />
            </div>

            <div className="input-group">
              <label className="input-label">Stock Quantity</label>
              <input
                type="number"
                className="input-field"
                required
                value={formStock}
                onChange={(e) => setFormStock(e.target.value)}
              />
            </div>

            <div className="input-group">
              <label className="input-label">Image URL</label>
              <input
                type="text"
                className="input-field"
                placeholder="Unsplash or dynamic link"
                value={formImage}
                onChange={(e) => setFormImage(e.target.value)}
              />
            </div>

            <div className="input-group">
              <label className="input-label">Product Description</label>
              <textarea
                rows="4"
                className="input-field"
                style={{ resize: "none" }}
                value={formDesc}
                onChange={(e) => setFormDesc(e.target.value)}
              />
            </div>

            <button type="submit" className="btn-primary" style={{ width: "100%", padding: "12px", marginTop: "10px" }}>
              {adminFormMode === "create" ? "Save Product to Catalog" : "Update Product Details"}
            </button>
          </form>
        </div>
      </div>
    );
  };

  return (
    <>
      {/* Sticky Glass Navbar */}
      <nav className="glass-card navbar">
        <a href="#" className="nav-brand" onClick={() => { setActiveTab("shop"); setSearch(""); }}>
          <span>AURA e-Shop</span>
        </a>

        {token && (
          <div className="nav-links">
            <button className={`nav-btn ${activeTab === "shop" ? "active" : ""}`} onClick={() => setActiveTab("shop")}>
              🛍 Shop
            </button>
            <button className={`nav-btn ${activeTab === "cart" ? "active" : ""}`} onClick={() => setActiveTab("cart")}>
              🛒 Cart <span className="badge-cart">{cart.items?.reduce((a,c)=>a+c.quantity, 0) || 0}</span>
            </button>
            <button className={`nav-btn ${activeTab === "orders" ? "active" : ""}`} onClick={() => setActiveTab("orders")}>
              📋 My Orders
            </button>
            {user?.role === "admin" && (
              <button className={`nav-btn ${activeTab === "admin" ? "active" : ""}`} onClick={() => setActiveTab("admin")}>
                ⚙ Admin Dashboard
              </button>
            )}
          </div>
        )}

        <div className="nav-user">
          {token && user ? (
            <>
              <div className="nav-user-info">
                <span className="nav-username">{user.name}</span>
                <span className="nav-role">{user.role}</span>
              </div>
              <button className="btn-secondary" style={{ padding: "8px 14px", fontSize: "14px" }} onClick={handleLogout}>
                Sign Out
              </button>
            </>
          ) : (
            <span style={{ fontSize: "14px", color: "var(--text-muted)" }}>Sign in to shop & checkout</span>
          )}
        </div>
      </nav>

      {/* Main View Loader */}
      {!token ? renderAuth() : (
        <>
          {activeTab === "shop" && renderShop()}
          {activeTab === "cart" && renderCart()}
          {activeTab === "orders" && renderOrders()}
          {activeTab === "admin" && user?.role === "admin" && renderAdmin()}
        </>
      )}

      {/* Popups and Modals */}
      {renderProductDetailModal()}
      {renderAdminProductModal()}

      {/* Footer spacer */}
      <div style={{ marginTop: "80px", marginBottom: "40px", textAlign: "center", fontSize: "13px", color: "var(--text-muted)" }}>
        AURA e-Commerce Platform &copy; 2026. Made with Google Gemini AI.
      </div>
    </>
  );
}

export default App;
