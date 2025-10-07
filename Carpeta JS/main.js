// Productos
const products = [];

//Recetas

const recipes = [];

// Storage keys
const STORAGE_KEYS = {
  products: "rm_products",
  recipes: "rm_recipes",
};
// --- DOTD (Dish of the Day) estado en memoria ---
const dotdPlans = []; // { id, date(YYYY-MM-DD), service:'lunch', dish_title, notes, source, status, portions, updated_at }
const dotdIdeas = []; // { id, name, tags:[], notes?, last_served_on?, times_served? }

// nuevas claves de storage (agregar fuera del literal porque STORAGE_KEYS es const)
STORAGE_KEYS.dotdPlans = "rm_dotd_plans";
STORAGE_KEYS.dotdIdeas = "rm_dotd_ideas";
// Guarda y carga helpers
function saveProducts() {
  localStorage.setItem(STORAGE_KEYS.products, JSON.stringify(products));
}

function loadProducts() {
  const raw = localStorage.getItem(STORAGE_KEYS.products);
  const data = raw ? JSON.parse(raw) : null;

  products.length = 0;

  if (Array.isArray(data)) {
    // Si hay un array (aunque esté vacío), lo usamos tal cual
    for (const p of data) products.push(p);
  } else {
    // Si no hay nada en storage aún, inicializamos vacío
    saveProducts();
  }
}

function saveRecipes() {
  localStorage.setItem(STORAGE_KEYS.recipes, JSON.stringify(recipes));
}

function loadRecipes() {
  const raw = localStorage.getItem(STORAGE_KEYS.recipes);
  const data = raw ? JSON.parse(raw) : null;
  recipes.length = 0;
  if (Array.isArray(data) && data.length) {
    for (const r of data) recipes.push(r);
  } else {
    // si no hay nada guardado, arranca vacío y guarda
    saveRecipes();
  }
}

// ====== Storage DOTD ======
function saveDotdPlans() {
  localStorage.setItem(STORAGE_KEYS.dotdPlans, JSON.stringify(dotdPlans));
}

function loadDotdPlans() {
  const raw = localStorage.getItem(STORAGE_KEYS.dotdPlans);
  const data = raw ? JSON.parse(raw) : [];
  dotdPlans.length = 0;
  if (Array.isArray(data)) data.forEach((p) => dotdPlans.push(p));
}

function saveDotdIdeas() {
  localStorage.setItem(STORAGE_KEYS.dotdIdeas, JSON.stringify(dotdIdeas));
}

function loadDotdIdeas() {
  const raw = localStorage.getItem(STORAGE_KEYS.dotdIdeas);
  const data = raw ? JSON.parse(raw) : [];
  dotdIdeas.length = 0;
  if (Array.isArray(data)) data.forEach((i) => dotdIdeas.push(i));
}

// ====== DOTD: Subnav y vistas ======
function showDotdView(view) {
  const daily = document.getElementById("daily");
  if (!daily) return;

  // Ocultar/mostrar paneles dentro de #daily
  const panels = daily.querySelectorAll("[data-dotd-view]");
  panels.forEach((el) => {
    const isTarget = el.getAttribute("data-dotd-view") === view;
    el.hidden = !isTarget;
  });

  // Marcar pestaña activa
  const tabs = daily.querySelectorAll("[data-view]");
  tabs.forEach((btn) => {
    const active = btn.getAttribute("data-view") === view;
    btn.setAttribute("aria-selected", String(active));
    btn.classList.toggle("is-active", active);
  });
}

function wireDotdSubnav() {
  const daily = document.getElementById("daily");
  if (!daily) return;

  daily.addEventListener("click", (e) => {
    const tab = e.target.closest("[data-view]");
    if (!tab) return;
    e.preventDefault();
    const v = tab.getAttribute("data-view");
    if (!v) return;
    showDotdView(v);
  });
}

// ===== DOTD — UI wiring & rendering (Today / Week / Ideas) =====

// --- View switcher (subnav inside #daily)
function showDotdView(view) {
  const views = ["today", "week", "ideas"];
  views.forEach((v) => {
    const el = document.getElementById(`dotd-${v}`);
    if (el) el.classList.toggle("is-hidden", v !== view);
  });
  const sub = document.getElementById("dotd-subnav");
  if (sub) {
    sub.querySelectorAll("button[data-view]").forEach((b) => {
      b.setAttribute(
        "aria-current",
        b.dataset.view === view ? "page" : "false"
      );
    });
  }
}

// --- TODAY
function renderTodayCard(plan) {
  const wrap = document.getElementById("dotd-today-card");
  if (!wrap) return;
  wrap.innerHTML = "";

  if (!plan) {
    // estado vacío
    const empty = document.createElement("div");
    empty.className = "empty-card";
    empty.innerHTML = `<h4>No plan saved for this day</h4><p>Fill the form and press Save.</p>`;
    wrap.appendChild(empty);
    return;
  }

  // Usamos el template del day-card para mostrar la info
  const tpl = document.getElementById("dotd-day-card-template");
  if (!tpl) return;
  const card = tpl.content.firstElementChild.cloneNode(true);

  card.querySelector(".d-date").textContent = plan.date;
  card.querySelector(".d-title").textContent = plan.dish_title || "(Untitled)";
  card.querySelector(".d-notes").textContent = plan.notes || "";
  card.querySelector(".d-source").textContent = `Source: ${plan.source || "-"}`;
  card.querySelector(".d-portions").textContent = plan.portions
    ? `Portions: ${plan.portions}`
    : "";
  card.querySelector(".d-status-badge").textContent = plan.status || "planned";

  // Inline edit (simple): al hacer click en "Edit"
  const editBtn = card.querySelector(".btn-edit-day");
  const clearBtn = card.querySelector(".btn-clear-day");
  const form = card.querySelector(".day-inline-edit");

  if (editBtn && form) {
    editBtn.addEventListener("click", () => {
      form.hidden = false;
      form.querySelector(".e-title").value = plan.dish_title || "";
      form.querySelector(".e-notes").value = plan.notes || "";
      form.querySelector(".e-source").value = plan.source || "fresh";
      form.querySelector(".e-status").value = plan.status || "planned";
      form.querySelector(".e-portions").value =
        plan.portions && Number.isFinite(Number(plan.portions))
          ? Number(plan.portions)
          : "";
    });

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const updated = {
        ...plan,
        dish_title: form.querySelector(".e-title").value.trim(),
        notes: form.querySelector(".e-notes").value.trim(),
        source: form.querySelector(".e-source").value,
        status: form.querySelector(".e-status").value,
        portions: Number(form.querySelector(".e-portions").value) || null,
        updated_at: Date.now(),
      };
      upsertPlan(updated);
      renderTodayCard(updated);
    });

    form.querySelector(".e-cancel")?.addEventListener("click", () => {
      form.hidden = true;
    });
  }

  if (clearBtn) {
    clearBtn.addEventListener("click", () => {
      clearPlan(plan.date, plan.service);
      renderTodayCard(null);
    });
  }

  wrap.appendChild(card);
}

function wireDotdToday() {
  const form = document.getElementById("dotd-today-form");
  if (!form) return;

  const dateEl = document.getElementById("dt-date");
  const serviceEl = document.getElementById("dt-service");
  const titleEl = document.getElementById("dt-title");
  const notesEl = document.getElementById("dt-notes");
  const sourceEl = document.getElementById("dt-source");
  const statusEl = document.getElementById("dt-status");
  const portionsEl = document.getElementById("dt-portions");
  const btnClear = document.getElementById("btn-today-clear");

  // default: hoy + lunch
  if (dateEl && !dateEl.value) dateEl.value = toISODate(new Date());
  if (serviceEl && !serviceEl.value) serviceEl.value = "lunch";

  // cargar plan actual para esa fecha/servicio
  function loadCurrent() {
    const p = findPlan(dateEl.value, serviceEl.value);
    renderTodayCard(p);
    if (p) {
      titleEl.value = p.dish_title || "";
      notesEl.value = p.notes || "";
      sourceEl.value = p.source || "fresh";
      statusEl.value = p.status || "planned";
      portionsEl.value =
        p.portions && Number.isFinite(Number(p.portions)) ? p.portions : "";
    } else {
      titleEl.value = "";
      notesEl.value = "";
      sourceEl.value = "fresh";
      statusEl.value = "planned";
      portionsEl.value = "";
    }
  }

  dateEl.addEventListener("change", loadCurrent);
  serviceEl.addEventListener("change", loadCurrent);

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const date = dateEl.value;
    const service = serviceEl.value || "lunch";
    const dish_title = titleEl.value.trim();
    const notes = notesEl.value.trim();
    const source = sourceEl.value;
    const status = statusEl.value;
    const portions = Number(portionsEl.value) || null;

    if (!date || dish_title.length < 2) {
      // feedback mínimo
      const sr = document.getElementById("sr-msg");
      if (sr) sr.textContent = "Please set a date and a valid dish title.";
      return;
    }

    const existing = findPlan(date, service);
    const plan = {
      id: existing?.id || generateId(),
      date,
      service,
      dish_title,
      notes,
      source,
      status,
      portions,
      updated_at: Date.now(),
    };
    upsertPlan(plan);
    renderTodayCard(plan);

    const sr = document.getElementById("sr-msg");
    if (sr) sr.textContent = "Plan saved.";
  });

  btnClear?.addEventListener("click", () => {
    if (dateEl.value) {
      clearPlan(dateEl.value, serviceEl.value || "lunch");
      renderTodayCard(null);
    }
  });

  // primer carga
  loadCurrent();
}

