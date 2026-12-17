const menuToggle = document.querySelector(".menu-toggle");
const primaryNavigation = document.querySelector(".primary-navigation");
const welcomeVideo = document.querySelector(".welcome-video");
const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

if (welcomeVideo && prefersReducedMotion.matches) {
  welcomeVideo.pause();
  welcomeVideo.removeAttribute("autoplay");
}

function closeNavigation() {
  menuToggle.setAttribute("aria-expanded", "false");
  primaryNavigation.classList.remove("is-open");
}

menuToggle.addEventListener("click", () => {
  const isExpanded = menuToggle.getAttribute("aria-expanded") === "true";
  menuToggle.setAttribute("aria-expanded", String(!isExpanded));
  primaryNavigation.classList.toggle("is-open", !isExpanded);
});

document.addEventListener("click", (event) => {
  if (!(event.target instanceof Element)) {
    return;
  }

  const link = event.target.closest("a");
  if (!link) {
    return;
  }

  const href = link.getAttribute("href");
  if (href && href.startsWith("#")) {
    const target = document.querySelector(href);
    if (target) {
      event.preventDefault();
      target.scrollIntoView({ behavior: prefersReducedMotion.matches ? "auto" : "smooth" });
    }
  }

  if (primaryNavigation.contains(link)) {
    closeNavigation();
  }
});

const dishGrid = document.querySelector(".dish-grid");
const cartFooterCount = document.querySelector("#cart-footer-count");
const cartItems = document.querySelector(".cart-items");
const cartEmpty = document.querySelector(".cart-empty");
const cartStatus = document.querySelector(".cart-status");
const cartDialog = document.querySelector("#order-cart");
const cartOpenButtons = document.querySelectorAll("[data-open-cart]");
const cartClose = document.querySelector(".cart-close");
const menuPagePrevious = document.querySelector(".menu-page-previous");
const menuPageNext = document.querySelector(".menu-page-next");
const menuPageCount = document.querySelector("#menu-page-count");

document.addEventListener("keydown", (event) => {
  if (event.key !== "Escape") {
    return;
  }

  closeNavigation();
  if (cartDialog instanceof HTMLDialogElement && cartDialog.open) {
    cartDialog.close();
  }
});

if (dishGrid && menuPagePrevious && menuPageNext && menuPageCount) {
  const dishes = [...dishGrid.querySelectorAll(".dish-item")];
  let currentPage = 0;
  let itemsPerPage = 0;
  const menuSearchInput = document.querySelector("#menu-search-input");

  function renderDishPage() {
    if (document.body.classList.contains("menu-page")) {
      const query = menuSearchInput?.value.trim().toLowerCase() || "";
      const matchingDishes = dishes.filter((dish) => dish.textContent.toLowerCase().includes(query));
      itemsPerPage = 8;
      const pageTotal = Math.max(1, Math.ceil(matchingDishes.length / itemsPerPage));
      currentPage = Math.max(0, Math.min(currentPage, pageTotal - 1));
      const firstDish = currentPage * itemsPerPage;

      dishes.forEach((dish) => {
        dish.hidden = true;
      });
      matchingDishes.forEach((dish, index) => {
        dish.hidden = index < firstDish || index >= firstDish + itemsPerPage;
      });

      menuPageCount.textContent = `Page ${currentPage + 1} of ${pageTotal}`;
      menuPagePrevious.disabled = currentPage === 0;
      menuPageNext.disabled = currentPage === pageTotal - 1;
      return;
    }

    const columns = getComputedStyle(dishGrid).gridTemplateColumns.trim().split(/\s+/).length;
    const nextItemsPerPage = columns * 2;

    if (itemsPerPage > 0) {
      currentPage = Math.floor((currentPage * itemsPerPage) / nextItemsPerPage);
    }

    itemsPerPage = nextItemsPerPage;
    const pageTotal = Math.ceil(dishes.length / itemsPerPage);
    currentPage = Math.max(0, Math.min(currentPage, pageTotal - 1));
    const firstDish = currentPage * itemsPerPage;

    dishes.forEach((dish, index) => {
      dish.hidden = index < firstDish || index >= firstDish + itemsPerPage;
    });

    menuPageCount.textContent = `Page ${currentPage + 1} of ${pageTotal}`;
    menuPagePrevious.disabled = currentPage === 0;
    menuPageNext.disabled = currentPage === pageTotal - 1;
  }

  menuPagePrevious.addEventListener("click", () => {
    currentPage -= 1;
    renderDishPage();
  });
  menuPageNext.addEventListener("click", () => {
    currentPage += 1;
    renderDishPage();
  });
  menuSearchInput?.addEventListener("input", () => {
    currentPage = 0;
    renderDishPage();
  });
  if (!document.body.classList.contains("menu-page")) {
    [window.matchMedia("(max-width: 900px)"), window.matchMedia("(max-width: 620px)")].forEach((breakpoint) => {
      breakpoint.addEventListener("change", renderDishPage);
    });
  }
  renderDishPage();
}

