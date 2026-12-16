import sharp from "sharp";

const escapeXml = (value = "") => String(value).replace(/[&<>"']/g, c => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;"
})[c]);
const money = value => "৳" + Number(value || 0).toLocaleString("en-BD");

async function getProducts(origin) {
  const configResponse = await fetch(new URL("/config.js", origin));
  if (!configResponse.ok) throw new Error("Could not read shop configuration");
  const configText = await configResponse.text();
  const supabaseUrl = configText.match(/SUPABASE_URL:\s*"([^"]+)"/)?.[1];
  const anonKey = configText.match(/SUPABASE_ANON_KEY:\s*"([^"]+)"/)?.[1];
  if (!supabaseUrl || !anonKey) throw new Error("Supabase public configuration is missing");
  const endpoint = new URL("/rest/v1/products", supabaseUrl);
  endpoint.searchParams.set("select", "name,price,original_price,image_url,featured,created_at");
  endpoint.searchParams.set("order", "featured.desc,created_at.desc");
  endpoint.searchParams.set("limit", "4");
  const response = await fetch(endpoint, {
    headers: { apikey: anonKey },
    signal: AbortSignal.timeout(9000)
  });
  if (!response.ok) throw new Error("Could not load products");
  const data = await response.json();
  return Array.isArray(data) ? data.slice(0, 4) : [];
}

function cardSvg(product, index, x, y) {
  const name = escapeXml(String(product.name || "Gadget").slice(0, 36));
  const price = escapeXml(money(product.price));
  const hasDiscount = Number(product.original_price) > Number(product.price);
  const oldPrice = hasDiscount
    ? '<text x="0" y="0" font-size="19" fill="#9BAEC8" text-decoration="line-through">' + escapeXml(money(product.original_price)) + '</text>'
    : "";
  const discount = hasDiscount
    ? '<rect x="395" y="118" width="112" height="34" rx="17" fill="#FFD36A"/><text x="451" y="141" text-anchor="middle" font-size="16" font-weight="800" fill="#071426">' + Math.round((1 - Number(product.price) / Number(product.original_price)) * 100) + '% OFF</text>'
    : "";
  return '<g transform="translate(' + x + ' ' + y + ')">' +
    '<rect width="540" height="190" rx="22" fill="#10243A" stroke="#28445F" stroke-width="2"/>' +
    '<rect x="18" y="18" width="158" height="154" rx="15" fill="#18334D"/>' +
    '<text x="197" y="56" font-size="23" font-weight="700" fill="#FFFFFF">' + name + '</text>' +
    '<text x="197" y="104" font-size="31" font-weight="800" fill="#43E5C5">' + price + '</text>' +
    '<g transform="translate(197 137)">' + oldPrice + '</g>' + discount +
    '<text x="197" y="169" font-size="14" fill="#9BAEC8">GADGET SHOP  •  PRODUCT ' + (index + 1) + '</text></g>';
}

async function fetchProductImage(url) {
  if (!url || !/^https:\/\//i.test(url)) return null;
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(7000) });
    if (!response.ok) return null;
    const bytes = Buffer.from(await response.arrayBuffer());
    if (bytes.length > 8 * 1024 * 1024) return null;
    return await sharp(bytes).rotate().resize(158, 154, {
      fit: "contain", background: "#18334D"
    }).png().toBuffer();
  } catch {
    return null;
  }
}

export default async (request) => {
  try {
    const origin = new URL(request.url).origin;
    const products = await getProducts(origin);
    const cards = products.length ? products : [
      { name: "New gadgets arriving soon", price: 0 },
      { name: "Explore Gadget Shop", price: 0 }
    ];
    const positions = [[40, 150], [620, 150], [40, 370], [620, 370]];
    const svg = [
      '<svg width="1200" height="630" xmlns="http://www.w3.org/2000/svg">',
      '<defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#071426"/><stop offset="1" stop-color="#10243A"/></linearGradient></defs>',
      '<rect width="1200" height="630" fill="url(#bg)"/><circle cx="1100" cy="30" r="220" fill="#18334D" opacity=".35"/>',
      '<text x="42" y="67" font-size="43" font-weight="900" letter-spacing="2" fill="#FFFFFF">GADGET SHOP</text>',
      '<text x="44" y="108" font-size="20" letter-spacing="3" fill="#43E5C5">LATEST GADGETS • GREAT FINDS</text>',
      '<rect x="1000" y="45" width="156" height="45" rx="22" fill="#FFD36A"/><text x="1078" y="74" text-anchor="middle" font-size="18" font-weight="800" fill="#071426">SHOP NOW</text>',
      cards.slice(0, 4).map((p, i) => cardSvg(p, i, positions[i][0], positions[i][1])).join(""),
      '<text x="600" y="612" text-anchor="middle" font-size="16" fill="#9BAEC8">Order directly on WhatsApp  •  gadget-shop-1944.netlify.app</text>',
      '</svg>'
    ].join("");
    const overlays = [];
    for (let i = 0; i < Math.min(cards.length, 4); i++) {
      const image = await fetchProductImage(cards[i].image_url);
      if (image) overlays.push({
        input: image, left: positions[i][0] + 18, top: positions[i][1] + 18
      });
    }
    const output = await sharp(Buffer.from(svg))
      .composite(overlays)
      .jpeg({ quality: 82, mozjpeg: true })
      .toBuffer();
    return new Response(output, {
      status: 200,
      headers: {
        "content-type": "image/jpeg",
        "cache-control": "public, max-age=0, s-maxage=300, stale-while-revalidate=600",
        "content-length": String(output.length)
      }
    });
  } catch (error) {
    console.error("Gadget Shop OG image failed:", error);
    const fallback = '<svg width="1200" height="630" xmlns="http://www.w3.org/2000/svg"><rect width="1200" height="630" fill="#071426"/><text x="600" y="280" text-anchor="middle" font-size="64" font-weight="bold" fill="#fff">GADGET SHOP</text><text x="600" y="350" text-anchor="middle" font-size="28" fill="#43E5C5">Latest gadgets • Order on WhatsApp</text></svg>';
    const output = await sharp(Buffer.from(fallback)).jpeg({ quality: 82 }).toBuffer();
    return new Response(output, {
      status: 200,
      headers: { "content-type": "image/jpeg", "cache-control": "public, max-age=300" }
    });
  }
};
