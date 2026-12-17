# NOVA STORE

A responsive e-commerce demo built with HTML, CSS, JavaScript, Node.js, Express and SQLite.

## Requirements
- Node.js 18 or newer
- npm

## Run locally
1. Extract the ZIP.
2. Open a terminal inside the `nova-store` folder.
3. Install dependencies:
   ```bash
   npm install
   ```
4. Start the server:
   ```bash
   npm start
   ```
5. Open http://localhost:3000

The SQLite database (`nova-store.db`) and sample products are created automatically on first run.

## Features
- Product catalogue, search and category filters
- Product detail popup
- Shopping cart with quantity controls
- User registration and login
- Password hashing with bcrypt
- Checkout and order creation
- Order history
- SQLite database for users, products and orders

## Notes
- This is an educational demo. Checkout is cash-on-delivery simulation; no real payment gateway is connected.
- Before public deployment, set a strong `SESSION_SECRET`, use HTTPS, configure secure cookies, add rate limiting and CSRF protection, and review production security.