const menuStoryScroll = document.querySelector(".menu-story-scroll");
const menuStoryTrack = document.querySelector(".menu-story-track");
const menuFeaturePanels = [...document.querySelectorAll(".menu-feature-panel")];

if (menuStoryScroll && menuStoryTrack) {
  let menuStoryFrame = 0;

  function updateMenuStory() {
    menuStoryFrame = 0;
    const bounds = menuStoryScroll.getBoundingClientRect();
    const scrollRange = Math.max(1, menuStoryScroll.offsetHeight - window.innerHeight);
    const progress = Math.max(0, Math.min(1, -bounds.top / scrollRange));
    const availableTravel = Math.max(0, menuStoryTrack.scrollWidth - window.innerWidth);
    menuStoryTrack.style.transform = `translate3d(${-progress * availableTravel}px, 0, 0)`;

    const viewportCenter = window.innerWidth / 2;
    menuFeaturePanels.forEach((panel) => {
      const panelBounds = panel.getBoundingClientRect();
      const panelCenter = panelBounds.left + panelBounds.width / 2;
      const distance = Math.min(1, Math.abs(panelCenter - viewportCenter) / viewportCenter);
      const scale = 1.04 - distance * 0.1;
      panel.style.setProperty("--panel-scale", scale.toFixed(3));
    });
  }

  function requestMenuStoryUpdate() {
    if (!menuStoryFrame) {
      menuStoryFrame = window.requestAnimationFrame(updateMenuStory);
    }
  }

  window.addEventListener("scroll", requestMenuStoryUpdate, { passive: true });
  window.addEventListener("resize", requestMenuStoryUpdate);
  updateMenuStory();
}

if (cartDialog instanceof HTMLDialogElement) {
  cartDialog.addEventListener("close", () => {
    document.documentElement.classList.remove("cart-dialog-open");
  });

  cartOpenButtons.forEach((button) => {
    button.addEventListener("click", () => {
      if (!cartDialog.open) {
        cartDialog.showModal();
        document.documentElement.classList.add("cart-dialog-open");
      }
    });
  });

  cartClose.addEventListener("click", () => cartDialog.close());
  cartDialog.addEventListener("click", (event) => {
    if (event.target === cartDialog) {
      cartDialog.close();
    }
  });
}

