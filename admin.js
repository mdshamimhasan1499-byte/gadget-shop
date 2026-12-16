const cfg=window.SHOP_CONFIG||{},ready=cfg.SUPABASE_URL?.startsWith("https://")&&cfg.SUPABASE_ANON_KEY&&!cfg.SUPABASE_ANON_KEY.includes("PASTE_"),db=ready?supabase.createClient(cfg.SUPABASE_URL,cfg.SUPABASE_ANON_KEY):null;
const $=id=>document.getElementById(id),note=t=>$("notice").textContent=t, money=n=>"৳"+Number(n||0).toLocaleString("en-BD");
function esc(s=""){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function clearForm(){$("product-form").reset();$("pid").value="";$("form-title").textContent="Add a product"}
async function session(){if(!db){note("আগে config.js-এ Supabase URL ও anon key বসাও।");return}let {data}=await db.auth.getSession();$("login-box").classList.toggle("hidden",!!data.session);$("manager").classList.toggle("hidden",!data.session);if(data.session)loadProducts()}
$("login-form").onsubmit=async e=>{e.preventDefault();let {error}=await db.auth.signInWithPassword({email:$("email").value,password:$("password").value});note(error?error.message:"Signed in.");session()};
$("logout").onclick=async()=>{await db.auth.signOut();session()};
$("reset").onclick=clearForm;
$("product-form").onsubmit=async e=>{e.preventDefault();let id=$("pid").value,name=$("name").value.trim(),price=Number($("price").value),originalPrice=$("original-price").value===""?null:Number($("original-price").value),description=$("description").value,featured=$("featured").checked,image_url="";
if(!name||price<0)return note("Name and valid price are required.");
if(originalPrice!==null&&originalPrice<=price)return note("Original price must be greater than selling price.");
let file=$("photo").files[0];if(file){let ext=(file.name.split(".").pop()||"jpg").toLowerCase(),path=`${crypto.randomUUID()}.${ext}`;let {error}=await db.storage.from("product-images").upload(path,file,{upsert:false});if(error)return note("Photo upload failed: "+error.message);image_url=db.storage.from("product-images").getPublicUrl(path).data.publicUrl}
let old={};if(id){let r=await db.from("products").select("image_url").eq("id",id).single();old=r.data||{}}
let row={name,price,original_price:originalPrice,description,featured,...(image_url?{image_url}:{...(!id?{image_url:""}:{})})};
let result=id?await db.from("products").update(row).eq("id",id):await db.from("products").insert(row);
if(result.error)return note(result.error.message);note("Product saved.");clearForm();loadProducts()};
async function loadProducts(){let {data,error}=await db.from("products").select("*").order("created_at",{ascending:false});if(error)return note(error.message);
$("admin-products").innerHTML=(data||[]).map(p=>`<div class="admin-item"><img src="${esc(p.image_url||'/assets/og-default.svg')}"><div class="grow"><b>${esc(p.name)}</b><span>${money(p.price)} ${p.original_price>p.price?" · Was "+money(p.original_price):""} ${p.featured?" · Featured":""}</span><a href="/product.html?id=${p.id}" target="_blank">Open product link</a></div><button class="secondary edit" data-id="${p.id}">Edit</button><button class="danger delete" data-id="${p.id}">Delete</button></div>`).join("")||"No products yet.";
$("admin-products").querySelectorAll(".edit").forEach(b=>b.onclick=async()=>{let p=data.find(x=>x.id===b.dataset.id);$("pid").value=p.id;$("name").value=p.name;$("price").value=p.price;$("original-price").value=p.original_price??"";$("description").value=p.description||"";$("featured").checked=!!p.featured;$("form-title").textContent="Edit product";window.scrollTo({top:0,behavior:"smooth"})});
$("admin-products").querySelectorAll(".delete").forEach(b=>b.onclick=async()=>{if(!confirm("Delete this product?"))return;let {error}=await db.from("products").delete().eq("id",b.dataset.id);note(error?error.message:"Product deleted.");loadProducts()})}
if(db)db.auth.onAuthStateChange(()=>session());session();