// --- WEEK
function renderWeekGrid(weekStartDate) {
  const grid = document.getElementById("dotd-week-grid");
  const label = document.getElementById("week-label");
  if (!grid || !label) return;

  grid.innerHTML = "";

  const days = Array.from({ length: 5 }, (_, i) => addDays(weekStartDate, i)); // Lun-Vie
  const rangeText = `${fmtShort(days[0])} – ${fmtShort(days[4])}`;
  label.textContent = rangeText;

  const tpl = document.getElementById("dotd-day-card-template");

  days.forEach((d) => {
    const dateISO = toISODate(d);
    const plan = findPlan(dateISO, "lunch");
    const card = tpl.content.firstElementChild.cloneNode(true);

    card.querySelector(".d-date").textContent = dateISO;
    card.querySelector(".d-title").textContent = plan?.dish_title || "(Empty)";
    card.querySelector(".d-notes").textContent = plan?.notes || "";
    card.querySelector(".d-source").textContent = `Source: ${
      plan?.source || "-"
    }`;
    card.querySelector(".d-portions").textContent = plan?.portions
      ? `Portions: ${plan.portions}`
      : "";
    card.querySelector(".d-status-badge").textContent =
      plan?.status || "planned";

    // Edit inline
    const form = card.querySelector(".day-inline-edit");
    const editBtn = card.querySelector(".btn-edit-day");
    const clearBtn = card.querySelector(".btn-clear-day");

    editBtn.addEventListener("click", () => {
      form.hidden = false;
      form.querySelector(".e-title").value = plan?.dish_title || "";
      form.querySelector(".e-notes").value = plan?.notes || "";
      form.querySelector(".e-source").value = plan?.source || "fresh";
      form.querySelector(".e-status").value = plan?.status || "planned";
      form.querySelector(".e-portions").value =
        plan?.portions && Number.isFinite(Number(plan.portions))
          ? plan.portions
          : "";
    });

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const updated = {
        id: plan?.id || generateId(),
        date: dateISO,
        service: "lunch",
        dish_title: form.querySelector(".e-title").value.trim(),
        notes: form.querySelector(".e-notes").value.trim(),
        source: form.querySelector(".e-source").value,
        status: form.querySelector(".e-status").value,
        portions: Number(form.querySelector(".e-portions").value) || null,
        updated_at: Date.now(),
      };
      upsertPlan(updated);
      renderWeekGrid(weekStartDate); // refrescar toda la grilla
    });

    form.querySelector(".e-cancel").addEventListener("click", () => {
      form.hidden = true;
    });

    clearBtn.addEventListener("click", () => {
      clearPlan(dateISO, "lunch");
      renderWeekGrid(weekStartDate);
    });

    grid.appendChild(card);
  });
}

function wireDotdWeek() {
  const btnPrev = document.getElementById("btn-week-prev");
  const btnNext = document.getElementById("btn-week-next");
  const btnCopy = document.getElementById("btn-week-copy");
  const btnClear = document.getElementById("btn-week-clear");
  if (!btnPrev || !btnNext || !btnCopy || !btnClear) return;

  let weekStart = getWeekStart(new Date());

  const refresh = () => renderWeekGrid(weekStart);
  refresh();

  btnPrev.addEventListener("click", () => {
    weekStart = addDays(weekStart, -7);
    refresh();
  });
  btnNext.addEventListener("click", () => {
    weekStart = addDays(weekStart, +7);
    refresh();
  });

  btnCopy.addEventListener("click", () => {
    // copia simple: trae Lun-Vie de la semana anterior si no existe el current
    for (let i = 0; i < 5; i++) {
      const currDate = toISODate(addDays(weekStart, i));
      const prevDate = toISODate(addDays(weekStart, i - 7));
      const prevPlan = findPlan(prevDate, "lunch");
      const hasCurr = findPlan(currDate, "lunch");
      if (prevPlan && !hasCurr) {
        upsertPlan({
          ...prevPlan,
          id: generateId(),
          date: currDate,
          updated_at: Date.now(),
        });
      }
    }
    refresh();
  });

  btnClear.addEventListener("click", () => {
    for (let i = 0; i < 5; i++) {
      const currDate = toISODate(addDays(weekStart, i));
      clearPlan(currDate, "lunch");
    }
    refresh();
  });
}

// --- IDEAS
function renderDotdIdeasList(list) {
  const wrap = document.getElementById("dotd-idea-list");
  if (!wrap) return;
  wrap.innerHTML = "";

  if (!list.length) {
    const empty = document.createElement("div");
    empty.className = "empty-card";
    empty.innerHTML = `<h4>No ideas yet</h4><p>Add your first idea above.</p>`;
    wrap.appendChild(empty);
    return;
  }

  const tpl = document.getElementById("dotd-idea-card-template");
  list.forEach((idea) => {
    const card = tpl.content.firstElementChild.cloneNode(true);
    card.dataset.id = idea.id;
    card.querySelector(".i-name").textContent = idea.name;
    card.querySelector(".i-tags").textContent = (idea.tags || []).join(", ");
    const served = Number(idea.times_served || 0);
    card.querySelector(".i-stats").textContent =
      served > 0 ? `Used ${served} time${served > 1 ? "s" : ""}` : "";

    // Use today: rellena el form Today y cambia a la vista Today
    card.querySelector(".btn-use-idea").addEventListener("click", () => {
      const titleEl = document.getElementById("dt-title");
      if (titleEl) titleEl.value = idea.name;
      showDotdView("today");
      const sr = document.getElementById("sr-msg");
      if (sr) sr.textContent = `Idea "${idea.name}" loaded into Today.`;
    });

    // Delete idea
    card.querySelector(".btn-delete-idea").addEventListener("click", () => {
      const idx = dotdIdeas.findIndex((x) => x.id === idea.id);
      if (idx !== -1) {
        dotdIdeas.splice(idx, 1);
        saveDotdIdeas();
        renderDotdIdeasList(dotdIdeas);
      }
    });

    wrap.appendChild(card);
  });
}

function wireDotdIdeas() {
  const form = document.getElementById("dotd-idea-form");
  const search = document.getElementById("idea-search");
  if (!form || !search) return;

  const nameEl = document.getElementById("idea-name");
  const tagsEl = document.getElementById("idea-tags");

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const name = (nameEl.value || "").trim();
    const tags = (tagsEl.value || "")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    if (name.length < 2) return;
    dotdIdeas.push({
      id: generateId(),
      name,
      tags,
      times_served: 0,
      updated_at: Date.now(),
    });
    saveDotdIdeas();
    form.reset();
    renderDotdIdeasList(dotdIdeas);
  });

  search.addEventListener(
    "input",
    debounce(() => {
      const q = (search.value || "").trim().toLowerCase();
      if (!q) return renderDotdIdeasList(dotdIdeas);
      const filtered = dotdIdeas.filter(
        (i) =>
          i.name.toLowerCase().includes(q) ||
          (i.tags || []).some((t) => t.toLowerCase().includes(q))
      );
      renderDotdIdeasList(filtered);
    }, 150)
  );

  renderDotdIdeasList(dotdIdeas);
}