if (dishGrid && cartFooterCount && cartItems && cartEmpty && cartStatus) {
  const cart = new Map();

  dishGrid.querySelectorAll("[data-add-to-cart]").forEach((button) => {
    const card = button.closest(".dish-item");
    const name = card && card.querySelector("h3")?.textContent.trim();
    if (!card || !name) {
      return;
    }

    const controls = document.createElement("div");
    controls.className = "dish-quantity";
    controls.setAttribute("role", "group");
    controls.setAttribute("aria-label", `${name} quantity`);

    const removeButton = document.createElement("button");
    removeButton.className = "dish-quantity-button";
    removeButton.type = "button";
    removeButton.dataset.quantityChange = "-1";
    removeButton.setAttribute("aria-label", `Remove one ${name}`);
    removeButton.disabled = true;
    removeButton.textContent = "−";

    const quantity = document.createElement("span");
    quantity.className = "dish-quantity-count";
    quantity.dataset.dishQuantity = "";
    quantity.textContent = "0";

    button.classList.replace("dish-choose", "dish-quantity-button");
    button.dataset.quantityChange = "1";
    button.setAttribute("aria-label", `Add one ${name} to your order`);
    button.textContent = "+";
    button.replaceWith(controls);
    controls.append(removeButton, quantity, button);
  });

  function renderCart(statusMessage) {
    let itemCount = 0;
    cartItems.replaceChildren();

    dishGrid.querySelectorAll(".dish-item").forEach((card) => {
      const quantity = cart.get(card.dataset.dishId)?.quantity || 0;
      const quantityLabel = card.querySelector("[data-dish-quantity]");
      const removeButton = card.querySelector('[data-quantity-change="-1"]');
      quantityLabel.textContent = String(quantity);
      removeButton.disabled = quantity === 0;
    });

    cart.forEach((item, id) => {
      itemCount += item.quantity;

      const row = document.createElement("li");
      row.dataset.cartItemId = id;

      const details = document.createElement("div");
      const name = document.createElement("p");
      name.className = "cart-item-name";
      name.textContent = item.name;

      const quantity = document.createElement("span");
      quantity.className = "cart-item-quantity";
      quantity.textContent = `Quantity: ${item.quantity}`;
      details.append(name, quantity);

      const removeButton = document.createElement("button");
      removeButton.className = "cart-remove";
      removeButton.type = "button";
      removeButton.dataset.removeFromCart = "";
      removeButton.setAttribute("aria-label", `Remove ${item.name} from your order`);
      removeButton.textContent = "Remove";

      row.append(details, removeButton);
      cartItems.append(row);
    });

    cartFooterCount.textContent = String(itemCount);
    cartEmpty.hidden = cart.size > 0;
    cartStatus.textContent = statusMessage;
  }

  dishGrid.addEventListener("click", (event) => {
    if (!(event.target instanceof Element)) {
      return;
    }

    const changeButton = event.target.closest("[data-quantity-change]");
    const card = changeButton && changeButton.closest(".dish-item");
    const id = card && card.dataset.dishId;
    const name = card && card.querySelector("h3")?.textContent.trim();
    const change = changeButton && Number(changeButton.dataset.quantityChange);

    if (!changeButton || !id || !name || (change !== 1 && change !== -1)) {
      return;
    }

    const item = cart.get(id);
    if (change === 1 && item) {
      item.quantity += 1;
    } else if (change === 1) {
      cart.set(id, { name, quantity: 1 });
    } else if (item && item.quantity > 1) {
      item.quantity -= 1;
    } else if (item) {
      cart.delete(id);
    }

    const quantity = cart.get(id)?.quantity || 0;
    const statusMessage = change === 1
      ? `${name} added to your order. Quantity: ${quantity}.`
      : quantity
        ? `${name} quantity reduced to ${quantity}.`
        : `${name} removed from your order.`;
    renderCart(statusMessage);
  });

  cartItems.addEventListener("click", (event) => {
    if (!(event.target instanceof Element)) {
      return;
    }

    const removeButton = event.target.closest("[data-remove-from-cart]");
    const row = removeButton && removeButton.closest("[data-cart-item-id]");
    const id = row && row.dataset.cartItemId;
    const item = id && cart.get(id);

    if (!removeButton || !id || !item) {
      return;
    }

    cart.delete(id);
    renderCart(`${item.name} removed from your order.`);
  });
}

