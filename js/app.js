/*
  ============================================================
  SISTEMA WEB PARA GESTIÓN DE VENTAS, INVENTARIO Y PEDIDOS
  ============================================================
  Archivo: js/app.js
  Descripción: Lógica completa de la aplicación
  Funcionalidades incluidas:
    1.  Navbar: scroll, menú hamburguesa, link activo
    2.  Carrusel de imágenes automático
    3.  Filtro de productos por categoría
    4.  Control de cantidad en tarjetas de productos
    5.  Carrito de compras (agregar, quitar, vaciar)
    6.  Panel lateral del carrito (abrir/cerrar)
    7.  Toast / notificación de confirmación
    8.  Personalización: vista previa + nota de pedido imprimible
    9.  Generación de factura con datos del comprador
    10. Impresión selectiva (nota o factura)
    11. Formulario de contacto con validación
    12. Galería con lightbox
    13. Animaciones de entrada (AOS manual)
    14. Filtro de productos en catálogo
  ============================================================
*/

"use strict";

/* ══════════════════════════════════════════════════════════
   UTILIDADES GLOBALES
   ══════════════════════════════════════════════════════════ */

function formatCurrency(amount) {
  return "₲ " + Number(amount).toLocaleString("es-PY");
}

function generateOrderNum() {
  return String(Math.floor(100000 + Math.random() * 900000));
}

function getTodayFormatted() {
  const d = new Date();
  return `${String(d.getDate()).padStart(2,'0')}/${String(d.getMonth()+1).padStart(2,'0')}/${d.getFullYear()}`;
}

function getTimeFormatted() {
  const d = new Date();
  return `${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`;
}


/* ══════════════════════════════════════════════════════════
   1. NAVBAR: SCROLL + MENÚ HAMBURGUESA + LINK ACTIVO
   ══════════════════════════════════════════════════════════ */

const navbar    = document.getElementById("navbar");
const navToggle = document.getElementById("navToggle");
const navLinks  = document.getElementById("navLinks");

window.addEventListener("scroll", () => {
  if (window.scrollY > 60) {
    navbar.classList.add("scrolled");
  } else {
    navbar.classList.remove("scrolled");
  }
  updateActiveNavLink();
});

navToggle.addEventListener("click", () => {
  navLinks.classList.toggle("open");
  const icon = navToggle.querySelector("i");
  icon.className = navLinks.classList.contains("open")
    ? "fa-solid fa-xmark"
    : "fa-solid fa-bars";
});

navLinks.querySelectorAll("a").forEach(link => {
  link.addEventListener("click", () => {
    navLinks.classList.remove("open");
    navToggle.querySelector("i").className = "fa-solid fa-bars";
  });
});

function updateActiveNavLink() {
  const sections = document.querySelectorAll("section[id]");
  let current = "";
  sections.forEach(sec => {
    const rect = sec.getBoundingClientRect();
    if (rect.top <= 120) current = sec.id;
  });
  navLinks.querySelectorAll("a").forEach(link => {
    link.classList.toggle("active", link.dataset.section === current);
  });
}


/* ══════════════════════════════════════════════════════════
   2. CARRUSEL DE IMÁGENES
   ══════════════════════════════════════════════════════════ */

const slides     = document.querySelectorAll(".slide");
const dotsWrap   = document.getElementById("carouselDots");
const prevBtn    = document.getElementById("prevSlide");
const nextBtn    = document.getElementById("nextSlide");

let currentSlide = 0;
let carouselTimer;

function buildDots() {
  dotsWrap.innerHTML = "";
  slides.forEach((_, i) => {
    const dot = document.createElement("span");
    dot.className = "dot" + (i === 0 ? " active" : "");
    dot.addEventListener("click", () => goToSlide(i));
    dotsWrap.appendChild(dot);
  });
}

function goToSlide(index) {
  slides[currentSlide].classList.remove("active");
  dotsWrap.children[currentSlide].classList.remove("active");
  currentSlide = index;
  if (currentSlide >= slides.length) currentSlide = 0;
  if (currentSlide < 0) currentSlide = slides.length - 1;
  slides[currentSlide].classList.add("active");
  dotsWrap.children[currentSlide].classList.add("active");
}

function autoAdvance() {
  goToSlide(currentSlide + 1);
}

