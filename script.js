// GLOBAL
let cart = JSON.parse(localStorage.getItem('cart')) || [];
let allProducts = [];

// DOM
let cartItemsEl, emptyCartEl, cartSummaryEl, subtotalEl, taxEl, totalEl, checkoutBtn;

// CART STORAGE
function saveCart() {
    localStorage.setItem('cart', JSON.stringify(cart));
    updateCartCount();
}

function updateCartCount() {
    const count = cart.reduce((sum, item) => sum + item.quantity, 0);
    const el = document.getElementById('cartCount');
    if (el) {
        el.textContent = count;
        el.style.display = count > 0 ? 'inline-block' : 'none';
    }
}

// NOTIFICATION //
function showNotification(msg, type = 'success') {
    const div = document.createElement('div');
    div.textContent = msg;

    Object.assign(div.style, {
        position: 'fixed',
        top: '20px',
        right: '20px',
        background: type === 'success' ? '#27ae60' : '#e74c3c',
        color: 'white',
        padding: '15px 25px',
        borderRadius: '8px',
        zIndex: '9999',
        boxShadow: '0 4px 12px rgba(0,0,0,0.2)',
        fontFamily: 'sans-serif'
    });

    document.body.appendChild(div);
    setTimeout(() => div.remove(), 3000);
}

// ADD TO CART
function addToCart(product) {
    if (!product || !product.id) return;

    product.id = Number(product.id);

    const existing = cart.find(item => item.id === product.id);

    if (existing) {
        existing.quantity++;
    } else {
        cart.push({ ...product, quantity: 1 });
    }

    saveCart();
    renderCart();
    showNotification(`${product.name} added to cart 🛒`);
}

// CART RENDER
function renderCart() {
    if (!cartItemsEl) return;

    if (cart.length === 0) {
        if (cartItemsEl) cartItemsEl.style.display = 'none';
        if (emptyCartEl) emptyCartEl.style.display = 'block';
        if (cartSummaryEl) cartSummaryEl.style.display = 'none';
        return;
    }

    if (emptyCartEl) emptyCartEl.style.display = 'none';
    if (cartItemsEl) cartItemsEl.style.display = 'block';
    if (cartSummaryEl) cartSummaryEl.style.display = 'block';

    cartItemsEl.innerHTML = cart.map(item => `
        <div class="cart-item">
            <img src="${item.image}" class="item-image" onerror="this.src='https://via.placeholder.com/100'">
            <div class="item-details">
                <div class="item-name">${item.name}</div>
                <div class="item-price">EGP ${item.price}</div>
                <div class="quantity-controls">
                    <button class="quantity-btn" onclick="updateQuantity(${item.id}, -1)">−</button>
                    <span class="quantity">${item.quantity}</span>
                    <button class="quantity-btn" onclick="updateQuantity(${item.id}, 1)">+</button>
                </div>
            </div>
            <button class="remove-btn" onclick="removeItem(${item.id})">Remove</button>
        </div>
    `).join('');

    updateSummary();
}

function updateQuantity(id, change) {
    const item = cart.find(i => i.id === id);
    if (!item) return;

    item.quantity += change;
    if (item.quantity <= 0) {
        removeItem(id);
        return;
    }

    saveCart();
    renderCart();
}

function removeItem(id) {
    cart = cart.filter(i => i.id !== id);
    saveCart();
    renderCart();
}

function updateSummary() {
    const subtotal = cart.reduce((s, i) => s + i.price * i.quantity, 0);
    const tax = subtotal * 0.08;
    const total = subtotal + tax;

    if (subtotalEl) subtotalEl.textContent = `EGP ${subtotal.toFixed(2)}`;
    if (taxEl) taxEl.textContent = `EGP ${tax.toFixed(2)}`;
    if (totalEl) totalEl.textContent = `EGP ${total.toFixed(2)}`;
}
// LOAD PRODUCTS FROM JSON FILE (LOCAL)

async function loadProducts() {
    try {
        const res = await fetch('products.json');
        if (!res.ok) throw new Error('Failed to load products.json');
        const data = await res.json();
        allProducts = data;
        renderMenu(allProducts);
        console.log('Products loaded successfully:', allProducts.length);
    } catch (err) {
        console.error("Error loading products.json:", err);
        showNotification('Failed to load menu. Please refresh the page.', 'error');
    }
}

// RENDER MENU
function renderMenu(products) {
    const grid = document.querySelector('.menu-grid');
    if (!grid) return;

    if (!products || products.length === 0) {
        grid.innerHTML = '<p style="text-align:center; grid-column:1/-1;">No products found.</p>';
        return;
    }

    grid.innerHTML = products.map(p => `
        <div class="menu-item" data-category="${p.category}">
            <img src="${p.image}" alt="${p.name}" onerror="this.src='https://via.placeholder.com/200x200?text=No+Image'">
            <h3>EGP ${p.price}</h3>
            <h4>${p.name}</h4>
            <p class="desc">${p.description}</p>
            <button class="add-to-cart-btn" data-product='${JSON.stringify(p).replace(/'/g, "&#39;")}'>
                Add to Cart 🛒
            </button>
        </div>
    `).join('');

    // attach events to new buttons
    document.querySelectorAll('.add-to-cart-btn').forEach(btn => {
        btn.onclick = (e) => {
            e.stopPropagation();
            try {
                const product = JSON.parse(btn.getAttribute('data-product'));
                addToCart(product);
            } catch (err) {
                console.error('Error parsing product:', err);
            }
        };
    });
}

