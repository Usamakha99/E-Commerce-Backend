const { test, before, after, mock } = require("node:test");
const assert = require("node:assert/strict");
const bcrypt = require("bcrypt");

Object.assign(process.env, {
  NODE_ENV: "test",
  CORS_ORIGIN: "https://crm.example.test",
  JWT_SECRET: "local-only-test-signing-key-for-crm",
  LOGIN_RATE_LIMIT_MAX: "3",
  DB_HOST: "localhost",
  DB_NAME: "crm_test",
  DB_USER: "crm_test",
  DB_PASSWORD: "test"
});

const db = require("../config/db");
const { createSession } = require("../services/authSessions");
const { sanitizeRichText, escapeHtml } = require("../utils/inputSafety");
const app = require("../server");

const origin = "https://crm.example.test";
const customer = { id: 1, role: "customer", isVerified: true, email: "customer@example.test" };
const staff = { id: 2, role: "admin", isVerified: true, email: "staff@example.test" };
const sessions = new Map();
const users = new Map([[customer.id, customer], [staff.id, staff]]);
const password = "correct horse battery staple";

function sessionWhere(where) {
  return [...sessions.values()].filter(session =>
    Object.entries(where).every(([key, value]) => typeof value === "object" || session[key] === value));
}

before(async () => {
  db.AuthSession.create = async row => {
    const session = { ...row, update: async values => Object.assign(session, values) };
    sessions.set(session.id, session);
    return session;
  };
  db.AuthSession.findOne = async ({ where }) => sessionWhere(where)[0];
  db.AuthSession.destroy = async ({ where }) => {
    for (const session of sessionWhere(where)) {
      if (!where.expiresAt || session.expiresAt <= new Date()) sessions.delete(session.id);
    }
  };
  db.User.findByPk = async id => users.get(Number(id));
  db.User.findOne = async ({ where }) => {
    const user = [...users.values()].find(entry => entry.email === where.email);
    return user && { ...user, password: bcrypt.hashSync(password, 4) };
  };
  db.UserProfile.create = async () => {};
  db.EmailVerification.create = async () => {};
  db.sequelize.transaction = async callback => {
    const transaction = { LOCK: { UPDATE: "UPDATE" }, commit: async () => {}, rollback: async () => {} };
    return callback ? callback(transaction) : transaction;
  };
  db.Order.findAndCountAll = async () => ({ count: 0, rows: [] });
  db.Order.findAll = async () => [];
  db.SalesAnalytics.upsert = async () => [{ get: () => ({}) }];
  customerToken = (await createSession(customer)).accessToken;
  staffToken = (await createSession(staff)).accessToken;
  server = app.listen(0, "127.0.0.1");
  await new Promise((resolve, reject) => server.once("listening", resolve).once("error", reject));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  if (server?.listening) await new Promise(resolve => server.close(resolve));
  await db.sequelize.close();
});

function request(path, { method = "GET", token, body, headers = {} } = {}) {
  return fetch(baseUrl + path, {
    method,
    headers: {
      ...(token && { authorization: `Bearer ${token}` }),
      ...(body && { "content-type": "application/json" }),
      ...headers
    },
    body: body && JSON.stringify(body)
  });
}

test("public account email routes are disabled", async () => {
  for (const action of ["register", "verify-email", "resend-verification"]) {
    const response = await request(`/api/users/${action}`, { method: "POST", body: {} });
    assert.equal(response.status, 503);
  }
});

test("quote validates the challenge and saves without sending email", async () => {
  process.env.TURNSTILE_SECRET_KEY = "test-only";
  process.env.TURNSTILE_HOSTNAMES = "shop.example.test";
  const verification = mock.method(require("axios"), "post", async () => ({
    data: { success: true, action: "quote", hostname: "shop.example.test" }
  }));
  db.sequelize.query = async () => [[{ key: "fixture" }]];
  db.ProductInquiry.create = async data => ({ id: 31, ...data });
  const body = { firstName: "Alex", lastName: "Customer", email: "alex@example.test", country: "US" };
  try {
    assert.equal((await request("/api/productinquiries", { method: "POST", body })).status, 400);
    assert.equal(verification.mock.callCount(), 0);
    const response = await request("/api/productinquiries", {
      method: "POST", body: { ...body, turnstileToken: "local-test" }
    });
    assert.equal(response.status, 201);
    assert.deepEqual((await response.json()).data, { id: 31 });
  } finally {
    verification.mock.restore();
    delete process.env.TURNSTILE_SECRET_KEY;
    delete process.env.TURNSTILE_HOSTNAMES;
  }
});

