const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const $ = (selector, scope = document) => scope.querySelector(selector);
const $$ = (selector, scope = document) => [...scope.querySelectorAll(selector)];

// Navigation
const menuToggle = $(".menu-toggle");
const navigation = $(".primary-navigation");

function closeNavigation() {
  menuToggle?.setAttribute("aria-expanded", "false");
  navigation?.classList.remove("is-open");
}

menuToggle?.addEventListener("click", () => {
  const open = menuToggle.getAttribute("aria-expanded") !== "true";
  menuToggle.setAttribute("aria-expanded", String(open));
  navigation?.classList.toggle("is-open", open);
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    closeNavigation();
  }
});

document.addEventListener("click", (event) => {
  const link = event.target.closest("a");
  if (!link) return;

  if (navigation?.contains(link)) closeNavigation();

  const href = link.getAttribute("href");
  if (!href?.startsWith("#") || link.hasAttribute("data-open-cart")) return;

  const target = $(href);
  if (target) {
    event.preventDefault();
    target.scrollIntoView({ behavior: reducedMotion.matches ? "auto" : "smooth" });
  }
});

// Reduced-motion video
const welcomeVideo = $(".welcome-video");
if (welcomeVideo && reducedMotion.matches) {
  welcomeVideo.pause();
  welcomeVideo.removeAttribute("autoplay");
}

// Reservation form
const reservationForm = $(".reservation-form");
if (reservationForm) {
  const dateInput = $('input[type="date"]', reservationForm);
  if (dateInput) {
    const today = new Date();
    dateInput.min = new Date(today.getTime() - today.getTimezoneOffset() * 60000)
      .toISOString()
      .split("T")[0];
  }

  reservationForm.addEventListener("submit", (event) => {
    event.preventDefault();
    $(".reservation-status", reservationForm).textContent =
      "Thank you. Your reservation request has been received.";
    reservationForm.reset();
  });
}

// Menu search
const menuSearch = $("#menu-search-input");
if (menuSearch) {
  menuSearch.addEventListener("input", () => {
    const query = menuSearch.value.trim().toLowerCase();
    $$(".category-menu-section").forEach((section) => {
      let matches = 0;
      $$(".dish-item", section).forEach((dish) => {
        const visible = !query || dish.textContent.toLowerCase().includes(query);
        dish.hidden = !visible;
        if (visible) matches += 1;
      });
      section.hidden = Boolean(query) && matches === 0;
    });
  });
}

// Keep the home menu compact
const dishGrid = $(".dish-grid");
if (dishGrid && !document.body.classList.contains("menu-page")) {
  $$(".dish-item", dishGrid).slice(8).forEach((dish) => {
    dish.hidden = true;
  });
}

// Menu story horizontal track
const storyScroll = $(".menu-story-scroll");
const storyTrack = $(".menu-story-track");
const storyPanels = $$(".menu-feature-panel");
if (storyScroll && storyTrack) {
  let frame = 0;
  const updateStory = () => {
    frame = 0;
    const bounds = storyScroll.getBoundingClientRect();
    const range = Math.max(1, storyScroll.offsetHeight - innerHeight);
    const progress = Math.max(0, Math.min(1, -bounds.top / range));
    const travel = Math.max(0, storyTrack.scrollWidth - innerWidth);
    storyTrack.style.transform = `translate3d(${-progress * travel}px, 0, 0)`;

    const center = innerWidth / 2;
    storyPanels.forEach((panel) => {
      const bounds = panel.getBoundingClientRect();
      const distance = Math.min(1, Math.abs(bounds.left + bounds.width / 2 - center) / center);
      panel.style.setProperty("--panel-scale", (1.04 - distance * 0.1).toFixed(3));
    });
  };
  const requestStoryUpdate = () => {
    if (!frame) frame = requestAnimationFrame(updateStory);
  };
  addEventListener("scroll", requestStoryUpdate, { passive: true });
  addEventListener("resize", requestStoryUpdate);
  updateStory();
}

