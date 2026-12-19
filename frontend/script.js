const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
const $ = (q, s = document) => s.querySelector(q);
const $$ = (q, s = document) => [...s.querySelectorAll(q)];

const navToggle = $(".menu-toggle");
const nav = $(".primary-navigation");
const closeNav = () => {
  navToggle?.setAttribute("aria-expanded", "false");
  nav?.classList.remove("is-open");
};
navToggle?.addEventListener("click", () => {
  const open = navToggle.getAttribute("aria-expanded") !== "true";
  navToggle.setAttribute("aria-expanded", open);
  nav?.classList.toggle("is-open", open);
});
document.addEventListener("keydown", e => e.key === "Escape" && closeNav());
document.addEventListener("click", e => {
  const link = e.target.closest("a");
  if (!link) return;
  if (nav?.contains(link)) closeNav();
  const target = link.hash && !link.hasAttribute("data-open-cart") ? $(link.hash) : null;
  if (target) {
    e.preventDefault();
    target.scrollIntoView({ behavior: reduceMotion.matches ? "auto" : "smooth" });
  }
});

const video = $(".welcome-video");
if (video && reduceMotion.matches) {
  video.pause();
  video.removeAttribute("autoplay");
}

const reservation = $(".reservation-form");
if (reservation) {
  const date = $('input[type="date"]', reservation);
  if (date) {
    const today = new Date();
    date.min = new Date(today - today.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  }
  reservation.addEventListener("submit", e => {
    e.preventDefault();
    $(".reservation-status", reservation).textContent = "Thank you. Your reservation request has been received.";
    reservation.reset();
  });
}

const search = $("#menu-search-input");
search?.addEventListener("input", () => {
  const query = search.value.trim().toLowerCase();
  $$(".category-menu-section").forEach(section => {
    let matches = 0;
    $$(".dish-item", section).forEach(dish => {
      const show = !query || dish.textContent.toLowerCase().includes(query);
      dish.hidden = !show;
      matches += show;
    });
    section.hidden = !!query && !matches;
  });
});

const dishGrid = $(".dish-grid");
if (dishGrid && !document.body.classList.contains("menu-page")) {
  $$(".dish-item", dishGrid).slice(8).forEach(dish => dish.hidden = true);
}

const storyScroll = $(".menu-story-scroll");
const storyTrack = $(".menu-story-track");
const storyPanels = $$(".menu-feature-panel");
if (storyScroll && storyTrack) {
  let frame;
  const update = () => {
    frame = 0;
    const bounds = storyScroll.getBoundingClientRect();
    const progress = Math.max(0, Math.min(1, -bounds.top / Math.max(1, storyScroll.offsetHeight - innerHeight)));
    storyTrack.style.transform = `translate3d(${-progress * Math.max(0, storyTrack.scrollWidth - innerWidth)}px, 0, 0)`;
    storyPanels.forEach(panel => {
      const bounds = panel.getBoundingClientRect();
      const distance = Math.min(1, Math.abs(bounds.left + bounds.width / 2 - innerWidth / 2) / (innerWidth / 2));
      panel.style.setProperty("--panel-scale", (1.04 - distance * 0.1).toFixed(3));
    });
  };
  const requestUpdate = () => frame || (frame = requestAnimationFrame(update));
  addEventListener("scroll", requestUpdate, { passive: true });
  addEventListener("resize", requestUpdate);
  update();
}

const dialog = $("#order-cart");
dialog?.close && $$("[data-open-cart]").forEach(button => button.addEventListener("click", e => {
  e.preventDefault();
  if (!dialog.open) {
    dialog.showModal();
    document.documentElement.classList.add("cart-dialog-open");
  }
}));
$(".cart-close", dialog || document)?.addEventListener("click", () => dialog.close());
dialog?.addEventListener("close", () => document.documentElement.classList.remove("cart-dialog-open"));
dialog?.addEventListener("click", e => e.target === dialog && dialog.close());
document.addEventListener("keydown", e => {
  if (e.key === "Escape" && dialog?.open) dialog.close();
});

const cartItems = $(".cart-items");
if (dialog && cartItems) {
  const cartStorageKey = "heritage-kitchen-cart";
  let savedCart = [];
  try {
    savedCart = JSON.parse(localStorage.getItem(cartStorageKey) || "[]");
  } catch {
    savedCart = [];
  }
  const cart = new Map(savedCart.filter(item => item?.id && item?.name).map(item => [item.id, item]));
  const saveCart = () => {
    try {
      localStorage.setItem(cartStorageKey, JSON.stringify([...cart].map(([id, item]) => ({ id, ...item }))));
    } catch {
      // Storage can be unavailable for local or privacy-restricted browsing.
    }
  };
  $$("[data-add-to-cart]").forEach(button => {
    const card = button.closest(".dish-item");
    const name = $("h3", card)?.textContent.trim();
    if (!card || !name) return;
    const controls = document.createElement("div");
    controls.className = "dish-quantity";
    controls.setAttribute("role", "group");
    controls.setAttribute("aria-label", `${name} quantity`);
    const minus = document.createElement("button");
    minus.className = "dish-quantity-button";
    minus.dataset.quantityChange = "-1";
    minus.type = "button";
    minus.disabled = true;
    minus.textContent = "−";
    minus.setAttribute("aria-label", `Remove one ${name}`);
    const qty = document.createElement("span");
    qty.className = "dish-quantity-count";
    qty.dataset.dishQuantity = "";
    qty.textContent = "0";
    button.classList.replace("dish-choose", "dish-quantity-button");
    button.dataset.quantityChange = "1";
    button.setAttribute("aria-label", `Add one ${name} to your order`);
    button.textContent = "+";
    button.replaceWith(controls);
    controls.append(minus, qty, button);
  });

  const renderCart = (message = "") => {
    let count = 0;
    let total = 0;
    cartItems.replaceChildren();
    $$(".dish-item").forEach(card => {
      const quantity = cart.get(card.dataset.dishId)?.quantity || 0;
      $("[data-dish-quantity]", card).textContent = quantity;
      $('[data-quantity-change="-1"]', card).disabled = !quantity;
    });
    cart.forEach((item, id) => {
      count += item.quantity;
      total += item.price * item.quantity;
      const row = document.createElement("li");
      row.dataset.cartItemId = id;
      row.innerHTML = `<div><p class="cart-item-name">${item.name}</p><span class="cart-item-quantity">Quantity: ${item.quantity}</span></div><button class="cart-remove" type="button" data-remove-from-cart aria-label="Remove ${item.name} from your order">Remove</button>`;
      cartItems.append(row);
    });
    $$("[data-cart-count], #cart-footer-count").forEach(el => {
      if (el.matches("[data-cart-count]")) {
        el.textContent = count ? ` (${count})` : "";
        el.hidden = !count;
      } else el.textContent = count;
    });
    $(".cart-empty").hidden = !!cart.size;
    cartItems.hidden = !cart.size;
    $("#cart-total").textContent = `₦${total.toLocaleString("en-NG")}`;
    const checkout = $(".checkout-button");
    if (checkout) checkout.disabled = !count;
    $(".cart-status").textContent = message;
    saveCart();
  };
  document.addEventListener("click", e => {
    const change = e.target.closest("[data-quantity-change]");
    if (change) {
      const card = change.closest(".dish-item");
      const id = card.dataset.dishId;
      const name = $("h3", card).textContent.trim();
      const price = Number($(".dish-order-row > span", card).textContent.replace(/[^\d]/g, ""));
      const amount = Number(change.dataset.quantityChange);
      const item = cart.get(id);
      if (amount === 1) cart.set(id, { name, price, quantity: (item?.quantity || 0) + 1 });
      else if (item?.quantity > 1) item.quantity--;
      else cart.delete(id);
      const quantity = cart.get(id)?.quantity || 0;
      renderCart(amount === 1 ? `${name} added to your order. Quantity: ${quantity}.` : quantity ? `${name} quantity reduced to ${quantity}.` : `${name} removed from your order.`);
      return;
    }
    const remove = e.target.closest("[data-remove-from-cart]");
    const id = remove?.closest("[data-cart-item-id]")?.dataset.cartItemId;
    if (remove && cart.has(id)) {
      const name = cart.get(id).name;
      cart.delete(id);
      renderCart(`${name} removed from your order.`);
    }
  });
  $(".checkout-button")?.addEventListener("click", () => {
    const total = $("#cart-total")?.textContent || "₦0";
    renderCart(`Your order is ready to proceed. Total: ${total}.`);
  });
  renderCart();
}

const showcase = $(".meal-showcase");
if (showcase && dishGrid) {
  const slides = $(".meal-showcase-slides", showcase);
  const title = $(".meal-showcase-title", showcase);
  const price = $(".meal-showcase-price", showcase);
  const counter = $(".meal-showcase-count", showcase);
  const meals = $$(".dish-item", dishGrid).map((card, index) => {
    const name = $("h3", card).textContent.trim();
    const mealPrice = $(".dish-order-row > span", card).textContent.trim();
    const slide = document.createElement("figure");
    slide.className = `meal-showcase-slide${index ? "" : " is-active"}`;
    slide.setAttribute("aria-hidden", index ? "true" : "false");
    slide.append($("img", card).cloneNode());
    slides.append(slide);
    return { slide, name, price: mealPrice };
  });
  let active = 0;
  let timer;
  let visible = false;
  const schedule = () => {
    clearTimeout(timer);
    if (!reduceMotion.matches && visible && !document.hidden) timer = setTimeout(() => show(active + 1, 1), 6000);
  };
  function show(index, direction) {
    const next = (index + meals.length) % meals.length;
    if (next === active) return;
    const outgoing = meals[active].slide;
    const incoming = meals[next];
    outgoing.classList.remove("is-active");
    outgoing.classList.add(direction > 0 ? "is-leaving-next" : "is-leaving-previous");
    outgoing.setAttribute("aria-hidden", "true");
    incoming.slide.classList.add("is-active", direction > 0 ? "is-entering-next" : "is-entering-previous");
    incoming.slide.setAttribute("aria-hidden", "false");
    active = next;
    title.textContent = incoming.name;
    price.textContent = incoming.price;
    counter.textContent = `${String(active + 1).padStart(2, "0")} / ${String(meals.length).padStart(2, "0")}`;
    setTimeout(() => {
      outgoing.className = outgoing.className.replace(/\s(is-entering|is-leaving)-(next|previous)/g, "");
      incoming.slide.className = incoming.slide.className.replace(/\s(is-entering|is-leaving)-(next|previous)/g, "");
    }, 950);
    schedule();
  }
  $('[data-meal-previous]', showcase).addEventListener("click", () => show(active - 1, -1));
  $('[data-meal-next]', showcase).addEventListener("click", () => show(active + 1, 1));
  document.addEventListener("visibilitychange", schedule);
  reduceMotion.addEventListener("change", schedule);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    schedule();
  }, { threshold: 0.35 }).observe(showcase);
}

const year = $("#footer-year");
if (year) year.textContent = new Date().getFullYear();

const revealRoots = $$("main, .site-footer");
revealRoots.forEach(root => {
  const candidates = $$(":is(h1,h2,h3,h4,p,a,button,blockquote,address,dt,dd,small,li,img,figure,video,.footer-wordmark)", root)
    .filter(element => !element.closest(".visually-hidden") && !element.closest(".primary-navigation"));
  candidates.forEach((element, index) => {
    element.dataset.scrollReveal = "";
    element.style.setProperty("--reveal-index", String(index % 9));
  });
});

if (!reduceMotion.matches && "IntersectionObserver" in window) {
  const revealObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add("is-revealed");
      revealObserver.unobserve(entry.target);
    });
  }, { threshold: 0.16, rootMargin: "0px 0px -8% 0px" });
  $$("[data-scroll-reveal]").forEach(element => revealObserver.observe(element));
} else {
  $$("[data-scroll-reveal]").forEach(element => element.classList.add("is-revealed"));
}