// FILTER
function initFilter() {
    const buttons = document.querySelectorAll('.filter-buttons button');
    if (buttons.length === 0) return;

    buttons.forEach(btn => {
        btn.onclick = () => {
            buttons.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');

            const cat = btn.textContent.trim();

            if (cat === "All") {
                renderMenu(allProducts);
            } else {
                const filtered = allProducts.filter(p => p.category === cat);
                renderMenu(filtered);
            }
        };
    });
}

// POST REQUEST - Save Order to API

async function saveOrder(orderData) {
    try {
        const response = await fetch('http://localhost:3000/orders', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(orderData)
        });
        
        if (response.ok) {
            const data = await response.json();
            console.log('Order saved to API:', data);
            return true;
        }
        return false;
    } catch (err) {
        console.log('API not available - saving to localStorage only');
        return false;
    }
}

// Modified checkout function with POST
async function proceedToCheckout() {
    if (cart.length === 0) {
        showNotification('Cart is empty! Add some items first.', 'error');
        return;
    }

    const subtotal = cart.reduce((s, i) => s + i.price * i.quantity, 0);
    const tax = subtotal * 0.08;
    const total = subtotal + tax;

    const order = {
        id: Date.now(),
        date: new Date().toISOString(),
        items: cart.map(item => ({
            id: item.id,
            name: item.name,
            price: item.price,
            quantity: item.quantity
        })),
        subtotal: subtotal,
        tax: tax,
        total: total
    };

    const saved = await saveOrder(order);
    
    if (saved) {
        showNotification('Order placed successfully! 🎉 Thank you for your purchase.', 'success');
    } else {
        showNotification('Order saved locally! (API not running - run json-server for full functionality)', 'success');
    }
    
    cart = [];
    saveCart();
    renderCart();
}

// SAVE CONTACT MESSAGES (API + LOCALSTORAGE)

function saveMessageToLocalStorage(messageData) {
    let messages = JSON.parse(localStorage.getItem('contactMessages')) || [];
    
    const newMessage = {
        id: Date.now(),
        ...messageData,
        savedAt: new Date().toLocaleString('ar-EG'),
        source: 'localStorage'
    };
    
    messages.push(newMessage);
    localStorage.setItem('contactMessages', JSON.stringify(messages));
    
    console.log('✅ Message saved to localStorage:', newMessage);
    return newMessage;
}


async function saveMessageToAPI(messageData) {
    try {
        const response = await fetch('http://localhost:3000/messages', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                ...messageData,
                date: new Date().toISOString()
            })
        });
        
        if (response.ok) {
            const data = await response.json();
            console.log('✅ Message saved to API:', data);
            return { success: true, data: data };
        }
        return { success: false, error: 'API response not OK' };
    } catch (err) {
        console.log('⚠️ API not available (json-server not running):', err.message);
        return { success: false, error: err.message };
    }
}


async function saveContactMessage(messageData) {
    
    const apiResult = await saveMessageToAPI(messageData);
    
    if (apiResult.success) {
        showNotification(`📨 Thank you ${messageData.name}! Your message has been saved to the server.`, 'success');
        return true;
    }
    
    
    saveMessageToLocalStorage(messageData);
    showNotification(`📨 Thank you ${messageData.name}! Your message saved locally. (Server not running)`, 'success');
    return true;
}


function viewAllMessages() {
    const apiMessages = [];
    const localStorageMessages = JSON.parse(localStorage.getItem('contactMessages')) || [];
    
    console.log('📋 ===== ALL SAVED MESSAGES =====');
    console.log('💾 LocalStorage Messages:', localStorageMessages);
    console.log('📡 API Messages (if server running): check http://localhost:3000/messages');
    console.log('📋 ================================');
    
    return {
        localStorage: localStorageMessages,
        apiUrl: 'http://localhost:3000/messages'
    };
}
window.viewAllMessages = viewAllMessages;


function initContactForm() {
    const form = document.getElementById('contactForm');
    if (!form) return;

    form.addEventListener('submit', async (e) => {
        e.preventDefault();

        const name = document.getElementById('name');
        const email = document.getElementById('email');
        const message = document.getElementById('message');
        const phone = document.getElementById('phone');

        clearErrors();

        let hasError = false;

        // Name validation
        if (!name.value.trim()) {
            showError(name, '⚠️ Name is required');
            hasError = true;
        } else if (name.value.trim().length < 2) {
            showError(name, '⚠️ Name must be at least 2 characters');
            hasError = true;
        }

        // Email validation
        if (!email.value.trim()) {
            showError(email, '⚠️ Email is required');
            hasError = true;
        } else if (!email.value.includes('@') || !email.value.includes('.')) {
            showError(email, '⚠️ Enter a valid email address (example@domain.com)');
            hasError = true;
        }

        // Message validation
        if (!message.value.trim()) {
            showError(message, '⚠️ Message is required');
            hasError = true;
        } else if (message.value.trim().length < 5) {
            showError(message, '⚠️ Message must be at least 5 characters');
            hasError = true;
        }

        // Phone is optional but if provided, validate format
        if (phone.value.trim() && phone.value.trim().length < 10) {
            showError(phone, '⚠️ Phone number should be at least 10 digits');
            hasError = true;
        }

        if (!hasError) {
            
            const messageData = {
                name: name.value.trim(),
                email: email.value.trim(),
                phone: phone.value.trim() || 'Not provided',
                message: message.value.trim()
            };
            
            await saveContactMessage(messageData);
            
            form.reset();
        }
    });
}

