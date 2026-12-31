export const VISITED_KEY = "gic:visited";
export const VISITOR_ID_KEY = "gic:visitor-id";

export async function recordFirstVisit(browser, apiBaseUrl, countryIso) {
  const visitedKey = countryIso ? `${VISITED_KEY}:${countryIso}` : VISITED_KEY;
  const record = async () => {
    // If storage is unavailable, skip tracking instead of repeatedly counting.
    try {
      if (browser.localStorage.getItem(visitedKey) === "true") return;

      let visitorId = browser.localStorage.getItem(VISITOR_ID_KEY);
      if (!visitorId) {
        visitorId = browser.crypto.randomUUID();
        // Persist before the request so a failed/lost response can safely retry.
        browser.localStorage.setItem(VISITOR_ID_KEY, visitorId);
      }

      const controller = new AbortController();
      const timeout = browser.setTimeout(() => controller.abort(), 8000);
      try {
        const response = await browser.fetch(`${apiBaseUrl.replace(/\/$/, "")}/home-stats/visitors`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ visitorId, countryIso }),
          signal: controller.signal,
          keepalive: true,
        });
        if (!response.ok) return;

        browser.localStorage.setItem(VISITED_KEY, "true");
        if (countryIso) {
          const payload = await response.json();
          if (payload?.data?.countryIso === countryIso) {
            browser.localStorage.setItem(visitedKey, "true");
          }
        }
      } finally {
        browser.clearTimeout(timeout);
      }
    } catch {
      // Analytics must never interrupt rendering, auth, or navigation.
    }
  };

  try {
    // Serialize first visits across tabs on browsers supporting Web Locks.
    if (browser.navigator.locks?.request) {
      await browser.navigator.locks.request("gic:site-visitor", record);
    } else {
      await record();
    }
  } catch {
    // A denied browser lock must also remain invisible to the user.
  }
}

export function scheduleVisitorTracking(browser, apiBaseUrl, countryIso) {
  let cancelled = false;
  let firstFrame;
  let secondFrame;
  let idle;
  let timer;

  const afterLoad = () => {
    // Two frames allow the hydrated page to paint before scheduling analytics.
    firstFrame = browser.requestAnimationFrame(() => {
      secondFrame = browser.requestAnimationFrame(() => {
        const run = () => {
          if (!cancelled) void recordFirstVisit(browser, apiBaseUrl, countryIso);
        };
        if (browser.requestIdleCallback) {
          idle = browser.requestIdleCallback(run, { timeout: 5000 });
        } else {
          timer = browser.setTimeout(run, 1000);
        }
      });
    });
  };

  if (browser.document.readyState === "complete") afterLoad();
  else browser.addEventListener("load", afterLoad, { once: true });

  return () => {
    cancelled = true;
    browser.removeEventListener("load", afterLoad);
    browser.cancelAnimationFrame(firstFrame);
    browser.cancelAnimationFrame(secondFrame);
    if (idle !== undefined) browser.cancelIdleCallback(idle);
    browser.clearTimeout(timer);
  };
}