// --- Subnav (Today / Week / Ideas)
function wireDotdSubnav() {
  const sub = document.getElementById("dotd-subnav");
  if (!sub) return;
  sub.addEventListener("click", (e) => {
    const btn = e.target.closest("button[data-view]");
    if (!btn) return;
    showDotdView(btn.dataset.view);
  });
}

// ====== Lógica de negocio DOTD ======
function findPlan(dateISO, service = "lunch") {
  return (
    dotdPlans.find((p) => p.date === dateISO && p.service === service) || null
  );
}

function upsertPlan(plan) {
  const idx = dotdPlans.findIndex(
    (p) => p.date === plan.date && p.service === plan.service
  );
  if (idx === -1) dotdPlans.push(plan);
  else dotdPlans[idx] = { ...dotdPlans[idx], ...plan };
  saveDotdPlans();
}

function clearPlan(dateISO, service = "lunch") {
  const idx = dotdPlans.findIndex(
    (p) => p.date === dateISO && p.service === service
  );
  if (idx !== -1) {
    dotdPlans.splice(idx, 1);
    saveDotdPlans();
    return true;
  }
  return false;
}

const __scrollMemory = {
  products: 0,
  recipes: 0,
  daily: 0,
  prep: 0,
  orders: 0,
  frankies: 0,
};
let __currentView = null;

function initApp() {
  // 1) Cargar estado base
  loadProducts();
  loadRecipes();

  // 2) Cargar DOTD
  loadDotdPlans();
  loadDotdIdeas();

  // 3) Conectar listeners de UI base
  wireProductUI();
  wireRecipeUI();

  // 4) Conectar subnav + vistas internas de DOTD
  wireDotdSubnav();
  wireDotdToday();
  wireDotdWeek();
  wireDotdIdeas();
  showDotdView("today"); // arranca en Today dentro de #daily

  // 5) Primer render de listas principales
  renderProducts(products, "all");
  renderRecipes(recipes, "all");

  // 6) Router por hash
  resolveRoute();
}

// Defer se esta usando en HTML, asi puedo llamar directamente:
initApp();

function $(sel) {
  return document.querySelector(sel);
}
function $$(sel) {
  return document.querySelectorAll(sel);
}

function debounce(fn, delay = 150) {
  let t;
  return (...args) => {
    clearTimeout(t);
    t = setTimeout(() => fn.apply(null, args), delay);
  };
}

// ====== Helpers de fecha para DOTD ======
function toISODate(d = new Date()) {
  const dt = new Date(d.getTime() - d.getTimezoneOffset() * 60000);
  return dt.toISOString().slice(0, 10);
}

function getWeekStart(date = new Date()) {
  const d = new Date(date);
  const day = d.getDay(); // 0: Sun, 1: Mon ...
  const diff = day === 0 ? -6 : 1 - day; // mover a lunes
  d.setDate(d.getDate() + diff);
  d.setHours(0, 0, 0, 0);
  return d;
}

function addDays(date, n) {
  const d = new Date(date);
  d.setDate(d.getDate() + n);
  return d;
}

function fmtShort(d) {
  return d.toLocaleDateString(undefined, {
    weekday: "short",
    day: "2-digit",
    month: "2-digit",
  });
}

function renderEmptyState(container, { title, description, actions = [] }) {
  const wrap = document.createElement("div");
  wrap.className = "empty-card";
  const h = document.createElement("h4");
  h.textContent = title;
  const p = document.createElement("p");
  p.textContent = description;

  const act = document.createElement("div");
  act.className = "actions";
  actions.forEach((a) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.textContent = a.label;
    btn.addEventListener("click", a.onClick);
    act.appendChild(btn);
  });

  wrap.appendChild(h);
  wrap.appendChild(p);
  if (actions.length) wrap.appendChild(act);
  container.appendChild(wrap);
}

function hideIngredientSuggestions() {
  const box = document.querySelector("#r-prod-suggest");
  if (box) {
    box.classList.remove("show");
    box.innerHTML = "";
    box.dataset.activeIndex = "-1";
    box.dataset.pageSize = "12"; // ⬅️ reset al cerrar
  }
}

function renderIngredientSuggestions(q) {
  const input = document.querySelector("#r-prod-search");
  const box = document.querySelector("#r-prod-suggest");
  if (!input || !box) return;

  const term = (q ?? input.value ?? "").trim().toLowerCase();

  if (!term.length) return hideIngredientSuggestions();

  const all = products.filter((p) => p.name.toLowerCase().includes(term));
  if (!all.length) return hideIngredientSuggestions();

  // paginación simple
  const page = Math.max(1, parseInt(box.dataset.pageSize || "12", 10));
  const shown = all.slice(0, page);

  box.innerHTML = "";

  // items sugeridos (hasta 'page')
  shown.forEach((p) => {
    const li = document.createElement("li");
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "suggest-item";
    btn.setAttribute("role", "option");
    btn.dataset.name = p.name;
    btn.textContent = `${p.name} (${p.unit})`;
    btn.addEventListener("click", () => {
      input.value = p.name;
      hideIngredientSuggestions();
      const qty = document.querySelector("#r-qty");
      qty?.focus();
    });
    li.appendChild(btn);
    box.appendChild(li);
  });

  // Si hay más resultados, agregá "Ver más…"
  if (all.length > shown.length) {
    const remaining = all.length - shown.length;
    const li = document.createElement("li");
    li.className = "suggest-more";
    const moreBtn = document.createElement("button");
    moreBtn.type = "button";
    moreBtn.className = "suggest-more-btn";
    moreBtn.textContent = `Ver ${Math.min(
      25,
      remaining
    )} más… (${remaining} restantes)`;
    moreBtn.addEventListener("click", () => {
      const next = shown.length + 25; // incrementa de a 25
      box.dataset.pageSize = String(Math.min(next, all.length));
      renderIngredientSuggestions(term);
    });
    li.appendChild(moreBtn);
    box.appendChild(li);
  }

  box.classList.add("show");
  box.dataset.activeIndex = "-1";
}

function ensureRecipeListVisibleRespectingToggle() {
  const list = document.querySelector("#recipe-list");
  const btn = document.querySelector("#btn-toggle-recipes");
  if (!list) return;

  // Si el botón está en estado "expandido" (o no existe), aseguramos que la lista esté visible
  const expanded = btn ? btn.getAttribute("aria-expanded") !== "false" : true;
  if (expanded) list.classList.remove("is-hidden");
}

// Helper: cerrar el editor de la receta y restaurar la card
function closeRecipeEditor(card) {
  if (!card) return;

  // Salir del modo edición controlado por CSS (clase)
  card.classList.remove("is-editing");

  // Si había un multiplicador aplicado, volver a ×1 visualmente
  const resetBtn = card.querySelector(".btn-reset-scale");
  if (resetBtn && !resetBtn.disabled) resetBtn.click();
}
function getProductCardTemplate() {
  const tpl = $("#product-card-template");
  return tpl.content.firstElementChild.cloneNode(true);
}