function showError(input, msg) {
    input.style.borderColor = '#e74c3c';
    input.style.borderWidth = '2px';
    
    const error = document.createElement('div');
    error.className = 'error-msg';
    error.textContent = msg;
    error.style.color = '#e74c3c';
    error.style.fontSize = '13px';
    error.style.marginTop = '-15px';
    error.style.marginBottom = '15px';
    error.style.fontWeight = '500';
    
    input.parentNode.insertBefore(error, input.nextSibling);
    
    input.addEventListener('input', () => {
        input.style.borderColor = '';
        if (error && error.parentNode) error.remove();
    }, { once: true });
}

function clearErrors() {
    document.querySelectorAll('.error-msg').forEach(el => el.remove());
    document.querySelectorAll('#contactForm input, #contactForm textarea').forEach(el => {
        el.style.borderColor = '';
        el.style.borderWidth = '';
    });
}

// HOME PAGE BUTTONS

function initHomeButtons() {
    document.querySelectorAll('.add-to-cart.home-cart-btn, .add-to-cart-btn[data-product]').forEach(btn => {
        const productAttr = btn.getAttribute('data-product');
        if (productAttr) {
            btn.onclick = (e) => {
                e.stopPropagation();
                try {
                    const product = JSON.parse(productAttr);
                    addToCart(product);
                } catch (err) {
                    console.error('Error parsing product from button:', err);
                }
            };
        }
    });
}

// CART PAGE - Update checkout button state

function updateCheckoutButton() {
    if (checkoutBtn) {
        checkoutBtn.disabled = cart.length === 0;
    }
}

// INITIALIZATION

document.addEventListener('DOMContentLoaded', () => {

    // Get DOM elements
    cartItemsEl = document.getElementById('cartItems');
    emptyCartEl = document.getElementById('emptyCart');
    cartSummaryEl = document.getElementById('cartSummary');
    subtotalEl = document.getElementById('subtotal');
    taxEl = document.getElementById('tax');
    totalEl = document.getElementById('total');
    checkoutBtn = document.getElementById('checkoutBtn');

    // Initialize cart display
    renderCart();
    updateCartCount();
    updateCheckoutButton();

    // Load products from JSON
    loadProducts();

    // Initialize filters (if on products page)
    initFilter();

    // Initialize contact form validation (if on contact page)
    initContactForm();

    // Initialize home page buttons (if on home page)
    initHomeButtons();

    // Set checkout button handler
    if (checkoutBtn) {
        checkoutBtn.onclick = proceedToCheckout;
    }

    // Update checkout button state whenever cart changes
    const originalSaveCart = saveCart;
    window.saveCart = function() {
        originalSaveCart();
        if (checkoutBtn) checkoutBtn.disabled = cart.length === 0;
    };
    saveCart = window.saveCart;

    console.log('Website initialized successfully ');
});

// =============================
// ADMIN ACCESS + ADD PRODUCT
// =============================

const adminContent = document.getElementById('adminContent');
const adminForm = document.getElementById('addProductForm');

if (adminContent && adminForm) {

    const password = prompt("Admin Access Required 🔐");

    if (password === "admin123") {

        adminContent.style.display = "block";

        adminForm.addEventListener('submit', async (e) => {
            e.preventDefault();

            const newProduct = {
                id: String(Date.now()),
                name: document.getElementById('productName').value,
                description: document.getElementById('productDesc').value,
                price: Number(document.getElementById('productPrice').value),
                category: document.getElementById('productCategory').value,
                image: document.getElementById('productImage').value
            };

            const messageDiv = document.getElementById('responseMessage');

            try {
                const response = await fetch('http://localhost:3000/products', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify(newProduct)
                });

                if (response.ok) {
                    messageDiv.style.color = "#27ae60";
                    messageDiv.innerText = "Product added successfully 🎉";
                    adminForm.reset();
                } else {
                    messageDiv.style.color = "#e74c3c";
                    messageDiv.innerText = "Failed to add product ❌";
                }

                setTimeout(() => messageDiv.innerText = "", 4000);

            } catch (err) {
                console.error(err);
                messageDiv.style.color = "#e74c3c";
                messageDiv.innerText = "Server error ❌ (check json-server)";
            }

        });

    } else {
        alert("Access Denied ❌");
        window.location.href = "index.html";
    }
}