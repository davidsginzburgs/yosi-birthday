(() => {
  const availableGrid = document.getElementById("available-grid");
  const reservedGrid = document.getElementById("reserved-grid");
  const reservedSection = document.getElementById("reserved");
  const availableEmpty = document.getElementById("available-empty");
  const giftCount = document.getElementById("gift-count");
  const modal = document.getElementById("modal");
  const modalTitle = document.getElementById("modal-title");
  const modalError = document.getElementById("modal-error");
  const reserveForm = document.getElementById("reserve-form");
  const guestName = document.getElementById("guest-name");
  const modalCancel = document.getElementById("modal-cancel");
  const modalSubmit = document.getElementById("modal-submit");
  const lightbox = document.getElementById("lightbox");
  const lightboxImage = document.getElementById("lightbox-image");
  const lightboxCaption = document.getElementById("lightbox-caption");
  const lightboxClose = document.getElementById("lightbox-close");
  const lightboxPrev = document.getElementById("lightbox-prev");
  const lightboxNext = document.getElementById("lightbox-next");
  let previewMode = location.protocol === "file:";
  const wishlistTitle = document.getElementById("wishlist-title");
  const themeToggle = document.getElementById("theme-toggle");
  const themeColorMeta = document.querySelector('meta[name="theme-color"]');
  const fxLayer = document.getElementById("fx");
  const THEME_KEY = "yosi-theme";
  const CONFETTI_COLORS = ["#452081", "#9768d7", "#fdf2a5", "#6732a5", "#fff3ad", "#c9b4f1"];
  let fxReady = false;

  let gifts = [];
  let selectedGiftId = null;
  let busy = false;
  let lightboxImages = [];
  let lightboxIndex = 0;
  let lightboxTitle = "";
  let sortBy = "want";
  let sortDir = "desc";
  const METERS = 5;
  const sortButtons = [...document.querySelectorAll(".sort__btn")];
  const SORT_LABELS = {
    price: "Цена",
    need: "Нужда",
    want: "Желательность",
  };
  const SORT_DEFAULT_DIR = {
    price: "asc",
    need: "desc",
    want: "desc",
  };

  function formatPrice(price, currency) {
    if (price == null) return "Цена в магазине";

    try {
      return new Intl.NumberFormat("ru-RU", {
        style: "currency",
        currency: currency || "RUB",
        maximumFractionDigits: 0,
      }).format(price);
    } catch {
      return `${price} ₽`;
    }
  }

  function escapeHtml(value) {
    return String(value)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#39;");
  }

  function openLightbox(images, startIndex, title) {
    lightboxImages = images;
    lightboxIndex = startIndex;
    lightboxTitle = title;
    renderLightbox();
    lightbox.showModal();
  }

  function closeLightbox() {
    lightbox.close();
  }

  function renderLightbox() {
    const current = lightboxImages[lightboxIndex];
    lightboxImage.src = current;
    lightboxImage.alt = lightboxTitle;
    lightboxCaption.textContent = lightboxTitle;

    const multi = lightboxImages.length > 1;
    lightboxPrev.hidden = !multi;
    lightboxNext.hidden = !multi;
  }

  function shiftLightbox(direction) {
    if (lightboxImages.length < 2) return;
    lightboxIndex =
      (lightboxIndex + direction + lightboxImages.length) % lightboxImages.length;
    renderLightbox();
  }

  function clampRatio(value) {
    if (!Number.isFinite(value)) return 0;
    return Math.min(1, Math.max(0, value));
  }

  function scoreRatio(value) {
    // 100-балльная шкала: 0 = пусто, 100 = все 5 иконок.
    if (!Number.isFinite(value)) return 0;
    return clampRatio(value / 100);
  }

  const PRICE_METER_MAX = 7000;

  function priceRatio(gift) {
    if (!Number.isFinite(gift.price) || gift.price <= 0) return 0;
    return clampRatio(gift.price / PRICE_METER_MAX);
  }

  const METER_ICONS = {
    need: {
      label: "Нужда",
      gray: "assets/images/meter-star-gray.svg",
      color: "assets/images/meter-star.svg",
    },
    want: {
      label: "Желательность",
      gray: "assets/images/meter-heart-gray.svg",
      color: "assets/images/meter-heart.svg",
    },
    price: {
      label: "Цена",
      gray: "assets/images/meter-money-gray.svg",
      color: "assets/images/meter-money.svg",
    },
  };

  function createMeterIcon(src) {
    const img = document.createElement("img");
    img.className = "meter__icon";
    img.src = src;
    img.alt = "";
    img.decoding = "async";
    img.draggable = false;
    return img;
  }

  function createMeterRow({ key, ratio }) {
    const meta = METER_ICONS[key];
    const row = document.createElement("div");
    row.className = `meter meter--${key}`;

    const labelEl = document.createElement("span");
    labelEl.className = "meter__label";
    labelEl.textContent = meta.label;

    const icons = document.createElement("div");
    icons.className = "meter__icons";
    icons.setAttribute("aria-hidden", "true");

    const filled = clampRatio(ratio) * METERS;
    for (let index = 0; index < METERS; index += 1) {
      const partial = Math.max(0, Math.min(1, filled - index));
      const slot = document.createElement("span");
      slot.className = "meter__slot";
      slot.append(createMeterIcon(meta.gray));

      if (partial > 0) {
        const paint = document.createElement("span");
        paint.className = "meter__paint";
        paint.style.width = `${partial * 100}%`;
        paint.append(createMeterIcon(meta.color));
        slot.append(paint);
      }

      icons.append(slot);
    }

    const percent = Math.round(clampRatio(ratio) * 100);
    row.setAttribute("aria-label", `${meta.label}: ${percent}%`);
    row.append(labelEl, icons);
    return row;
  }

  function createMeters(gift) {
    const wrap = document.createElement("div");
    wrap.className = "meters";
    wrap.append(
      createMeterRow({ key: "need", ratio: scoreRatio(gift.need) }),
      createMeterRow({ key: "want", ratio: scoreRatio(gift.want) }),
      createMeterRow({ key: "price", ratio: priceRatio(gift) }),
    );
    return wrap;
  }

  function sortValue(gift) {
    if (sortBy === "need") return scoreRatio(gift.need);
    if (sortBy === "want") return scoreRatio(gift.want);
    return Number.isFinite(gift.price) ? gift.price : Number.MAX_VALUE;
  }

  function updateSortButtons() {
    const arrow = sortDir === "asc" ? "↑" : "↓";
    sortButtons.forEach((item) => {
      const key = item.dataset.sort;
      const active = key === sortBy;
      const label = SORT_LABELS[key] || key;
      item.classList.toggle("is-active", active);
      item.setAttribute("aria-pressed", active ? "true" : "false");
      item.textContent = active ? `${label} ${arrow}` : label;
      item.title = active
        ? `Сейчас: ${sortDir === "asc" ? "по возрастанию" : "по убыванию"}. Нажмите ещё раз, чтобы сменить направление`
        : `Сортировать по: ${label}`;
    });
  }

  function createCarousel(gift) {
    const images = Array.isArray(gift.images) ? gift.images.filter(Boolean) : [];
    const wrap = document.createElement("div");
    wrap.className = "carousel";

    if (images.length === 0) {
      wrap.textContent = "Нет фото";
      wrap.classList.add("carousel--empty");
      return wrap;
    }

    let index = 0;
    const zoom = document.createElement("button");
    zoom.type = "button";
    zoom.className = "carousel__zoom";
    zoom.setAttribute("aria-label", `Увеличить фото: ${gift.title}`);
    const img = document.createElement("img");
    img.src = images[0];
    img.alt = "";
    img.loading = "lazy";
    zoom.append(img);
    wrap.append(zoom);
    zoom.addEventListener("click", () => openLightbox(images, index, gift.title));

    if (images.length > 1) {
      const prev = document.createElement("button");
      prev.type = "button";
      prev.className = "carousel__nav carousel__nav--prev";
      prev.setAttribute("aria-label", "Предыдущее фото");
      prev.textContent = "‹";

      const next = document.createElement("button");
      next.type = "button";
      next.className = "carousel__nav carousel__nav--next";
      next.setAttribute("aria-label", "Следующее фото");
      next.textContent = "›";

      const dots = document.createElement("div");
      dots.className = "carousel__dots";
      dots.setAttribute("aria-hidden", "true");

      const dotNodes = images.map((_, dotIndex) => {
        const dot = document.createElement("span");
        dot.className = `carousel__dot${dotIndex === 0 ? " is-active" : ""}`;
        dots.appendChild(dot);
        return dot;
      });

      const show = (nextIndex) => {
        index = (nextIndex + images.length) % images.length;
        img.src = images[index];
        dotNodes.forEach((dot, i) => {
          dot.classList.toggle("is-active", i === index);
        });
      };

      prev.addEventListener("click", () => show(index - 1));
      next.addEventListener("click", () => show(index + 1));

      let touchStartX = 0;
      let touchStartY = 0;
      let touchActive = false;
      let swiped = false;
      const swipeThreshold = 36;

      wrap.addEventListener(
        "touchstart",
        (event) => {
          if (event.touches.length !== 1) return;
          touchActive = true;
          swiped = false;
          touchStartX = event.touches[0].clientX;
          touchStartY = event.touches[0].clientY;
        },
        { passive: true },
      );

      wrap.addEventListener(
        "touchmove",
        (event) => {
          if (!touchActive || event.touches.length !== 1) return;
          const dx = event.touches[0].clientX - touchStartX;
          const dy = event.touches[0].clientY - touchStartY;
          if (Math.abs(dx) > 12 && Math.abs(dx) > Math.abs(dy)) {
            swiped = true;
          }
        },
        { passive: true },
      );

      wrap.addEventListener(
        "touchend",
        (event) => {
          if (!touchActive) return;
          touchActive = false;
          const touch = event.changedTouches[0];
          if (!touch) return;
          const dx = touch.clientX - touchStartX;
          const dy = touch.clientY - touchStartY;
          if (Math.abs(dx) < swipeThreshold || Math.abs(dx) <= Math.abs(dy)) return;
          swiped = true;
          show(dx < 0 ? index + 1 : index - 1);
        },
        { passive: true },
      );

      wrap.addEventListener("touchcancel", () => {
        touchActive = false;
      });

      zoom.addEventListener(
        "click",
        (event) => {
          if (!swiped) return;
          event.preventDefault();
          event.stopImmediatePropagation();
          swiped = false;
        },
        true,
      );

      wrap.append(prev, next, dots);
    }

    return wrap;
  }

  function createCard(gift) {
    const article = document.createElement("article");
    article.className = `card${gift.reserved ? " card--reserved" : ""}`;
    article.appendChild(createCarousel(gift));

    const body = document.createElement("div");
    body.className = "card__body";
    body.innerHTML = `
      <p class="card__price">${escapeHtml(formatPrice(gift.price, gift.currency))}</p>
      <div class="card__title-row">
        <h3 class="card__title">${escapeHtml(gift.title)}</h3>
        ${gift.reserved ? '<span class="badge">Забронировано</span>' : ""}
      </div>
    `;
    body.append(createMeters(gift));
    const link = document.createElement("a");
    link.className = "card__link";
    link.href = gift.url;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.setAttribute("aria-label", `Открыть ссылку на ${gift.title}`);
    link.textContent = "В магазин ↗";
    body.append(link);
    article.append(body);

    const footer = document.createElement("div");
    footer.className = "card__footer";

    if (gift.reserved) {
      footer.innerHTML = `
        <div class="reserved-note">
          Уже забронировал(а): <strong>${escapeHtml(gift.reservedBy || "гость")}</strong>
        </div>
      `;
    } else {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "btn btn--dark";
      button.textContent = previewMode ? "Только просмотр" : "Забронировать";
      button.disabled = previewMode;
      button.addEventListener("click", () => openModal(gift));
      footer.appendChild(button);
    }

    article.appendChild(footer);
    return article;
  }

  function render() {
    const available = [];
    const reserved = [];
    const sortedGifts = [...gifts].sort((a, b) => {
      const primary = sortValue(a) - sortValue(b);
      if (primary !== 0) {
        return sortDir === "asc" ? primary : -primary;
      }

      // При равной желательности смотрим нужду, и наоборот — где больше.
      if (sortBy === "want") {
        const needDiff = scoreRatio(b.need) - scoreRatio(a.need);
        if (needDiff !== 0) return needDiff;
      } else if (sortBy === "need") {
        const wantDiff = scoreRatio(b.want) - scoreRatio(a.want);
        if (wantDiff !== 0) return wantDiff;
      }

      const priceA = Number.isFinite(a.price) ? a.price : Number.MAX_VALUE;
      const priceB = Number.isFinite(b.price) ? b.price : Number.MAX_VALUE;
      return priceA - priceB;
    });
    sortedGifts.forEach((gift) => {
      (gift.reserved ? reserved : available).push(createCard(gift));
    });

    availableGrid.replaceChildren(...available);
    reservedGrid.replaceChildren(...reserved);

    giftCount.textContent = previewMode
      ? `Всего идей: ${gifts.length}`
      : `${available.length} свободно / ${reserved.length} занято`;
    availableEmpty.textContent = gifts.length ? "Все подарки уже забронированы. Спасибо!" : "В списке пока нет подарков.";
    availableEmpty.classList.toggle("hidden", available.length > 0);
    reservedSection.classList.toggle("hidden", reserved.length === 0);
  }

  sortButtons.forEach((button) => {
    button.addEventListener("click", () => {
      const next = button.dataset.sort;
      if (!next) return;
      if (next === sortBy) {
        sortDir = sortDir === "asc" ? "desc" : "asc";
      } else {
        sortBy = next;
        sortDir = SORT_DEFAULT_DIR[next] || "asc";
      }
      updateSortButtons();
      render();
    });
  });
  updateSortButtons();

  function openModal(gift) {
    selectedGiftId = gift.id;
    modalTitle.textContent = gift.title;
    modalError.classList.add("hidden");
    modalError.textContent = "";
    guestName.value = "";
    modal.showModal();
    guestName.focus();
  }

  function closeModal() {
    if (busy || !modal.open) return;
    selectedGiftId = null;
    modal.close();
  }

  async function loadOfflineGifts() {
    document.getElementById("preview-note").classList.remove("hidden");
    await new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = "assets/offline-gifts.js";
      script.onload = resolve;
      script.onerror = () => reject(new Error("Не найден локальный список подарков"));
      document.head.append(script);
    });
    gifts = window.offlineGifts;
    render();
  }

  async function loadGifts() {
    giftCount.textContent = "Загрузка…";
    if (previewMode) {
      await loadOfflineGifts();
      return;
    }
    try {
      const response = await fetch("api/gifts.php", { cache: "no-store" });
      if (!response.ok) {
        throw new Error("Не удалось загрузить подарки");
      }
      const data = await response.json();
      gifts = Array.isArray(data.gifts) ? data.gifts : [];
      render();
    } catch (error) {
      // GitHub Pages отдаёт только статику: показываем каталог без бронирования.
      previewMode = true;
      await loadOfflineGifts();
    }
  }

  reserveForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!selectedGiftId || busy) return;

    const name = guestName.value.trim();
    if (name.length < 2) {
      modalError.textContent = "Введите имя (минимум 2 символа)";
      modalError.classList.remove("hidden");
      return;
    }

    busy = true;
    modalSubmit.disabled = true;
    modalCancel.disabled = true;
    modalSubmit.textContent = "Бронируем…";
    modalError.classList.add("hidden");

    try {
      const response = await fetch("api/reserve.php", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ giftId: selectedGiftId, name }),
      });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Не удалось забронировать");
      }

      gifts = gifts.map((gift) =>
        gift.id === selectedGiftId
          ? {
              ...gift,
              reserved: true,
              reservedBy: data.reservation?.name || name,
            }
          : gift,
      );

      busy = false;
      closeModal();
      render();
      wishlistTitle.focus({ preventScroll: true });
    } catch (error) {
      modalError.textContent = error.message || "Нет связи с сервером";
      modalError.classList.remove("hidden");
    } finally {
      busy = false;
      modalSubmit.disabled = false;
      modalCancel.disabled = false;
      modalSubmit.textContent = "Забронировать";
    }
  });

  modalCancel.addEventListener("click", closeModal);
  modal.addEventListener("cancel", (event) => {
    event.preventDefault();
    closeModal();
  });
  modal.addEventListener("click", (event) => {
    if (event.target !== modal) return;
    const bounds = modal.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right ||
        event.clientY < bounds.top || event.clientY > bounds.bottom) closeModal();
  });

  lightboxClose.addEventListener("click", closeLightbox);
  lightboxPrev.addEventListener("click", () => shiftLightbox(-1));
  lightboxNext.addEventListener("click", () => shiftLightbox(1));
  lightbox.addEventListener("close", () => lightboxImage.removeAttribute("src"));
  lightbox.addEventListener("click", (event) => {
    if (event.target === lightbox) closeLightbox();
  });

  lightbox.addEventListener("keydown", (event) => {
    if (event.key === "ArrowLeft") shiftLightbox(-1);
    if (event.key === "ArrowRight") shiftLightbox(1);
  });

  function currentTheme() {
    return document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light";
  }

  function applyTheme(theme) {
    const next = theme === "dark" ? "dark" : "light";
    document.documentElement.setAttribute("data-theme", next);
    localStorage.setItem(THEME_KEY, next);
    if (themeColorMeta) {
      themeColorMeta.content = next === "dark" ? "#171222" : "#faf7ef";
    }
    if (themeToggle) {
      themeToggle.setAttribute(
        "aria-label",
        next === "dark" ? "Включить светлую тему" : "Включить тёмную тему",
      );
      themeToggle.title = next === "dark" ? "Светлая тема" : "Тёмная тема";
    }
  }

  function reducedMotion() {
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }

  function fxCount(kind) {
    const mobile = window.matchMedia("(max-width: 640px)").matches;
    if (kind === "snow") return mobile ? 40 : 70;
    return mobile ? 36 : 60;
  }

  function buildFxLayer() {
    if (!fxLayer || fxReady || reducedMotion()) return;
    const frag = document.createDocumentFragment();

    for (let i = 0; i < fxCount("confetti"); i += 1) {
      const piece = document.createElement("span");
      const size = 4 + Math.random() * 6;
      piece.className = "fx__piece fx__confetti";
      piece.style.setProperty("--fx-x", `${Math.random() * 100}vw`);
      piece.style.setProperty("--fx-drift", `${(Math.random() * 24 - 12).toFixed(1)}vw`);
      piece.style.setProperty("--fx-spin", `${(Math.random() * 720 - 360).toFixed(0)}deg`);
      piece.style.width = `${size}px`;
      piece.style.height = `${size * (0.45 + Math.random() * 0.9)}px`;
      piece.style.background = CONFETTI_COLORS[i % CONFETTI_COLORS.length];
      piece.style.animationDuration = `${(7 + Math.random() * 8).toFixed(2)}s`;
      piece.style.animationDelay = `${(-Math.random() * 12).toFixed(2)}s`;
      frag.append(piece);
    }

    for (let i = 0; i < fxCount("snow"); i += 1) {
      const piece = document.createElement("span");
      const size = 8 + Math.random() * 12;
      piece.className = `fx__piece fx__flake fx__flake--${i % 2 === 0 ? "a" : "b"}`;
      piece.style.setProperty("--fx-x", `${Math.random() * 100}vw`);
      piece.style.setProperty("--fx-drift", `${(Math.random() * 18 - 9).toFixed(1)}vw`);
      piece.style.setProperty("--fx-spin", `${(Math.random() * 240 - 120).toFixed(0)}deg`);
      piece.style.width = `${size}px`;
      piece.style.height = `${size}px`;
      piece.style.animationDuration = `${(10 + Math.random() * 12).toFixed(2)}s`;
      piece.style.animationDelay = `${(-Math.random() * 14).toFixed(2)}s`;
      frag.append(piece);
    }

    fxLayer.replaceChildren(frag);
    fxReady = true;
    fxLayer.classList.toggle("is-paused", document.hidden);
  }

  function scheduleFx() {
    if (!fxLayer || reducedMotion()) return;
    const start = () => buildFxLayer();
    if ("requestIdleCallback" in window) {
      window.requestIdleCallback(start, { timeout: 1200 });
    } else {
      window.setTimeout(start, 200);
    }
  }

  if (themeToggle) {
    applyTheme(currentTheme());
    themeToggle.addEventListener("click", () => {
      applyTheme(currentTheme() === "dark" ? "light" : "dark");
    });
  }

  document.addEventListener("visibilitychange", () => {
    if (!fxLayer) return;
    fxLayer.classList.toggle("is-paused", document.hidden);
  });

  scheduleFx();

  loadGifts().catch((error) => {
    giftCount.textContent = "Ошибка загрузки";
    availableEmpty.textContent = previewMode
      ? `${error.message}. Убедитесь, что папка assets рядом с index.html.`
      : "Не удалось загрузить список подарков. Проверьте, что сайт запущен через Apache/XAMPP с поддержкой PHP.";
    availableEmpty.classList.remove("hidden");
  });
})();