function renderProducts(list, context = "all") {
  const container = $("#product-list");
  container.innerHTML = "";

  list.forEach((prod) => {
    const card = getProductCardTemplate();

    const id = prod.id;
    card.dataset.id = id;

    // Relleno
    card.querySelector(".p-name").textContent = prod.name;
    card.querySelector(".p-id").textContent = prod.id;
    card.querySelector(".p-stock").textContent = `Stock: ${prod.stock}`;
    card.querySelector(".p-unit").textContent = ` | Unit: ${prod.unit}`;
    card.querySelector(".p-min").textContent = ` | Min: ${prod.minStock}`;

    // Aviso de Reorder
    const flagEl = card.querySelector(".reorder-flag");
    const needs = prod.stock <= prod.minStock;
    if (needs) {
      flagEl.textContent = "⚠ Needs reorder";
      flagEl.hidden = false;
    } else {
      flagEl.textContent = "";
      flagEl.hidden = true;
    }
    // Botones y formulario inline
    const btnUpdate = card.querySelector(".btn-update");
    const btnDelete = card.querySelector(".btn-delete");
    const formInline = card.querySelector(".inline-update");
    const inputNew = card.querySelector(".u-new-stock");
    const btnCancel = card.querySelector(".u-cancel");
    const btnSave = card.querySelector(".u-save"); // ⬅️ NUEVO

    // ⬇️ NUEVO: habilita/deshabilita Save según validez y cambio real
    function refreshInlineState() {
      const val = Number(inputNew.value);
      const isValid = Number.isFinite(val) && val >= 0;
      const changed = isValid && val !== prod.stock;
      btnSave.disabled = !changed;
    }

    // Handlers
    btnUpdate.addEventListener("click", () => {
      inputNew.value = prod.stock;
      formInline.hidden = false;
      refreshInlineState(); // ⬅️ NUEVO
      inputNew.focus();
      inputNew.select();
    });

    btnCancel.addEventListener("click", () => {
      formInline.hidden = true;
      inputNew.value = prod.stock; // ⬅️ NUEVO (restaurar)
      btnSave.disabled = true; // ⬅️ NUEVO
    });

    inputNew.addEventListener("input", refreshInlineState); // ⬅️ NUEVO

    formInline.addEventListener("submit", (e) => {
      e.preventDefault();
      const val = Number(inputNew.value);
      if (!Number.isFinite(val) || val < 0 || val === prod.stock) return;
      {
        updateStock(id, val);
        saveProducts();
        renderProducts(products, "all");
        populateProductSelect();
        renderRecipes(recipes, "all");
      }
      formInline.hidden = true;
    });

    btnDelete.addEventListener("click", () => {
      deleteProduct(id);
      saveProducts();
      renderProducts(products, "all");
      populateProductSelect();
      renderRecipes(recipes);
    });

    container.appendChild(card);
  });
}

let recipeDraftIngredients = [];

function populateProductSelect() {
  // Compatibilidad: refresca las sugerencias según lo escrito
  const input = document.querySelector("#r-prod-search");
  if (!input) return;
  renderIngredientSuggestions(input.value);
}

function renderDraftIngredients() {
  const ul = $("#ingredient-list");
  if (!ul) return;
  ul.innerHTML = "";
  recipeDraftIngredients.forEach((ing, idx) => {
    const li = document.createElement("li");
    const prod = findProductByName(ing.productName);
    li.textContent = `${ing.productName} — ${ing.quantity} ${prod?.unit ?? ""}`;
    const del = document.createElement("button");
    del.type = "button";
    del.textContent = "Remove";
    del.addEventListener("click", () => {
      recipeDraftIngredients.splice(idx, 1);
      renderDraftIngredients();
    });
    li.appendChild(del);
    ul.appendChild(li);
  });
}

function getRecipeCardTemplate() {
  return $("#recipe-card-template").content.firstElementChild.cloneNode(true);
}

let __expandedRecipeCard = null; // referencia a la card expandida
let __expandedWasModal = false; // si se abrió en modal (móvil)
let __lastFocusedEl = null; // para devolver el foco
let __modalBackdrop = null; // nodo del backdrop

function isMobileView() {
  return window.matchMedia("(max-width: 720px)").matches;
}

function createBackdrop() {
  const div = document.createElement("div");
  div.className = "recipe-modal-backdrop";
  document.body.appendChild(div);
  requestAnimationFrame(() => div.classList.add("is-open"));
  return div;
}