const mealShowcase = document.querySelector(".meal-showcase");
const mealShowcaseSlides = document.querySelector(".meal-showcase-slides");
const mealShowcaseTitle = document.querySelector("#meal-showcase-title");
const mealShowcasePrice = document.querySelector("#meal-showcase-price");
const mealShowcaseCount = document.querySelector("#meal-showcase-count");
const mealShowcasePrevious = document.querySelector("[data-meal-previous]");
const mealShowcaseNext = document.querySelector("[data-meal-next]");

if (
  dishGrid &&
  mealShowcase &&
  mealShowcaseSlides &&
  mealShowcaseTitle &&
  mealShowcasePrice &&
  mealShowcaseCount &&
  mealShowcasePrevious &&
  mealShowcaseNext
) {
  const dishCards = [...dishGrid.querySelectorAll(".dish-item")];
  const meals = dishCards.map((dish, index) => {
    const sourceImage = dish.querySelector("img");
    const name = dish.querySelector("h3").textContent.trim();
    const price = dish.querySelector(".dish-order-row > span").textContent.trim();
    const slide = document.createElement("figure");
    const image = sourceImage.cloneNode();

    slide.className = `meal-showcase-slide${index === 0 ? " is-active" : ""}`;
    slide.setAttribute("role", "group");
    slide.setAttribute("aria-roledescription", "slide");
    slide.setAttribute("aria-label", `${index + 1} of ${dishCards.length}: ${name}`);
    slide.setAttribute("aria-hidden", String(index !== 0));
    image.loading = "lazy";
    slide.append(image);
    mealShowcaseSlides.append(slide);

    return { slide, name, price };
  });

  let activeMeal = 0;
  let autoplayTimer = 0;
  let transitionTimer = 0;
  let isVisible = false;

  function scheduleAutoplay() {
    window.clearTimeout(autoplayTimer);
    autoplayTimer = 0;

    if (prefersReducedMotion.matches || !isVisible || document.hidden) {
      return;
    }

    autoplayTimer = window.setTimeout(() => showMeal(activeMeal + 1, 1), 6000);
  }

  function showMeal(index, direction) {
    const nextMeal = (index + meals.length) % meals.length;
    if (nextMeal === activeMeal) {
      return;
    }

    window.clearTimeout(transitionTimer);
    meals.forEach(({ slide }) => {
      slide.classList.remove(
        "is-entering-next",
        "is-entering-previous",
        "is-leaving-next",
        "is-leaving-previous",
      );
    });

    const outgoing = meals[activeMeal].slide;
    const incoming = meals[nextMeal];
    const enteringClass = direction > 0 ? "is-entering-next" : "is-entering-previous";
    const leavingClass = direction > 0 ? "is-leaving-next" : "is-leaving-previous";

    outgoing.classList.remove("is-active");
    outgoing.classList.add(leavingClass);
    outgoing.setAttribute("aria-hidden", "true");
    incoming.slide.classList.add("is-active", enteringClass);
    incoming.slide.setAttribute("aria-hidden", "false");

    activeMeal = nextMeal;
    mealShowcaseTitle.textContent = incoming.name;
    mealShowcasePrice.textContent = `Sample price: ${incoming.price}`;
    mealShowcaseCount.textContent = `${String(activeMeal + 1).padStart(2, "0")} / ${String(meals.length).padStart(2, "0")}`;

    transitionTimer = window.setTimeout(() => {
      outgoing.classList.remove(leavingClass);
      incoming.slide.classList.remove(enteringClass);
    }, 950);
    scheduleAutoplay();
  }

  mealShowcasePrevious.addEventListener("click", () => showMeal(activeMeal - 1, -1));
  mealShowcaseNext.addEventListener("click", () => showMeal(activeMeal + 1, 1));

  document.addEventListener("visibilitychange", scheduleAutoplay);
  prefersReducedMotion.addEventListener("change", scheduleAutoplay);

  new IntersectionObserver(([entry]) => {
    isVisible = entry.isIntersecting;
    scheduleAutoplay();
  }, { threshold: 0.35 }).observe(mealShowcase);
}