// Order cart
const cartDialog = $("#order-cart");
const cartItems = $(".cart-items");
const cartEmpty = $(".cart-empty");
const cartStatus = $(".cart-status");
const cartCounts = $$("[data-cart-count], #cart-footer-count");

if (cartDialog instanceof HTMLDialogElement) {
  const openCart = (event) => {
    event?.preventDefault();
    if (!cartDialog.open) {
      cartDialog.showModal();
      document.documentElement.classList.add("cart-dialog-open");
    }
  };

  $$("[data-open-cart]").forEach((button) => button.addEventListener("click", openCart));
  $(".cart-close", cartDialog)?.addEventListener("click", () => cartDialog.close());
  cartDialog.addEventListener("close", () => document.documentElement.classList.remove("cart-dialog-open"));
  cartDialog.addEventListener("click", (event) => {
    if (event.target === cartDialog) cartDialog.close();
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && cartDialog.open) cartDialog.close();
  });
}

if (cartDialog && cartItems && cartEmpty && cartStatus) {
  const cart = new Map();

  $$("[data-add-to-cart]").forEach((button) => {
    const card = button.closest(".dish-item");
    const name = $("h3", card)?.textContent.trim();
    if (!card || !name) return;

    const controls = document.createElement("div");
    controls.className = "dish-quantity";
    controls.setAttribute("role", "group");
    controls.setAttribute("aria-label", `${name} quantity`);

    const remove = document.createElement("button");
    remove.className = "dish-quantity-button";
    remove.type = "button";
    remove.dataset.quantityChange = "-1";
    remove.setAttribute("aria-label", `Remove one ${name}`);
    remove.disabled = true;
    remove.textContent = "−";

    const quantity = document.createElement("span");
    quantity.className = "dish-quantity-count";
    quantity.dataset.dishQuantity = "";
    quantity.textContent = "0";

    button.classList.replace("dish-choose", "dish-quantity-button");
    button.dataset.quantityChange = "1";
    button.setAttribute("aria-label", `Add one ${name} to your order`);
    button.textContent = "+";
    button.replaceWith(controls);
    controls.append(remove, quantity, button);
  });

  const renderCart = (message = "") => {
    let count = 0;
    cartItems.replaceChildren();

    $$(".dish-item").forEach((card) => {
      const quantity = cart.get(card.dataset.dishId)?.quantity || 0;
      $("[data-dish-quantity]", card).textContent = quantity;
      $('[data-quantity-change="-1"]', card).disabled = quantity === 0;
    });

    cart.forEach((item, id) => {
      count += item.quantity;
      const row = document.createElement("li");
      row.dataset.cartItemId = id;
      row.innerHTML = `
        <div>
          <p class="cart-item-name">${item.name}</p>
          <span class="cart-item-quantity">Quantity: ${item.quantity}</span>
        </div>
        <button class="cart-remove" type="button" data-remove-from-cart aria-label="Remove ${item.name} from your order">Remove</button>`;
      cartItems.append(row);
    });

    cartCounts.forEach((element) => {
      if (element.matches("[data-cart-count]")) {
        element.textContent = count ? ` (${count})` : "";
        element.hidden = count === 0;
      } else {
        element.textContent = count;
      }
    });
    cartEmpty.hidden = cart.size > 0;
    cartStatus.textContent = message;
  };

  document.addEventListener("click", (event) => {
    const changeButton = event.target.closest("[data-quantity-change]");
    if (changeButton) {
      const card = changeButton.closest(".dish-item");
      const id = card?.dataset.dishId;
      const name = $("h3", card)?.textContent.trim();
      const change = Number(changeButton.dataset.quantityChange);
      if (!id || !name || ![1, -1].includes(change)) return;

      const item = cart.get(id);
      if (change === 1) cart.set(id, { name, quantity: (item?.quantity || 0) + 1 });
      else if (item?.quantity > 1) item.quantity -= 1;
      else cart.delete(id);

      const quantity = cart.get(id)?.quantity || 0;
      const message = change === 1
        ? `${name} added to your order. Quantity: ${quantity}.`
        : quantity
          ? `${name} quantity reduced to ${quantity}.`
          : `${name} removed from your order.`;
      renderCart(message);
      return;
    }

    const removeButton = event.target.closest("[data-remove-from-cart]");
    const row = removeButton?.closest("[data-cart-item-id]");
    const id = row?.dataset.cartItemId;
    if (removeButton && id && cart.has(id)) {
      const name = cart.get(id).name;
      cart.delete(id);
      renderCart(`${name} removed from your order.`);
    }
  });

  renderCart();
}