function openRecipe(card) {
  if (!card || __expandedRecipeCard) return;

  __lastFocusedEl = document.activeElement;

  const list = document.getElementById("recipe-list");
  const closeBtn = card.querySelector(".btn-card-close");
  if (closeBtn) closeBtn.hidden = false;

  if (isMobileView()) {
    // Modal full-screen
    __expandedWasModal = true;
    __modalBackdrop = createBackdrop();
    document.body.classList.add("no-scroll");

    card.classList.add("is-modal");
    // permitir transición de opacidad/transform
    requestAnimationFrame(() => card.classList.add("is-open"));

    // cerrar por click en backdrop
    __modalBackdrop.addEventListener("click", closeRecipe, { once: false });
    // Esc para cerrar
    document.addEventListener("keydown", onEscClose);
  } else {
    // Expandir en la sección (desktop)
    __expandedWasModal = false;
    if (list) list.classList.add("recipes-expanded");
    card.classList.add("is-expanded");
    // llevar a la vista top (respeta scroll-margin-top)
    card.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  __expandedRecipeCard = card;
}

function closeRecipe() {
  const card = __expandedRecipeCard;
  if (!card) return;

  const list = document.getElementById("recipe-list");
  const closeBtn = card.querySelector(".btn-card-close");
  if (closeBtn) closeBtn.hidden = true;

  if (__expandedWasModal) {
    // cerrar modal
    card.classList.remove("is-open");
    // animación corta antes de quitar la clase modal
    setTimeout(() => {
      card.classList.remove("is-modal");
    }, 200);

    if (__modalBackdrop) {
      __modalBackdrop.classList.remove("is-open");
      setTimeout(() => {
        __modalBackdrop?.remove();
        __modalBackdrop = null;
      }, 200);
    }
    document.body.classList.remove("no-scroll");
    document.removeEventListener("keydown", onEscClose);
  } else {
    // cerrar expandida en sección
    card.classList.remove("is-expanded");
    if (list) list.classList.remove("recipes-expanded");
  }

  // devolver foco a algo lógico
  if (__lastFocusedEl && typeof __lastFocusedEl.focus === "function") {
    __lastFocusedEl.focus();
  }

  __expandedRecipeCard = null;
}

function onEscClose(e) {
  if (e.key === "Escape") {
    e.preventDefault();
    closeRecipe();
  }
}

// Evitar que clicks en controles internos disparen openRecipe
function isInteractiveTarget(target) {
  return !!target.closest(
    ".card-actions, .scale-tools, .edit-panel, form, button, input, textarea, select, a"
  );
}

function renderRecipes(list, context = "all") {
  const container = $("#recipe-list");
  container.innerHTML = "";

  list.forEach((r) => {
    const card = getRecipeCardTemplate();
    card.querySelector(".r-name").textContent = r.name;
    card.querySelector(".r-id").textContent = r.id;
    card.querySelector(".r-steps").textContent = r.steps || "";
    // Botón X para cerrar (visible solo en expandido/modal)
    const btnClose = card.querySelector(".btn-card-close");
    if (btnClose) {
      btnClose.addEventListener("click", (e) => {
        e.stopPropagation(); // no desencadena el click de la card
        closeRecipe(); // helper que cierra expandido/modal
      });
    }
    // ⬇️ Botón "Ver más/menos" para Steps largos
    const stepsEl = card.querySelector(".r-steps");
    const fullSteps = r.steps || "";

    // Heurística simple: si es bastante largo, mostramos el toggle
    if (fullSteps && fullSteps.length > 220) {
      const btnSteps = document.createElement("button");
      btnSteps.type = "button";
      btnSteps.className = "btn-steps-toggle";
      btnSteps.textContent = "Read more";

      btnSteps.addEventListener("click", () => {
        stepsEl.classList.toggle("expanded");
        const expanded = stepsEl.classList.contains("expanded");
        btnSteps.textContent = expanded ? "Read less" : "Read more";
      });

      // Lo colocamos inmediatamente debajo del texto de steps
      stepsEl.insertAdjacentElement("afterend", btnSteps);
    }
    const ul = card.querySelector(".r-ingredients");

    // copia inmutable de los ingredientes originales (x1)
    const originalIngredients = Array.isArray(r.ingredients)
      ? r.ingredients.map((i) => ({
          productName: i.productName,
          quantity: Number(i.quantity),
        }))
      : [];

    let currentViewIngredients = originalIngredients.map((i) => ({ ...i }));
    // función para pintar el UL con la lista que le pases (con chequeo de stock)
    function paintIngredients(arr) {
      if (!ul) return;
      ul.innerHTML = "";

      // actualizar “lo que se ve” (x1 o escalado)
      currentViewIngredients = arr.map((i) => ({
        productName: i.productName,
        quantity: Number(i.quantity),
      }));

      arr.forEach((ing) => {
        const li = document.createElement("li");
        const prod = findProductByName(ing.productName);
        li.textContent = `${ing.productName}: ${ing.quantity} ${
          prod?.unit ?? ""
        }`;

        // (mantiene tus flags de insuficiente / not found si ya los tenías)
        if (!prod) {
          const flag = document.createElement("span");
          flag.className = "missing-flag";
          flag.textContent = " — ⚠ product not found";
          li.appendChild(flag);
        } else {
          const required = Number(ing.quantity);
          const available = Number(prod.stock);
          const shortage = required - available;
          if (Number.isFinite(shortage) && shortage > 0) {
            const flag = document.createElement("span");
            flag.className = "insufficient-flag";
            flag.textContent = ` — ⚠ insufficient (short by ${Number(
              shortage.toFixed(3)
            )} ${prod.unit})`;
            li.appendChild(flag);
          }
        }

        ul.appendChild(li);
      });
    }

    // pintar x1 al inicio
    paintIngredients(originalIngredients);

    // Controles de escala (no modifican la receta real)
    const inputScale = card.querySelector(".scale-input");
    const btnApplyScale = card.querySelector(".btn-apply-scale");
    const btnResetScale = card.querySelector(".btn-reset-scale");

    if (btnApplyScale && inputScale && btnResetScale) {
      // al inicio, reset deshabilitado (estamos en ×1)
      btnResetScale.disabled = true;

      btnApplyScale.addEventListener("click", () => {
        const mult = Number(inputScale.value);
        if (!Number.isFinite(mult) || mult <= 0) return;

        const scaled = originalIngredients.map((i) => ({
          productName: i.productName,
          quantity: Number((i.quantity * mult).toFixed(3)), // 3 decimales para prolijidad
        }));

        paintIngredients(scaled);
        btnResetScale.disabled = false;
      });

      btnResetScale.addEventListener("click", () => {
        paintIngredients(originalIngredients);
        inputScale.value = "";
        btnResetScale.disabled = true;
      });
    }

    // Consumir ingredientes (respecta la vista actual: x1 o escalado)
    const btnConsume = card.querySelector(".btn-consume");
    if (btnConsume) {
      let confirmTimer = null;
      btnConsume.addEventListener("click", () => {
        const confirming = btnConsume.dataset.confirm === "1";

        if (!confirming) {
          // primer click: pedir confirmación
          btnConsume.dataset.confirm = "1";
          const originalText = btnConsume.textContent;
          btnConsume.dataset.original = originalText;
          btnConsume.textContent = "Click again to consume";
          clearTimeout(confirmTimer);
          confirmTimer = setTimeout(() => {
            btnConsume.dataset.confirm = "0";
            btnConsume.textContent =
              btnConsume.dataset.original || originalText;
          }, 5000);
          return;
        }

        // segundo click: confirmar consumo
        clearTimeout(confirmTimer);
        btnConsume.dataset.confirm = "0";
        btnConsume.textContent = btnConsume.dataset.original || "Consume";

        // aplicar consumo sobre cada producto involucrado
        for (const ing of currentViewIngredients) {
          const p = findProductByName(ing.productName);
          if (!p) continue; // si el producto no existe, lo ignoramos
          const newStock = Number(
            (Number(p.stock) - Number(ing.quantity)).toFixed(3)
          );
          // usar updateStock para mantener la lógica unificada (por id)
          updateStock(p.id, Math.max(0, newStock));
        }

        // persistir y refrescar UI/derivados
        saveProducts();
        renderProducts(products, "all");
        renderRecipes(recipes, "all");
        populateProductSelect();

        // anuncio accesible
        const sr = document.getElementById("sr-msg");
        if (sr) sr.textContent = `Stock updated by consuming "${r.name}".`;
      });
    }

    // ======== EDITOR INLINE DE LA RECETA ========
    const btnEdit = card.querySelector(".btn-edit-recipe");
    const scaleTools = card.querySelector(".scale-tools"); // para ocultarla mientras edito

    // Panel de edición (se crea aquí y se muestra/oculta)
    const editPanel = document.createElement("div");
    editPanel.className = "edit-panel";
    editPanel.hidden = true;
    card.appendChild(editPanel);

    // Borrador independiente del original (para no romper nada hasta Save)
    let draft = originalIngredients.map((i) => ({ ...i }));

    function populateProductsSelect(selectEl) {
      selectEl.innerHTML = "";
      products.forEach((p) => {
        const opt = document.createElement("option");
        opt.value = p.name;
        opt.textContent = `${p.name} (${p.unit})`;
        selectEl.appendChild(opt);
      });
    }

    // Pinta las filas del borrador (nombre fijo, cantidad editable, botón Remove)
    function paintEditRows() {
      const rowsWrap = editPanel.querySelector(".edit-rows");
      rowsWrap.innerHTML = "";
      draft.forEach((ing, idx) => {
        const row = document.createElement("div");
        row.className = "edit-row";

        const nameEl = document.createElement("div");
        nameEl.className = "prod-name";

        const exists = !!findProductByName(ing.productName);
        if (!exists) {
          const warn = document.createElement("span");
          warn.className = "missing-flag";
          warn.textContent = "⚠";
          warn.title = "Product not found";
          warn.setAttribute("aria-label", "Product not found");
          nameEl.appendChild(warn);
        }

        nameEl.appendChild(document.createTextNode(ing.productName));

        const qtyEl = document.createElement("input");
        qtyEl.type = "number";
        qtyEl.min = "0.0001";
        qtyEl.step = "0.1";
        qtyEl.value = String(ing.quantity);
        qtyEl.addEventListener("input", () => {
          const v = Number(qtyEl.value);
          if (Number.isFinite(v) && v > 0) draft[idx].quantity = v;
        });

        const delBtn = document.createElement("button");
        delBtn.type = "button";
        delBtn.textContent = "Remove";
        delBtn.addEventListener("click", () => {
          draft.splice(idx, 1);
          paintEditRows();
        });

        row.appendChild(nameEl);
        row.appendChild(qtyEl);
        row.appendChild(delBtn);
        rowsWrap.appendChild(row);
      });
    }

    // Construye el contenido del panel (se ejecuta cada vez que abrís Edit)
    function buildEditPanel() {
      editPanel.innerHTML = `
  <label>
    Name
    <input class="edit-name" type="text" required minlength="2" />
  </label>
  <label>
    Steps (optional)
    <textarea class="edit-steps" rows="3" placeholder="Procedure..."></textarea>
  </label>

  <div class="edit-rows"></div>

  <div class="edit-add">
    <div class="edit-suggest-wrap">
      <input class="edit-prod-search" type="text" placeholder="Search ingredient…" autocomplete="off" />
      <ul class="suggest-list edit-prod-suggest" role="listbox"></ul>
    </div>
    <input class="edit-qty" type="number" min="0.1" step="0.1" placeholder="Qty" />
    <button type="button" class="edit-add-btn">Add ingredient</button>
  </div>

  <p class="form-msg edit-msg" role="alert" hidden></p>

  <div class="edit-actions">
    <button type="button" class="edit-save">Save</button>
    <button type="button" class="edit-cancel">Cancel</button>
  </div>
`;

      const nameInput = editPanel.querySelector(".edit-name");
      const stepsInput = editPanel.querySelector(".edit-steps");
      nameInput.value = r.name;
      stepsInput.value = r.steps || "";

      // pintar filas existentes
      paintEditRows();

      const msgEl = editPanel.querySelector(".edit-msg");
      function setEditMsg(text) {
        if (!msgEl) return;
        if (text && text.trim().length) {
          msgEl.textContent = text;
          msgEl.hidden = false;
        } else {
          msgEl.textContent = "";
          msgEl.hidden = true;
        }
      }

      // preparar "Add ingredient"
      const prodSearch = editPanel.querySelector(".edit-prod-search");
      const suggestBox = editPanel.querySelector(".edit-prod-suggest");
      const qty = editPanel.querySelector(".edit-qty");
      const addBtn = editPanel.querySelector(".edit-add-btn");

      function hideLocalSuggestions() {
        suggestBox.classList.remove("show");
        suggestBox.innerHTML = "";
        suggestBox.dataset.activeIndex = "-1";
        suggestBox.dataset.pageSize = "12"; // ⬅️ reset al cerrar
      }

      function renderLocalSuggestions(q) {
        const term = (q ?? prodSearch.value ?? "").trim().toLowerCase();
        if (!term.length) return hideLocalSuggestions();

        const all = products.filter((p) => p.name.toLowerCase().includes(term));
        if (!all.length) return hideLocalSuggestions();

        const page = Math.max(
          1,
          parseInt(suggestBox.dataset.pageSize || "12", 10)
        );
        const shown = all.slice(0, page);

        suggestBox.innerHTML = "";

        shown.forEach((p) => {
          const li = document.createElement("li");
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "suggest-item";
          btn.setAttribute("role", "option");
          btn.dataset.name = p.name;
          btn.textContent = `${p.name} (${p.unit})`;
          btn.addEventListener("click", () => {
            prodSearch.value = p.name; // nombre canónico
            hideLocalSuggestions();
            qty?.focus();
          });
          li.appendChild(btn);
          suggestBox.appendChild(li);
        });

        if (all.length > shown.length) {
          const remaining = all.length - shown.length;
          const li = document.createElement("li");
          li.className = "suggest-more";
          const moreBtn = document.createElement("button");
          moreBtn.type = "button";
          moreBtn.className = "suggest-more-btn";
          moreBtn.textContent = `Ver ${Math.min(
            25,
            remaining
          )} más… (${remaining} restantes)`;
          moreBtn.addEventListener("click", () => {
            const next = shown.length + 25;
            suggestBox.dataset.pageSize = String(Math.min(next, all.length));
            renderLocalSuggestions(term);
          });
          li.appendChild(moreBtn);
          suggestBox.appendChild(li);
        }

        suggestBox.classList.add("show");
        suggestBox.dataset.activeIndex = "-1";
      }

      // input: debounced render
      if (prodSearch) {
        prodSearch.addEventListener(
          "input",
          debounce((e) => {
            const v = (e.target.value || "").trim();
            if (!v.length) return hideLocalSuggestions();
            renderLocalSuggestions(v);
          }, 120)
        );

        // navegación con teclado
        prodSearch.addEventListener("keydown", (e) => {
          const items = suggestBox
            ? suggestBox.querySelectorAll(".suggest-item")
            : [];
          let idx = Number(suggestBox?.dataset.activeIndex ?? -1);

          if (e.key === "ArrowDown" && items.length) {
            e.preventDefault();
            idx = (idx + 1) % items.length;
          } else if (e.key === "ArrowUp" && items.length) {
            e.preventDefault();
            idx = (idx - 1 + items.length) % items.length;
          } else if (e.key === "Escape") {
            hideLocalSuggestions();
            return;
          } else if (e.key === "Enter") {
            // usar ítem activo si existe
            if (idx >= 0 && items[idx]) {
              e.preventDefault();
              prodSearch.value = items[idx].dataset.name;
              hideLocalSuggestions();
              qty?.focus();
              return;
            }
            // aceptar lo escrito si coincide con un producto
            const typed = (prodSearch.value || "").trim().toLowerCase();
            const p = products.find(
              (x) => x.name.trim().toLowerCase() === typed
            );
            if (p) {
              hideLocalSuggestions();
              qty?.focus();
            }
            return;
          } else {
            return; // otras teclas: ignora aquí
          }

          // pintar foco activo
          suggestBox.dataset.activeIndex = String(idx);
          items.forEach((el, i) => el.classList.toggle("is-active", i === idx));
        });

        // ocultar si clickeás fuera del área de inputs del editor
        card.addEventListener("click", (e) => {
          if (!e.target.closest(".edit-add")) hideLocalSuggestions();
        });
      }

      // botón "Add ingredient" usando el valor tipeado/seleccionado
      addBtn.addEventListener("click", () => {
        const typed = (prodSearch?.value ?? "").trim();
        const quantity = Number(qty.value);

        // Resolver nombre canónico (match exacto case-insensitive)
        let productName = null;
        if (typed) {
          const p = products.find(
            (x) => x.name.trim().toLowerCase() === typed.toLowerCase()
          );
          if (p) productName = p.name;
        }
        if (!productName) {
          prodSearch?.focus();
          return;
        }
        if (!Number.isFinite(quantity) || quantity <= 0) {
          qty?.focus();
          return;
        }

        // Sumar si ya existe en el borrador
        const i = draft.findIndex(
          (x) =>
            x.productName.trim().toLowerCase() === productName.toLowerCase()
        );
        if (i !== -1) {
          draft[i].quantity = Number(
            (Number(draft[i].quantity) + quantity).toFixed(3)
          );
        } else {
          draft.push({ productName, quantity });
        }

        // UX
        hideLocalSuggestions();
        qty.value = "";
        paintEditRows();
        qty.focus();
      });

      // Save / Cancel
      editPanel.querySelector(".edit-save").addEventListener("click", () => {
        const newName = nameInput.value.trim();
        const newSteps = stepsInput.value.trim();

        // Validaciones con feedback (igual que antes)
        if (newName.length < 2) {
          setEditMsg("Name must be at least 2 characters.");
          return;
        }
        if (!Array.isArray(draft) || draft.length === 0) {
          setEditMsg("Add at least one ingredient.");
          return;
        }

        let missingCount = 0;
        let invalidQty = 0;
        for (const ing of draft) {
          const exists = !!findProductByName(ing.productName);
          if (!exists) missingCount++;
          if (!Number.isFinite(ing.quantity) || ing.quantity <= 0) invalidQty++;
        }

        if (missingCount > 0) {
          setEditMsg(
            `Can't save: ${missingCount} ingredient${
              missingCount > 1 ? "s" : ""
            } no longer exist.`
          );
          return;
        }
        if (invalidQty > 0) {
          setEditMsg("Can't save: some ingredient quantities are invalid.");
          return;
        }

        // OK: guardar y limpiar mensaje
        const idx = recipes.findIndex((x) => x.id === r.id);
        if (idx !== -1) {
          recipes[idx] = {
            ...recipes[idx],
            name: newName,
            steps: newSteps,
            ingredients: draft.map((i) => ({
              productName: i.productName,
              quantity: Number(i.quantity),
            })),
          };
          saveRecipes();
          setEditMsg(""); // limpiar

          // ⬇️ CLAVE: cerramos la receta expandida para que se quite
          // la clase "recipes-expanded" antes de re-renderizar
          closeRecipe();

          // Re-render normal
          renderRecipes(recipes, "all");
        }
      });

      editPanel.addEventListener("keydown", (ev) => {
        if (ev.key === "Escape") {
          ev.preventDefault();
          const card = editPanel.closest(".recipe-card");
          closeRecipeEditor(card); // cierra de forma segura
        }
      });
    }

    if (btnEdit) {
      btnEdit.addEventListener("click", () => {
        // activar modo edición por clase (más robusto)
        card.classList.add("is-editing");

        // resetear borrador desde el original (por si ya se editó antes)
        draft = originalIngredients.map((i) => ({ ...i }));
        buildEditPanel();
      });
    }

    card.querySelector(".btn-delete-recipe").addEventListener("click", () => {
      deleteRecipe(r.id);
      saveRecipes();
      renderRecipes(recipes);
    });

    // Click en la card: abrir modo enfoque (modal en móvil, expandida en desktop)
    card.addEventListener("click", (e) => {
      // Si clickeaste algo interactivo (botones, inputs, etc.), no abrir
      if (isInteractiveTarget(e.target)) return;

      // Si hay otra card abierta, cerrarla primero
      if (__expandedRecipeCard && __expandedRecipeCard !== card) {
        closeRecipe();
      }

      // Abrir solo si esta card no está ya abierta
      const alreadyOpen =
        card.classList.contains("is-expanded") ||
        card.classList.contains("is-modal");
      if (!alreadyOpen) {
        openRecipe(card); // helper que decide móvil (modal) o desktop (expandida)
      }
    });

    container.appendChild(card);
  });
}

function wireProductUI() {
  function ensureListVisible() {
    const list = $("#product-list");
    const btn = $("#btn-toggle-list");
    if (!list) return;
    list.classList.remove("is-hidden");
    if (btn) {
      btn.setAttribute("aria-expanded", "true");
      btn.textContent = "☰ Hide list";
    }
  }
  // Formulario para añadir productos
  const form = $("#product-form");
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const name = $("#p-name").value.trim();
    const unit = $("#p-unit").value.trim();
    const stock = Number($("#p-stock").value);
    const minStock = Number($("#p-min").value);

    const ok = addProduct(name, unit, stock, minStock);
    if (ok) {
      saveProducts();
      form.reset();
      renderProducts(products, "all");
      populateProductSelect();
    }
  });

  const search = $("#p-search");
  if (search) {
    search.addEventListener(
      "input",
      debounce((e) => {
        const q = e.target.value.trim().toLowerCase();
        if (!q) return renderProducts(products, "all");
        const filtered = products.filter((p) =>
          p.name.toLowerCase().includes(q)
        );
        renderProducts(filtered, "search");
      }, 150)
    );
  }

  const btnReorder = $("#btn-show-reorder");
  if (btnReorder) {
    btnReorder.addEventListener("click", () => {
      ensureListVisible();
      const toOrder = getProductsToOrder();
      renderProducts(toOrder, "reorder");
    });
  }

  // Mostrar todos los productos (reset filtros y asegurar visibilidad)
  const btnShowAll = $("#btn-show-all");
  if (btnShowAll) {
    btnShowAll.addEventListener("click", () => {
      const search = $("#p-search");
      if (search) search.value = ""; // opcional: limpiar búsqueda
      ensureListVisible(); // ⬅️ re-muestra si estaba colapsada
      renderProducts(products, "all");
    });
  }

  // Toggle de visibilidad de la lista con "hamburguesa"
  const btnToggleList = $("#btn-toggle-list");
  if (btnToggleList) {
    btnToggleList.addEventListener("click", () => {
      const list = $("#product-list");
      if (!list) return;
      list.classList.toggle("is-hidden"); // ⬅️ usamos clase
      const collapsed = list.classList.contains("is-hidden");
      btnToggleList.setAttribute("aria-expanded", String(!collapsed));
      btnToggleList.textContent = collapsed ? "☰ Show list" : "☰ Hide list";
    });
  }

  // Limpiar todo (storage)
  const btnClear = $("#btn-clear-products");
  if (btnClear) {
    let confirmTimer = null;
    btnClear.addEventListener("click", () => {
      const confirming = btnClear.dataset.confirm === "1";

      if (!confirming) {
        btnClear.dataset.confirm = "1";
        const originalText = btnClear.textContent;
        btnClear.dataset.original = originalText;
        btnClear.textContent = "Click again to confirm";
        // volver atrás si no confirman en 5s
        clearTimeout(confirmTimer);
        confirmTimer = setTimeout(() => {
          btnClear.dataset.confirm = "0";
          btnClear.textContent = btnClear.dataset.original || originalText;
        }, 5000);
        return;
      }

      // Confirmado: reset a defaults
      clearTimeout(confirmTimer);
      btnClear.dataset.confirm = "0";
      btnClear.textContent = btnClear.dataset.original || "Clear all (storage)";

      products.length = 0;
      saveProducts();
      renderProducts(products, "all");
      populateProductSelect();
      ensureRecipeListVisibleRespectingToggle();
      renderRecipes(recipes, "all");

      const sr = document.getElementById("sr-msg");
      if (sr) sr.textContent = "All products cleared.";
    });
  }
}

