import assert from "node:assert/strict";
import test from "node:test";
import { recordFirstVisit, scheduleVisitorTracking, VISITED_KEY, VISITOR_ID_KEY } from "../src/utils/siteVisitor.mjs";

const id = "12345678-1234-4234-8234-123456789abc";
const createBrowser = () => {
  const storage = new Map();
  const requests = [];
  return {
    storage, requests,
    localStorage: { getItem: (key) => storage.get(key) ?? null, setItem: (key, value) => storage.set(key, value) },
    navigator: {},
    crypto: { randomUUID: () => id },
    setTimeout, clearTimeout,
    fetch: async (...args) => { requests.push(args); return { ok: true }; },
  };
};

test("first visit persists an ID before POST; subsequent visits skip POST", async () => {
  const browser = createBrowser();
  browser.fetch = async (url, options) => {
    assert.equal(browser.storage.get(VISITOR_ID_KEY), id);
    assert.equal(url, "https://api.example/api/v1/home-stats/visitors");
    assert.deepEqual(JSON.parse(options.body), { visitorId: id });
    browser.requests.push(url);
    return { ok: true };
  };
  await recordFirstVisit(browser, "https://api.example/api/v1/");
  await recordFirstVisit(browser, "https://api.example/api/v1/");
  assert.equal(browser.storage.get(VISITED_KEY), "true");
  assert.equal(browser.requests.length, 1);
});

test("returning visitors use the original browser ID when browsing a new market", async () => {
  const browser = createBrowser();
  browser.storage.set(VISITOR_ID_KEY, id);
  browser.storage.set(VISITED_KEY, "true");
  browser.crypto.randomUUID = () => { throw Error("must reuse the existing visitor ID"); };
  browser.fetch = async (_url, options) => {
    const body = JSON.parse(options.body);
    browser.requests.push(body);
    return { ok: true, json: async () => ({ data: { countryIso: body.countryIso } }) };
  };

  for (const countryIso of ["BH", "SA", "BH", "SA", undefined]) {
    await recordFirstVisit(browser, "/api/v1", countryIso);
  }

  assert.deepEqual(browser.requests, [{ visitorId: id, countryIso: "BH" }, { visitorId: id, countryIso: "SA" }]);
  assert.equal(browser.storage.get(`${VISITED_KEY}:BH`), "true");
  assert.equal(browser.storage.get(`${VISITED_KEY}:SA`), "true");
});

test("a global-only response still allows a country visit to retry after the API is upgraded", async () => {
  const browser = createBrowser();
  browser.fetch = async () => ({ ok: true, json: async () => ({ data: null }) });
  await recordFirstVisit(browser, "/api/v1", "BH");
  assert.equal(browser.storage.get(VISITED_KEY), "true");
  assert.equal(browser.storage.has(`${VISITED_KEY}:BH`), false);

  browser.fetch = async (_url, options) => {
    assert.deepEqual(JSON.parse(options.body), { visitorId: id, countryIso: "BH" });
    return { ok: true, json: async () => ({ data: { countryIso: "BH" } }) };
  };
  await recordFirstVisit(browser, "/api/v1", "BH");
  assert.equal(browser.storage.get(`${VISITED_KEY}:BH`), "true");
});

test("HTTP/network failures retry using the same browser ID", async () => {
  for (const failure of [async () => ({ ok: false }), async () => { throw Error("offline"); }]) {
    const browser = createBrowser();
    browser.fetch = failure;
    await recordFirstVisit(browser, "/api/v1");
    assert.equal(browser.storage.has(VISITED_KEY), false);
    browser.crypto.randomUUID = () => { throw Error("must reuse ID"); };
    browser.fetch = async (_url, options) => {
      assert.equal(JSON.parse(options.body).visitorId, id);
      return { ok: true };
    };
    await recordFirstVisit(browser, "/api/v1");
    assert.equal(browser.storage.get(VISITED_KEY), "true");
  }
});

test("unavailable storage skips tracking without rejecting", async () => {
  const browser = createBrowser();
  browser.localStorage.getItem = () => { throw Error("storage blocked"); };
  await recordFirstVisit(browser, "/api/v1");
  assert.equal(browser.requests.length, 0);
});

test("cross-tab lock rechecks storage before recording", async () => {
  const browser = createBrowser();
  let queue = Promise.resolve();
  browser.navigator.locks = { request: (_name, callback) => (queue = queue.then(callback)) };
  await Promise.all([recordFirstVisit(browser, "/api/v1"), recordFirstVisit(browser, "/api/v1")]);
  assert.equal(browser.requests.length, 1);
});

test("waits for load, two frames, and idle; cleanup cancels pending work", async () => {
  const browser = createBrowser();
  const frames = [];
  let load;
  let idle;
  browser.document = { readyState: "loading" };
  browser.addEventListener = (event, callback) => { assert.equal(event, "load"); load = callback; };
  browser.removeEventListener = () => {};
  browser.requestAnimationFrame = (callback) => frames.push(callback);
  browser.cancelAnimationFrame = () => {};
  browser.requestIdleCallback = (callback) => { idle = callback; return 1; };
  browser.cancelIdleCallback = () => {};
  const cleanup = scheduleVisitorTracking(browser, "/api/v1");
  assert.equal(frames.length, 0);
  assert.equal(browser.storage.size, 0);
  load();
  frames.shift()();
  assert.equal(idle, undefined);
  frames.shift()();
  assert.equal(browser.requests.length, 0);
  cleanup();
  idle();
  assert.equal(browser.requests.length, 0);
  const cleanupAgain = scheduleVisitorTracking(browser, "/api/v1");
  load();
  frames.shift()();
  frames.shift()();
  idle();
  await new Promise(setImmediate);
  assert.equal(browser.requests.length, 1);
  cleanupAgain();
});

test("loaded browsers without idle callbacks use a deferred timer", async () => {
  const browser = createBrowser();
  const frames = [];
  let delayed;
  browser.document = { readyState: "complete" };
  browser.removeEventListener = () => {};
  browser.requestAnimationFrame = (callback) => frames.push(callback);
  browser.cancelAnimationFrame = () => {};
  browser.setTimeout = (callback, delay) => { if (delay === 1000) delayed = callback; return 1; };
  browser.clearTimeout = () => {};
  const cleanup = scheduleVisitorTracking(browser, "/api/v1");
  frames.shift()();
  frames.shift()();
  assert.equal(browser.requests.length, 0);
  delayed();
  await new Promise(setImmediate);
  assert.equal(browser.requests.length, 1);
  cleanup();
});
