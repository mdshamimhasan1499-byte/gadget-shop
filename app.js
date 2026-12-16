const cfg=window.SHOP_CONFIG||{}, ready=cfg.SUPABASE_URL?.startsWith("https://")&&cfg.SUPABASE_ANON_KEY&&!cfg.SUPABASE_ANON_KEY.includes("PASTE_");
const db=ready?supabase.createClient(cfg.SUPABASE_URL,cfg.SUPABASE_ANON_KEY):null;
document.getElementById("year").textContent=new Date().getFullYear();
const money=n=>"৳"+Number(n||0).toLocaleString("en-BD");
function card(p){return `<article class="card"><a class="photo-link" href="/product.html?id=${encodeURIComponent(p.id)}"><img src="${escapeAttr(p.image_url||'/assets/og-default.svg')}" alt="${escapeAttr(p.name)}" loading="lazy"></a><div class="card-body"><h3>${escapeHtml(p.name)}</h3><p class="price">${money(p.price)}</p><p class="desc">${escapeHtml(p.description||"")}</p><div class="card-actions"><a class="button" href="${wa(p)}" target="_blank" rel="noopener">Order on WhatsApp</a><button class="share secondary" data-url="${location.origin}/product.html?id=${encodeURIComponent(p.id)}">Share</button></div></div></article>`}
function wa(p){let msg=`Assalamu Alaikum, I want to order this product.\nProduct: ${p.name}\nPrice: ${money(p.price)}\nProduct link: ${location.origin}/product.html?id=${p.id}`;return `https://wa.me/${(cfg.WHATSAPP_NUMBER||"").replace(/\D/g,"")}?text=${encodeURIComponent(msg)}`}
function escapeHtml(s=""){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function escapeAttr(s=""){return escapeHtml(s)}
async function load(){let el=document.getElementById("products");if(!db){el.innerHTML='<div class="empty">Website setup is not finished yet. Add Supabase details in <b>config.js</b>.</div>';return}
let {data,error}=await db.from("products").select("*").order("featured",{ascending:false}).order("created_at",{ascending:false});
if(error){el.innerHTML='<div class="empty">Could not load products. Check Supabase setup.</div>';return}
document.getElementById("count").textContent=`${data.length} products`;
el.innerHTML=data.length?data.map(card).join(""):'<div class="empty">No products yet. Add your first product from Admin.</div>';
el.querySelectorAll(".share").forEach(b=>b.onclick=async()=>{let u=b.dataset.url;if(navigator.share)await navigator.share({title:"Gadget Shop product",url:u});else{await navigator.clipboard.writeText(u);b.textContent="Copied!"}});
}
load();