function wireRecipeUI() {
  const form = $("#recipe-form");
  const addIngBtn = $("#btn-add-ingredient");
  const prodSearch = $("#r-prod-search"); // ⬅️ NUEVO (antes era #r-prod)
  const suggestBox = $("#r-prod-suggest"); // ⬅️ NUEVO
  const qty = $("#r-qty");

  // Llenar el select con productos existentes
  populateProductSelect();

  // Autocomplete ingredientes
  if (prodSearch) {
    prodSearch.addEventListener(
      "input",
      debounce((e) => {
        const v = (e.target.value || "").trim();
        if (!v.length) {
          hideIngredientSuggestions();
          return;
        }
        renderIngredientSuggestions(v);
      }, 120)
    );

    prodSearch.addEventListener("keydown", (e) => {
      const box = suggestBox;
      const items = box ? box.querySelectorAll(".suggest-item") : [];
      let idx = Number(box?.dataset.activeIndex ?? -1);

      if (e.key === "ArrowDown" && items.length) {
        e.preventDefault();
        idx = (idx + 1) % items.length;
      } else if (e.key === "ArrowUp" && items.length) {
        e.preventDefault();
        idx = (idx - 1 + items.length) % items.length;
      } else if (e.key === "Escape") {
        hideIngredientSuggestions();
        return;
      } else if (e.key === "Enter") {
        // si hay item activo, tomarlo
        if (idx >= 0 && items[idx]) {
          e.preventDefault();
          prodSearch.value = items[idx].dataset.name;
          hideIngredientSuggestions();
          qty?.focus();
          return;
        }
        // si no hay activo, aceptar lo escrito si existe
        const name = prodSearch.value.trim();
        if (name && findProductByName(name)) {
          hideIngredientSuggestions();
          qty?.focus();
          return;
        }
        // si no existe, no hacemos nada
        return;
      } else {
        return; // otras teclas: no gestionar acá
      }

      // pintar foco activo
      if (box) {
        box.dataset.activeIndex = String(idx);
        items.forEach((el, i) => el.classList.toggle("is-active", i === idx));
      }
    });
  }

  // Ocultar si clickeás fuera
  document.addEventListener("click", (e) => {
    const within = e.target.closest("#ingredient-builder");
    if (!within) hideIngredientSuggestions();
  });

  // Buscar recetas por nombre
  const rSearch = $("#r-search");
  if (rSearch) {
    rSearch.addEventListener(
      "input",
      debounce((e) => {
        const q = e.target.value.trim().toLowerCase();
        ensureRecipeListVisibleRespectingToggle(); // por si estaba oculta
        if (!q) return renderRecipes(recipes, "all");
        const filtered = recipes.filter((r) =>
          r.name.toLowerCase().includes(q)
        );
        renderRecipes(filtered, "search");
      }, 150)
    );
  }

  // Add ingredient (usando el buscador #r-prod-search)
  addIngBtn.addEventListener("click", () => {
    const nameInput = prodSearch ? prodSearch.value : "";
    const productNameTyped = (nameInput ?? "").trim();
    const quantity = Number(qty.value);

    // Resolver nombre exacto (case-insensitive)
    let productName = null;
    if (productNameTyped) {
      const p = products.find(
        (x) => x.name.trim().toLowerCase() === productNameTyped.toLowerCase()
      );
      if (p) productName = p.name; // usa el nombre canónico
    }

    // Validaciones
    if (!productName) {
      // si no hay match exacto, no agregamos
      prodSearch?.focus();
      return;
    }
    if (!Number.isFinite(quantity) || quantity <= 0) {
      qty?.focus();
      return;
    }

    // Sumar si ya existe en el borrador (case-insensitive)
    const idx = recipeDraftIngredients.findIndex(
      (i) => i.productName.trim().toLowerCase() === productName.toLowerCase()
    );
    if (idx !== -1) {
      const sum = Number(recipeDraftIngredients[idx].quantity) + quantity;
      recipeDraftIngredients[idx].quantity = Number(sum.toFixed(3));
    } else {
      recipeDraftIngredients.push({ productName, quantity });
    }

    // UX: cerrar sugerencias, limpiar qty, re-render y foco
    hideIngredientSuggestions();
    qty.value = "";
    renderDraftIngredients();
    qty.focus();
  });

  // Crear receta desde el formulario
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const name = $("#r-name").value.trim();
    const steps = $("#r-steps").value.trim();

    const ok = addRecipe(name, steps, recipeDraftIngredients);
    if (ok) {
      saveRecipes();
      ensureRecipeListVisibleRespectingToggle();
      renderRecipes(recipes, "all");

      // reset del borrador y formulario
      recipeDraftIngredients = [];
      renderDraftIngredients();
      form.reset();
    }
  });
  // Toggle ocultar/mostrar lista de recetas
  const btnToggleRecipes = $("#btn-toggle-recipes");
  if (btnToggleRecipes) {
    btnToggleRecipes.addEventListener("click", () => {
      const list = $("#recipe-list");
      if (!list) return;

      // Alterna visibilidad con la clase reutilizable
      const isNowHidden = list.classList.toggle("is-hidden");

      // Accesibilidad + texto del botón
      btnToggleRecipes.setAttribute("aria-expanded", String(!isNowHidden));
      btnToggleRecipes.textContent = isNowHidden
        ? "☰ Show recipes"
        : "☰ Hide recipes";
    });
  }
}

