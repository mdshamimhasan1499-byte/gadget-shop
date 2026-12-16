
const config = window.SHOP_CONFIG;

const shopDB = window.supabase.createClient(
  config.SUPABASE_URL,
  config.SUPABASE_ANON_KEY
);

const grid = document.getElementById("productsGrid");
const searchInput = document.getElementById("productSearch");
const noResults = document.getElementById("noResults");
const count = document.getElementById("count");

let allProducts = [];
let activeFilter = "all";

const whatsappNumber = String(config.WHATSAPP_NUMBER || "8801608211884")
  .replace(/\D/g, "");

function escapeHTML(value = "") {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]);
}

function orderLink(product) {
  const message = `Hello, I want to order:\nProduct: ${product.name}\nPrice: ৳${product.price}${product.original_price > product.price ? ` (Original price: ৳${product.original_price})` : ""}\n${location.origin}/product.html?id=${product.id}`;
  return `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(message)}`;
}

function shareProduct(product) {
  const url = `${location.origin}/product.html?id=${product.id}`;
  const text = `${product.name} - ৳${product.price}\n${url}`;

  if (navigator.share) {
    navigator.share({
      title: product.name,
      text,
      url
    }).catch(() => {});
  } else if (navigator.clipboard) {
    navigator.clipboard.writeText(text)
      .then(() => alert("Product link copied!"))
      .catch(() => alert(text));
  } else {
    alert(text);
  }
}

function productCard(product) {
  const name = escapeHTML(product.name);
  const description = escapeHTML(product.description || "");
  const image = escapeHTML(product.image_url || "");
  const price = Number(product.price || 0);
  const originalPrice = Number(product.original_price || 0);
  const hasDiscount = originalPrice > price;
  const discount = hasDiscount ? Math.round((1 - price / originalPrice) * 100) : 0;

  return `
    <article class="product-card">
      <a class="product-image" href="product.html?id=${encodeURIComponent(product.id)}">
        ${product.featured ? '<span class="featured-badge">Featured</span>' : ""}
        <img src="${image}" alt="${name}" loading="lazy"
          onerror="this.style.display='none'">
      </a>

      <div class="product-info">
        <h3>${name}</h3>
        <p>${description}</p>

        <div class="product-bottom">
          <div class="price-stack"><strong>৳${price.toLocaleString("en-BD")}</strong>${hasDiscount ? `<del>৳${originalPrice.toLocaleString("en-BD")}</del><span class="discount-badge">${discount}% OFF</span>` : ""}</div>
          <div class="product-actions">
            <button class="share-btn" type="button"
              data-share="${escapeHTML(product.id)}">Share</button>
            <a class="order-btn" href="${orderLink(product)}"
              target="_blank" rel="noopener">Order</a>
          </div>
        </div>
      </div>
    </article>
  `;
}

function renderProducts() {
  const search = (searchInput?.value || "").toLowerCase().trim();

  const filtered = allProducts.filter(product => {
    const matchesSearch =
      `${product.name} ${product.description || ""}`
        .toLowerCase().includes(search);

    const matchesFilter =
      activeFilter === "all" || product.featured === true;

    return matchesSearch && matchesFilter;
  });

  grid.innerHTML = filtered.map(productCard).join("");

  if (count) count.textContent = filtered.length;
  if (noResults) noResults.hidden = filtered.length > 0;

  grid.querySelectorAll("[data-share]").forEach(button => {
    button.addEventListener("click", () => {
      const product = allProducts.find(
        item => String(item.id) === button.dataset.share
      );
      if (product) shareProduct(product);
    });
  });
}

async function loadProducts() {
  grid.innerHTML = '<p class="loading">Loading products...</p>';

  const { data, error } = await shopDB
    .from("products")
    .select("*")
    .order("featured", { ascending: false })
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Product loading error:", error);
    grid.innerHTML = '<p>Could not load products. Please refresh.</p>';
    return;
  }

  allProducts = data || [];
  renderProducts();
}

searchInput?.addEventListener("input", renderProducts);

document.querySelectorAll("[data-filter]").forEach(button => {
  button.addEventListener("click", () => {
    activeFilter = button.dataset.filter;

    document.querySelectorAll("[data-filter]").forEach(item => {
      item.classList.toggle("active", item === button);
    });

    renderProducts();
  });
});

const year = document.getElementById("year");
if (year) year.textContent = new Date().getFullYear();

loadProducts();