function resetTimer() {
  clearInterval(carouselTimer);
  carouselTimer = setInterval(autoAdvance, 4000);
}

nextBtn.addEventListener("click", () => { goToSlide(currentSlide + 1); resetTimer(); });
prevBtn.addEventListener("click", () => { goToSlide(currentSlide - 1); resetTimer(); });

buildDots();
carouselTimer = setInterval(autoAdvance, 4000);


/* ══════════════════════════════════════════════════════════
   3. FILTRO DE PRODUCTOS POR CATEGORÍA
   ══════════════════════════════════════════════════════════ */

const filterBtns  = document.querySelectorAll(".filter-btn");
const productCards = document.querySelectorAll(".product-card");

filterBtns.forEach(btn => {
  btn.addEventListener("click", () => {
    filterBtns.forEach(b => b.classList.remove("active"));
    btn.classList.add("active");
    const filter = btn.dataset.filter;
    productCards.forEach(card => {
      if (filter === "all" || card.dataset.category === filter) {
        card.classList.remove("hidden");
      } else {
        card.classList.add("hidden");
      }
    });
  });
});


/* ══════════════════════════════════════════════════════════
   4. CONTROL DE CANTIDAD EN TARJETAS DE PRODUCTOS
   ══════════════════════════════════════════════════════════ */

document.querySelectorAll(".product-card").forEach(card => {
  const minusBtn = card.querySelector(".qty-btn.minus");
  const plusBtn  = card.querySelector(".qty-btn.plus");
  const qtyInput = card.querySelector(".qty-input");

  minusBtn.addEventListener("click", () => {
    let val = parseInt(qtyInput.value) || 1;
    if (val > 1) qtyInput.value = val - 1;
  });

  plusBtn.addEventListener("click", () => {
    let val = parseInt(qtyInput.value) || 1;
    if (val < 99) qtyInput.value = val + 1;
  });

  qtyInput.addEventListener("change", () => {
    let val = parseInt(qtyInput.value);
    if (isNaN(val) || val < 1) qtyInput.value = 1;
    if (val > 99) qtyInput.value = 99;
  });
});


/* ══════════════════════════════════════════════════════════
   5. CARRITO DE COMPRAS
   ══════════════════════════════════════════════════════════ */

let cart = [];

function addToCart(id, name, price, quantity, icon) {
  const existing = cart.find(item => item.id === id);
  if (existing) {
    existing.quantity += quantity;
  } else {
    cart.push({ id, name, price, quantity, icon });
  }
  renderCart();
  updateCartBadge();
  showToast(`"${name}" agregado al carrito`);
}

function removeFromCart(id) {
  cart = cart.filter(item => item.id !== id);
  renderCart();
  updateCartBadge();
}

function clearCart() {
  cart = [];
  renderCart();
  updateCartBadge();
}

function getCartTotal() {
  return cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
}

function renderCart() {
  const cartItemsEl  = document.getElementById("cartItems");
  const cartSubtotal = document.getElementById("cartSubtotal");
  const cartTotal    = document.getElementById("cartTotal");

  if (cart.length === 0) {
    cartItemsEl.innerHTML = `
      <div class="cart-empty-msg">
        <i class="fa-solid fa-cart-shopping"></i>
        <p>Tu carrito está vacío</p>
        <p>Explorá el catálogo y agregá productos</p>
      </div>`;
  } else {
    cartItemsEl.innerHTML = cart.map(item => `
      <li class="cart-item">
        <div class="cart-item-icon"><i class="${item.icon}"></i></div>
        <div class="cart-item-info">
          <strong>${item.name}</strong>
          <small>Cant: ${item.quantity} × ${formatCurrency(item.price)}</small>
        </div>
        <span class="cart-item-price">${formatCurrency(item.price * item.quantity)}</span>
        <button class="cart-item-remove" onclick="removeFromCart('${item.id}')" aria-label="Eliminar">
          <i class="fa-solid fa-trash-can"></i>
        </button>
      </li>`
    ).join("");
  }

  const total = getCartTotal();
  cartSubtotal.textContent = formatCurrency(total);
  cartTotal.textContent    = formatCurrency(total);
}

function updateCartBadge() {
  const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);
  document.getElementById("cartCount").textContent = totalItems;
}