//genera un id aleatorio para los productos

function generateId() {
  const letters = "abcdefghijklmnopqrstuvwxyz";
  const n = 16;
  // usa crypto si está disponible, sino fallback a Math.random
  const bytes =
    window.crypto && crypto.getRandomValues
      ? crypto.getRandomValues(new Uint8Array(n))
      : Array.from({ length: n }, () => Math.floor(Math.random() * 256));
  let id = "";
  for (let i = 0; i < n; i++) id += letters[bytes[i] % letters.length];
  return id;
}

// Busca un producto por nombre. Retorna el objeto o null.

function findProductByName(name) {
  const myName = (name ?? "").trim().toLowerCase();

  for (let i = 0; i < products.length; i++) {
    const myProduct = products[i];
    if (myProduct.name.toLowerCase() === myName) return myProduct;
  }
  return null;
}
function findProductById(id) {
  if (!id) return null;
  return products.find((p) => p.id === id) || null;
}

// Agregar un producto

function addProduct(name, unit, stock, minStock) {
  const myName = (name ?? "").trim();
  const myUnit = (unit ?? "").trim();

  if (myName.length < 2) {
    return false;
  }
  if (myUnit.length === 0) {
    return false;
  }
  const myStock = Number(stock);
  const myMinStock = Number(minStock);
  if (isNaN(myStock) || myStock < 0 || isNaN(myMinStock) || myMinStock < 0) {
    return false;
  }
  if (findProductByName(myName)) {
    return false;
  }

  const newProduct = {
    id: generateId(),
    name: myName,
    unit: myUnit,
    stock: myStock,
    minStock: myMinStock,
  };
  products.push(newProduct);

  return true;
}

