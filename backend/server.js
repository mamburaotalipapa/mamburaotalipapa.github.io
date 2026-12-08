require('dotenv').config();
const express = require('express');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const firestoreData = require('./firestore-data');

const app = express();
const PORT = Number(process.env.PORT || 3000);
const ROOT = path.resolve(__dirname, '..');
const DATA_DIR = path.join(__dirname, 'data');
const ORDERS_FILE = path.join(DATA_DIR, 'orders.json');
const PRODUCTS_FILE = path.join(DATA_DIR, 'products.json');
const CATEGORIES_FILE = path.join(DATA_DIR, 'categories.json');
const CATALOG_META_FILE = path.join(DATA_DIR, 'catalog-meta.json');
const INVENTORY_MOVEMENTS_FILE = path.join(DATA_DIR, 'inventory-movements.json');
const STORE_SETTINGS_FILE = path.join(DATA_DIR, 'store-settings.json');
const RIDERS_FILE = path.join(DATA_DIR, 'riders.json');
const PROMOTIONS_FILE = path.join(DATA_DIR, 'promotions.json');
const CUSTOMER_ACCOUNTS_FILE = path.join(DATA_DIR, 'customer-accounts.json');
const CUSTOMER_SESSIONS_FILE = path.join(DATA_DIR, 'customer-sessions.json');
const REVIEWS_FILE = path.join(DATA_DIR, 'reviews.json');
const customerSessions = new Map();
const PRODUCT_IMAGES_DIR = path.join(ROOT, 'uploads', 'product-images');
const PROMO_BANNERS_DIR = path.join(ROOT, 'uploads', 'promo-banners');
fs.mkdirSync(PRODUCT_IMAGES_DIR, { recursive: true });
fs.mkdirSync(PROMO_BANNERS_DIR, { recursive: true });
fs.mkdirSync(DATA_DIR, { recursive: true });
if (!fs.existsSync(ORDERS_FILE)) fs.writeFileSync(ORDERS_FILE, '[]', 'utf8');
if (!fs.existsSync(PRODUCTS_FILE)) fs.writeFileSync(PRODUCTS_FILE, '[]', 'utf8');
if (!fs.existsSync(CATEGORIES_FILE)) fs.writeFileSync(CATEGORIES_FILE, '[]', 'utf8');
if (!fs.existsSync(CATALOG_META_FILE)) fs.writeFileSync(CATALOG_META_FILE, JSON.stringify({ initialized: false }, null, 2), 'utf8');
if (!fs.existsSync(INVENTORY_MOVEMENTS_FILE)) fs.writeFileSync(INVENTORY_MOVEMENTS_FILE, '[]', 'utf8');
if (!fs.existsSync(STORE_SETTINGS_FILE)) fs.writeFileSync(STORE_SETTINGS_FILE, JSON.stringify({storeName:"Karen's FreshPalengke",description:'Online Talipapa & Grocery — sariwa, sulit at convenient.',contactNumber:'',address:'',operatingHours:'',deliveryFee:0,freeDeliveryMinimum:0,minimumOrder:0,deliveryAreas:[{"name": "Barangay Payompon", "fee": 0, "active": false}, {"name": "Barangay 1", "fee": 0, "active": false}, {"name": "Barangay 2", "fee": 0, "active": false}, {"name": "Barangay 3", "fee": 0, "active": false}, {"name": "Barangay 4", "fee": 0, "active": false}, {"name": "Barangay 5", "fee": 0, "active": false}, {"name": "Barangay 6", "fee": 0, "active": false}, {"name": "Barangay 7", "fee": 0, "active": false}, {"name": "Barangay 8", "fee": 0, "active": false}, {"name": "Barangay Tayamaan", "fee": 0, "active": false}, {"name": "GCFI", "fee": 0, "active": false}],municipality:'Mamburao',acceptOrders:true}, null, 2), 'utf8');
if (!fs.existsSync(RIDERS_FILE)) fs.writeFileSync(RIDERS_FILE, '[]', 'utf8');
if (!fs.existsSync(PROMOTIONS_FILE)) fs.writeFileSync(PROMOTIONS_FILE, '[]', 'utf8');
if (!fs.existsSync(CUSTOMER_ACCOUNTS_FILE)) fs.writeFileSync(CUSTOMER_ACCOUNTS_FILE, '[]', 'utf8');
if (!fs.existsSync(CUSTOMER_SESSIONS_FILE)) fs.writeFileSync(CUSTOMER_SESSIONS_FILE, '{}', 'utf8');
if (!fs.existsSync(REVIEWS_FILE)) fs.writeFileSync(REVIEWS_FILE, '[]', 'utf8');

function readJsonFile(file, fallback) { try { const value = JSON.parse(fs.readFileSync(file, 'utf8')); return value ?? fallback; } catch { return fallback; } }
async function getFirestoreRowsWithLegacy(collection, file) { const rows=await firestoreData.getRows(collection); if(rows.length)return rows; const legacy=readJsonFile(file,[]); if(Array.isArray(legacy)&&legacy.length){const keyOf=collection==='promotions'?(x=>x.id):(x=>x.id); await firestoreData.upsertRows(collection,legacy,keyOf); return legacy;} return []; }
function readProducts() { const value = readJsonFile(PRODUCTS_FILE, []); return Array.isArray(value) ? value : []; }
function writeProducts(products) { fs.writeFileSync(PRODUCTS_FILE, JSON.stringify(products, null, 2), 'utf8'); }
function readCategories() { const value = readJsonFile(CATEGORIES_FILE, []); return Array.isArray(value) ? value : []; }
function writeCategories(categories) { fs.writeFileSync(CATEGORIES_FILE, JSON.stringify(categories, null, 2), 'utf8'); }
function normalizeCategories(input) {
  if (!Array.isArray(input) || input.length > 100) throw new Error('Invalid product categories.');
  const seen = new Set();
  return input.map(item => { const name = String(item?.name || '').trim(); const icon = String(item?.icon || '📦').trim().slice(0, 8); const key = name.toLowerCase(); if (!name || name.length > 80 || seen.has(key)) throw new Error('May invalid o duplicate na product category.'); seen.add(key); return { name, icon: icon || '📦' }; });
}
function readCatalogMeta() { const value = readJsonFile(CATALOG_META_FILE, { initialized: false }); return value && typeof value === 'object' ? value : { initialized: false }; }
function writeCatalogMeta(meta) { fs.writeFileSync(CATALOG_META_FILE, JSON.stringify(meta, null, 2), 'utf8'); }
function readInventoryMovements() { const value = readJsonFile(INVENTORY_MOVEMENTS_FILE, []); return Array.isArray(value) ? value : []; }
function writeInventoryMovements(items) { fs.writeFileSync(INVENTORY_MOVEMENTS_FILE, JSON.stringify(items, null, 2), 'utf8'); }

// Commit related JSON records together. If any rename fails, restore the original
// files so an order cannot be saved without its stock change (or vice versa).
function writeJsonTransaction(entries) {
  const staged = [];
  const originals = new Map();
  try {
    for (const [file, value] of entries) {
      originals.set(file, fs.existsSync(file) ? fs.readFileSync(file) : null);
      const temp = `${file}.${process.pid}.${crypto.randomBytes(6).toString('hex')}.tmp`;
      fs.writeFileSync(temp, JSON.stringify(value, null, 2), 'utf8');
      staged.push({ file, temp });
    }
    for (const item of staged) fs.renameSync(item.temp, item.file);
  } catch (error) {
    for (const item of staged) {
      try { if (fs.existsSync(item.temp)) fs.unlinkSync(item.temp); } catch {}
    }
    for (const [file, original] of originals) {
      try { if (original === null) { if (fs.existsSync(file)) fs.unlinkSync(file); } else fs.writeFileSync(file, original); } catch (rollbackError) { console.error('[Inventory transaction] rollback failed:', rollbackError.message); }
    }
    throw error;
  }
}
function normalizeProducts(input) {
  if (!Array.isArray(input) || input.length > 1000) throw new Error('Invalid product catalog.');
  const seen = new Set();
  return input.map(item => {
    const id = Number(item?.id), name = String(item?.name || '').trim(), cat = String(item?.cat || '').trim();
    const stock = Number(item?.stock);
    if (!Number.isSafeInteger(id) || id < 1 || seen.has(id) || !name || name.length > 120 || !cat || cat.length > 80 || !Number.isFinite(stock) || stock < 0 || stock > 100000000) throw new Error('May invalid na product details o stock quantity.');
    seen.add(id);
    const opts = Array.isArray(item.opts) ? item.opts.map(o => [String(o?.[0] || '').trim().slice(0, 100), Number(o?.[1])]).filter(o => o[0] && Number.isFinite(o[1]) && o[1] >= 0) : [];
    const active = item.active !== false;
    if (active && !opts.length) throw new Error(`Maglagay ng valid selling option at presyo para sa ${name}, o markahan muna itong unavailable.`);
    return { ...item, active, id, name, cat, stock, stockUnit: String(item.stockUnit || ((item.unit === 'weight' || item.unit === 'rice') ? 'kg' : (item.unit === 'pack' ? 'pcs' : (item.unit === 'mixed' ? 'kg' : 'units')))).slice(0, 24), lowStockThreshold: Number.isFinite(Number(item.lowStockThreshold)) && Number(item.lowStockThreshold) >= 0 ? Number(item.lowStockThreshold) : 5, opts };
  });
}
function readOrders() { try { const data = JSON.parse(fs.readFileSync(ORDERS_FILE, 'utf8')); return Array.isArray(data) ? data : []; } catch { return []; } }
function writeOrders(orders) { fs.writeFileSync(ORDERS_FILE, JSON.stringify(orders, null, 2), 'utf8'); }
function makeOrderId() { return `FP-${Date.now().toString().slice(-8)}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`; }
function productStockUnit(product) {
  return String(product.stockUnit || ((product.unit === 'weight' || product.unit === 'rice' || product.unit === 'mixed') ? 'kg' : (product.unit === 'pack' ? 'pcs' : 'units'))).toLowerCase();
}
function customerStockUnitLabel(unit) {
  const value = String(unit || '').toLowerCase();
  if (value === 'kg' || value === 'kilo' || value === 'kilos') return 'kilo';
  if (value === 'pcs' || value === 'pc' || value === 'piece' || value === 'pieces' || value === 'units' || value === 'unit') return 'piraso';
  if (value === 'pack' || value === 'packs') return 'pakete';
  return String(unit || 'piraso');
}
function customerStockQuantity(value) {
  return Number(Number(value).toFixed(3)).toString();
}
function parseWeightKg(label) {
  let value = String(label || '').toLowerCase().replace(/¼/g, '0.25').replace(/½/g, '0.5').replace(/¾/g, '0.75').replace(/,/g, '.');
  const gram = value.match(/(\d+(?:\.\d+)?)\s*(?:g|gram|grams)\b/);
  if (gram) return Number(gram[1]) / 1000;
  const kilo = value.match(/(\d+(?:\.\d+)?)\s*(?:kg|kilo|kilos|kilogram|kilograms)\b/);
  if (kilo) return Number(kilo[1]);
  const sack = value.match(/(\d+(?:\.\d+)?)\s*(?:kaban|sako|sack)\b/);
  if (sack) return Number(sack[1]) * 25;
  return null;
}
function estimateKgPerOption(product, optionLabel, optionPrice) {
  const direct = parseWeightKg(optionLabel);
  if (direct !== null && direct > 0) return { kg: direct, estimated: false };
  // Legacy mixed products have piece/tingi options priced alongside a per-kilo option.
  // Use the configured per-kilo selling price as a clearly marked estimate when no
  // physical weight is encoded in the option label.
  const rates = (Array.isArray(product.opts) ? product.opts : []).map(option => {
    const kg = parseWeightKg(option?.[0]);
    const price = Number(option?.[1]);
    return kg > 0 && Number.isFinite(price) && price > 0 ? price / kg : null;
  }).filter(rate => Number.isFinite(rate) && rate > 0);
  if (rates.length && Number(optionPrice) > 0) {
    rates.sort((a,b) => a-b);
    const perKgPrice = rates[Math.floor(rates.length / 2)];
    return { kg: Number(optionPrice) / perKgPrice, estimated: true };
  }
  return null;
}
function calculateOrderStockNeeds(lineItems, products) {
  const needs = new Map();
  for (const line of lineItems) {
    const product = products.find(item => Number(item.id) === Number(line?.id));
    if (!product) throw new Error('May produktong wala na sa catalog. I-refresh ang store at subukan muli.');
    const label = String(line.option || '').trim();
    const option = (Array.isArray(product.opts) ? product.opts : []).find(o => String(o?.[0] || '').trim() === label);
    if (!option) throw new Error(`${product.name}: Hindi na valid ang selling option na napili. I-refresh ang store.`);
    const qty = Number(line.qty);
    if (!Number.isSafeInteger(qty) || qty < 1 || qty > 10000) throw new Error(`${product.name}: Invalid ang order quantity.`);
    let amount, estimated = false;
    if (productStockUnit(product) === 'kg') {
      const conversion = estimateKgPerOption(product, label, Number(option[1]));
      if (!conversion || !Number.isFinite(conversion.kg) || conversion.kg <= 0) {
        throw new Error(`${product.name}: Hindi pa naka-set ang stock equivalent para sa option na “${label}”. Hindi muna matatanggap ang order para maiwasan ang maling stock.`);
      }
      amount = conversion.kg * qty;
      estimated = conversion.estimated;
    } else {
      const match = label.match(/(?:^|\b)(\d+(?:\.\d+)?)\s*(?:pcs?|pieces?|sachets?|packs?|bottles?|lit(?:er|re)s?)\b/i);
      amount = (match ? Number(match[1]) : 1) * qty;
    }
    const prior = needs.get(Number(product.id)) || { product, amount: 0, estimated: false, details: [] };
    prior.amount += amount;
    prior.estimated = prior.estimated || estimated;
    prior.details.push(`${label} × ${qty}`);
    needs.set(Number(product.id), prior);
  }
  return [...needs.values()];
}

