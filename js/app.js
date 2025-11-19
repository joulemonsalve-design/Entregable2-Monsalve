const STORAGE_PRODUCTS_KEY = 'entregable2_monsalve_products';
const STORAGE_CART_KEY = 'entregable2_monsalve_cart';

document.addEventListener('DOMContentLoaded', async () => {
  const productsList = document.getElementById('products-list');
  const cartCountEl = document.getElementById('cart-count');
  const btnViewCart = document.getElementById('btn-view-cart');
  const cartSection = document.getElementById('cart-section');
  const cartList = document.getElementById('cart-list');
  const cartTotalEl = document.getElementById('cart-total');
  const btnCloseCart = document.getElementById('btn-close-cart');
  const btnClearStorage = document.getElementById('btn-clear-storage');
  const btnDownloadCart = document.getElementById('btn-download-cart');

  let products = loadProductsFromStorage();
  if (!products || products.length === 0) {
    try {
      const resp = await fetch('data/products.json');
      products = await resp.json();
      saveProductsToStorage(products);
    } catch (err) {
      products = [];
      saveProductsToStorage(products);
    }
  }

  let cart = loadCartFromStorage();

  renderProducts(productsList, products);
  updateCartCount();
  renderCart();

  productsList.addEventListener('click', (e) => {
    const target = e.target;
    if (target.matches('button.add-to-cart')) {
      const id = Number(target.dataset.productId);
      addToCart(id);
    }
  });

  btnViewCart.addEventListener('click', () => toggleCart(true));
  btnCloseCart.addEventListener('click', () => toggleCart(false));

  btnClearStorage.addEventListener('click', () => {
    localStorage.removeItem(STORAGE_CART_KEY);
    localStorage.removeItem(STORAGE_PRODUCTS_KEY);
    cart = [];
    products = [];
    renderProducts(productsList, products);
    renderCart();
    updateCartCount();
  });

  btnDownloadCart.addEventListener('click', () => downloadJSON(cart, 'mi_carrito_entregable2.json'));

  // ---------- Functions ----------

  function saveProductsToStorage(productsArray){
    localStorage.setItem(STORAGE_PRODUCTS_KEY, JSON.stringify(productsArray));
  }

  function loadProductsFromStorage(){
    const raw = localStorage.getItem(STORAGE_PRODUCTS_KEY);
    return raw ? JSON.parse(raw) : null;
  }

  function saveCartToStorage(){
    localStorage.setItem(STORAGE_CART_KEY, JSON.stringify(cart));
  }

  function loadCartFromStorage(){
    const raw = localStorage.getItem(STORAGE_CART_KEY);
    return raw ? JSON.parse(raw) : [];
  }

  // 🔥 🔥 🔥 ACTUALIZADO: muestra imágenes reales desde products.json
  function renderProducts(container, productsArray){
    container.innerHTML = '';
    if (!productsArray || productsArray.length === 0){
      const empty = document.createElement('div');
      empty.className = 'card';
      empty.textContent = 'No hay productos disponibles.';
      container.appendChild(empty);
      return;
    }

    productsArray.forEach(p => {
      const card = document.createElement('article');
      card.className = 'card product-card';
      card.innerHTML = `
        <div class="product-img">
          <img src="${p.img}" alt="${escapeHtml(p.name)}">
        </div>
        <h3>${escapeHtml(p.name)}</h3>
        <p class="small">${escapeHtml(p.desc)}</p>
        <div>
          <span class="price">S/. ${Number(p.price).toFixed(2)}</span>
          <button class="btn add-to-cart" data-product-id="${p.id}" ${p.stock<=0? 'disabled':''} style="float:right">Agregar</button>
        </div>
        <div class="small">Stock: ${p.stock}</div>
      `;
      container.appendChild(card);
    });
  }

  function addToCart(productId, quantity = 1){
    const prod = products.find(p => p.id === productId);
    if (!prod) return;
    const cartItem = cart.find(c => c.id === productId);
    if (cartItem){
      const newQty = Math.min(prod.stock, cartItem.qty + quantity);
      cartItem.qty = newQty;
    } else {
      cart.push({ id: prod.id, name: prod.name, price: prod.price, qty: Math.min(quantity, prod.stock) });
    }
    saveCartToStorage();
    updateCartCount();
    renderCart();
  }

  function removeFromCart(productId){
    cart = cart.filter(c => c.id !== productId);
    saveCartToStorage();
    updateCartCount();
    renderCart();
  }

  function changeQuantity(productId, newQty){
    const prod = products.find(p => p.id === productId);
    if (!prod) return;
    const item = cart.find(c => c.id === productId);
    if (!item) return;
    item.qty = Math.max(0, Math.min(newQty, prod.stock));
    if (item.qty === 0) removeFromCart(productId);
    saveCartToStorage();
    updateCartCount();
    renderCart();
  }

  function renderCart(){
    cartList.innerHTML = '';
    if (cart.length === 0){
      cartList.innerHTML = '<div class="small">El carrito está vacío. Agrega productos desde la lista.</div>';
      cartTotalEl.textContent = 'Total: S/. 0.00';
      return;
    }

    cart.forEach(item => {
      const row = document.createElement('div');
      row.className = 'cart-item';
      row.innerHTML = `
        <div>
          <div><strong>${escapeHtml(item.name)}</strong></div>
          <div class="small">S/. ${Number(item.price).toFixed(2)} c/u</div>
        </div>
        <div class="qty-control">
          <button class="btn alt btn-decr" data-id="${item.id}">-</button>
          <input type="number" min="0" value="${item.qty}" class="qty-input" data-id="${item.id}" style="width:60px;padding:6px;border-radius:6px;border:1px solid #ddd"/>
          <button class="btn alt btn-incr" data-id="${item.id}">+</button>
          <button class="btn alt btn-remove" data-id="${item.id}" title="Eliminar">✕</button>
        </div>
      `;
      cartList.appendChild(row);
    });

    cartList.querySelectorAll('.btn-decr').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = Number(btn.dataset.id);
        const it = cart.find(c=>c.id===id);
        if (it) changeQuantity(id, it.qty - 1);
      });
    });

    cartList.querySelectorAll('.btn-incr').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = Number(btn.dataset.id);
        const it = cart.find(c=>c.id===id);
        if (it) changeQuantity(id, it.qty + 1);
      });
    });

    cartList.querySelectorAll('.btn-remove').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = Number(btn.dataset.id);
        removeFromCart(id);
      });
    });

    cartList.querySelectorAll('.qty-input').forEach(input => {
      input.addEventListener('change', () => {
        const id = Number(input.dataset.id);
        const v = Number(input.value) || 0;
        changeQuantity(id, v);
      });
    });

    const total = cart.reduce((s,i) => s + (i.price * i.qty), 0);
    cartTotalEl.textContent = `Total: S/. ${total.toFixed(2)}`;
  }

  function updateCartCount(){
    const totalItems = cart.reduce((s,i) => s + i.qty, 0);
    cartCountEl.textContent = totalItems;
  }

  function toggleCart(show){
    if (show) cartSection.classList.remove('hidden');
    else cartSection.classList.add('hidden');
  }

  function downloadJSON(obj, filename){
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(obj, null, 2));
    const a = document.createElement('a');
    a.setAttribute('href', dataStr);
    a.setAttribute('download', filename);
    document.body.appendChild(a);
    a.click();
    a.remove();
  }

  function escapeHtml(str){
    return String(str).replace(/[&<>"']/g, (m) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
  }
});