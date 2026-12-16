const SUPABASE_CONFIG_PATH = "/config.js";

function escapeHtml(value = "") {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[char]);
}

function money(value) {
  return "৳" + Number(value || 0).toLocaleString("en-BD");
}

export default async (request, context) => {
  const url = new URL(request.url);

  // Only the public shop homepage needs the dynamic social preview.
  if (url.pathname !== "/" && url.pathname !== "/index.html") {
    return context.next();
  }

  const response = await context.next();
  const contentType = response.headers.get("content-type") || "";
  if (!response.ok || !contentType.includes("text/html")) return response;

  try {
    // Read the already-public browser configuration rather than duplicating keys.
    const configResponse = await fetch(new URL(SUPABASE_CONFIG_PATH, url.origin));
    if (!configResponse.ok) return response;
    const configText = await configResponse.text();

    const supabaseUrl = configText.match(/SUPABASE_URL:\s*"([^"]+)"/)?.[1];
    const anonKey = configText.match(/SUPABASE_ANON_KEY:\s*"([^"]+)"/)?.[1];
    if (!supabaseUrl || !anonKey) return response;

    const productsUrl = new URL("/rest/v1/products", supabaseUrl);
    productsUrl.searchParams.set("select", "name,price,original_price,image_url,featured,created_at");
    productsUrl.searchParams.set("order", "featured.desc,created_at.desc");
    productsUrl.searchParams.set("limit", "4");

    const productsResponse = await fetch(productsUrl, {
      headers: {
        apikey: anonKey,
        Authorization: "Bearer " + anonKey
      }
    });
    if (!productsResponse.ok) return response;

    const products = await productsResponse.json();
    const items = Array.isArray(products) ? products.slice(0, 4) : [];
    const summary = items.length
      ? "Latest products: " + items.map(p => `${p.name} — ${money(p.price)}`).join(" | ")
      : "Discover gadgets and order directly through WhatsApp.";

    // Open Graph crawlers generally use one image; show the latest product image
    // and list up to four products with prices in the preview description.
    const image = items.find(p => p.image_url)?.image_url || new URL("/assets/og-default.svg", url.origin).href;
    const html = await response.text();

    const replacements = {
      'property="og:title"': 'property="og:title"',
    };
    let updated = html
      .replace(/<meta\s+property="og:title"[^>]*>/i, `<meta property="og:title" content="Gadget Shop | Latest Gadgets">`)
      .replace(/<meta\s+property="og:description"[^>]*>/i, `<meta property="og:description" content="${escapeHtml(summary)}">`)
      .replace(/<meta\s+property="og:image"[^>]*>/i, `<meta property="og:image" content="${escapeHtml(image)}">`);

    if (!/<meta\s+property="og:url"/i.test(updated)) {
      updated = updated.replace("</head>", `<meta property="og:url" content="${escapeHtml(url.origin + "/")}">\n</head>`);
    }
    if (!/<meta\s+name="twitter:card"/i.test(updated)) {
      updated = updated.replace("</head>", '<meta name="twitter:card" content="summary_large_image">\n</head>');
    }

    const headers = new Headers(response.headers);
    headers.delete("content-length");
    headers.delete("content-encoding");
    headers.delete("etag");
    headers.set("cache-control", "public, max-age=0, s-maxage=300, stale-while-revalidate=600");
    headers.set("vary", "Accept");
    return new Response(updated, {
      status: response.status,
      statusText: response.statusText,
      headers
    });
  } catch (error) {
    console.error("Social preview generation failed:", error);
    return response;
  }
};
