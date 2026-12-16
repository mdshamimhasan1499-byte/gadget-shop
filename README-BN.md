# Gadget Shop — Free Website Starter

এই প্রজেক্টে আছে:
- Public product catalog
- প্রতিটি product-এর আলাদা product page
- WhatsApp order message-এ নির্দিষ্ট product name, price ও link
- Admin login দিয়ে product add/edit/delete এবং featured নির্বাচন
- Netlify Edge Function দিয়ে product-specific social share preview (ছবি + নাম + দাম)

## যেগুলো আগে লাগবে
1. একটি Supabase account: https://supabase.com/
2. একটি Netlify account: https://www.netlify.com/
3. WhatsApp নম্বর (দেশের কোডসহ, শুধু সংখ্যা; যেমন 8801XXXXXXXXX)

## Step 1 — Supabase
1. Supabase-এ New project তৈরি করো।
2. SQL Editor খুলে `supabase-setup.sql`-এর সম্পূর্ণ কোড paste করে Run করো।
3. Authentication > Users থেকে নিজের admin email/password user তৈরি করো।
4. Project Settings > API থেকে Project URL এবং `anon`/publishable public key কপি করো।
5. প্রজেক্টের `config.js`-এ `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `WHATSAPP_NUMBER` বসাও।
   **কখনো service_role/secret key ওয়েবসাইটে বসাবে না।**

## Step 2 — Netlify
1. Netlify-এ account খুলে এই project-এর সব ফাইল GitHub repository-তে upload করো, তারপর Netlify-তে Import from Git করো।
   অথবা Netlify manual deploy-এ project folder deploy করো। Dynamic share preview-এর জন্য Edge Function deploy সমর্থিত Git-based deploy ব্যবহার করাই ভালো।
2. Site settings > Environment variables-এ এই variables যোগ করো:
   - `SUPABASE_URL` = Supabase Project URL
   - `SUPABASE_ANON_KEY` = Supabase anon/public key
3. Deploy করো। Netlify তোমাকে `your-site-name.netlify.app` লিংক দেবে।

## Step 3 — ব্যবহার
- `https://your-site-name.netlify.app/` = Public shop
- `https://your-site-name.netlify.app/admin.html` = Admin panel
- Admin login করে ছবি, নাম, দাম, description দিয়ে product save করো।
- Featured checkbox দিলে homepage-এ product থাকবে। সাধারণ homepage লিংক share করলে social preview description-এ সর্বোচ্চ ৪টি Featured product-এর নাম ও দাম দেখাবে; ছবিতে shop banner থাকবে।
- Product-এর social preview-সহ আলাদা share link: `https://your-site-name.netlify.app/share/PRODUCT_UUID`
- Normal product page: `https://your-site-name.netlify.app/product.html?id=PRODUCT_UUID`

## গুরুত্বপূর্ণ নোট
- WhatsApp নম্বর config.js-এ বসাতে হবে।
- Product-specific social preview-এর জন্য `/share/UUID` লিংক শেয়ার করবে। কিছু social app cache করে; ছবি/দাম পরিবর্তনের পর preview update হতে সময় লাগতে পারে।
- এই starter-এর database policy authenticated Supabase users-কে product edit করতে দেয়। Supabase Auth-এ শুধু নিজের admin user রাখবে; অন্য কাউকে account দেবে না।
- Free tiers-এর quota/limits থাকতে পারে; এগুলো provider-এর নীতির ওপর নির্ভর করে।