// Home meal showcase
const showcase = $(".meal-showcase");
if (showcase && dishGrid) {
  const slidesContainer = $(".meal-showcase-slides", showcase);
  const title = $("#meal-showcase-title", showcase);
  const price = $("#meal-showcase-price", showcase);
  const count = $("#meal-showcase-count", showcase);
  const previous = $('[data-meal-previous]', showcase);
  const next = $('[data-meal-next]', showcase);
  const cards = $$(".dish-item", dishGrid);

  const meals = cards.map((card, index) => {
    const name = $("h3", card).textContent.trim();
    const mealPrice = $(".dish-order-row > span", card).textContent.trim();
    const slide = document.createElement("figure");
    const image = $("img", card).cloneNode();
    slide.className = `meal-showcase-slide${index === 0 ? " is-active" : ""}`;
    slide.setAttribute("aria-hidden", String(index !== 0));
    slide.append(image);
    slidesContainer.append(slide);
    return { slide, name, price: mealPrice };
  });

  let active = 0;
  let autoplayTimer = 0;
  let transitionTimer = 0;
  let visible = false;

  const scheduleAutoplay = () => {
    clearTimeout(autoplayTimer);
    if (!reducedMotion.matches && visible && !document.hidden) {
      autoplayTimer = setTimeout(() => showMeal(active + 1, 1), 6000);
    }
  };

  function showMeal(index, direction) {
    const nextIndex = (index + meals.length) % meals.length;
    if (nextIndex === active) return;
    clearTimeout(transitionTimer);
    meals.forEach(({ slide }) => slide.className = slide.className
      .replace(/\s(is-entering|is-leaving)-(next|previous)/g, ""));

    const outgoing = meals[active].slide;
    const incoming = meals[nextIndex].slide;
    const enter = direction > 0 ? "is-entering-next" : "is-entering-previous";
    const leave = direction > 0 ? "is-leaving-next" : "is-leaving-previous";

    outgoing.classList.remove("is-active");
    outgoing.classList.add(leave);
    outgoing.setAttribute("aria-hidden", "true");
    incoming.classList.add("is-active", enter);
    incoming.setAttribute("aria-hidden", "false");

    active = nextIndex;
    title.textContent = meals[active].name;
    price.textContent = `Sample price: ${meals[active].price}`;
    count.textContent = `${String(active + 1).padStart(2, "0")} / ${String(meals.length).padStart(2, "0")}`;
    transitionTimer = setTimeout(() => {
      outgoing.classList.remove(leave);
      incoming.classList.remove(enter);
    }, 950);
    scheduleAutoplay();
  }

  previous.addEventListener("click", () => showMeal(active - 1, -1));
  next.addEventListener("click", () => showMeal(active + 1, 1));
  document.addEventListener("visibilitychange", scheduleAutoplay);
  reducedMotion.addEventListener("change", scheduleAutoplay);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    scheduleAutoplay();
  }, { threshold: 0.35 }).observe(showcase);
}

const footerYear = $("#footer-year");
if (footerYear) footerYear.textContent = new Date().getFullYear();