function updateStock(idOrName, newStock) {
  const myStock = Number(newStock);
  if (!Number.isFinite(myStock) || myStock < 0) return false;

  let target = findProductById(idOrName);
  if (!target) target = findProductByName((idOrName ?? "").trim());
  if (!target) return false;

  target.stock = myStock;
  return true;
}

function getProductsToOrder() {
  const productsToOrder = [];
  for (let i = 0; i < products.length; i++) {
    const myProduct = products[i];
    if (myProduct.stock <= myProduct.minStock) {
      productsToOrder.push(myProduct);
    }
  }
  return productsToOrder;
}

function addRecipe(name, steps, ingredients) {
  const myName = (name ?? "").trim();
  const mySteps = (steps ?? "").trim();

  if (myName.length < 2) {
    return false;
  }
  if (!Array.isArray(ingredients) || ingredients.length === 0) {
    return false;
  }

  for (let i = 0; i < ingredients.length; i++) {
    const myIngredient = ingredients[i];
    if (!findProductByName(myIngredient.productName)) {
      return false;
    }
    if (isNaN(myIngredient.quantity) || myIngredient.quantity <= 0) {
      return false;
    }
  }

  const myRecipe = {
    id: generateId(),
    name: myName,
    steps: mySteps,
    ingredients,
  };
  recipes.push(myRecipe);

  return true;
}

function deleteRecipe(id) {
  const idx = recipes.findIndex((r) => r.id === id);
  if (idx !== -1) {
    recipes.splice(idx, 1);
    return true;
  }
  return false;
}

function deleteProduct(idOrName) {
  // probar por id
  let idx = products.findIndex((p) => p.id === idOrName);
  if (idx === -1) {
    // fallback por nombre (compat)
    const name = (idOrName ?? "").trim().toLowerCase();
    idx = products.findIndex((p) => p.name.trim().toLowerCase() === name);
  }
  if (idx === -1) return false;
  products.splice(idx, 1);
  return true;
}

// Delegación global (fase de captura) para que Cancel SIEMPRE funcione
(function bindGlobalRecipeCancel() {
  const container = document.querySelector("#recipe-list");
  if (!container) return;
  if (container.dataset.cancelBound === "1") return; // evita doble binding
  container.dataset.cancelBound = "1";

  container.addEventListener(
    "click",
    (e) => {
      const cancelBtn = e.target.closest(".edit-cancel");
      if (!cancelBtn) return;
      const card = cancelBtn.closest(".recipe-card");
      closeRecipeEditor(card);
    },
    true
  ); // <-- CAPTURE = true (clave)
})();

(function normalizeRecipeToggleOnLoad() {
  const list = document.querySelector("#recipe-list");
  const btn = document.querySelector("#btn-toggle-recipes");
  if (!list || !btn) return;

  const collapsed = list.classList.contains("is-hidden");
  btn.setAttribute("aria-expanded", String(!collapsed));
  btn.textContent = collapsed ? "☰ Show recipes" : "☰ Hide recipes";
})();

function showSection(idToShow) {
  // 1) Guardar scroll de la vista que estoy dejando
  if (__currentView) {
    __scrollMemory[__currentView] = window.scrollY || 0;
  }

  // 2) Mostrar/ocultar secciones
  const sections = [
    "products",
    "recipes",
    "daily",
    "prep",
    "orders",
    "frankies",
  ];
  sections.forEach((id) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.hidden = id !== idToShow;
  });

  // 3) Marcar link activo en el navbar
  const nav = document.getElementById("top-nav");
  if (nav) {
    nav.querySelectorAll("a").forEach((a) => {
      const active = a.getAttribute("href") === `#/${idToShow}`;
      a.setAttribute("aria-current", active ? "page" : "false");
    });
  }

  // 4) Marcar vista actual y restaurar scroll
  __currentView = idToShow;
  const y = __scrollMemory[idToShow] ?? 0;
  requestAnimationFrame(() => window.scrollTo(0, y));
}

function resolveRoute() {
  const hash = (location.hash || "#/products").replace(/^#\/?/, "");
  const allowed = [
    "products",
    "recipes",
    "daily",
    "prep",
    "orders",
    "frankies",
  ];
  const id = allowed.includes(hash) ? hash : "products";
  showSection(id);
}

window.addEventListener("hashchange", resolveRoute);

(function stickNavShadow() {
  const nav = document.getElementById("top-nav");
  if (!nav) return;
  const onScroll = () => nav.classList.toggle("is-stuck", window.scrollY > 2);
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();
})();

// Fallback de navegación por navbar: asegura cambiar de vista incluso si el hash no cambia
(function bindNavRouting() {
  const nav = document.getElementById("top-nav");
  if (!nav) return;

  nav.addEventListener("click", (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a) return;

    e.preventDefault(); // evitamos el salto por defecto
    const target = (a.getAttribute("href") || "#/products").replace(
      /^#\/?/,
      ""
    );
    const allowed = [
      "products",
      "recipes",
      "daily",
      "prep",
      "orders",
      "frankies",
    ];
    const id = allowed.includes(target) ? target : "products";

    // Si el hash cambia, dejamos que hashchange dispare showSection
    const newHash1 = `#/${id}`;
    const newHash2 = `#${id}`;
    if (location.hash !== newHash1 && location.hash !== newHash2) {
      location.hash = newHash1;
      return;
    }

    // Si el hash ya es el mismo (p. ej., hacés click de nuevo en el tab actual),
    // forzamos el cambio de vista igual para refrescar y restaurar scroll.
    showSection(id);
  });
})();

// Hamburger nav (abre/cierra el menú en mobile)
(function bindHamburgerNav() {
  const nav = document.getElementById("top-nav");
  const menu = document.getElementById("nav-menu");
  const btn = document.getElementById("btn-nav-toggle");
  if (!nav || !menu || !btn) return;

  const close = () => {
    nav.classList.remove("is-open");
    btn.setAttribute("aria-expanded", "false");
    btn.setAttribute("aria-label", "Open menu");
  };
  const open = () => {
    nav.classList.add("is-open");
    btn.setAttribute("aria-expanded", "true");
    btn.setAttribute("aria-label", "Close menu");
  };

  btn.addEventListener("click", () => {
    const willOpen = !nav.classList.contains("is-open");
    willOpen ? open() : close();
  });

  // Cerrar al elegir un link
  menu.addEventListener("click", (e) => {
    const a = e.target.closest("a");
    if (a) close();
  });

  // Cerrar al click fuera
  document.addEventListener("click", (e) => {
    if (!nav.contains(e.target)) close();
  });

  // Cerrar con Escape
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      close();
      btn.focus();
    }
  });

  // Al pasar a desktop, cerrar el menú
  const mq = window.matchMedia("(min-width: 721px)");
  mq.addEventListener("change", () => {
    if (mq.matches) close();
  });

  // También cerrá cuando cambie la ruta (hash), por si algo quedó abierto
  window.addEventListener("hashchange", close);
})();
