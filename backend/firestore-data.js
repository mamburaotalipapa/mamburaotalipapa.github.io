// Firestore persistence helpers for FreshPalengke. Server-only; never import in browser code.
const { getFirebaseAdmin } = require('./firebase-admin-init');
function db() { return getFirebaseAdmin().firestore(); }
function docId(value) { return String(value).replaceAll('/', '_').slice(0, 1400); }
async function ping() { await db().collection('products').limit(1).get(); return true; }
async function getRows(collection) {
  const snap = await db().collection(collection).get();
  return snap.docs.map(d => ({ ...d.data(), id: d.data().id ?? d.id }));
}
async function replaceRows(collection, rows, keyOf) {
  if (!Array.isArray(rows)) throw new TypeError(`${collection} must be an array`);
  const store = db();
  const refs = rows.map(row => {
    const key = keyOf(row);
    if (key === undefined || key === null || String(key) === '') throw new Error(`Missing document ID in ${collection}`);
    return { ref: store.collection(collection).doc(docId(key)), row };
  });
  // Write new/current documents first. Only after every write succeeds do we
  // remove stale documents, preventing an interrupted save from emptying data.
  for (let i = 0; i < refs.length; i += 400) {
    const batch = store.batch();
    refs.slice(i, i + 400).forEach(({ ref, row }) => batch.set(ref, row));
    await batch.commit();
  }
  const keep = new Set(refs.map(x => x.ref.id));
  const existing = await store.collection(collection).get();
  const stale = existing.docs.filter(d => !keep.has(d.id));
  for (let i = 0; i < stale.length; i += 400) {
    const batch = store.batch();
    stale.slice(i, i + 400).forEach(d => batch.delete(d.ref));
    await batch.commit();
  }
}
async function upsertRows(collection, rows, keyOf) {
  const store = db();
  for (let i = 0; i < rows.length; i += 400) {
    const batch = store.batch();
    rows.slice(i, i + 400).forEach(row => batch.set(store.collection(collection).doc(docId(keyOf(row))), row));
    await batch.commit();
  }
}


// Apply one admin stock movement against the current Firestore product record.
// The product update and immutable movement entry commit atomically, preventing
// an order checkout from being overwritten by a stale full-catalog snapshot.
async function applyInventoryMovement(input) {
  const store = db();
  const productRef = store.collection('products').doc(docId(input.productId));
  const movementId = input.id || require('crypto').randomUUID();
  const movementRef = store.collection('inventoryMovements').doc(docId(movementId));
  return store.runTransaction(async tx => {
    const productSnap = await tx.get(productRef);
    const priorMovement = await tx.get(movementRef);
    if (!productSnap.exists) return { notFound: true };
    if (priorMovement.exists) return { duplicate: true, movement: priorMovement.data(), product: productSnap.data() };
    const product = { ...productSnap.data(), id: productSnap.data().id ?? productSnap.id };
    const before = Number(product.stock);
    if (!Number.isFinite(before) || before < 0) throw new Error('INVALID_CURRENT_STOCK');
    const quantity = Number(input.quantity);
    let after;
    if (input.type === 'stock-in') after = before + quantity;
    else if (input.type === 'stock-out' || input.type === 'wastage') after = before - quantity;
    else if (input.type === 'set') after = quantity;
    else throw new Error('INVALID_MOVEMENT_TYPE');
    if (!Number.isFinite(quantity) || quantity < 0 || (input.type !== 'set' && quantity <= 0) || !Number.isFinite(after) || after < 0 || after > 100000000) throw new Error('INVALID_RESULTING_STOCK');
    product.stock = Number(after.toFixed(3));
    const now = new Date().toISOString();
    const movement = { id: movementId, productId: Number(input.productId), productName: product.name || '', type: input.type, quantity: Number(quantity.toFixed(3)), delta: Number((after-before).toFixed(3)), before: Number(before.toFixed(3)), after: product.stock, unit: String(product.stockUnit || product.unit || 'units'), note: String(input.note || '').slice(0,240), createdAt: now };
    tx.set(productRef, product);
    tx.create(movementRef, movement);
    return { product, movement };
  });
}

