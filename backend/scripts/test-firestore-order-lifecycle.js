// Safe, isolated Firestore integration test. Uses temporary test documents only.
// It does not touch real products, customer orders, or local JSON files.
require('dotenv').config();
const crypto = require('crypto');
const { getFirebaseAdmin } = require('../firebase-admin-init');
const firestoreData = require('../firestore-data');

async function main() {
  const admin = getFirebaseAdmin();
  const db = admin.firestore();
  const suffix = crypto.randomBytes(8).toString('hex');
  const productId = 990000000 + Math.floor(Math.random() * 9000000);
  const orderId = `FP-TEST-${suffix.toUpperCase()}`;
  const deductionMovementId = `FP-TEST-DED-${suffix}`;
  const productRef = db.collection('products').doc(String(productId));
  const orderRef = db.collection('orders').doc(orderId);
  const deductionMovementRef = db.collection('inventoryMovements').doc(deductionMovementId);
  const requestKey = `FPTEST_${suffix}`;
  const requestRef = db.collection('orderRequests').doc(requestKey);
  let created = false;

  try {
    const product = {
      id: productId,
      name: `TEST ONLY - FreshPalengke lifecycle ${suffix}`,
      cat: 'TEST ONLY',
      stock: 10,
      stockUnit: 'test-unit',
      unit: 'custom',
      active: false,
      opts: []
    };
    await productRef.create(product);
    created = true;

    const order = {
      id: orderId,
      customer: 'Automated Firestore Test',
      phone: '0000000000',
      type: 'Store pickup',
      status: 'New Order',
      paymentStatus: 'Unpaid',
      total: 1,
      time: new Date().toISOString(),
      stockDeducted: true,
      stockRestored: false,
      stockDeductions: [{ productId, productName: product.name, quantity: 2, unit: 'test-unit', estimated: false }]
    };
    const deductionMovement = {
      id: deductionMovementId,
      productId,
      productName: product.name,
      type: 'order-deduction',
      quantity: 2,
      delta: -2,
      before: 10,
      after: 8,
      unit: 'test-unit',
      orderId,
      note: 'Automated isolated Firestore test',
      createdAt: new Date().toISOString()
    };

    const firstCommit = await firestoreData.commitOrderWithStock(order, [{ product, amount: 2, estimated: false }], [deductionMovement], requestKey, 'test-payload-hash');
    if (firstCommit.duplicate) throw new Error('First checkout unexpectedly returned as a duplicate.');
    const duplicateCommit = await firestoreData.commitOrderWithStock({ ...order, id: `${orderId}-RETRY` }, [{ product, amount: 2, estimated: false }], [{ ...deductionMovement, id: `${deductionMovementId}-RETRY` }], requestKey, 'test-payload-hash');
    if (!duplicateCommit.duplicate || duplicateCommit.order.id !== orderId) throw new Error('Idempotent retry did not return the original order.');
    const afterDeduction = await productRef.get();
    if (!afterDeduction.exists || Number(afterDeduction.data().stock) !== 8) {
      throw new Error(`Stock deduction failed. Expected 8, got ${afterDeduction.exists ? afterDeduction.data().stock : 'missing product'}.`);
    }

    const cancellation = await firestoreData.transitionOrder(orderId, 'Cancelled');
    if (!cancellation.order || cancellation.order.stockRestored !== true) {
      throw new Error('Cancellation did not mark the test order stock as restored.');
    }
    const afterRestore = await productRef.get();
    if (!afterRestore.exists || Number(afterRestore.data().stock) !== 10) {
      throw new Error(`Stock restoration failed. Expected 10, got ${afterRestore.exists ? afterRestore.data().stock : 'missing product'}.`);
    }

    const finalOrder = await orderRef.get();
    const movements = await db.collection('inventoryMovements').where('orderId', '==', orderId).get();
    const types = movements.docs.map(doc => doc.data().type).sort();
    if (!finalOrder.exists || finalOrder.data().status !== 'Cancelled' || !types.includes('order-deduction') || !types.includes('order-restoration')) {
      throw new Error('Order or inventory movement ledger verification failed.');
    }

    console.log('FIRESTORE LIFECYCLE TEST: PASSED');
    console.log(`Temporary test order: ${orderId}`);
    console.log('Idempotency: repeated checkout request returned original order; no second deduction');
    console.log('Stock: 10 -> 8 (order deduction) -> 10 (cancellation restoration)');
    console.log('Order status: New Order -> Cancelled');
    console.log('Inventory ledger: deduction + restoration recorded');
  } finally {
    // Always remove only documents created by this test. The test product is isolated.
    const testMovements = await db.collection('inventoryMovements').where('orderId', '==', orderId).get().catch(() => null);
    if (testMovements) {
      const batch = db.batch();
      testMovements.docs.forEach(doc => batch.delete(doc.ref));
      await batch.commit();
    }
    await deductionMovementRef.delete().catch(() => {});
    await orderRef.delete().catch(() => {});
    await requestRef.delete().catch(() => {});
    if (created) await productRef.delete().catch(() => {});
    console.log('Cleanup: temporary test documents removed.');
  }
}

main().catch(error => {
  console.error('FIRESTORE LIFECYCLE TEST: FAILED');
  console.error(error && error.message ? error.message : error);
  process.exitCode = 1;
});
