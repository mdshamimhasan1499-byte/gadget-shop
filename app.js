
const cfg = window.SHOP_CONFIG || {};
const ready =
  cfg.SUPABASE_URL?.startsWith("https://") &&
  cfg.SUPABASE_ANON_KEY &&
  !cfg.SUPABASE_ANON_KEY.includes("PASTE_");

const db = ready
  ? supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY)
  : null;

document.getElementById("year").textContent = new Date().getFullYear();

const money = n => "৳" + Number(n || 0).toLocaleString("en-BD");

let allProducts = [];
let activeFilter = "all";

function escapeHtml(s = "") {
  return String(s).replace(/[&<>"']/g, c => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[c]));
}

function escapeAttr(s = "") {
  return escapeHtml(s);
}

function wa(p) {
  const msg =
    `Assalamu Alaikum, I want to order this product.\n` +
    `Product: ${p.name}\n` +
    `Price: ${money(p.price)}\n` +
    `Product link: ${location.origin}/product.html?id=${encodeURIComponent(p.id)}`;

  return `https://wa.me/${(cfg.WHATSAPP_NUMBER || "").replace(/\D/g, "")}?text=${encodeURIComponent(msg)}`;
}

function card(p) {
  const productUrl = `/product.html?id=${encodeURIComponent(p.id)}`;

  return `
    <article class="card">
      <a class="photo-link" href="${productUrl}">
        <img
          src="${escapeAttr(p.image_url || "/assets/og-default.svg")}"
          alt="${escapeAttr(p.name)}"
          loading="lazy"
        >
      </a>
      <div class="card-body">
        ${p.featured ? '<p class="eyebrow">★ FEATURED</p>' : ""}
        <h3>${escapeHtml(p.name)}</h3>
        <p class="price">${money(p.price)}</p>
        <p class="desc">${escapeHtml(p.description || "")}</p>
        <div class="card-actions">
          <a class="button" href="${wa(p)}" target="_blank" rel="noopener">
            Order on WhatsApp
          </a>
          <button class="share secondary" type="button"
            data-url="${location.origin}${productUrl}">
            Share
          </button>
        </div>
      </div>
    </article>
  `;
}

function renderProducts() {
  const grid = document.getElementById("productsGrid");
  const search = document.getElementById("productSearch").value
    .trim()
    .toLowerCase();

  let filtered = allProducts.filter(p => {
    const matchesSearch =
      String(p.name || "").toLowerCase().includes(search) ||
      String(p.description || "").toLowerCase().includes(search);

    const matchesFilter =
      activeFilter === "all" || Boolean(p.featured);

    return matchesSearch && matchesFilter;
  });

  document.getElementById("count").textContent =
    `${filtered.length} products`;

  document.getElementById("noResults").classList.toggle(
    "hidden",
    filtered.length !== 0
  );

  grid.innerHTML = filtered.length
    ? filtered.map(card).join("")
    : "";

  grid.querySelectorAll(".share").forEach(button => {
    button.addEventListener("click", async () => {
      const url = button.dataset.url;

      try {
        if (navigator.share) {
          await navigator.share({
            title: "Gadget Shop product",
            url
          });
        } else {
          await navigator.clipboard.writeText(url);
          button.textContent = "Copied!";
        }
      } catch (error) {
        if (error.name !== "AbortError") {
          alert("Could not share the product link.");
        }
      }
    });
  });
}

async function load() {
  const grid = document.getElementById("productsGrid");

  if (!db) {
    grid.innerHTML =
      '<div class="empty">Website setup is not finished. Check config.js.</div>';
    return;
  }

  const { data, error } = await db
    .from("products")
    .select("*")
    .order("featured", { ascending: false })
    .order("created_at", { ascending: false });

  if (error) {
    grid.innerHTML =
      '<div class="empty">Could not load products. Check Supabase setup.</div>';
    return;
  }

  allProducts = data || [];
  renderProducts();
}

document.getElementById("productSearch").addEventListener("input", renderProducts);

document.querySelectorAll(".filter-btn").forEach(button => {
  button.addEventListener("click", () => {
    activeFilter = button.dataset.filter;

    document.querySelectorAll(".filter-btn").forEach(item => {
      item.classList.toggle("active", item === button);
    });

    renderProducts();
  });
});

load();
