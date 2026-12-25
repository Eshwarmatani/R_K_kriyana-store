/**
 * RK MART — Phase 11 End-to-End QA & Security Verification Suite
 * Runs against an isolated test MongoDB database (`rkmart_qa_test`) and drops it on completion.
 * Usage: npm test (from server/)
 */
import http from 'node:http';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'rkmart_qa_suite_secret_key_at_least_32_chars';
process.env.MONGODB_URI =
  process.env.TEST_MONGODB_URI || 'mongodb://127.0.0.1:27017/rkmart_qa_test';

const { default: app } = await import('../app.js');
const {
  User,
  Category,
  Product,
  Coupon,
  StockMovement,
} = await import('../models/index.js');

await mongoose.connect(process.env.MONGODB_URI);
await mongoose.connection.dropDatabase();

const server = http.createServer(app);
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const baseUrl = `http://127.0.0.1:${server.address().port}`;

const apiCall = async (path, { method = 'GET', token, body, headers = {} } = {}) => {
  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  let data = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }
  return { status: res.status, headers: res.headers, data };
};

let passed = 0;
const test = async (name, fn) => {
  await fn();
  passed += 1;
  console.log(`  [PASS] ${name}`);
};

try {
  console.log('Running RK MART Phase 11 QA & Security Suite...\n');

  // Seed test actors
  const admin = await User.create({
    name: 'Admin QA',
    email: 'admin.qa@rkmart.pk',
    phone: '03001110001',
    passwordHash: 'AdminPass123!',
    role: 'admin',
  });
  const manager = await User.create({
    name: 'Manager QA',
    email: 'manager.qa@rkmart.pk',
    phone: '03001110002',
    passwordHash: 'ManagerPass123!',
    role: 'manager',
  });
  const cashier = await User.create({
    name: 'Cashier QA',
    email: 'cashier.qa@rkmart.pk',
    phone: '03001110003',
    passwordHash: 'CashierPass123!',
    role: 'cashier',
  });

  const login = async (email, password) => {
    const res = await apiCall('/api/auth/login', {
      method: 'POST',
      body: { email, password },
    });
    assert.equal(res.status, 200);
    return res.data.token;
  };

  const adminToken = await login('admin.qa@rkmart.pk', 'AdminPass123!');
  const managerToken = await login('manager.qa@rkmart.pk', 'ManagerPass123!');
  const cashierToken = await login('cashier.qa@rkmart.pk', 'CashierPass123!');

  let custAToken = '';
  let custBToken = '';

  await test('1. Health endpoint & Helmet security headers', async () => {
    const res = await apiCall('/api/health');
    assert.equal(res.status, 200);
    assert.equal(res.data.status, 'ok');
    assert.equal(res.headers.get('x-content-type-options'), 'nosniff');
    assert.ok(res.headers.get('x-frame-options'));
  });

  await test('2. Public registration forces role="customer" & hashes password', async () => {
    const regA = await apiCall('/api/auth/register', {
      method: 'POST',
      body: {
        name: 'Customer A',
        email: 'custa@rkmart.pk',
        phone: '+923001234567',
        password: 'UserPass123!',
        role: 'admin', // escalation attempt
      },
    });
    assert.equal(regA.status, 201);
    assert.equal(regA.data.user.role, 'customer');
    assert.equal(regA.data.user.passwordHash, undefined);
    custAToken = regA.data.token;

    const regB = await apiCall('/api/auth/register', {
      method: 'POST',
      body: {
        name: 'Customer B',
        email: 'custb@rkmart.pk',
        phone: '03009876543',
        password: 'UserPass123!',
      },
    });
    assert.equal(regB.status, 201);
    custBToken = regB.data.token;

    const badPhone = await apiCall('/api/auth/register', {
      method: 'POST',
      body: {
        name: 'Bad Phone',
        email: 'bad@rkmart.pk',
        phone: '12345',
        password: 'UserPass123!',
      },
    });
    assert.equal(badPhone.status, 400);
  });

  await test('3. Invalid JWT & wrong password rejected cleanly', async () => {
    const badLogin = await apiCall('/api/auth/login', {
      method: 'POST',
      body: { email: 'custa@rkmart.pk', password: 'WrongPassword' },
    });
    assert.equal(badLogin.status, 401);

    const badJwt = await apiCall('/api/auth/me', { token: 'invalid.jwt.token' });
    assert.equal(badJwt.status, 401);
  });

  await test('4. RBAC blocks customers & cashiers from privileged endpoints', async () => {
    const customerBlocked = [
      ['GET', '/api/admin/dashboard'],
      ['GET', '/api/users'],
      ['GET', '/api/inventory'],
      ['GET', '/api/suppliers'],
      ['GET', '/api/purchases'],
      ['GET', '/api/pos/config'],
      ['GET', '/api/reports/sales'],
    ];
    for (const [method, path] of customerBlocked) {
      const res = await apiCall(path, { method, token: custAToken });
      assert.equal(res.status, 403, `Expected 403 for customer on ${method} ${path}`);
    }

    const cashierBlocked = [
      ['GET', '/api/admin/dashboard'],
      ['GET', '/api/suppliers'],
      ['GET', '/api/purchases'],
      ['GET', '/api/reports/sales'],
      ['PUT', '/api/pos/config'],
    ];
    for (const [method, path] of cashierBlocked) {
      const res = await apiCall(path, { method, token: cashierToken });
      assert.equal(res.status, 403, `Expected 403 for cashier on ${method} ${path}`);
    }
  });

  await test('5. Admin self-deactivation/self-demotion & NoSQL query injection blocked', async () => {
    const selfDeactivate = await apiCall(`/api/users/${admin._id}/status`, {
      method: 'PATCH',
      token: adminToken,
      body: { isActive: false },
    });
    assert.equal(selfDeactivate.status, 400);

    const selfDemote = await apiCall(`/api/users/${admin._id}/status`, {
      method: 'PATCH',
      token: adminToken,
      body: { role: 'customer' },
    });
    assert.equal(selfDemote.status, 400);

    const nosqlRole = await apiCall('/api/users?role[$ne]=customer', {
      token: adminToken,
    });
    assert.equal(nosqlRole.status, 400);
  });

  // Create catalog for checkout, POS & stock tests
  const cat = await Category.create({ name: 'Grocery', slug: 'grocery' });
  const prod = await Product.create({
    name: 'Test Basmati Rice',
    sku: 'QA-RICE-1',
    barcode: '8960000111999',
    category: cat._id,
    purchasePrice: 800,
    sellingPrice: 1000,
    discountType: 'fixed',
    discountValue: 100, // effective price = 900
    stockQuantity: 5,
    minStockLevel: 2,
  });

  await test('6. Server-side pricing, spoofed total rejection, duplicate merge & COD-only guard', async () => {
    const nonCod = await apiCall('/api/orders', {
      method: 'POST',
      token: custAToken,
      body: {
        customerName: 'Customer A',
        customerPhone: '03001234567',
        deliveryAddress: { streetAddress: 'St 1', area: 'DHA', city: 'Karachi' },
        paymentMethod: 'jazzcash',
        items: [{ productId: prod._id, quantity: 1 }],
      },
    });
    assert.equal(nonCod.status, 400);

    // Duplicate item lines summing to 6 > stock 5 must fail with 409
    const dupExceed = await apiCall('/api/orders', {
      method: 'POST',
      token: custAToken,
      body: {
        customerName: 'Customer A',
        customerPhone: '03001234567',
        deliveryAddress: { streetAddress: 'St 1', area: 'DHA', city: 'Karachi' },
        items: [
          { productId: prod._id, quantity: 3 },
          { productId: prod._id, quantity: 3 },
        ],
      },
    });
    assert.equal(dupExceed.status, 409);

    // Spoofed totalAmount/unitPrice/status ignored by server
    const orderRes = await apiCall('/api/orders', {
      method: 'POST',
      token: custAToken,
      body: {
        customerName: 'Customer A',
        customerPhone: '03001234567',
        deliveryAddress: { streetAddress: 'St 1', area: 'DHA', city: 'Karachi' },
        totalAmount: 1, // spoofed
        status: 'delivered', // spoofed
        items: [{ productId: prod._id, quantity: 2, unitPrice: 1 }],
      },
    });
    assert.equal(orderRes.status, 201);
    assert.equal(orderRes.data.order.subtotal, 1800); // 2 * 900
    assert.equal(orderRes.data.order.deliveryCharge, 150);
    assert.equal(orderRes.data.order.totalAmount, 1950);
    assert.equal(orderRes.data.order.status, 'pending');

    // Cross-customer order access blocked (403)
    const otherCustRead = await apiCall(`/api/orders/${orderRes.data.order._id}`, {
      token: custBToken,
    });
    assert.equal(otherCustRead.status, 403);

    // Invalid status transition blocked; valid cancel restocks 3 -> 5
    const badJump = await apiCall(`/api/orders/${orderRes.data.order._id}/status`, {
      method: 'PATCH',
      token: managerToken,
      body: { status: 'delivered' },
    });
    assert.equal(badJump.status, 400);

    const cancelRes = await apiCall(`/api/orders/${orderRes.data.order._id}/status`, {
      method: 'PATCH',
      token: managerToken,
      body: { status: 'cancelled', note: 'QA cancel restock check' },
    });
    assert.equal(cancelRes.status, 200);
    assert.equal((await Product.findById(prod._id)).stockQuantity, 5);
  });

  await test('7. Coupon single-use limit enforced atomically', async () => {
    await Coupon.create({
      code: 'ONCEONLY',
      discountType: 'fixed',
      discountValue: 100,
      minOrderAmount: 500,
      usageLimit: 1,
      expiresAt: new Date(Date.now() + 86400000),
    });

    const first = await apiCall('/api/orders', {
      method: 'POST',
      token: custAToken,
      body: {
        customerName: 'Customer A',
        customerPhone: '03001234567',
        deliveryAddress: { streetAddress: 'St 1', area: 'DHA', city: 'Karachi' },
        couponCode: 'ONCEONLY',
        items: [{ productId: prod._id, quantity: 1 }],
      },
    });
    assert.equal(first.status, 201);
    assert.equal(first.data.order.discountAmount, 100);

    const second = await apiCall('/api/orders', {
      method: 'POST',
      token: custBToken,
      body: {
        customerName: 'Customer B',
        customerPhone: '03009876543',
        deliveryAddress: { streetAddress: 'St 2', area: 'Gulshan', city: 'Karachi' },
        couponCode: 'ONCEONLY',
        items: [{ productId: prod._id, quantity: 1 }],
      },
    });
    assert.equal(second.status, 400);
  });

  await test('8. Concurrent oversell prevention across POS & Online Checkout', async () => {
    // Stock is currently 4; set to 3 cleanly and fire two concurrent requests for qty=2
    await Product.updateOne({ _id: prod._id }, { $set: { stockQuantity: 3 } });

    const [r1, r2] = await Promise.all([
      apiCall('/api/pos/sales', {
        method: 'POST',
        token: cashierToken,
        body: { items: [{ productId: prod._id, quantity: 2 }], amountReceived: 2000 },
      }),
      apiCall('/api/orders', {
        method: 'POST',
        token: custAToken,
        body: {
          customerName: 'Customer A',
          customerPhone: '03001234567',
          deliveryAddress: { streetAddress: 'St 1', area: 'DHA', city: 'Karachi' },
          items: [{ productId: prod._id, quantity: 2 }],
        },
      }),
    ]);

    const statuses = [r1.status, r2.status].sort();
    assert.deepEqual(statuses, [201, 409]);
    const finalProd = await Product.findById(prod._id);
    assert.equal(finalProd.stockQuantity, 1);
  });

  await test('9. POS unconfigured payment methods blocked & stock movements audited', async () => {
    const jcPos = await apiCall('/api/pos/sales', {
      method: 'POST',
      token: cashierToken,
      body: {
        items: [{ productId: prod._id, quantity: 1 }],
        paymentMethod: 'jazzcash',
        amountReceived: 1000,
      },
    });
    assert.equal(jcPos.status, 400);

    const movementsCount = await StockMovement.countDocuments({ product: prod._id });
    assert.ok(movementsCount >= 4);
  });

  console.log(`\nALL ${passed} QA & SECURITY TESTS PASSED!`);
} finally {
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
  server.close();
}
