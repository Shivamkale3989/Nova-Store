
// NOVA STORE - Product Data
const products = [
  {
    id: 1,
    name: "Wireless Headphones",
    category: "Tech",
    price: 1999,
    image: "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=600",
    description: "Premium sound with comfortable design."
  },
  {
    id: 2,
    name: "Smart Watch",
    category: "Tech",
    price: 2499,
    image: "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600",
    description: "Smart features for everyday life."
  },
  {
    id: 3,
    name: "Sunglasses",
    category: "Accessories",
    price: 899,
    image: "https://images.unsplash.com/photo-1511499767150-a48a237f0083?w=600",
    description: "Modern style for every occasion."
  },
  {
    id: 4,
    name: "Leather Backpack",
    category: "Accessories",
    price: 1599,
    image: "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=600",
    description: "Stylish and spacious everyday backpack."
  },
  {
    id: 5,
    name: "Running Shoes",
    category: "Footwear",
    price: 2299,
    image: "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=600",
    description: "Lightweight shoes for daily comfort."
  },
  {
    id: 6,
    name: "Classic Sneakers",
    category: "Footwear",
    price: 1899,
    image: "https://images.unsplash.com/photo-1549298916-b41d501d3772?w=600",
    description: "Everyday sneakers with timeless style."
  }
];

// Cart
let cart = [];

// Format price
function formatPrice(price) {
  return "₹" + price.toLocaleString("en-IN");
}

// Display products
function displayProducts(items = products) {
  const productGrid = document.getElementById("productGrid");

  if (items.length === 0) {
    productGrid.innerHTML = "<p>No products found.</p>";
    return;
  }

  productGrid.innerHTML = items.map(product => `
    <div class="product-card">
      <div class="product-image">
        <img src="${product.image}" alt="${product.name}"
             onerror="this.src='https://placehold.co/600x600?text=Product'">
        <span class="product-category">${product.category}</span>
      </div>

      <div class="product-info">
        <h3>${product.name}</h3>
        <p>${product.description}</p>

        <div class="product-bottom">
          <strong>${formatPrice(product.price)}</strong>
          <button class="add-btn" data-id="${product.id}">
            + Add to Bag
          </button>
        </div>
      </div>
    </div>
  `).join("");
}

// Category filters
document.querySelectorAll(".filter").forEach(button => {
  button.addEventListener("click", () => {
    document.querySelectorAll(".filter").forEach(btn =>
      btn.classList.remove("active")
    );

    button.classList.add("active");

    const category = button.dataset.category;

    displayProducts(
      category === "All"
        ? products
        : products.filter(p => p.category === category)
    );
  });
});

// Search products
document.getElementById("searchInput").addEventListener("input", e => {
  const search = e.target.value.toLowerCase();

  const filtered = products.filter(product =>
    product.name.toLowerCase().includes(search) ||
    product.category.toLowerCase().includes(search)
  );

  displayProducts(filtered);
});

// Add to cart
document.getElementById("productGrid").addEventListener("click", e => {
  const button = e.target.closest(".add-btn");
  if (!button) return;

  const id = Number(button.dataset.id);
  const product = products.find(p => p.id === id);
  const existing = cart.find(item => item.id === id);

  if (existing) {
    existing.quantity++;
  } else {
    cart.push({ ...product, quantity: 1 });
  }

  updateCart();
  showToast("Product added to your bag!");
});

// Update cart
function updateCart() {
  const count = cart.reduce((sum, item) => sum + item.quantity, 0);
  const total = cart.reduce((sum, item) =>
    sum + item.price * item.quantity, 0
  );

  document.getElementById("cartCount").textContent = count;
  document.getElementById("drawerCount").textContent = `(${count})`;
  document.getElementById("subtotal").textContent = formatPrice(total);

  const cartItems = document.getElementById("cartItems");

  cartItems.innerHTML = cart.length
    ? cart.map(item => `
      <div class="cart-item">
        <img src="${item.image}" alt="${item.name}">
        <div class="cart-item-info">
          <h4>${item.name}</h4>
          <p>${formatPrice(item.price)}</p>
          <div class="quantity">
            <button data-action="decrease" data-id="${item.id}">−</button>
            <span>${item.quantity}</span>
            <button data-action="increase" data-id="${item.id}">+</button>
            <button data-action="remove" data-id="${item.id}">Remove</button>
          </div>
        </div>
      </div>
    `).join("")
    : "<p>Your bag is empty.</p>";
}

// Cart quantity and remove buttons
document.getElementById("cartItems").addEventListener("click", e => {
  const button = e.target.closest("button[data-action]");
  if (!button) return;

  const id = Number(button.dataset.id);
  const item = cart.find(p => p.id === id);

  if (!item) return;

  if (button.dataset.action === "increase") item.quantity++;
  if (button.dataset.action === "decrease") item.quantity--;
  if (button.dataset.action === "remove") item.quantity = 0;

  cart = cart.filter(p => p.quantity > 0);
  updateCart();
});

// Open and close cart
const drawer = document.getElementById("cartDrawer");
const overlay = document.getElementById("overlay");

function openCart() {
  drawer.classList.add("open");
  overlay.classList.add("show");
}

function closeCart() {
  drawer.classList.remove("open");
  overlay.classList.remove("show");
  document.getElementById("modalWrap").classList.remove("show");
}

document.getElementById("cartBtn").addEventListener("click", openCart);
overlay.addEventListener("click", closeCart);

document.querySelectorAll("[data-close]").forEach(button => {
  button.addEventListener("click", closeCart);
});

// Checkout
document.getElementById("checkoutBtn").addEventListener("click", () => {
  if (cart.length === 0) {
    showToast("Your bag is empty!");
    return;
  }

  showToast("Checkout feature needs to be connected.");
});

// Newsletter
document.getElementById("newsletterForm").addEventListener("submit", e => {
  e.preventDefault();
  showToast("Thank you for joining NOVA!");
  e.target.reset();
});

// Toast message
function showToast(message) {
  const toast = document.getElementById("toast");
  toast.textContent = message;
  toast.classList.add("show");

  setTimeout(() => toast.classList.remove("show"), 2500);
}

// Initial display
displayProducts();
updateCart();

