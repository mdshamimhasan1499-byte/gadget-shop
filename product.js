const cfg=window.SHOP_CONFIG||{},ready=cfg.SUPABASE_URL?.startsWith("https://")&&cfg.SUPABASE_ANON_KEY&&!cfg.SUPABASE_ANON_KEY.includes("PASTE_"),db=ready?supabase.createClient(cfg.SUPABASE_URL,cfg.SUPABASE_ANON_KEY):null;
document.getElementById("year").textContent=new Date().getFullYear();
const money=n=>"৳"+Number(n||0).toLocaleString("en-BD"),id=new URLSearchParams(location.search).get("id");
const esc=s=>String(s||"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
async function run(){let root=document.getElementById("product-detail");if(!db||!id){root.innerHTML='<div class="empty">Product not found or website setup is incomplete.</div>';return}
let {data:p,error}=await db.from("products").select("*").eq("id",id).maybeSingle();if(error||!p){root.innerHTML='<div class="empty">Product not found.</div>';return}
document.title=p.name+" | Gadget Shop";
let msg=`Assalamu Alaikum, I want to order this product.\nProduct: ${p.name}\nPrice: ${money(p.price)}${p.original_price>p.price?` (Original price: ${money(p.original_price)})`:""}\nProduct link: ${location.href}`;
root.innerHTML=`<section class="detail"><img src="${esc(p.image_url||'/assets/og-default.svg')}" alt="${esc(p.name)}"><div><p class="eyebrow">PRODUCT DETAILS</p><h1>${esc(p.name)}</h1><p class="detail-price">${money(p.price)} ${p.original_price>p.price?`<del class="detail-old-price">${money(p.original_price)}</del><span class="discount-badge">${Math.round((1-p.price/p.original_price)*100)}% OFF</span>`:""}</p><p>${esc(p.description||"")}</p><a class="button big" target="_blank" rel="noopener" href="https://wa.me/${(cfg.WHATSAPP_NUMBER||"").replace(/\D/g,"")}?text=${encodeURIComponent(msg)}">Order this product on WhatsApp</a><p class="hint">Share this page link to show this product.</p></div></section>`;
}
run();