document.querySelectorAll(".product-card").forEach(card => {
  const addBtn = card.querySelector(".btn-add-cart");
  addBtn.addEventListener("click", () => {
    const id    = card.dataset.id;
    const name  = card.dataset.name;
    const price = parseInt(card.dataset.price);
    const qty   = parseInt(card.querySelector(".qty-input").value) || 1;
    const iconEl = card.querySelector(".product-icon i");
    const icon  = iconEl ? iconEl.className : "fa-solid fa-box";
    addToCart(id, name, price, qty, icon);
  });
});

document.querySelectorAll(".btn-customize").forEach(btn => {
  btn.addEventListener("click", () => {
    const card = btn.closest(".product-card");
    const productName = card.dataset.name;
    const selectEl = document.getElementById("customProduct");
    for (let option of selectEl.options) {
      if (option.value === productName) {
        selectEl.value = productName;
        break;
      }
    }
    document.getElementById("personalizacion").scrollIntoView({ behavior: "smooth" });
  });
});

document.getElementById("clearCart").addEventListener("click", () => {
  if (cart.length === 0) return;
  if (confirm("¿Seguro que querés vaciar el carrito?")) {
    clearCart();
    showToast("Carrito vaciado");
  }
});


/* ══════════════════════════════════════════════════════════
   6. PANEL LATERAL DEL CARRITO (abrir / cerrar)
   ══════════════════════════════════════════════════════════ */

const cartPanel  = document.getElementById("cartPanel");
const overlay    = document.getElementById("overlay");
const cartToggle = document.getElementById("cartToggle");
const closeCart  = document.getElementById("closeCart");

function openCartPanel() {
  cartPanel.classList.add("open");
  overlay.classList.add("active");
  document.body.style.overflow = "hidden";
}

function closeCartPanel() {
  cartPanel.classList.remove("open");
  overlay.classList.remove("active");
  document.body.style.overflow = "";
}

cartToggle.addEventListener("click", openCartPanel);
closeCart.addEventListener("click", closeCartPanel);
overlay.addEventListener("click", closeCartPanel);


/* ══════════════════════════════════════════════════════════
   7. TOAST / NOTIFICACIÓN
   ══════════════════════════════════════════════════════════ */

let toastTimer;

function showToast(msg) {
  const toast    = document.getElementById("toast");
  const toastMsg = document.getElementById("toastMsg");
  toastMsg.textContent = msg;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 3000);
}


/* ══════════════════════════════════════════════════════════
   8. MÓDULO DE PERSONALIZACIÓN
   ══════════════════════════════════════════════════════════ */

let orderCounter = 1;

document.getElementById("previewOrderBtn").addEventListener("click", () => {
  const clientName  = document.getElementById("clientName").value.trim();
  const clientPhone = document.getElementById("clientPhone").value.trim();
  const product     = document.getElementById("customProduct").value;
  const customText  = document.getElementById("customText").value.trim();
  const qty         = document.getElementById("customQty").value;
  const desc        = document.getElementById("customDesc").value.trim();
  const delivDate   = document.getElementById("deliveryDate").value;

  if (!clientName || !product) {
    alert("Por favor completá al menos el nombre del cliente y el producto.");
    return;
  }

  document.getElementById("noteOrderNum").textContent
    = "Nº " + String(orderCounter++).padStart(6, "0");

  document.getElementById("noteClient").textContent  = clientName || "—";
  document.getElementById("notePhone").textContent   = clientPhone || "—";
  document.getElementById("noteProduct").textContent = product || "—";
  document.getElementById("noteText").textContent    = customText || "—";
  document.getElementById("noteQty").textContent     = qty || "1";
  document.getElementById("noteDate").textContent    = delivDate
    ? formatDate(delivDate) : "A confirmar";
  document.getElementById("noteDesc").textContent    = desc || "Sin descripción";
  document.getElementById("noteEmission").textContent = getTodayFormatted();

  document.getElementById("printOrderBtn").style.display = "flex";
  document.getElementById("orderNoteWrap").scrollIntoView({ behavior: "smooth", block: "start" });

  // ── Guardar personalización en la base de datos ──
  dbGuardarPersonalizacion({
    cliente:      clientName,
    telefono:     clientPhone,
    producto:     product,
    texto:        customText,
    cantidad:     qty,
    descripcion:  desc,
    fechaEntrega: delivDate || "A confirmar",
    fechaEmision: getTodayFormatted()
  });

  showToast("Vista previa generada");
});