async function commitOrderWithStock(order, stockNeeds, movementRows, requestKey, payloadHash) {
  const store = db();
  const productsRef = store.collection('products');
  const orderRef = store.collection('orders').doc(docId(order.id));
  const requestRef = requestKey ? store.collection('orderRequests').doc(docId(requestKey)) : null;
  const movementRefs = movementRows.map(row => ({ ref: store.collection('inventoryMovements').doc(docId(row.id)), row }));
  return store.runTransaction(async tx => {
    // Idempotency record is read before any writes. A retried browser request
    // with the same key returns its original order without reserving stock twice.
    if (requestRef) {
      const requestSnap = await tx.get(requestRef);
      if (requestSnap.exists) {
        const request = requestSnap.data();
        if (request.payloadHash !== payloadHash) throw new Error('IDEMPOTENCY_KEY_REUSED');
        const priorOrderRef = store.collection('orders').doc(docId(request.orderId));
        const priorOrderSnap = await tx.get(priorOrderRef);
        if (!priorOrderSnap.exists) throw new Error('IDEMPOTENT_ORDER_MISSING');
        return { duplicate: true, order: { ...priorOrderSnap.data(), id: priorOrderSnap.data().id ?? priorOrderSnap.id } };
      }
    }
    const productRefs = stockNeeds.map(need => productsRef.doc(docId(need.product.id)));
    const snapshots = await Promise.all(productRefs.map(ref => tx.get(ref)));
    const existingOrder = await tx.get(orderRef);
    if (existingOrder.exists) throw new Error('Order ID collision. Please submit the order again.');
    const updates = [], committedMovements = [];
    for (let i = 0; i < snapshots.length; i++) {
      const snap = snapshots[i], need = stockNeeds[i];
      if (!snap.exists) throw new Error(`Missing Firestore inventory record for product ${need.product.name}.`);
      const current = snap.data(), stock = Number(current.stock) || 0;
      if (stock + 0.000001 < Number(need.amount)) throw new Error(`Insufficient live stock for ${current.name || need.product.name}. Refresh the cart and try again.`);
      const after = Number((stock - Number(need.amount)).toFixed(3));
      updates.push({ ref: snap.ref, value: { ...current, stock: after } });
      const movement = movementRows[i] || {};
      committedMovements.push({ ...movement, productId: Number(current.id ?? need.product.id), productName: current.name || need.product.name, type: 'order-deduction', quantity: Number(Number(need.amount).toFixed(3)), delta: Number((-Number(need.amount)).toFixed(3)), before: stock, after, unit: String(need.product.stockUnit || need.product.unit || 'units'), orderId: order.id });
    }
    updates.forEach(item => tx.set(item.ref, item.value));
    tx.create(orderRef, order);
    movementRefs.forEach((item, index) => tx.create(item.ref, committedMovements[index]));
    if (requestRef) tx.create(requestRef, { requestKey, orderId: order.id, payloadHash, createdAt: new Date().toISOString() });
    return { duplicate: false, order };
  });
}

async function getRow(collection, id) {
  const snap = await db().collection(collection).doc(docId(id)).get();
  return snap.exists ? { ...snap.data(), id: snap.data().id ?? snap.id } : null;
}

