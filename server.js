require("dotenv").config();
require("dotenv").config();

const express = require("express");
const session = require("express-session");
const bcrypt = require("bcryptjs");
const Database = require("better-sqlite3");
const path = require("path");

const app = express();
const db = new Database("nova-store.db");

db.pragma("foreign_keys = ON");

// Create database tables
db.exec(`
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS products (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  description TEXT NOT NULL,
  price REAL NOT NULL,
  image TEXT NOT NULL,
  stock INTEGER NOT NULL DEFAULT 20
);

CREATE TABLE IF NOT EXISTS orders (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id),
  items TEXT NOT NULL,
  total REAL NOT NULL,
  address TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'Processing',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
`);

// Add sample products
const count = db.prepare("SELECT COUNT(*) AS n FROM products").get().n;

if (!count) {
  const insert = db.prepare(`
    INSERT INTO products
    (name, category, description, price, image, stock)
    VALUES (?, ?, ?, ?, ?, ?)
  `);

  [
    ["Aero Wireless Headphones", "Tech", "Immersive sound and comfortable everyday listening.", 2499, "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=900", 25],
    ["Everyday Minimal Watch", "Accessories", "A clean everyday timepiece with a refined dial.", 1899, "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=900", 18],
    ["Urban Classic Sneakers", "Footwear", "Versatile low-top sneakers made for everyday comfort.", 3299, "https://images.unsplash.com/photo-1549298916-b41d501d3772?w=900", 14],
    ["Studio Everyday Backpack", "Accessories", "A lightweight backpack with a roomy main compartment.", 1599, "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=900", 30]
  ].forEach(p => insert.run(...p));
}

// Middleware
app.use(express.json());

app.use(session({
  secret: process.env.SESSION_SECRET || "change-this-demo-secret",
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    sameSite: "lax",
    maxAge: 7 * 24 * 60 * 60 * 1000
  }
}));

app.use(express.static(path.join(__dirname, "public")));

const safeUser = u => ({
  id: u.id,
  name: u.name,
  email: u.email
});

const requireUser = (req, res, next) => {
  if (!req.session.userId) {
    return res.status(401).json({ error: "Please sign in first." });
  }
  next();
};

// Get products
app.get("/api/products", (req, res) => {
  res.json({
    products: db.prepare(
      "SELECT * FROM products WHERE stock > 0 ORDER BY id"
    ).all()
  });
});

// Get current user
app.get("/api/me", (req, res) => {
  const user = req.session.userId
    ? db.prepare("SELECT id,name,email FROM users WHERE id=?")
        .get(req.session.userId)
    : null;

  res.json({ user: user || null });
});

// Register
app.post("/api/register", async (req, res) => {
  const name = String(req.body.name || "").trim();
  const email = String(req.body.email || "").trim().toLowerCase();
  const password = String(req.body.password || "");

  if (name.length < 2 || !/^\S+@\S+\.\S+$/.test(email) || password.length < 8) {
    return res.status(400).json({
      error: "Enter a valid name, email and password (8+ characters)."
    });
  }

  try {
    const hash = await bcrypt.hash(password, 12);

    const result = db.prepare(
      "INSERT INTO users(name,email,password_hash) VALUES(?,?,?)"
    ).run(name, email, hash);

    req.session.userId = result.lastInsertRowid;

    res.status(201).json({
      user: { id: result.lastInsertRowid, name, email }
    });
  } catch {
    res.status(409).json({
      error: "An account with this email already exists."
    });
  }
});

// Login
app.post("/api/login", async (req, res) => {
  const email = String(req.body.email || "").trim().toLowerCase();
  const password = String(req.body.password || "");

  const user = db.prepare(
    "SELECT * FROM users WHERE email=?"
  ).get(email);

  if (!user || !(await bcrypt.compare(password, user.password_hash))) {
    return res.status(401).json({
      error: "Email or password is incorrect."
    });
  }

  req.session.userId = user.id;
  res.json({ user: safeUser(user) });
});

// Logout
app.post("/api/logout", (req, res) => {
  req.session.destroy(() => res.json({ ok: true }));
});

// Create order
app.post("/api/orders", requireUser, (req, res) => {
  const address = String(req.body.address || "").trim();
  const items = Array.isArray(req.body.items) ? req.body.items : [];

  if (address.length < 10 || !items.length || items.length > 30) {
    return res.status(400).json({
      error: "Enter a complete address and add items to your bag."
    });
  }

  const createOrder = db.transaction(() => {
    const clean = [];
    let total = 0;

    for (const item of items) {
      const id = Number(item.productId);
      const qty = Math.max(
        1,
        Math.min(20, Math.floor(Number(item.quantity) || 1))
      );

      const product = db.prepare(
        "SELECT * FROM products WHERE id=?"
      ).get(id);

      if (!product || product.stock < qty) {
        throw new Error("A product is unavailable or out of stock.");
      }

      clean.push({
        productId: id,
        name: product.name,
        price: product.price,
        quantity: qty
      });

      total += product.price * qty;

      db.prepare(
        "UPDATE products SET stock=stock-? WHERE id=?"
      ).run(qty, id);
    }

    const result = db.prepare(`
      INSERT INTO orders(user_id,items,total,address)
      VALUES(?,?,?,?)
    `).run(
      req.session.userId,
      JSON.stringify(clean),
      total,
      address
    );

    return {
      id: result.lastInsertRowid,
      total,
      status: "Processing"
    };
  });

  try {
    res.status(201).json({ order: createOrder() });
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
});

// Get customer orders
app.get("/api/orders", requireUser, (req, res) => {
  const orders = db.prepare(`
    SELECT id,items,total,address,status,created_at
    FROM orders
    WHERE user_id=?
    ORDER BY id DESC
  `).all(req.session.userId)
    .map(o => ({
      ...o,
      items: JSON.parse(o.items)
    }));

  res.json({ orders });
});

// Start server ONCE
const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`NOVA STORE running at http://localhost:${PORT}`);
});
RAZORPAY_KEY_ID=rzp_test_your_key_id
RAZORPAY_KEY_SECRET=your_secret_key
PORT=3000