function formatDate(dateStr) {
  const [y, m, d] = dateStr.split("-");
  return `${d}/${m}/${y}`;
}

document.getElementById("clearFormBtn").addEventListener("click", () => {
  document.getElementById("clientName").value    = "";
  document.getElementById("clientPhone").value   = "";
  document.getElementById("customProduct").value = "";
  document.getElementById("customText").value    = "";
  document.getElementById("customQty").value     = "1";
  document.getElementById("customDesc").value    = "";
  document.getElementById("deliveryDate").value  = "";
  document.getElementById("printOrderBtn").style.display = "none";
});

document.getElementById("printOrderBtn").addEventListener("click", () => {
  const note = document.getElementById("orderNote");
  note.classList.add("print-target");
  window.print();
  setTimeout(() => note.classList.remove("print-target"), 1000);
});


/* ══════════════════════════════════════════════════════════
   9. GENERACIÓN DE FACTURA — CON TRANSACCIÓN
   ══════════════════════════════════════════════════════════ */

let invoiceCounter = 1;

document.getElementById("checkoutBtn").addEventListener("click", () => {
  if (cart.length === 0) {
    showToast("El carrito está vacío");
    return;
  }
  closeCartPanel();
  document.getElementById("facturas").scrollIntoView({ behavior: "smooth" });

  document.getElementById("invoiceEmpty").style.display    = "none";
  document.getElementById("invoiceDocument").style.display = "block";
  document.getElementById("invoiceActions").style.display  = "none";
  document.getElementById("invClientForm").style.display   = "block";

  fillInvoiceTable();
});