test("order, inquiry, catalog, cart, and cron routes enforce their access rules", async () => {
  assert.equal((await request("/api/orders")).status, 401);
  assert.equal((await request("/api/orders", { token: customerToken })).status, 403);
  assert.equal((await request("/api/orders", { token: staffToken })).status, 200);
  assert.equal((await request("/api/orders/17/payment", {
    method: "PUT", token: customerToken, body: { paymentStatus: "paid" }
  })).status, 403);
  assert.equal((await request("/api/productinquiries")).status, 401);
  assert.equal((await request("/api/products", { method: "POST", body: {} })).status, 401);
  assert.equal((await request("/api/prices/bulk-import", { method: "POST", token: customerToken, body: {} })).status, 403);
  assert.equal((await request("/api/carts")).status, 401);
  assert.equal((await request("/api/cron/status")).status, 401);
  assert.equal((await request("/api/cron/trigger-import", { token: staffToken })).status, 404);
});

test("cookie sessions use HttpOnly cookies, enforce write origins, rotate, and revoke", async () => {
  const browser = { origin, "x-crm-session": "browser" };
  const login = await request("/api/users/login", {
    method: "POST", headers: browser, body: { email: staff.email, password }
  });
  assert.equal(login.status, 200);
  assert.equal(login.headers.get("access-control-allow-origin"), origin);
  assert.equal((await login.json()).data.accessToken, undefined);
  const cookies = login.headers.getSetCookie();
  assert.equal(cookies.length, 2);
  assert.ok(cookies.every(cookie => cookie.includes("HttpOnly")));
  const cookie = cookies.map(value => value.split(";")[0]).join("; ");
  assert.equal((await request("/api/users/profile", { headers: { cookie } })).status, 200);
  const denied = await request("/api/users/logout", { method: "POST", headers: { cookie, origin: "https://other.example.test" } });
  assert.equal(denied.status, 403);
  assert.equal(denied.headers.get("access-control-allow-origin"), null);

  const refresh = await request("/api/users/refresh", { method: "POST", headers: { ...browser, cookie } });
  assert.equal(refresh.status, 200);
  assert.equal((await request("/api/users/refresh", { method: "POST", headers: { ...browser, cookie } })).status, 401);
  const renewed = refresh.headers.getSetCookie().map(value => value.split(";")[0]).join("; ");
  assert.equal((await request("/api/users/logout", { method: "POST", headers: { ...browser, cookie: renewed } })).status, 200);
  assert.equal((await request("/api/users/profile", { headers: { cookie: renewed } })).status, 401);
});

test("checkout uses the caller's cart and current catalog price", async () => {
  const quantities = [];
  const cart = { items: [{ productId: 45, quantity: 2, unitPrice: 1 }], update: async () => {} };
  let customerOrder;
  let cartQuery;
  db.Cart.findOne = async options => {
    cartQuery = options;
    return Number(options.where.id) === 2 && options.where.userId === customer.id ? cart : null;
  };
  db.Product.findAll = async () => [{
    id: 45, quantity: 10, price: "20.00", save: async function () { quantities.push(this.quantity); }
  }];
  db.Order.create = async data => { customerOrder = data; return { id: 500, ...data }; };
  db.Order.findByPk = async () => ({ id: 500, ...customerOrder });
  db.OrderItem.create = async () => {};
  db.OrderHistory.create = async () => {};
  db.Invoice.create = async () => ({ id: 501 });
  const checkout = (cartId) => request("/api/orders", {
    method: "POST", token: customerToken,
    body: { cartId, userId: staff.id, shippingAddress: {}, paymentMethod: "bank_transfer", taxRate: 0, shippingCost: 0 }
  });
  assert.equal((await checkout(3)).status, 400);
  assert.equal((await checkout(2)).status, 201);
  assert.equal(cartQuery.where.userId, customer.id);
  assert.equal(cartQuery.lock, "UPDATE");
  assert.equal(customerOrder.userId, customer.id);
  assert.equal(customerOrder.totalAmount, 54);
  assert.deepEqual(quantities, [8]);
});

test("credential limits return 429 and unsafe formats are not publicly served", async () => {
  const login = () => request("/api/users/login", {
    method: "POST", body: { email: "missing@example.test", password }
  });
  assert.equal((await login()).status, 401);
  assert.equal((await login()).status, 401);
  assert.equal((await login()).status, 401);
  const blocked = await login();
  assert.equal(blocked.status, 429);
  assert.ok(blocked.headers.get("retry-after"));
  assert.equal((await request("/uploads/untrusted.svg")).status, 404);
  assert.equal((await request("/uploads/prices%2Fprivate.png")).status, 404);
  const form = new FormData();
  form.set("image", new Blob(["plain text"], { type: "image/png" }), "fake.png");
  const upload = await fetch(baseUrl + "/api/images", {
    method: "POST", headers: { authorization: `Bearer ${staffToken}` }, body: form
  });
  assert.equal(upload.status, 400);
  assert.ok((await request("/api/status")).headers.get("content-security-policy"));
  assert.equal(sanitizeRichText('<p>Allowed</p><a href="javascript:void(0)" onclick="void(0)">link</a>'),
    '<p>Allowed</p><a rel="noopener noreferrer">link</a>');
  assert.equal(escapeHtml("<tag>"), "&lt;tag&gt;");
});