app.use(express.json({ limit: '10mb' }));


function normalizePHMobile(value) { let n=String(value||'').replace(/[\s()-]/g,''); if(n.startsWith('+63')) n='0'+n.slice(3); else if(n.startsWith('63')) n='0'+n.slice(2); return n; }
// Customer registration/login. Passwords are stored as scrypt hashes, never plaintext.
function readCustomerAccounts(){const v=readJsonFile(CUSTOMER_ACCOUNTS_FILE,[]);return Array.isArray(v)?v:[]}
function saveCustomerAccounts(rows){fs.writeFileSync(CUSTOMER_ACCOUNTS_FILE,JSON.stringify(rows,null,2),'utf8')}
function customerToken(req){const h=String(req.headers.authorization||'');return h.startsWith('Bearer ')?h.slice(7):''}
function customerSessionKey(token){return crypto.createHash('sha256').update(String(token||'')).digest('hex')}
function persistCustomerSessions(){const rows={};for(const [key,value] of customerSessions)rows[key]=value;fs.writeFileSync(CUSTOMER_SESSIONS_FILE,JSON.stringify(rows,null,2),'utf8')}
function createCustomerSession(token,customerId){customerSessions.set(customerSessionKey(token),{customerId,createdAt:Date.now()});persistCustomerSessions()}
function deleteCustomerSession(token){if(token){customerSessions.delete(customerSessionKey(token));persistCustomerSessions()}}
try{const saved=readJsonFile(CUSTOMER_SESSIONS_FILE,{});for(const [key,value] of Object.entries(saved||{})){if(value&&value.customerId&&Date.now()-Number(value.createdAt||0)<=30*24*60*60*1000)customerSessions.set(key,value)}persistCustomerSessions()}catch(e){console.warn('Could not restore customer sessions:',e.message)}
function authenticatedCustomer(req){const token=customerToken(req);if(!token)return null;const key=customerSessionKey(token),session=customerSessions.get(key);if(!session)return null;if(Date.now()-Number(session.createdAt||0)>30*24*60*60*1000){customerSessions.delete(key);persistCustomerSessions();return null}return readCustomerAccounts().find(a=>a.id===session.customerId)||null;}
app.post('/api/customer-auth/register',async(req,res)=>{
 const name=String(req.body?.name||'').trim().replace(/\s+/g,' '),phone=normalizePHMobile(req.body?.phone||''),password=String(req.body?.password||''),confirmPassword=String(req.body?.confirmPassword||'');
 if(password!==confirmPassword)return res.status(400).json({error:'Hindi magkapareho ang password at confirm password.'});
 if(name.length<5||name.length>100||name.split(' ').length<2)return res.status(400).json({error:'Ilagay ang buong pangalan.'});
 if(!/^09\d{9}$/.test(phone))return res.status(400).json({error:'Ilagay ang valid na 11-digit mobile number.'});
 if(password.length<8||password.length>128)return res.status(400).json({error:'Ang password ay dapat 8 hanggang 128 characters.'});
 const accounts=readCustomerAccounts();if(accounts.some(a=>normalizePHMobile(a.phone)===phone))return res.status(409).json({error:'May account na gamit ang mobile number na ito. Mag-login na lamang o gamitin ang Forgot Password.'});
 const salt=crypto.randomBytes(16).toString('hex');const hash=await new Promise((resolve,reject)=>crypto.scrypt(password,salt,64,(e,d)=>e?reject(e):resolve(d.toString('hex'))));
 const customer={id:crypto.randomUUID(),name,phone,passwordSalt:salt,passwordHash:hash,createdAt:new Date().toISOString()};accounts.push(customer);saveCustomerAccounts(accounts);const token=crypto.randomBytes(32).toString('hex');createCustomerSession(token,customer.id);res.set('Cache-Control','no-store').status(201).json({token,customer:{name,phone}});
});
app.post('/api/customer-auth/login',async(req,res)=>{
 const phone=normalizePHMobile(req.body?.phone||''),password=String(req.body?.password||'');if(!/^09\d{9}$/.test(phone)||!password)return res.status(400).json({error:'Ilagay ang mobile number at password.'});
 const customer=readCustomerAccounts().find(a=>normalizePHMobile(a.phone)===phone);if(!customer)return res.status(401).json({error:'Hindi tugma ang mobile number o password.'});
 const hash=await new Promise((resolve,reject)=>crypto.scrypt(password,customer.passwordSalt,64,(e,d)=>e?reject(e):resolve(d.toString('hex'))));if(!crypto.timingSafeEqual(Buffer.from(hash,'hex'),Buffer.from(customer.passwordHash,'hex')))return res.status(401).json({error:'Hindi tugma ang mobile number o password.'});
 const token=crypto.randomBytes(32).toString('hex');createCustomerSession(token,customer.id);res.set('Cache-Control','no-store').json({token,customer:{name:customer.name,phone:customer.phone}});
});
app.post('/api/customer-auth/logout',(req,res)=>{const token=customerToken(req);if(token)deleteCustomerSession(token);res.set('Cache-Control','no-store').json({ok:true})});
app.post('/api/customer-auth/change-phone',async(req,res)=>{const customer=requireCustomer(req,res);if(!customer)return;const phone=normalizePHMobile(req.body?.phone||''),password=String(req.body?.password||'');if(!/^09\d{9}$/.test(phone))return res.status(400).json({error:'Ilagay ang valid na 11-digit mobile number.'});if(!password)return res.status(400).json({error:'Ilagay ang kasalukuyang password para kumpirmahin.'});const accounts=readCustomerAccounts(),record=accounts.find(a=>a.id===customer.id);if(!record)return res.status(404).json({error:'Hindi makita ang customer account.'});if(phone===record.phone)return res.status(400).json({error:'Ito na ang kasalukuyang mobile number.'});if(accounts.some(a=>a.id!==record.id&&a.phone===phone))return res.status(409).json({error:'May ibang account nang gumagamit ng mobile number na ito.'});const hash=await new Promise((resolve,reject)=>crypto.scrypt(password,record.passwordSalt,64,(e,d)=>e?reject(e):resolve(d.toString('hex'))));if(!crypto.timingSafeEqual(Buffer.from(hash,'hex'),Buffer.from(record.passwordHash,'hex')))return res.status(401).json({error:'Hindi tama ang kasalukuyang password.'});record.phone=phone;record.phoneUpdatedAt=new Date().toISOString();saveCustomerAccounts(accounts);res.set('Cache-Control','no-store').json({ok:true,phone:record.phone});});
function requireCustomer(req,res){const customer=authenticatedCustomer(req);if(!customer)res.status(401).json({error:'Mag-login muna para magamit ang feature na ito.'});return customer;}
function customerProfilePayload(customer){return {name:customer.name||'',phone:customer.phone||'',addresses:Array.isArray(customer.addresses)?customer.addresses:[],wishlist:Array.isArray(customer.wishlist)?customer.wishlist:[],notifications:Array.isArray(customer.notifications)?customer.notifications:[]};}
function addCustomerNotification(customerId,title,message,orderId=''){if(!customerId)return;const accounts=readCustomerAccounts(),customer=accounts.find(a=>a.id===customerId);if(!customer)return;if(!Array.isArray(customer.notifications))customer.notifications=[];customer.notifications.unshift({id:crypto.randomUUID(),title:String(title).slice(0,100),message:String(message).slice(0,300),orderId:String(orderId||''),createdAt:new Date().toISOString(),read:false});customer.notifications=customer.notifications.slice(0,100);saveCustomerAccounts(accounts);}
app.get('/api/customer-profile',(req,res)=>{const customer=requireCustomer(req,res);if(!customer)return;res.set('Cache-Control','no-store').json({profile:customerProfilePayload(customer)});});
app.put('/api/customer-profile',(req,res)=>{const customer=requireCustomer(req,res);if(!customer)return;const accounts=readCustomerAccounts(),record=accounts.find(a=>a.id===customer.id);if(!record)return res.status(404).json({error:'Hindi makita ang customer account.'});const body=req.body||{};
 if(body.name!==undefined){const name=String(body.name||'').trim().replace(/\s+/g,' ');if(name.length<5||name.length>100||name.split(' ').length<2||! /^[\p{L}][\p{L}\p{M} .'-]*$/u.test(name))return res.status(400).json({error:'Ilagay ang valid na buong pangalan (pangalan at apelyido).'});record.name=name;}
 if(body.addresses!==undefined){if(!Array.isArray(body.addresses)||body.addresses.length>10)return res.status(400).json({error:'Hanggang 10 saved addresses lamang.'});const rows=[];for(const a of body.addresses){const label=String(a?.label||'Tahanan').trim().slice(0,40),address=String(a?.address||'').trim().replace(/\s+/g,' ').slice(0,240),barangay=String(a?.barangay||'').trim().slice(0,80),city=String(a?.city||'Mamburao').trim().slice(0,80);if(!address||address.length<8||!barangay)return res.status(400).json({error:'Kumpletuhin ang address at barangay.'});rows.push({id:String(a?.id||crypto.randomUUID()).slice(0,80),label,address,barangay,city});}record.addresses=rows;}
 if(body.wishlist!==undefined){if(!Array.isArray(body.wishlist)||body.wishlist.length>1000)return res.status(400).json({error:'Invalid wishlist.'});const validIds=new Set(readProducts().map(p=>Number(p.id)));record.wishlist=[...new Set(body.wishlist.map(Number).filter(id=>Number.isSafeInteger(id)&&validIds.has(id)))].slice(0,1000);}
 saveCustomerAccounts(accounts);res.set('Cache-Control','no-store').json({profile:customerProfilePayload(record)});});
app.post('/api/customer-notifications/read',(req,res)=>{const customer=requireCustomer(req,res);if(!customer)return;const accounts=readCustomerAccounts(),record=accounts.find(a=>a.id===customer.id);const id=String(req.body?.id||'');if(!Array.isArray(record.notifications))record.notifications=[];if(id==='all')record.notifications.forEach(n=>n.read=true);else{const n=record.notifications.find(x=>x.id===id);if(n)n.read=true;}saveCustomerAccounts(accounts);res.json({notifications:record.notifications});});


function validateOrderCustomerDetails(nameValue, phoneValue, addressValue, isDelivery) {
  const name=String(nameValue||'').trim().replace(/\s+/g,' '), parts=name.split(' ');
  if(parts.length<2||name.length<5||name.length>100||!/^[\p{L}][\p{L}\p{M} .'-]*$/u.test(name)||/(^|\s)(test|sample|guest|fake|asdf|qwerty|placeholder)(\s|$)/i.test(name)) return 'Ilagay ang valid na buong pangalan (pangalan at apelyido).';
  const phone=normalizePHMobile(phoneValue);
  if(!/^09\d{9}$/.test(phone)) return 'Ilagay ang valid na Philippine mobile number (09XXXXXXXXX).';
  if(isDelivery){
    const address=String(addressValue||'').trim().replace(/\s+/g,' '), low=address.toLowerCase(), words=address.split(/[ ,.-]+/).filter(Boolean);
    if(address.length<5||address.length>240||words.length<1) return 'Kailangan detalye gaya ng street, sitio, purok o landmark.';
    if(/(test|sample|fake|none|n\/?a|unknown|asdf|qwerty|placeholder)/i.test(low)||/^(1234+|0000+)$/i.test(low)||/(.)\1{5,}/i.test(address)) return 'Pakilagay ang aktuwal na delivery address, hindi sample o placeholder.';
    const hasAddressTerm=/(street|\bst\b|sitio|purok|phase|zone|village|subdivision|compound|road|\brd\b|corner|near|beside|katabi|malapit|tapat|likod|landmark)/i.test(address);
    if(!hasAddressTerm||!/[\p{L}]{2,}/u.test(address)) return 'Kailangan detalye gaya ng street, sitio, purok o landmark.';
  }
  return '';
}

function safeOrderForAdmin(order) {
  return order;
}
// Admin authentication: one login per session, HttpOnly cookie, idle expiry,
// in-memory server-side sessions, timing-safe password comparison and IP throttling.
const ADMIN_SESSION_COOKIE = 'fp_admin_session';
const ADMIN_SESSION_TTL_MS = 12 * 60 * 60 * 1000;
const adminSessions = new Map();
const adminLoginAttempts = new Map();
function requestCookie(req, name) {
  const raw = String(req.headers.cookie || '');
  for (const part of raw.split(';')) {
    const index = part.indexOf('=');
    if (index < 0) continue;
    if (part.slice(0, index).trim() === name) return decodeURIComponent(part.slice(index + 1).trim());
  }
  return '';
}
function adminCookieOptions(req) {
  const secure = process.env.NODE_ENV === 'production' || req.secure || req.headers['x-forwarded-proto'] === 'https';
  return `Path=/; HttpOnly; SameSite=Strict; Max-Age=${Math.floor(ADMIN_SESSION_TTL_MS / 1000)}${secure ? '; Secure' : ''}`;
}
function pruneAdminState() {
  const now = Date.now();
  for (const [token, session] of adminSessions) if (!session || now - session.lastSeenAt > ADMIN_SESSION_TTL_MS) adminSessions.delete(token);
  for (const [ip, state] of adminLoginAttempts) if (!state || now - state.windowStart > 15 * 60 * 1000) adminLoginAttempts.delete(ip);
}
function getAdminSession(req) {
  pruneAdminState();
  const token = requestCookie(req, ADMIN_SESSION_COOKIE);
  if (!token) return null;
  const session = adminSessions.get(token);
  if (!session || Date.now() - session.lastSeenAt > ADMIN_SESSION_TTL_MS) { adminSessions.delete(token); return null; }
  session.lastSeenAt = Date.now();
  return { token, session };
}
function requireAdmin(req, res, next) {
  const active = getAdminSession(req);
  if (!active) return res.status(401).set('Cache-Control', 'no-store').json({ error: 'Kailangan munang mag-login bilang admin.', code: 'ADMIN_AUTH_REQUIRED' });
  // Mutating admin requests must originate from this same site. SameSite=Strict
  // cookie is the primary CSRF barrier; this origin check is defense in depth.
  if (!['GET', 'HEAD', 'OPTIONS'].includes(req.method) && req.headers.origin) {
    const originHost = (() => { try { return new URL(req.headers.origin).host; } catch { return ''; } })();
    const requestHost = String(req.headers.host || '');
    if (!originHost || originHost !== requestHost) return res.status(403).set('Cache-Control', 'no-store').json({ error: 'Hindi pinapayagan ang cross-site admin request.' });
  }
  req.adminSession = active.session;
  next();
}
app.post('/api/admin/login', (req, res) => {
  res.set('Cache-Control', 'no-store');
  const configuredPassword = String(process.env.ADMIN_PASSWORD || '');
  if (configuredPassword.length < 12) return res.status(503).json({ authenticated: false, error: 'Hindi pa naka-configure ang secure admin password sa backend environment.' });
  const ip = String(req.ip || req.socket?.remoteAddress || 'unknown');
  const now = Date.now();
  let attempt = adminLoginAttempts.get(ip);
  if (!attempt || now - attempt.windowStart > 15 * 60 * 1000) attempt = { windowStart: now, count: 0, blockedUntil: 0 };
  if (attempt.blockedUntil > now) return res.status(429).json({ authenticated: false, error: 'Maraming maling pagtatangka. Subukan muli pagkalipas ng ilang minuto.' });
  const submitted = String(req.body?.password || '');
  const expectedBuffer = Buffer.from(configuredPassword, 'utf8');
  const submittedBuffer = Buffer.from(submitted, 'utf8');
  const valid = submittedBuffer.length === expectedBuffer.length && crypto.timingSafeEqual(submittedBuffer, expectedBuffer);
  if (!valid) {
    attempt.count += 1;
    if (attempt.count >= 5) { attempt.blockedUntil = now + 15 * 60 * 1000; attempt.count = 0; }
    adminLoginAttempts.set(ip, attempt);
    return res.status(401).json({ authenticated: false, error: 'Hindi tama ang admin password.' });
  }
  adminLoginAttempts.delete(ip);
  const token = crypto.randomBytes(32).toString('base64url');
  adminSessions.set(token, { createdAt: now, lastSeenAt: now });
  res.setHeader('Set-Cookie', `${ADMIN_SESSION_COOKIE}=${encodeURIComponent(token)}; ${adminCookieOptions(req)}`);
  return res.json({ authenticated: true, expiresIn: ADMIN_SESSION_TTL_MS });
});
app.get('/api/admin/session', (req, res) => {
  const active = getAdminSession(req);
  if (!active) return res.status(401).set('Cache-Control', 'no-store').json({ authenticated: false });
  return res.set('Cache-Control', 'no-store').json({ authenticated: true, expiresIn: ADMIN_SESSION_TTL_MS });
});
app.post('/api/admin/logout', (req, res) => {
  const token = requestCookie(req, ADMIN_SESSION_COOKIE);
  if (token) adminSessions.delete(token);
  const secure = process.env.NODE_ENV === 'production' || req.secure || req.headers['x-forwarded-proto'] === 'https';
  res.set('Cache-Control', 'no-store').setHeader('Set-Cookie', `${ADMIN_SESSION_COOKIE}=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0${secure ? '; Secure' : ''}`);
  return res.json({ authenticated: false });
});

app.post('/api/admin/homepage-banner-image', requireAdmin, (req,res) => {
  try {
    const dataUrl=String(req.body?.dataUrl||'');
    const match=dataUrl.match(/^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/=]+)$/);
    if(!match) return res.status(400).json({error:'JPG, PNG o WebP image lang ang puwede.'});
    const buffer=Buffer.from(match[2],'base64');
    if(!buffer.length || buffer.length>4*1024*1024) return res.status(400).json({error:'Maximum 4 MB ang banner image.'});
    const ext=match[1]==='jpeg'?'jpg':match[1];
    const filename=`homepage-${Date.now()}-${crypto.randomBytes(4).toString('hex')}.${ext}`;
    fs.writeFileSync(path.join(PROMO_BANNERS_DIR,filename),buffer,{flag:'wx'});
    res.status(201).json({imageUrl:`/uploads/promo-banners/${filename}`});
  } catch(error) { res.status(400).json({error:'Hindi na-upload ang banner image.'}); }
});

app.get('/api/store-settings/public', async (req,res) => {
  try {
    const v=await firestoreData.getStoreSettings() || readJsonFile(STORE_SETTINGS_FILE,{});
    const settings={storeName:String(v.storeName||"Karen's FreshPalengke"),description:String(v.description||''),contactNumber:String(v.contactNumber||''),address:String(v.address||''),operatingHours:String(v.operatingHours||''),acceptOrders:v.acceptOrders!==false,municipality:String(v.address||'Mamburao, Occidental Mindoro'),deliveryFeeEnabled:v.deliveryFeeEnabled!==false,deliveryFee:Number(v.deliveryFee)||0,freeDeliveryMinimum:Number(v.freeDeliveryMinimum)||0,minimumOrder:Number(v.minimumOrder)||0,deliveryAreas:Array.isArray(v.deliveryAreas)?v.deliveryAreas:(Array.isArray(v.serviceAreas)?v.serviceAreas.map(name=>({name,fee:Number(v.deliveryFee)||0,active:true})):[]),gcashEnabled:v.gcashEnabled!==false,gcashAccountName:String(v.gcashAccountName||"Karen's FreshPalengke"),gcashNumber:String(v.gcashNumber||'09057419487'),bankTransferEnabled:v.bankTransferEnabled===true,bankName:String(v.bankName||''),bankAccountName:String(v.bankAccountName||''),bankAccountNumber:String(v.bankAccountNumber||''),banners:Array.isArray(v.banners)?v.banners:[]};
    res.set('Cache-Control','no-store').json({settings,storage:'firestore'});
  } catch(error) { console.error('[Firestore public settings]:',error); res.status(503).json({error:'Hindi mabasa ang store settings mula sa Firestore.'}); }
});
// Permanent Store Data Management. Destructive actions are admin-only and require an exact typed confirmation.
app.get('/api/admin/data-management/summary', requireAdmin, async (req,res) => {
  try {
    const [orders, requests, movements] = await Promise.all([
      firestoreData.countCollection('orders'),
      firestoreData.countCollection('orderRequests'),
      firestoreData.countCollection('inventoryMovements')
    ]);
    res.set('Cache-Control','no-store').json({
      storage:'firestore + local',
      counts:{orders,orderRequests:requests,inventoryMovements:movements,customerAccounts:readCustomerAccounts().length,customerSessions:customerSessions.size,localOrders:readOrders().length,localInventoryMovements:readInventoryMovements().length}
    });
  } catch(error) {
    console.error('[Data management summary]:',error);
    res.status(503).json({error:'Hindi mabasa ang record counts. Walang binagong data.'});
  }
});
app.post('/api/admin/data-management/delete', requireAdmin, async (req,res) => {
  const scope=String(req.body?.scope||'');
  const confirmation=String(req.body?.confirmation||'');
  const required={orders:'DELETE ALL ORDERS',customers:'DELETE CUSTOMER ACCOUNTS',inventoryHistory:'CLEAR INVENTORY HISTORY'};
  if(!required[scope] || confirmation!==required[scope]) return res.status(400).json({error:'Hindi tugma ang confirmation. Walang binurang records.'});
  try {
    let deleted={};
    if(scope==='orders') {
      const [orders,requests]=await Promise.all([firestoreData.deleteCollection('orders'),firestoreData.deleteCollection('orderRequests')]);
      deleted={orders,orderRequests:requests};
      writeOrders([]);
    } else if(scope==='customers') {
      const accounts=readCustomerAccounts().length, sessions=customerSessions.size;
      saveCustomerAccounts([]); customerSessions.clear(); persistCustomerSessions();
      deleted={customerAccounts:accounts,customerSessions:sessions};
    } else if(scope==='inventoryHistory') {
      const firestore=await firestoreData.deleteCollection('inventoryMovements');
      const local=readInventoryMovements().length;
      writeInventoryMovements([]);
      deleted={inventoryMovements:firestore,localInventoryMovements:local};
    }
    res.set('Cache-Control','no-store').json({ok:true,scope,deleted,message:'Matagumpay na naisagawa ang data deletion.'});
  } catch(error) {
    console.error('[Data management delete]:',error);
    res.status(503).json({error:'Hindi nakumpleto ang deletion. Suriin ang Firebase connection at logs. Maaaring may naunang batch na naisagawa.'});
  }
});

app.get('/api/admin/store-settings', requireAdmin, async (req, res) => {
  try { const settings=await firestoreData.getStoreSettings() || readJsonFile(STORE_SETTINGS_FILE,{}); res.set('Cache-Control','no-store').json({settings,storage:'firestore'}); }
  catch(error) { console.error('[Firestore settings read]:',error); res.status(503).json({error:'Hindi mabasa ang store settings mula sa Firestore.'}); }
});
app.put('/api/admin/store-settings', requireAdmin, async (req, res) => {
  const input = req.body || {};
  let previous;
  try { previous=await firestoreData.getStoreSettings() || readJsonFile(STORE_SETTINGS_FILE,{}); }
  catch(error) { console.error('[Firestore settings read before save]:',error); return res.status(503).json({error:'Hindi mabasa ang kasalukuyang settings. Walang binagong data.'}); }
  const cleanText = (v, max=180) => String(v || '').trim().slice(0, max);
  const number = (v, label) => { const n=Number(v); if (!Number.isFinite(n) || n < 0 || n > 1000000) throw new Error(`Invalid ${label}.`); return Number(n.toFixed(2)); };
  try {
    const areaNames=["Barangay Payompon", "Barangay 1", "Barangay 2", "Barangay 3", "Barangay 4", "Barangay 5", "Barangay 6", "Barangay 7", "Barangay 8", "Barangay Tayamaan", "GCFI"];
    const incomingAreas=Array.isArray(input.deliveryAreas)?input.deliveryAreas:(Array.isArray(previous.deliveryAreas)?previous.deliveryAreas:areaNames.map(name=>({name,fee:0,active:false})));
    const deliveryAreas=areaNames.map(name=>{const row=incomingAreas.find(x=>x&&x.name===name)||{};return {name,fee:number(row.fee??0,'delivery fee for '+name),active:row.active===true};});
    const settings = { ...previous, storeName:cleanText(input.storeName ?? previous.storeName,100) || "Karen's FreshPalengke", description:cleanText(input.description ?? previous.description,300), contactNumber:cleanText(input.contactNumber ?? previous.contactNumber,40), address:cleanText(input.address ?? previous.address,240), operatingHours:cleanText(input.operatingHours ?? previous.operatingHours,160), deliveryFee:number(input.deliveryFee ?? previous.deliveryFee ?? 0,'delivery fee'), deliveryFeeEnabled:input.deliveryFeeEnabled === undefined ? previous.deliveryFeeEnabled !== false : input.deliveryFeeEnabled === true, freeDeliveryMinimum:number(input.freeDeliveryMinimum ?? previous.freeDeliveryMinimum ?? 0,'free delivery minimum'), minimumOrder:number(input.minimumOrder ?? previous.minimumOrder ?? 0,'minimum order'), deliveryAreas, gcashEnabled:input.gcashEnabled === undefined ? previous.gcashEnabled !== false : input.gcashEnabled === true, gcashAccountName:cleanText(input.gcashAccountName ?? previous.gcashAccountName ?? "Karen's FreshPalengke",100), gcashNumber:cleanText(input.gcashNumber ?? previous.gcashNumber ?? '09057419487',40), bankTransferEnabled:input.bankTransferEnabled === undefined ? previous.bankTransferEnabled === true : input.bankTransferEnabled === true, bankName:cleanText(input.bankName ?? previous.bankName,100), bankAccountName:cleanText(input.bankAccountName ?? previous.bankAccountName,100), bankAccountNumber:cleanText(input.bankAccountNumber ?? previous.bankAccountNumber,80), banners:Array.isArray(input.banners ?? previous.banners)?(input.banners ?? previous.banners).slice(0,5).map(b=>({id:String(b.id||crypto.randomUUID()).slice(0,80),badgeText:cleanText(b.badgeText,50),title:cleanText(b.title,120),subtitle:cleanText(b.subtitle,220),ctaText:cleanText(b.ctaText,40),filterCategory:cleanText(b.filterCategory,80),imageUrl:cleanText(b.imageUrl,240).startsWith('/uploads/promo-banners/')?cleanText(b.imageUrl,240):'',isActive:b.isActive===true})):[], acceptOrders:input.acceptOrders === undefined ? previous.acceptOrders !== false : input.acceptOrders !== false, updatedAt:new Date().toISOString() };
    await firestoreData.setStoreSettings(settings);
    const savedSettings = await firestoreData.getStoreSettings();
    if (!savedSettings || savedSettings.updatedAt !== settings.updatedAt) throw new Error('Firestore save verification failed.');
    fs.writeFileSync(STORE_SETTINGS_FILE, JSON.stringify(savedSettings,null,2),'utf8');
    res.set('Cache-Control','no-store').json({settings:savedSettings,storage:'firestore',verified:true});
  } catch(error) { if(error.message?.startsWith('Invalid '))return res.status(400).json({error:error.message}); console.error('[Firestore settings save]:',error); res.status(503).json({error:'Hindi na-save ang store settings sa Firestore.'}); }
});
app.get('/api/admin/riders', requireAdmin, async (req,res) => { try { res.set('Cache-Control','no-store').json({riders:await getFirestoreRowsWithLegacy('riders',RIDERS_FILE),storage:'firestore'}); } catch(error) { console.error('[Firestore riders read]:',error); res.status(503).json({error:'Hindi mabasa ang riders sa Firestore.'}); } });
app.post('/api/admin/riders', requireAdmin, async (req,res) => {
  const name=String(req.body?.name||'').trim(), phone=String(req.body?.phone||'').trim();
  if(!name || name.length>80) return res.status(400).json({error:'Enter a rider name (up to 80 characters).'});
  try { const riders=await getFirestoreRowsWithLegacy('riders',RIDERS_FILE); if(riders.some(x=>String(x.name||'').toLowerCase()===name.toLowerCase()))return res.status(409).json({error:'Existing na ang rider na ito.'}); const rider={id:crypto.randomUUID(),name,phone:phone.slice(0,40),active:true,createdAt:new Date().toISOString()}; await firestoreData.upsertRows('riders',[rider],x=>x.id); riders.push(rider); fs.writeFileSync(RIDERS_FILE,JSON.stringify(riders,null,2),'utf8'); res.status(201).json({rider,riders,storage:'firestore'}); }
  catch(error){console.error('[Firestore rider create]:',error);res.status(503).json({error:'Hindi na-save ang rider sa Firestore.'});}
});
app.patch('/api/admin/riders/:id', requireAdmin, async (req,res) => {
  try { const riders=await getFirestoreRowsWithLegacy('riders',RIDERS_FILE),rider=riders.find(x=>String(x.id)===req.params.id); if(!rider)return res.status(404).json({error:'Rider not found.'}); if(req.body?.active!==undefined)rider.active=Boolean(req.body.active); if(req.body?.name!==undefined){const name=String(req.body.name||'').trim();if(!name||name.length>80)return res.status(400).json({error:'Invalid rider name.'});rider.name=name;} if(req.body?.phone!==undefined)rider.phone=String(req.body.phone||'').trim().slice(0,40); rider.updatedAt=new Date().toISOString(); await firestoreData.upsertRows('riders',[rider],x=>x.id); fs.writeFileSync(RIDERS_FILE,JSON.stringify(riders,null,2),'utf8'); res.json({rider,riders,storage:'firestore'}); }
  catch(error){console.error('[Firestore rider update]:',error);res.status(503).json({error:'Hindi na-update ang rider sa Firestore.'});}
});
// Minimal XLSX writer using only Node built-ins (no extra runtime dependency).
function xlsxColumn(n){let out='';while(n){const r=(n-1)%26;out=String.fromCharCode(65+r)+out;n=Math.floor((n-1)/26)}return out;}
function xmlEscape(v){return String(v??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&apos;');}
function crc32(buf){let c=~0;for(const byte of buf){c^=byte;for(let k=0;k<8;k++)c=(c>>>1)^((c&1)?0xEDB88320:0);}return (~c)>>>0;}
function makeZip(files){const locals=[],centrals=[];let offset=0;for(const [name,content] of Object.entries(files)){const n=Buffer.from(name),data=Buffer.from(content),crc=crc32(data),lh=Buffer.alloc(30);lh.writeUInt32LE(0x04034b50,0);lh.writeUInt16LE(20,4);lh.writeUInt16LE(0,6);lh.writeUInt16LE(0,8);lh.writeUInt32LE(crc,14);lh.writeUInt32LE(data.length,18);lh.writeUInt32LE(data.length,22);lh.writeUInt16LE(n.length,26);locals.push(lh,n,data);const ch=Buffer.alloc(46);ch.writeUInt32LE(0x02014b50,0);ch.writeUInt16LE(20,4);ch.writeUInt16LE(20,6);ch.writeUInt16LE(0,8);ch.writeUInt16LE(0,10);ch.writeUInt32LE(crc,16);ch.writeUInt32LE(data.length,20);ch.writeUInt32LE(data.length,24);ch.writeUInt16LE(n.length,28);ch.writeUInt32LE(offset,42);centrals.push(ch,n);offset+=lh.length+n.length+data.length;}const central=Buffer.concat(centrals),end=Buffer.alloc(22);end.writeUInt32LE(0x06054b50,0);end.writeUInt16LE(Object.keys(files).length,8);end.writeUInt16LE(Object.keys(files).length,10);end.writeUInt32LE(central.length,12);end.writeUInt32LE(offset,16);return Buffer.concat([...locals,central,end]);}
function createOrdersXlsx(orders){const headers=['Order ID','Date','Customer','Phone','Order Type','Barangay','Address','Subtotal','Delivery Fee','Voucher Code','Discount','Total','Payment Method','Payment Status','Order Status','Rider'];const rows=[headers,...orders.map(o=>[o.id||'',o.time||o.createdAt||'',o.customer||'',o.phone||'',o.type||'',o.barangay||'',o.address||'',Number(o.subtotal)||0,Number(o.deliveryFee)||0,o.voucherCode||'',Number(o.discount)||0,Number(o.total)||0,o.payment||'',o.paymentStatus||'Unpaid',o.status||'',o.assignedRider||''])];const sheetRows=rows.map((row,ri)=>`<row r="${ri+1}">${row.map((v,ci)=>{const ref=xlsxColumn(ci+1)+(ri+1);if(typeof v==='number')return `<c r="${ref}"><v>${Number.isFinite(v)?v:0}</v></c>`;return `<c r="${ref}" t="inlineStr"><is><t xml:space="preserve">${xmlEscape(v)}</t></is></c>`}).join('')}</row>`).join('');const sheet=`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><sheetFormatPr defaultRowHeight="18"/><cols>${headers.map((_,i)=>`<col min="${i+1}" max="${i+1}" width="${i===6?32:i===2?22:16}" customWidth="1"/>`).join('')}</cols><sheetData>${sheetRows}</sheetData><autoFilter ref="A1:P${rows.length}"/></worksheet>`;return makeZip({'[Content_Types].xml':'<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>','_rels/.rels':'<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>','xl/workbook.xml':'<?xml version="1.0" encoding="UTF-8"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Orders" sheetId="1" r:id="rId1"/></sheets></workbook>','xl/_rels/workbook.xml.rels':'<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/></Relationships>','xl/worksheets/sheet1.xml':sheet});}
app.get('/api/admin/reports/orders.xlsx',requireAdmin,async(req,res)=>{try{const orders=await firestoreData.getRows('orders');const valid=orders.filter(o=>!['Cancelled','Refunded'].includes(String(o.status||'')));const file=createOrdersXlsx(valid);res.set('Cache-Control','no-store').type('application/vnd.openxmlformats-officedocument.spreadsheetml.sheet').set('Content-Disposition','attachment; filename="karens-freshpalengke-orders.xlsx"').send(file);}catch(error){console.error('[Firestore order report]:',error);res.status(503).json({error:'Hindi mabuo ang order report dahil hindi mabasa ang Firestore.'});}});
app.get('/api/admin/source.zip',requireAdmin,(req,res)=>{
  const files={};const excluded=new Set(['node_modules','.git','.env','data','uploads']);
  function collect(dir,rel=''){for(const entry of fs.readdirSync(dir,{withFileTypes:true})){if(excluded.has(entry.name)||entry.name.endsWith('.tmp')||entry.name==='package-lock.json'&&rel==='backend')continue;const full=path.join(dir,entry.name),name=path.posix.join(rel,entry.name);if(entry.isDirectory())collect(full,name);else if(entry.isFile()&&fs.statSync(full).size<8*1024*1024){files[name]=fs.readFileSync(full);}}}
  try{collect(ROOT);const zip=makeZip(files);res.set('Cache-Control','no-store').type('application/zip').set('Content-Disposition','attachment; filename="karens-freshpalengke-source.zip"').send(zip);}catch(e){console.error('[Source ZIP]',e);res.status(500).json({error:'Hindi mabuo ang source backup.'});}
});

app.get('/api/promotions/validate',async(req,res)=>{try{const code=String(req.query.code||'').trim().toUpperCase().slice(0,24),subtotal=Number(req.query.subtotal);if(!code||!Number.isFinite(subtotal)||subtotal<=0)return res.status(400).json({error:'Ilagay ang valid voucher code at order subtotal.'});const promo=(await getFirestoreRowsWithLegacy('promotions',PROMOTIONS_FILE)).find(x=>x.code===code&&x.active);if(!promo)return res.status(404).json({error:'Hindi valid o inactive ang voucher code.'});if(subtotal<Number(promo.minSpend||0))return res.status(400).json({error:`Minimum spend para sa voucher na ito ay ₱${Number(promo.minSpend).toLocaleString('en-PH')}.`});const discount=Number(Math.min(subtotal,promo.type==='percent'?subtotal*Number(promo.value)/100:Number(promo.value)).toFixed(2));res.set('Cache-Control','no-store').json({code:promo.code,discount,type:promo.type,value:promo.value,minSpend:promo.minSpend,storage:'firestore'});}catch(error){console.error('[Firestore voucher validation]:',error);res.status(503).json({error:'Hindi ma-verify ang voucher sa Firestore.'});}});
app.get('/api/admin/promotions', requireAdmin, async(req,res)=>{try{res.set('Cache-Control','no-store').json({promotions:await getFirestoreRowsWithLegacy('promotions',PROMOTIONS_FILE),storage:'firestore'});}catch(error){console.error('[Firestore promotions read]:',error);res.status(503).json({error:'Hindi mabasa ang vouchers sa Firestore.'});}});
app.post('/api/admin/promotions', requireAdmin, async(req,res)=>{
  const code=String(req.body?.code||'').trim().toUpperCase().replace(/[^A-Z0-9_-]/g,'').slice(0,24), type=String(req.body?.type||'percent'); const value=Number(req.body?.value),minSpend=Number(req.body?.minSpend||0);
  if(!code||!['percent','fixed'].includes(type)||!Number.isFinite(value)||value<=0||(type==='percent'&&value>100)||(type==='fixed'&&value>100000)||!Number.isFinite(minSpend)||minSpend<0)return res.status(400).json({error:'Check the voucher code, discount and minimum spend.'});
  try{const promotions=await getFirestoreRowsWithLegacy('promotions',PROMOTIONS_FILE);if(promotions.some(x=>x.code===code))return res.status(409).json({error:'May existing voucher code na.'});const promo={id:crypto.randomUUID(),code,type,value,minSpend,active:true,createdAt:new Date().toISOString()};await firestoreData.upsertRows('promotions',[promo],x=>x.id);promotions.unshift(promo);fs.writeFileSync(PROMOTIONS_FILE,JSON.stringify(promotions,null,2),'utf8');res.status(201).json({promotion:promo,promotions,storage:'firestore'});}catch(error){console.error('[Firestore promotion create]:',error);res.status(503).json({error:'Hindi na-save ang voucher sa Firestore.'});}
});
app.patch('/api/admin/promotions/:id', requireAdmin, async(req,res)=>{try{const promotions=await getFirestoreRowsWithLegacy('promotions',PROMOTIONS_FILE),promo=promotions.find(x=>String(x.id)===req.params.id);if(!promo)return res.status(404).json({error:'Voucher not found.'});promo.active=Boolean(req.body?.active);await firestoreData.upsertRows('promotions',[promo],x=>x.id);fs.writeFileSync(PROMOTIONS_FILE,JSON.stringify(promotions,null,2),'utf8');res.json({promotion:promo,promotions,storage:'firestore'});}catch(error){console.error('[Firestore promotion update]:',error);res.status(503).json({error:'Hindi na-update ang voucher sa Firestore.'});}});

app.get('/health', async (req, res) => { try { await firestoreData.ping(); res.set('Cache-Control','no-store').json({status:'online',project:"Karen's FreshPalengke",version:'v9.0',firestore:'connected'}); } catch(error) { console.error('[Health Firestore check]:',error.message); res.status(503).set('Cache-Control','no-store').json({status:'degraded',project:"Karen's FreshPalengke",version:'v9.0',firestore:'unavailable'}); } });

// Admin Dashboard reads real orders from the same persistent server-side store used by checkout.
// Public customer tracking: require both order number and the exact mobile number on record.
const trackingAttempts = new Map();
// Customer Account: return full receipt/order-history details only after matching the order phone.
app.post('/api/customer-account', async (req,res) => {
  const ip=String(req.ip||req.socket?.remoteAddress||'unknown');
  const now=Date.now(),recent=(trackingAttempts.get(ip)||[]).filter(t=>now-t<60000);
  if(recent.length>=12){trackingAttempts.set(ip,recent);return res.status(429).json({error:'Masyadong maraming pagtatangka. Subukan muli makalipas ang isang minuto.'});}
  recent.push(now);trackingAttempts.set(ip,recent);
  const token=customerToken(req),customer=authenticatedCustomer(req);
  if(token&&!customer)return res.status(401).json({error:'Nag-expire o hindi valid ang session. Mag-login muli.'});
  let orders;
  try {
  if(customer){
    orders=(await firestoreData.getRows('orders')).filter(x=>x.customerId===customer.id);
  }else{
    const phone=normalizePHMobile(req.body?.phone||'');
    if(!/^09\d{9}$/.test(phone))return res.status(400).json({error:'Pakilagay ang valid na mobile number na ginamit sa guest checkout.'});
    // Phone lookup remains available for guest orders only. Registered orders require login.
    orders=(await firestoreData.getRows('orders')).filter(x=>!x.customerId&&normalizePHMobile(x.phone)===phone);
  }
  } catch(error) { console.error('[Firestore customer order history]:',error); return res.status(503).json({error:'Hindi ma-access ang order history sa ngayon. Subukan muli.'}); }
  const result=orders.sort((a,b)=>new Date(b.time||0)-new Date(a.time||0)).map(o=>({
    id:o.id,customer:o.customer||'',phone:o.phone||'',type:o.type||'Delivery',address:o.address||'',barangay:o.barangay||'',city:o.city||'Mamburao',
    lineItems:Array.isArray(o.lineItems)?o.lineItems:[],subtotal:Number(o.subtotal)||0,deliveryFee:Number(o.deliveryFee)||0,total:Number(o.total)||0,
    payment:o.payment||'',paymentStatus:o.paymentStatus||'Unpaid',receiptReference:o.receiptReference||'',status:o.status||'New Order',statusNote:o.statusNote||'',estimatedDelivery:o.estimatedDelivery||'25–40 mins',weightAdjustmentAmount:Number(o.weightAdjustmentAmount)||0,weightAdjustmentNote:o.weightAdjustmentNote||'',time:o.time||'',updatedAt:o.updatedAt||o.time||'',statusHistory:Array.isArray(o.statusHistory)?o.statusHistory:[]
  }));
  res.set('Cache-Control','no-store').json({orders:result,account:customer?{name:customer.name,phone:customer.phone}:null});
});


app.post('/api/customer-account/cancel', async (req,res) => {
  const phone=normalizePHMobile(req.body?.phone||'');
  const orderId=String(req.body?.orderId||'').trim();
  const token=customerToken(req),customer=authenticatedCustomer(req);
  if(token&&!customer)return res.status(401).json({error:'Nag-expire o hindi valid ang session. Mag-login muli.'});
  if(!orderId||(!customer&&!/^09\d{9}$/.test(phone)))return res.status(400).json({error:'Hindi valid ang request.'});
  try {
    const result=await firestoreData.transitionOrder(orderId,'Cancelled',{customerId:customer?.id,phone:customer?undefined:phone,requireNew:true});
    if(result.notFound)return res.status(404).json({error:'Hindi mahanap ang order.'});
    if(result.conflict)return res.status(409).json({error:result.conflict});
    const order=result.order;
    if(order.customerId)addCustomerNotification(order.customerId,'Nakansela ang order',`Order ${order.id} ay nakansela.`,order.id);
    res.set('Cache-Control','no-store').json({success:true,orderId:order.id,status:order.status});
  } catch(error) { console.error('[Firestore customer cancellation]:',error); res.status(503).json({error:'Hindi na-save sa Firestore ang cancellation. Walang local-only update na ginawa; subukan muli.'}); }
});

app.post('/api/track-orders', async (req,res) => {
  const ip=String(req.ip||req.socket?.remoteAddress||'unknown');
  const now=Date.now(),recent=(trackingAttempts.get(ip)||[]).filter(t=>now-t<60000);
  if(recent.length>=12){trackingAttempts.set(ip,recent);return res.status(429).json({error:'Masyadong maraming pagtatangka. Subukan muli makalipas ang isang minuto.'});}
  recent.push(now);trackingAttempts.set(ip,recent);
  const phone=normalizePHMobile(req.body?.phone||'');
  if(!/^09\d{9}$/.test(phone))return res.status(400).json({error:'Pakilagay ang valid na mobile number na ginamit sa checkout.'});
  const orders=(await firestoreData.getRows('orders')).filter(x=>normalizePHMobile(x.phone)===phone)
    .sort((a,b)=>new Date(b.time||0)-new Date(a.time||0))
    .map(order=>({id:order.id,type:order.type,status:order.status||'New Order',time:order.time||''}));
  res.set('Cache-Control','no-store').json({orders});
});

app.post('/api/track-order', async (req,res) => {
  const ip=String(req.ip||req.socket?.remoteAddress||'unknown');
  const now=Date.now(),recent=(trackingAttempts.get(ip)||[]).filter(t=>now-t<60000);
  if(recent.length>=12){trackingAttempts.set(ip,recent);return res.status(429).json({error:'Masyadong maraming pagtatangka. Subukan muli makalipas ang isang minuto.'});}
  recent.push(now);trackingAttempts.set(ip,recent);
  const orderId=String(req.body?.orderId||'').trim().toUpperCase();
  const phone=normalizePHMobile(req.body?.phone||'');
  if(!/^FP-\d{8}-[A-F0-9]{4}$/.test(orderId)||!/^09\d{9}$/.test(phone))return res.status(404).json({error:'Hindi mahanap ang order. Pakisuri ang order number at mobile number.'});
  const order=(await firestoreData.getRows('orders')).find(x=>String(x.id||'').toUpperCase()===orderId&&normalizePHMobile(x.phone)===phone);
  if(!order)return res.status(404).json({error:'Hindi mahanap ang order. Pakisuri ang order number at mobile number.'});
  const safe={id:order.id,type:order.type,status:order.status||'New Order',payment:order.payment||'',paymentStatus:order.paymentStatus||'Unpaid',assignedRider:order.assignedRider||'',time:order.time||'',updatedAt:order.updatedAt||order.time||'',estimatedDelivery:order.estimatedDelivery||'25–40 mins',statusNote:order.statusNote||'',weightAdjustmentAmount:Number(order.weightAdjustmentAmount)||0,weightAdjustmentNote:order.weightAdjustmentNote||''};
  res.set('Cache-Control','no-store').json({order:safe});
});

// Customer tracking by order number, matching the reference interaction.
// Rate-limited and returns only customer-safe order information.
app.post('/api/track-order-number', async (req,res) => {
  const ip=String(req.ip||req.socket?.remoteAddress||'unknown');
  const now=Date.now(),recent=(trackingAttempts.get(ip)||[]).filter(t=>now-t<60000);
  if(recent.length>=12){trackingAttempts.set(ip,recent);return res.status(429).json({error:'Masyadong maraming pagtatangka. Subukan muli makalipas ang isang minuto.'});}
  recent.push(now);trackingAttempts.set(ip,recent);
  const orderId=String(req.body?.orderId||'').trim().toUpperCase();
  if(!/^FP-\d{8}-[A-F0-9]{4}$/i.test(orderId))return res.status(404).json({error:'Hindi mahanap ang order. Pakisuri ang Order Number.'});
  const order=await firestoreData.getRow('orders',orderId);
  if(!order)return res.status(404).json({error:'Walang nahanap na order na may ganitong Order Number.'});
  const safe={id:order.id,type:order.type,status:order.status||'New Order',payment:order.payment||'',paymentStatus:order.paymentStatus||'Unpaid',total:Number(order.total)||0,barangay:order.barangay||'',time:order.time||'',updatedAt:order.updatedAt||order.time||'',statusHistory:Array.isArray(order.statusHistory)?order.statusHistory:[],assignedRider:order.assignedRider||'',estimatedDelivery:order.estimatedDelivery||'25–40 mins',statusNote:order.statusNote||'',weightAdjustmentAmount:Number(order.weightAdjustmentAmount)||0,weightAdjustmentNote:order.weightAdjustmentNote||''};
  res.set('Cache-Control','no-store').json({order:safe});
});

app.get('/api/orders', requireAdmin, async (req, res) => {
  try { const rows=await firestoreData.getRows('orders'); const stamp=value=>{if(value&&typeof value.toDate==='function')return value.toDate().getTime();if(value&&typeof value==='object'&&Number.isFinite(value.seconds))return value.seconds*1000;const parsed=Date.parse(value||'');return Number.isFinite(parsed)?parsed:0;}; rows.sort((a,b)=>stamp(b.time||b.createdAt||b.updatedAt)-stamp(a.time||a.createdAt||a.updatedAt)); res.set('Cache-Control','no-store').json({orders:rows,storage:'firestore',sort:'newest-first'}); }
  catch(error){ console.error('[Firestore orders read]:',error); res.status(503).json({error:'Hindi mabasa ang Firestore orders.'}); }
});
app.get('/api/orders/:id', requireAdmin, async (req, res) => {
  try { const order=await firestoreData.getRow('orders',req.params.id); if(!order)return res.status(404).json({error:'Order not found'}); res.set('Cache-Control','no-store').json({order:safeOrderForAdmin(order),storage:'firestore'}); }
  catch(error){ console.error('[Firestore order read]:',error); res.status(503).json({error:'Hindi mabasa ang Firestore order.'}); }
});
app.patch('/api/orders/:id/payment-status', requireAdmin, async (req, res) => {
  const paymentStatus=String(req.body?.paymentStatus||'');
  if(!['Pending Verification','Unpaid','Paid','Failed','Refunded'].includes(paymentStatus))return res.status(400).json({error:'Invalid payment status.'});
  try {
    const result=await firestoreData.updateOrder(req.params.id,order=>{
      const method=String(order.payment||'');
      const isElectronic=/^(gcash|bank transfer)/i.test(method);
      const current=String(order.paymentStatus||(isElectronic?'Pending Verification':'Unpaid'));
      const allowedNext=isElectronic
        ? ({'Pending Verification':['Paid','Failed','Refunded'],'Failed':['Pending Verification','Refunded'],'Paid':['Refunded'],'Refunded':[]})
        : ({'Unpaid':['Paid','Refunded'],'Paid':['Refunded'],'Refunded':[]});
      if(order.status==='Cancelled'&&paymentStatus==='Paid')throw new Error('INVALID_PAYMENT_TRANSITION');
      if(order.status==='Refunded'&&paymentStatus!=='Refunded')throw new Error('INVALID_PAYMENT_TRANSITION');
      if(current!==paymentStatus && !(allowedNext[current]||[]).includes(paymentStatus))throw new Error('INVALID_PAYMENT_TRANSITION');
      if(current!==paymentStatus){
        const now=new Date().toISOString();
        if(!Array.isArray(order.paymentHistory))order.paymentHistory=[];
        order.paymentHistory.push({from:current,to:paymentStatus,at:now,source:'admin'});
        order.paymentStatus=paymentStatus;
        order.paymentVerifiedAt=paymentStatus==='Paid'?now:(paymentStatus==='Refunded'?(order.paymentVerifiedAt||null):null);
        order.paymentUpdatedAt=now;
        order.updatedAt=now;
      }
      return order;
    });
    if(result.notFound)return res.status(404).json({error:'Order not found.'});
    if(result.conflict)return res.status(409).json({error:result.conflict});
    if(result.order.customerId)addCustomerNotification(result.order.customerId,'Update sa bayad',`Payment status ng order ${result.order.id}: ${paymentStatus}.`,result.order.id);
    res.set('Cache-Control','no-store').json({order:safeOrderForAdmin(result.order),storage:'firestore'});
  } catch(error){ if(error.message==='INVALID_PAYMENT_TRANSITION')return res.status(400).json({error:'Hindi valid ang payment status para sa order na ito.'}); console.error('[Firestore payment update]:',error); res.status(503).json({error:'Hindi na-save ang payment status sa Firestore.'}); }
});
app.patch('/api/orders/:id/rider', requireAdmin, async (req, res) => {
  const rider=String(req.body?.rider||'').trim(); if(!rider||rider.length>80)return res.status(400).json({error:'Enter a rider name (up to 80 characters).'});
  try { const result=await firestoreData.updateOrder(req.params.id,order=>{if(String(order.type||'').trim().toLowerCase()!=='delivery')throw new Error('NOT_DELIVERY');order.assignedRider=rider;order.riderAssignedAt=new Date().toISOString();return order;}); if(result.notFound)return res.status(404).json({error:'Order not found.'}); if(result.conflict)return res.status(409).json({error:result.conflict}); res.set('Cache-Control','no-store').json({order:safeOrderForAdmin(result.order),storage:'firestore'}); }
  catch(error){if(error.message==='NOT_DELIVERY')return res.status(400).json({error:'Rider assignment is only available for delivery orders.'});console.error('[Firestore rider update]:',error);res.status(503).json({error:'Could not save rider assignment.'});}
});
app.patch('/api/orders/:id/admin-details', requireAdmin, async (req,res) => {
  const body=req.body||{},now=new Date().toISOString();
  try { const result=await firestoreData.updateOrder(req.params.id,order=>{
    if(body.weightAdjustmentAmount!==undefined){const amount=Number(body.weightAdjustmentAmount);if(!Number.isFinite(amount)||Math.abs(amount)>100000)throw new Error('INVALID_ADJUSTMENT');order.weightAdjustmentAmount=Number(amount.toFixed(2));}
    if(body.weightAdjustmentNote!==undefined)order.weightAdjustmentNote=String(body.weightAdjustmentNote||'').trim().slice(0,240);
    if(body.statusNote!==undefined)order.statusNote=String(body.statusNote||'').trim().slice(0,300);
    if(body.estimatedDelivery!==undefined){const eta=String(body.estimatedDelivery||'').trim();if(!eta||eta.length>80)throw new Error('INVALID_ETA');order.estimatedDelivery=eta;}
    const subtotal=Number(order.subtotal)||0,delivery=Number(order.deliveryFee)||0,discount=Number(order.discount)||0,adjustment=Number(order.weightAdjustmentAmount)||0;const total=Number((subtotal+delivery-discount+adjustment).toFixed(2));if(total<0)throw new Error('NEGATIVE_TOTAL');order.total=total;order.updatedAt=now;return order;
  }); if(result.notFound)return res.status(404).json({error:'Order not found.'}); if(result.order.customerId)addCustomerNotification(result.order.customerId,'May update sa order mo',`Na-update ang detalye ng order ${result.order.id}. ${result.order.statusNote||''}`.trim(),result.order.id);res.set('Cache-Control','no-store').json({order:safeOrderForAdmin(result.order),storage:'firestore'}); }
  catch(error){if(['INVALID_ADJUSTMENT','INVALID_ETA','NEGATIVE_TOTAL'].includes(error.message))return res.status(400).json({error:'Hindi valid ang bagong order details.'});console.error('[Firestore order details]:',error);res.status(503).json({error:'Could not save order details to Firestore.'});}
});
app.patch('/api/orders/:id/status', requireAdmin, async (req, res) => {
  const allowed=['New Order','Preparing','Ready for Pickup','Out for Delivery','Completed','Cancelled','Refunded'];
  const status=String(req.body?.status||'');if(!allowed.includes(status))return res.status(400).json({error:'Invalid order status.'});
  try { const result=await firestoreData.transitionOrder(req.params.id,status);if(result.notFound)return res.status(404).json({error:'Order not found'});if(result.conflict)return res.status(409).json({error:result.conflict});if(result.order.customerId&&result.previousStatus!==status)addCustomerNotification(result.order.customerId,'Update sa order mo',`Ang status ng order ${result.order.id} ay ${status}.`,result.order.id);res.set('Cache-Control','no-store').json({order:safeOrderForAdmin(result.order),storage:'firestore'}); }
  catch(error){console.error('[Firestore order lifecycle]:',error);res.status(503).json({error:'Hindi ligtas na-update ang order at inventory sa Firestore. Walang local-only update na ginawa; subukan muli.'});}
});

// Centralized product catalog. The first authenticated admin session may migrate this browser's legacy catalog once.
app.get('/api/products', async (req, res) => {
  try {
    const [firestoreProducts, firestoreCategories] = await Promise.all([
      firestoreData.getRows('products'), firestoreData.getRows('categories')
    ]);
    const products = firestoreProducts.length ? firestoreProducts : readProducts();
    const categories = firestoreCategories.length ? firestoreCategories : readCategories();
    res.set('Cache-Control', 'no-store').json({ products: products.filter(p => p.active !== false && Array.isArray(p.opts) && p.opts.length), categories, storage: firestoreProducts.length && firestoreCategories.length ? 'firestore' : 'firestore-empty-or-json-fallback' });
  } catch (error) {
    console.error('[Firestore catalog read] falling back to local JSON:', error.message);
    res.set('Cache-Control', 'no-store').json({ products: readProducts().filter(p => p.active !== false && Array.isArray(p.opts) && p.opts.length), categories: readCategories(), storageFallback: true });
  }
});

// Public homepage ranking: only completed and paid orders count as actual sales.
app.get('/api/store/best-sellers', async (req, res) => {
  try {
    const counts = new Map();
    const firestoreOrders = await firestoreData.getRows('orders');
    for (const order of firestoreOrders) {
      if (String(order.status || '').toLowerCase() !== 'completed' || String(order.paymentStatus || '').toLowerCase() !== 'paid') continue;
      for (const line of (Array.isArray(order.lineItems) ? order.lineItems : [])) {
        const id = Number(line.id), qty = Number(line.qty);
        if (Number.isSafeInteger(id) && id > 0 && Number.isFinite(qty) && qty > 0) counts.set(id, (counts.get(id) || 0) + qty);
      }
    }
    const products = (await firestoreData.getRows('products')).filter(p => p.active !== false && Number(p.stock) > 0 && Array.isArray(p.opts) && p.opts.length);
    const bestSellers = products.map(p => ({ productId: Number(p.id), unitsSold: Number((counts.get(Number(p.id)) || 0).toFixed(3)) }))
      .filter(x => x.unitsSold > 0).sort((a,b) => b.unitsSold-a.unitsSold).slice(0,8);
    res.set('Cache-Control','no-store').json({bestSellers,storage:'firestore'});
  } catch(error) { console.error('[Firestore best sellers]:',error); res.status(503).json({error:'Hindi mabasa ang Firestore sales data.'}); }
});

function readReviews() { const rows = readJsonFile(REVIEWS_FILE, []); return Array.isArray(rows) ? rows : []; }
function writeReviews(rows) { fs.writeFileSync(REVIEWS_FILE, JSON.stringify(rows, null, 2), 'utf8'); }
app.get('/api/reviews', (req,res) => {
  const approved = readReviews().filter(r => r.status === 'Approved').slice(0,50);
  res.set('Cache-Control','no-store').json({ reviews: approved });
});
app.post('/api/reviews', (req,res) => {
  const name = String(req.body?.name || '').trim().replace(/\s+/g,' ').slice(0,50);
  const message = String(req.body?.message || '').trim().slice(0,500);
  const rating = Number(req.body?.rating);
  if (name.length < 2 || message.length < 8 || !Number.isInteger(rating) || rating < 1 || rating > 5) return res.status(400).json({error:'Pakisuri ang pangalan, rating at review.'});
  const reviews = readReviews();
  const review = { id: crypto.randomUUID(), name, rating, message, status:'Pending', date:new Date().toLocaleDateString('en-PH',{year:'numeric',month:'short',day:'numeric'}), createdAt:new Date().toISOString() };
  reviews.unshift(review);
  try { writeReviews(reviews.slice(0,2000)); } catch (error) { return res.status(500).json({error:'Hindi na-save ang review. Subukan muli.'}); }
  res.status(201).set('Cache-Control','no-store').json({ok:true, review:{id:review.id,status:review.status}});
});
app.get('/api/admin/reviews', requireAdmin, (req,res) => res.set('Cache-Control','no-store').json({reviews:readReviews()}));
app.patch('/api/admin/reviews/:id', requireAdmin, (req,res) => {
  const status = String(req.body?.status || '');
  if (!['Approved','Rejected'].includes(status)) return res.status(400).json({error:'Invalid review status.'});
  const reviews = readReviews(), review = reviews.find(r => String(r.id) === String(req.params.id));
  if (!review) return res.status(404).json({error:'Hindi makita ang review.'});
  review.status = status; review.updatedAt = new Date().toISOString();
  try { writeReviews(reviews); } catch (error) { return res.status(500).json({error:'Hindi na-save ang review status.'}); }
  res.set('Cache-Control','no-store').json({review});
});
app.get('/api/admin/products', requireAdmin, async (req, res) => {
  try {
    const [products, categories] = await Promise.all([firestoreData.getRows('products'), firestoreData.getRows('categories')]);
    res.set('Cache-Control', 'no-store').json({ products: products.length ? products : readProducts(), categories: categories.length ? categories : readCategories(), needsMigration: !readCatalogMeta().initialized, storage: 'firestore' });
  } catch (error) {
    console.error('[Firestore admin catalog read]:', error.message);
    res.status(503).json({ error: 'Hindi mabasa ang Firestore catalog. Walang binagong data.' });
  }
});
app.put('/api/admin/products', requireAdmin, async (req, res) => {
  try {
    const products = normalizeProducts(req.body?.products);
    const categories = req.body?.categories !== undefined ? normalizeCategories(req.body.categories) : await firestoreData.getRows('categories');
    const previous = new Map((await firestoreData.getRows('products')).map(item => [Number(item.id), item]));
    const movements = readInventoryMovements();
    const timestamp = new Date().toISOString();
    for (const product of products) {
      const old = previous.get(Number(product.id));
      const before = old ? Number(old.stock) || 0 : 0;
      const after = Number(product.stock) || 0;
      if (before !== after) movements.unshift({ id: crypto.randomUUID(), productId: Number(product.id), productName: product.name, type: 'set', quantity: Number(Math.abs(after - before).toFixed(3)), delta: Number((after - before).toFixed(3)), before, after, unit: product.stockUnit, note: old ? 'Stock count changed through product catalog.' : 'Initial stock recorded when product was created.', createdAt: timestamp });
    }
    await firestoreData.replaceRows('products', products, x => x.id);
    await firestoreData.replaceRows('categories', categories, x => x.name);
    writeJsonTransaction([[PRODUCTS_FILE, products], [CATEGORIES_FILE, categories], [INVENTORY_MOVEMENTS_FILE, movements.slice(0, 10000)], [CATALOG_META_FILE, { initialized: true, updatedAt: timestamp }]]);
    res.set('Cache-Control', 'no-store').json({ success: true, products, categories, storage: 'firestore' });
  } catch (error) { console.error('[Firestore catalog save]:', error); res.status(500).json({ error: error.message || 'Hindi na-save ang catalog sa Firestore.' }); }
});
app.post('/api/admin/products/migrate', requireAdmin, async (req, res) => {
  if (readCatalogMeta().initialized) return res.status(409).json({ error: 'The shared product catalog has already been initialized.' });
  try {
    const products = normalizeProducts(req.body?.products);
    const categories = req.body?.categories !== undefined ? normalizeCategories(req.body.categories) : readCategories();
    await firestoreData.replaceRows('products', products, x => x.id);
    await firestoreData.replaceRows('categories', categories, x => x.name);
    writeProducts(products); writeCategories(categories);
    writeCatalogMeta({ initialized: true, migratedAt: new Date().toISOString() });
    res.set('Cache-Control', 'no-store').json({ success: true, products, categories, migrated: true, storage: 'firestore' });
  } catch (error) { console.error('[Firestore catalog migration]:', error); res.status(500).json({ error: error.message || 'Could not migrate the existing product catalog.' }); }
});

// Inventory movement ledger: every stock-in, stock-out, spoilage, or count correction is recorded.
app.get('/api/admin/inventory', requireAdmin, async (req, res) => {
  try {
    const [products, movements] = await Promise.all([firestoreData.getRows('products'), firestoreData.getRows('inventoryMovements')]);
    res.set('Cache-Control', 'no-store').json({ products: products.length ? products : readProducts(), movements: (movements.length ? movements : readInventoryMovements()).slice(0, 200), storage: 'firestore' });
  } catch (error) { console.error('[Firestore inventory read]:', error); res.status(503).json({ error: 'Hindi mabasa ang Firestore inventory. Walang binagong data.' }); }
});
app.post('/api/admin/inventory/movements', requireAdmin, async (req, res) => {
  const productId = Number(req.body?.productId), type = String(req.body?.type || ''), quantity = Number(req.body?.quantity);
  const note = String(req.body?.note || '').trim().slice(0, 240);
  const allowed = ['stock-in', 'stock-out', 'wastage', 'set'];
  if (!Number.isSafeInteger(productId) || productId < 1 || !allowed.includes(type) || !Number.isFinite(quantity) || quantity < 0 || (type !== 'set' && quantity <= 0) || quantity > 100000000) return res.status(400).json({ error: 'Pakisuri ang stock movement type at quantity.' });
  try {
    const movementId = String(req.body?.movementId || '').trim();
    if (movementId && !/^[A-Za-z0-9_-]{16,100}$/.test(movementId)) return res.status(400).json({ error: 'Invalid inventory request ID.' });
    const result = await firestoreData.applyInventoryMovement({ id: movementId || undefined, productId, type, quantity, note });
    if (result.notFound) return res.status(404).json({ error: 'Product not found.' });
    if (result.duplicate) return res.set('Cache-Control', 'no-store').json({ success: true, duplicate: true, product: result.product, movement: result.movement, storage: 'firestore' });
    // Local JSON files are recovery/export mirrors only. Firestore is already
    // authoritative; a mirror write failure must not report a failed stock
    // adjustment after it has actually committed in Firestore.
    let mirrorSynced = true;
    try {
      const [products, movements] = await Promise.all([firestoreData.getRows('products'), firestoreData.getRows('inventoryMovements')]);
      writeJsonTransaction([[PRODUCTS_FILE, products], [INVENTORY_MOVEMENTS_FILE, movements.slice(0, 10000)]]);
    } catch (mirrorError) {
      mirrorSynced = false;
      console.error('[Inventory JSON mirror sync pending]:', mirrorError);
    }
    res.set('Cache-Control', 'no-store').json({ success: true, product: result.product, movement: result.movement, storage: 'firestore', mirrorSynced });
  } catch (error) {
    if (error.message === 'INVALID_RESULTING_STOCK') return res.status(400).json({ error: 'Kulang ang available stock o invalid ang magiging stock quantity.' });
    if (error.message === 'INVALID_CURRENT_STOCK') return res.status(409).json({ error: 'Invalid ang kasalukuyang stock record. Suriin muna ang inventory.' });
    console.error('[Firestore inventory movement]:', error);
    res.status(503).json({ error: 'Hindi na-save sa Firestore ang stock change. Walang local-only update na ginawa; pakisubukan muli.' });
  }
});

// Product photos are stored on the server so every customer device sees the same image.
function listProductImages() {
  const result = {};
  for (const name of fs.readdirSync(PRODUCT_IMAGES_DIR)) {
    const match = /^product-(\d+)\.(jpg|png|webp)$/i.exec(name);
    if (!match) continue;
    const filePath = path.join(PRODUCT_IMAGES_DIR, name);
    try { result[match[1]] = `/uploads/product-images/${name}?v=${fs.statSync(filePath).mtimeMs}`; } catch {}
  }
  return result;
}
app.get('/api/product-images', (req, res) => {
  res.set('Cache-Control', 'no-store').json({ images: listProductImages() });
});
function extractMultipartImage(req) {
  const type = String(req.headers['content-type'] || '');
  const match = /boundary=(?:"([^"]+)"|([^;]+))/i.exec(type);
  if (!match || !Buffer.isBuffer(req.body)) return null;

  // Parse multipart data as bytes. Converting the whole request to a string can
  // corrupt binary image data, and trimming four bytes accidentally removed
  // the final two bytes of every uploaded image in the previous release.
  const boundary = Buffer.from(`--${(match[1] || match[2] || '').trim()}`, 'latin1');
  const headerSeparator = Buffer.from('\r\n\r\n', 'latin1');
  const nextBoundary = Buffer.from(`\r\n--${(match[1] || match[2] || '').trim()}`, 'latin1');
  const body = req.body;
  let cursor = 0;

  while (cursor < body.length) {
    const boundaryAt = body.indexOf(boundary, cursor);
    if (boundaryAt < 0) break;
    const headersStart = boundaryAt + boundary.length;
    if (body.subarray(headersStart, headersStart + 2).toString('latin1') === '--') break;
    const separatorAt = body.indexOf(headerSeparator, headersStart);
    if (separatorAt < 0) break;
    const headers = body.subarray(headersStart, separatorAt).toString('latin1');
    const payloadStart = separatorAt + headerSeparator.length;
    const payloadEnd = body.indexOf(nextBoundary, payloadStart);
    if (payloadEnd < 0) break;

    if (/content-disposition:[^\r\n]*\bname="image"[^\r\n]*\bfilename="[^"]*"/i.test(headers)) {
      return body.subarray(payloadStart, payloadEnd);
    }
    cursor = payloadEnd + 2;
  }
  return null;
}
function detectSafeImageType(buffer) {
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return 'jpg';
  if (buffer.length >= 8 && buffer.subarray(0, 8).equals(Buffer.from([137,80,78,71,13,10,26,10]))) return 'png';
  if (buffer.length >= 12 && buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP') return 'webp';
  return null;
}
app.post('/api/admin/products/:id/image', requireAdmin, express.raw({ type: 'multipart/form-data', limit: '6mb' }), (req, res) => {
  const id = String(req.params.id || '');
  if (!/^\d{1,12}$/.test(id) || Number(id) < 1) return res.status(400).json({ error: 'Invalid product ID.' });
  const image = extractMultipartImage(req);
  if (!image || !image.length) return res.status(400).json({ error: 'Pumili muna ng image file.' });
  if (image.length > 5 * 1024 * 1024) return res.status(413).json({ error: 'Maximum image size is 5 MB.' });
  const ext = detectSafeImageType(image);
  if (!ext) return res.status(415).json({ error: 'JPEG, PNG, at WEBP images lang ang supported.' });
  for (const oldExt of ['jpg', 'png', 'webp']) {
    const oldPath = path.join(PRODUCT_IMAGES_DIR, `product-${id}.${oldExt}`);
    if (fs.existsSync(oldPath)) fs.unlinkSync(oldPath);
  }
  const filename = `product-${id}.${ext}`;
  fs.writeFileSync(path.join(PRODUCT_IMAGES_DIR, filename), image, { flag: 'w' });
  res.set('Cache-Control', 'no-store').json({ success: true, imageUrl: `/uploads/product-images/${filename}?v=${Date.now()}` });
});
app.delete('/api/admin/products/:id/image', requireAdmin, (req, res) => {
  const id = String(req.params.id || '');
  if (!/^\d{1,12}$/.test(id) || Number(id) < 1) return res.status(400).json({ error: 'Invalid product ID.' });
  let removed = false;
  for (const ext of ['jpg', 'png', 'webp']) {
    const filePath = path.join(PRODUCT_IMAGES_DIR, `product-${id}.${ext}`);
    if (fs.existsSync(filePath)) { fs.unlinkSync(filePath); removed = true; }
  }
  res.set('Cache-Control', 'no-store').json({ success: true, removed });
});

app.post('/api/orders', async (req, res) => {
  const input = req.body || {};
  const requestKey=String(input.clientRequestId||'').trim();
  if(!/^[A-Za-z0-9_-]{20,100}$/.test(requestKey))return res.status(400).json({error:'Missing or invalid checkout request ID. Refresh checkout and try again.'});
  const payment = String(input.payment || '');
  const isGcash = payment.toLowerCase().startsWith('gcash');
  const isBankTransfer = payment.toLowerCase().startsWith('bank transfer');
  const isElectronic = isGcash || isBankTransfer;
  if (!Array.isArray(input.lineItems) || !input.lineItems.length) return res.status(400).json({ error: 'Missing required order details.' });
  const orderType=String(input.type||'Delivery').trim();
  if (!['Delivery','Store pickup'].includes(orderType)) return res.status(400).json({error:'Invalid ang order type. Pumili ng Delivery o Store pickup.'});
  const isDelivery=orderType==='Delivery';
  const submittedCustomerToken=customerToken(req);
  const authenticatedOrderCustomer=authenticatedCustomer(req);
  if(submittedCustomerToken&&!authenticatedOrderCustomer)return res.status(401).json({error:'Nag-expire ang iyong account session. Mag-login muli bago mag-place ng order.'});
  const detailError=validateOrderCustomerDetails(input.customer,input.phone,input.address,isDelivery);
  if(detailError)return res.status(400).json({error:detailError});
  input.phone=normalizePHMobile(input.phone);
  if(authenticatedOrderCustomer&&input.phone!==authenticatedOrderCustomer.phone)return res.status(403).json({error:'Ang mobile number sa checkout ay hindi tugma sa naka-login mong account. Gamitin ang registered mobile number o mag-logout para mag-guest checkout.'});
  let storeSettings; try { storeSettings=await firestoreData.getStoreSettings() || readJsonFile(STORE_SETTINGS_FILE,{}); } catch(error) { console.error('[Firestore checkout settings]:',error); return res.status(503).json({error:'Hindi ma-verify ang store settings. Walang order na na-place.'}); }
  if(storeSettings.acceptOrders===false)return res.status(409).json({error:'Pansamantalang hindi tumatanggap ng bagong order ang tindahan.'});
  if(isGcash&&storeSettings.gcashEnabled===false)return res.status(400).json({error:'Pansamantalang hindi available ang GCash. Pumili ng ibang payment method.'});
  const gcashReference=String(input.receiptReference||'').trim();
  if(isGcash&&!/^[A-Za-z0-9-]{6,40}$/.test(gcashReference))return res.status(400).json({error:'Kailangan ang valid na GCash transaction reference number bago ma-place ang order.'});
  if(isBankTransfer&&!(storeSettings.bankTransferEnabled===true&&storeSettings.bankName&&storeSettings.bankAccountName&&storeSettings.bankAccountNumber))return res.status(400).json({error:'Hindi pa available ang Bank Transfer. Pumili ng ibang payment method.'});
  if(!isElectronic&&!payment.toLowerCase().startsWith('cash'))return res.status(400).json({error:'Invalid payment method.'});
  let currentProducts, firestoreOrders, firestoreMovements;
  try { [currentProducts, firestoreOrders, firestoreMovements] = await Promise.all([firestoreData.getRows('products'), firestoreData.getRows('orders'), firestoreData.getRows('inventoryMovements')]); }
  catch (error) { console.error('[Firestore checkout read]:', error); return res.status(503).json({ error: 'Pansamantalang hindi ma-access ang live inventory. Walang order na na-place; subukan muli.' }); }
  if (!currentProducts.length) return res.status(503).json({ error: 'Walang product catalog sa Firestore. Hindi muna puwedeng tumanggap ng order.' });
  // Never trust product names or prices supplied by the browser. Resolve every
  // ordered option against the live catalog before computing totals or reserving stock.
  let normalizedLineItems;
  try {
    if (input.lineItems.length > 100) throw new Error('Masyadong maraming item sa isang order.');
    normalizedLineItems = input.lineItems.map(line => {
      const product = currentProducts.find(item => Number(item.id) === Number(line?.id));
      if (!product || product.active === false) throw new Error('May produktong hindi na available sa catalog. I-refresh ang store at subukan muli.');
      const optionLabel = String(line?.option || '').trim();
      const option = (Array.isArray(product.opts) ? product.opts : []).find(item => String(item?.[0] || '').trim() === optionLabel);
      if (!option) throw new Error(`${product.name}: Hindi na valid ang selling option na napili. I-refresh ang store.`);
      const qty = Number(line?.qty);
      if (!Number.isSafeInteger(qty) || qty < 1 || qty > 10000) throw new Error(`${product.name}: Invalid ang order quantity.`);
      const catalogPrice = Number(option[1]);
      if (!Number.isFinite(catalogPrice) || catalogPrice < 0) throw new Error(`${product.name}: Hindi valid ang kasalukuyang presyo ng napiling option.`);
      const submittedPrice = Number(line?.price);
      if (!Number.isFinite(submittedPrice) || Math.abs(submittedPrice - catalogPrice) > 0.005) {
        throw new Error(`${product.name}: Nagbago ang presyo ng ${optionLabel}. I-refresh ang produkto at suriin muli ang Bayong bago mag-order.`);
      }
      return { id: Number(product.id), name: product.name, emoji: String(product.emoji || '🛍️'), option: optionLabel, price: catalogPrice, qty };
    });
  } catch (error) { return res.status(409).json({ error: error.message || 'Could not validate order details.' }); }
  input.lineItems = normalizedLineItems;
  let stockNeeds;
  try { stockNeeds = calculateOrderStockNeeds(normalizedLineItems, currentProducts); }
  catch (error) { return res.status(409).json({ error: error.message || 'Could not validate order stock.' }); }
  // Final stock validation happens inside the Firestore transaction. This also
  // lets a retried idempotent request recover its original order even if stock
  // has since changed.
  const subtotal=Number(normalizedLineItems.reduce((sum,item)=>sum+item.price*item.qty,0).toFixed(2));
  if(!Number.isFinite(subtotal)||subtotal<=0)return res.status(400).json({error:'Invalid order subtotal.'});
  const barangay=String(input.barangay||'').trim();
  const areas=Array.isArray(storeSettings.deliveryAreas)?storeSettings.deliveryAreas:(Array.isArray(storeSettings.serviceAreas)?storeSettings.serviceAreas.map(name=>({name,fee:Number(storeSettings.deliveryFee)||0,active:true})):[]);
  const selectedArea=areas.find(area=>String(area.name||'').toLowerCase()===barangay.toLowerCase());
  if(isDelivery&&(!selectedArea||selectedArea.active!==true))return res.status(400).json({error:'Hindi pa active o sakop ng delivery ang napiling barangay. Pumili ng active na delivery area.'});
  const minimumOrder=Number(storeSettings.minimumOrder)||0;
  if(isDelivery&&minimumOrder>0&&subtotal<minimumOrder)return res.status(400).json({error:`Minimum order para sa delivery ay ₱${minimumOrder.toLocaleString('en-PH')}. Dagdagan pa ang iyong order.`});
  let deliveryFee=0;
  if(isDelivery&&storeSettings.deliveryFeeEnabled!==false){deliveryFee=Math.max(0,Number(selectedArea?.fee)||0);const freeAt=Math.max(0,Number(storeSettings.freeDeliveryMinimum)||0);if(freeAt>0&&subtotal>=freeAt)deliveryFee=0;}
  deliveryFee=Number(deliveryFee.toFixed(2));
  let voucherCode='',discount=0;
  if(input.voucherCode){voucherCode=String(input.voucherCode).trim().toUpperCase().slice(0,24);let promo;try{promo=(await getFirestoreRowsWithLegacy('promotions',PROMOTIONS_FILE)).find(x=>x.code===voucherCode&&x.active);}catch(error){console.error('[Firestore checkout voucher]:',error);return res.status(503).json({error:'Hindi ma-verify ang voucher. Walang order na na-place.'});}if(!promo)return res.status(400).json({error:'Hindi valid o inactive ang voucher code.'});if(subtotal<Number(promo.minSpend||0))return res.status(400).json({error:`Minimum spend para sa voucher na ito ay ₱${Number(promo.minSpend).toLocaleString('en-PH')}.`});discount=Number(Math.min(subtotal,promo.type==='percent'?subtotal*Number(promo.value)/100:Number(promo.value)).toFixed(2));}
  const total=Number((subtotal+deliveryFee-discount).toFixed(2));
  const orders = firestoreOrders;
  const order = {
    id: makeOrderId(), customer: String(input.customer).slice(0, 120), phone: String(input.phone).slice(0, 40),
    ...(authenticatedOrderCustomer?{customerId:authenticatedOrderCustomer.id}:{}),
    type: orderType, barangay, city: isDelivery ? 'Mamburao' : '', address: String(input.address || '').slice(0, 500),
    items: String(input.items || '').slice(0, 2000), lineItems: normalizedLineItems,
    subtotal, deliveryFee, voucherCode, discount, total, payment: isGcash ? 'GCash' : (isBankTransfer ? 'Bank Transfer' : 'Cash on delivery / pickup'),
    note: String(input.note || '').slice(0, 1000), status: 'New Order', paymentStatus: isElectronic ? 'Pending Verification' : 'Unpaid',
    time: new Date().toISOString(), updatedAt: new Date().toISOString(), statusHistory: [{ status: 'New Order', at: new Date().toISOString(), note: 'Natanggap ang order at naghihintay ng kumpirmasyon.' }], receiptReference: isGcash ? gcashReference : '', receiptReceivedAt: isGcash ? new Date().toISOString() : null,
    stockDeducted: true, stockRestored: false,
    stockDeductions: stockNeeds.map(need => ({ productId: Number(need.product.id), productName: need.product.name, quantity: Number(need.amount.toFixed(3)), unit: productStockUnit(need.product), estimated: need.estimated, options: need.details }))
  };
  // Reserve/deduct stock at order submission so simultaneous orders cannot oversell.
  // Cancelled orders restore these exact quantities through the status endpoint.
  const movementTime = new Date().toISOString();
  const movements = firestoreMovements;
  for (const need of stockNeeds) {
    const product = currentProducts.find(p => Number(p.id) === Number(need.product.id));
    const before = Number(product.stock) || 0;
    const after = Number((before - need.amount).toFixed(3));
    product.stock = after;
    movements.unshift({ id: crypto.randomUUID(), productId: Number(product.id), productName: product.name, type: 'order-deduction', quantity: Number(need.amount.toFixed(3)), delta: Number((-need.amount).toFixed(3)), before, after, unit: productStockUnit(product), note: `Order ${order.id}${need.estimated ? ' · estimated conversion from selling price' : ''}`, orderId: order.id, estimated: need.estimated, createdAt: movementTime });
  }
  orders.unshift(order);
  try {
    // Persist the order, stock deduction, and movement ledger to Firestore.
    // JSON mirrors are retained as a local recovery/export copy.
    const payloadHash=crypto.createHash('sha256').update(JSON.stringify({phone:order.phone,customer:order.customer,type:order.type,barangay:order.barangay,address:order.address,payment:order.payment,receiptReference:order.receiptReference,lineItems:order.lineItems,voucherCode:order.voucherCode,note:order.note})).digest('hex');
    const commitResult=await firestoreData.commitOrderWithStock(order,stockNeeds,movements.slice(0,stockNeeds.length),requestKey,payloadHash);
    if(commitResult.duplicate){const prior=commitResult.order;const responseOrder={id:prior.id,subtotal:prior.subtotal,deliveryFee:prior.deliveryFee,voucherCode:prior.voucherCode,discount:prior.discount,total:prior.total,payment:prior.payment,type:prior.type,barangay:prior.barangay,time:prior.time,paymentStatus:prior.paymentStatus,receiptReference:prior.receiptReference};return res.status(200).json({order:responseOrder,idempotentReplay:true});}
    try { writeJsonTransaction([[PRODUCTS_FILE, currentProducts], [INVENTORY_MOVEMENTS_FILE, movements.slice(0, 10000)], [ORDERS_FILE, orders]]); }
    catch (mirrorError) { console.error('[Order JSON mirror sync pending; Firestore order committed]:', mirrorError); }
  } catch (error) {
    if(error.message==='IDEMPOTENCY_KEY_REUSED')return res.status(409).json({error:'Nagbago ang order details habang may pending checkout. I-refresh ang checkout bago muling mag-submit.'});
    console.error('[Firestore order creation] failed:', error);
    return res.status(500).json({ error: 'Hindi nakumpleto ang pag-save ng order at stock sa Firestore. Walang order na confirmed; pakisubukan muli.' });
  }
  if(authenticatedOrderCustomer)addCustomerNotification(authenticatedOrderCustomer.id,'Natanggap ang order mo',`Order ${order.id} ay natanggap na ng Karen’s FreshPalengke.`,order.id);
  const responseOrder = { id: order.id, subtotal:order.subtotal, deliveryFee:order.deliveryFee, voucherCode:order.voucherCode, discount:order.discount, total: order.total, payment:order.payment, type:order.type, barangay:order.barangay, time: order.time, paymentStatus: order.paymentStatus, receiptReference: order.receiptReference };
  res.status(201).json({ order: responseOrder });
});


app.get('/privacy-policy.html', (req, res) => res.sendFile(path.join(ROOT, 'privacy-policy.html')));
app.get('/data-deletion.html', (req, res) => res.sendFile(path.join(ROOT, 'data-deletion.html')));
app.use(express.static(ROOT, { extensions: ['html'], setHeaders: (res, filePath) => {
  if (filePath.endsWith('.html') || filePath.endsWith('sw.js') || filePath.endsWith('.webmanifest')) {
    res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
  }
} }));
app.get('*', (req, res) => res.set('Cache-Control','no-cache, no-store, must-revalidate').sendFile(path.join(ROOT, 'index.html')));
app.listen(PORT, () => console.log(`FreshPalengke v9.0 server running at http://localhost:${PORT}`));