function fillInvoiceTable() {
  const tbody = document.getElementById("invTableBody");
  tbody.innerHTML = "";

  cart.forEach((item, index) => {
    const subtotal = item.price * item.quantity;
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>${index + 1}</td>
      <td>${item.name}</td>
      <td style="text-align:center">${item.quantity}</td>
      <td>${formatCurrency(item.price)}</td>
      <td>${formatCurrency(subtotal)}</td>
    `;
    tbody.appendChild(tr);
  });

  const subtotalVal = getCartTotal();
  const ivaVal      = Math.round(subtotalVal * 0.10);
  const totalVal    = subtotalVal + ivaVal;

  document.getElementById("invSubtotal").textContent = formatCurrency(subtotalVal);
  document.getElementById("invIva").textContent      = formatCurrency(ivaVal);
  document.getElementById("invTotal").textContent    = formatCurrency(totalVal);
  document.getElementById("invDate").textContent     = getTodayFormatted();
  document.getElementById("invTime").textContent     = getTimeFormatted();
}

/**
 * Confirmar y generar factura.
 * Usa TRANSACCIÓN para guardar el pedido, descontar stock
 * y generar la factura — todo junto o nada.
 */
document.getElementById("generateInvoiceBtn").addEventListener("click", () => {
  const buyerName  = document.getElementById("buyerName").value.trim()  || "Consumidor Final";
  const buyerPhone = document.getElementById("buyerPhone").value.trim() || "—";

  // ── Guardar cliente en la base de datos ──
  const idCliente = dbAgregarCliente(buyerName, buyerPhone, "");

  // ── TRANSACCIÓN: guardar pedido, descontar stock y generar factura ──
  const resultado = dbGuardarPedido(idCliente, getCartTotal(), cart);

  // Si hubo error (ej: stock insuficiente) → muestra mensaje y no continúa
  if (resultado.error) {
    showToast("⚠ " + resultado.mensaje);
    return;
  }

  // Todo salió bien → muestra la factura
  document.getElementById("invNumber").textContent      = String(invoiceCounter++).padStart(6, "0");
  document.getElementById("invClientName").textContent  = buyerName;
  document.getElementById("invClientPhone").textContent = buyerPhone;
  document.getElementById("invClientForm").style.display = "none";
  document.getElementById("invoiceActions").style.display = "flex";

  showToast("✓ Factura generada correctamente");
});

document.getElementById("printInvoiceBtn").addEventListener("click", () => {
  const doc = document.getElementById("invoiceDocument");
  doc.classList.add("print-target");
  window.print();
  setTimeout(() => doc.classList.remove("print-target"), 1000);
});

document.getElementById("newSaleBtn").addEventListener("click", () => {
  clearCart();
  document.getElementById("invoiceEmpty").style.display    = "block";
  document.getElementById("invoiceDocument").style.display = "none";
  document.getElementById("invoiceActions").style.display  = "none";
  document.getElementById("buyerName").value  = "";
  document.getElementById("buyerPhone").value = "";
  showToast("Listo para una nueva venta");
});


/* ══════════════════════════════════════════════════════════
   10. FORMULARIO DE CONTACTO CON VALIDACIÓN
   ══════════════════════════════════════════════════════════ */

function validateField(value, errorId, errorMsg, regex) {
  const errEl = document.getElementById(errorId);
  if (!value) {
    errEl.textContent = errorMsg;
    return false;
  }
  if (regex && !regex.test(value)) {
    errEl.textContent = "Formato inválido";
    return false;
  }
  errEl.textContent = "";
  return true;
}

document.getElementById("sendContactBtn").addEventListener("click", () => {
  const name    = document.getElementById("contactName").value.trim();
  const email   = document.getElementById("contactEmail").value.trim();
  const subject = document.getElementById("contactSubject").value;
  const message = document.getElementById("contactMessage").value.trim();

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  const v1 = validateField(name,    "errContactName",    "El nombre es requerido");
  const v2 = validateField(email,   "errContactEmail",   "El email es requerido", emailRegex);
  const v3 = validateField(subject, "errContactSubject", "Seleccioná un asunto");
  const v4 = validateField(message, "errContactMessage", "El mensaje es requerido");

  if (v1 && v2 && v3 && v4) {
    document.getElementById("contactSuccess").style.display = "block";
    document.getElementById("contactName").value    = "";
    document.getElementById("contactEmail").value   = "";
    document.getElementById("contactPhone").value   = "";
    document.getElementById("contactSubject").value = "";
    document.getElementById("contactMessage").value = "";
    showToast("¡Mensaje enviado con éxito!");
    setTimeout(() => {
      document.getElementById("contactSuccess").style.display = "none";
    }, 5000);
  }
});


/* ══════════════════════════════════════════════════════════
   11. GALERÍA CON LIGHTBOX
   ══════════════════════════════════════════════════════════ */

const lightbox      = document.getElementById("lightbox");
const lightboxImg   = document.getElementById("lightboxImg");
const lightboxClose = document.getElementById("lightboxClose");

function openLightbox(src, alt) {
  lightboxImg.src = src;
  lightboxImg.alt = alt;
  lightbox.classList.add("open");
  document.body.style.overflow = "hidden";
}

function closeLightbox() {
  lightbox.classList.remove("open");
  document.body.style.overflow = "";
}

document.querySelectorAll(".gallery-item").forEach(item => {
  item.addEventListener("click", () => {
    const src = item.dataset.src;
    const alt = item.querySelector("img").alt;
    openLightbox(src, alt);
  });
});

lightboxClose.addEventListener("click", closeLightbox);
lightbox.addEventListener("click", (e) => {
  if (e.target === lightbox) closeLightbox();
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") closeLightbox();
});


/* ══════════════════════════════════════════════════════════
   12. ANIMACIONES DE ENTRADA (AOS)
   ══════════════════════════════════════════════════════════ */

function initAOS() {
  const aosElements = document.querySelectorAll("[data-aos]");
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        const delay = entry.target.dataset.delay || 0;
        setTimeout(() => {
          entry.target.classList.add("aos-animate");
        }, parseInt(delay));
        observer.unobserve(entry.target);
      }
    });
  }, {
    threshold: 0.15,
    rootMargin: "0px 0px -40px 0px"
  });
  aosElements.forEach(el => observer.observe(el));
}

initAOS();


/* ══════════════════════════════════════════════════════════
   13. INICIALIZACIÓN GENERAL
   ══════════════════════════════════════════════════════════ */
window.addEventListener("load", async () => {
  // Inicializar base de datos SQLite
  await inicializarDB();

  // Verificar stock bajo y deshabilitar productos sin stock
  verificarStockBajo();

  renderCart();
  updateCartBadge();

  console.log(
    "%c PersonaShop %c Sistema cargado correctamente ",
    "background:#c4728a; color:white; padding:4px 8px; border-radius:4px 0 0 4px; font-weight:bold",
    "background:#f5e6d8; color:#5c3d35; padding:4px 8px; border-radius:0 4px 4px 0"
  );
});

/* ══════════════════════════════════════════════════════════
   14. VERIFICAR STOCK BAJO — ALERTAS VISUALES
   ══════════════════════════════════════════════════════════ */

/**
 * Revisa el stock de cada producto al cargar la página.
 * - Deshabilita el botón "Agregar" si el stock es 0.
 * - Muestra un toast si hay productos con stock bajo (≤ 5).
 */
function verificarStockBajo() {
  const { sinStock, stockBajo } = dbVerificarStockBajo();

  // Deshabilitar tarjetas sin stock
  sinStock.forEach(p => {
    const card = document.querySelector(`.product-card[data-id="${p.idProducto}"]`);
    if (!card) return;
    const btn = card.querySelector(".btn-add-cart");
    if (btn) {
      btn.disabled = true;
      btn.innerHTML = '<i class="fa-solid fa-ban"></i> Sin stock';
      btn.style.opacity  = "0.5";
      btn.style.cursor   = "not-allowed";
    }
    card.style.opacity = "0.7";
  });

  // Avisar si hay stock bajo
  if (stockBajo.length > 0) {
    const nombres = stockBajo.map(p => `${p.Nombre} (${p.stock})`).join(", ");
    showToast("⚠ Stock bajo: " + nombres);
  }
}


/* ══════════════════════════════════════════════════════════
   MÓDULO MOCKUP
   ══════════════════════════════════════════════════════════ */

let mockupCounter = 1;

document.getElementById("previewMockupBtn").addEventListener("click", () => {
  const client  = document.getElementById("mockupClient").value.trim();
  const product = document.getElementById("mockupProduct").value;
  const colors  = document.getElementById("mockupColors").value.trim();
  const text    = document.getElementById("mockupText").value.trim();
  const desc    = document.getElementById("mockupDesc").value.trim();
  const imgFile = document.getElementById("mockupImage").files[0];

  if (!client || !product || !desc) {
    alert("Por favor completá el nombre, el producto y la descripción.");
    return;
  }

  document.getElementById("mockupNoteNum").textContent
    = "Nº " + String(mockupCounter++).padStart(6, "0");

  document.getElementById("mnClient").textContent   = client;
  document.getElementById("mnProduct").textContent  = product;
  document.getElementById("mnColors").textContent   = colors || "—";
  document.getElementById("mnText").textContent     = text   || "—";
  document.getElementById("mnDesc").textContent     = desc;
  document.getElementById("mnEmission").textContent = getTodayFormatted();

  if (imgFile) {
    const reader = new FileReader();
    reader.onload = (e) => {
      document.getElementById("mnImage").src = e.target.result;
      document.getElementById("mnImageRow").style.display = "block";
    };
    reader.readAsDataURL(imgFile);
  } else {
    document.getElementById("mnImageRow").style.display = "none";
  }

  document.getElementById("printMockupBtn").style.display = "flex";
  document.getElementById("mockupNoteWrap")
    .scrollIntoView({ behavior: "smooth", block: "start" });

  showToast("Solicitud de mockup generada");
});

document.getElementById("clearMockupBtn").addEventListener("click", () => {
  document.getElementById("mockupClient").value  = "";
  document.getElementById("mockupProduct").value = "";
  document.getElementById("mockupColors").value  = "";
  document.getElementById("mockupText").value    = "";
  document.getElementById("mockupDesc").value    = "";
  document.getElementById("mockupImage").value   = "";
  document.getElementById("mockupImgPreview").style.display = "none";
  document.getElementById("printMockupBtn").style.display   = "none";
  document.getElementById("mnImageRow").style.display       = "none";
});

document.getElementById("mockupImage").addEventListener("change", (e) => {
  const file = e.target.files[0];
  if (file) {
    const reader = new FileReader();
    reader.onload = (ev) => {
      document.getElementById("mockupImgThumb").src = ev.target.result;
      document.getElementById("mockupImgPreview").style.display = "block";
    };
    reader.readAsDataURL(file);
  }
});

document.getElementById("printMockupBtn").addEventListener("click", () => {
  const note = document.getElementById("mockupNote");
  note.classList.add("print-target");
  window.print();
  setTimeout(() => note.classList.remove("print-target"), 1000);
});