// Transactionally update an order and, when its status changes, restore or
// re-reserve every recorded stock deduction exactly once.
async function transitionOrder(orderId, status, options = {}) {
  const store = db();
  const orderRef = store.collection('orders').doc(docId(orderId));
  return store.runTransaction(async tx => {
    const orderSnap = await tx.get(orderRef);
    if (!orderSnap.exists) return { notFound: true };
    const order = { ...orderSnap.data(), id: orderSnap.data().id ?? orderSnap.id };
    if (options.customerId && order.customerId !== options.customerId) return { notFound: true };
    if (options.phone) { const digits = value => { let d = String(value || '').replace(/\D/g, ''); if (d.startsWith('63') && d.length === 12) d = '0' + d.slice(2); return d; }; if (order.customerId || digits(order.phone) !== digits(options.phone)) return { notFound: true }; }
    const previousStatus = String(order.status || 'New Order');
    if (previousStatus === status) return { order, previousStatus, inventoryChanged: false, unchanged: true };
    const orderType = String(order.type || '').toLowerCase();
    const transitions = {
      'New Order': ['Preparing', 'Cancelled'],
      'Preparing': orderType === 'delivery' ? ['Out for Delivery', 'Cancelled'] : ['Ready for Pickup', 'Cancelled'],
      // Legacy delivery orders already marked Ready for Pickup may still be dispatched.
      'Ready for Pickup': orderType === 'delivery' ? ['Out for Delivery', 'Cancelled'] : ['Completed', 'Cancelled'],
      'Out for Delivery': ['Completed'],
      'Cancelled': ['New Order'],
      'Completed': ['Refunded'],
      'Refunded': []
    };
    if (!(transitions[previousStatus] || []).includes(status)) return { conflict: `Hindi valid ang pagbabago ng order status mula ${previousStatus} papuntang ${status}.` };
    if (status === 'Out for Delivery' && orderType !== 'delivery') return { conflict: 'Delivery orders lamang ang puwedeng gawing Out for Delivery.' };
    if (status === 'Ready for Pickup' && orderType === 'delivery') return { conflict: 'Pickup orders lamang ang puwedeng gawing Ready for Pickup. Para sa delivery, gamitin ang Out for Delivery.' };
    if (options.requireNew && previousStatus !== 'New Order') return { conflict: 'Hindi na puwedeng kanselahin ang order dahil pinoproseso na ito ng tindahan.' };

    const entries = Array.isArray(order.stockDeductions) ? order.stockDeductions : [];
    if ((status === 'Cancelled' && order.stockDeducted && !order.stockRestored || previousStatus === 'Cancelled' && status === 'New Order' && order.stockDeducted && order.stockRestored) && !entries.length) return { conflict: 'Walang kumpletong stock deduction record ang order. Suriin muna ang order at inventory bago baguhin ang status.' };
    const restore = status === 'Cancelled' && order.stockDeducted && !order.stockRestored;
    const reReserve = previousStatus === 'Cancelled' && status === 'New Order' && order.stockDeducted && order.stockRestored;
    const changeStock = restore || reReserve;
    const productRefs = changeStock ? entries.map(e => store.collection('products').doc(docId(e.productId))) : [];
    const productSnaps = [];
    for (const ref of productRefs) productSnaps.push(await tx.get(ref));

    const now = new Date().toISOString();
    const movements = [];
    for (let i = 0; i < productSnaps.length; i++) {
      const snap = productSnaps[i], entry = entries[i], quantity = Number(entry.quantity);
      if (!snap.exists || !Number.isFinite(quantity) || quantity <= 0) {
        return { conflict: `Hindi ligtas baguhin ang stock para sa ${entry.productName || 'isang produkto'}. Suriin muna ang inventory record.` };
      }
      const product = snap.data(), before = Number(product.stock) || 0;
      if (reReserve && before + 0.000001 < quantity) return { conflict: `${product.name || entry.productName}: kulang ang stock para muling buksan ang order.` };
      const after = Number((before + (restore ? quantity : -quantity)).toFixed(3));
      if (!Number.isFinite(after) || after < 0 || after > 100000000) return { conflict: `Hindi valid ang magiging stock ng ${product.name || entry.productName}.` };
      tx.set(snap.ref, { ...product, stock: after });
      movements.push({
        id: require('crypto').randomUUID(), productId: Number(entry.productId),
        productName: product.name || entry.productName || '',
        type: restore ? 'order-restoration' : 'order-deduction',
        quantity: Number(quantity.toFixed(3)), delta: Number((restore ? quantity : -quantity).toFixed(3)),
        before, after, unit: String(entry.unit || product.stockUnit || product.unit || 'units'),
        note: restore ? `Cancelled order ${order.id} · stock restored` : `Reopened order ${order.id} · stock deducted again`,
        orderId: order.id, estimated: Boolean(entry.estimated), createdAt: now
      });
    }
    for (const movement of movements) tx.set(store.collection('inventoryMovements').doc(docId(movement.id)), movement);

    order.status = status;
    order.updatedAt = now;
    if (restore) { order.stockRestored = true; order.stockRestoredAt = now; }
    if (reReserve) { order.stockRestored = false; order.stockRestoredAt = null; }
    if (!Array.isArray(order.statusHistory)) order.statusHistory = [];
    if (!order.statusHistory.length || order.statusHistory[order.statusHistory.length - 1].status !== status) {
      order.statusHistory.push({ status, at: now, note: status === 'Preparing' ? 'Inihahanda na ang order.' : status === 'Ready for Pickup' ? 'Handa na ang order para kunin sa tindahan.' : status === 'Out for Delivery' ? 'Naipasa na sa rider ang order.' : status === 'Completed' ? 'Nakumpleto na ang order.' : status === 'Cancelled' ? (options.customerId || options.phone ? 'Kinansela ng customer ang order.' : 'Kinansela ang order.') : status === 'Refunded' ? 'Na-refund ang order.' : 'Na-update ang status ng order.' });
    }
    tx.set(orderRef, order);
    return { order, previousStatus, inventoryChanged: changeStock };
  });
}

async function updateOrder(orderId, updater, predicate) {
  const store = db(), ref = store.collection('orders').doc(docId(orderId));
  return store.runTransaction(async tx => {
    const snap = await tx.get(ref);
    if (!snap.exists) return { notFound: true };
    const order = { ...snap.data(), id: snap.data().id ?? snap.id };
    if (predicate && !predicate(order)) return { conflict: 'Hindi na puwedeng i-update ang order sa kasalukuyang estado nito.' };
    const result = updater(order) || order;
    tx.set(ref, result);
    return { order: result };
  });
}


// Permanently remove every document in a named operational collection.
// Uses bounded batches so large collections do not exceed Firestore write limits.
async function deleteCollection(collection) {
  const store = db();
  let deleted = 0;
  while (true) {
    const snap = await store.collection(collection).limit(400).get();
    if (snap.empty) break;
    const batch = store.batch();
    snap.docs.forEach(doc => batch.delete(doc.ref));
    await batch.commit();
    deleted += snap.size;
    if (snap.size < 400) break;
  }
  return deleted;
}
async function countCollection(collection) {
  const snap = await db().collection(collection).count().get();
  return Number(snap.data().count || 0);
}

async function getStoreSettings() {
  const snap = await db().collection('storeSettings').doc('main').get();
  return snap.exists ? snap.data() : null;
}
async function setStoreSettings(value) { await db().collection('storeSettings').doc('main').set(value); }
module.exports = { ping, getRows, getRow, replaceRows, upsertRows, applyInventoryMovement, commitOrderWithStock, transitionOrder, updateOrder, getStoreSettings, setStoreSettings, deleteCollection, countCollection };
