import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const p = await b.newPage({ viewport: { width: 820, height: 650 } });
  p.on("pageerror", console.error);
  const workers = [];
  p.on("worker", (w) => workers.push(w.url()));
  let release;
  const delayed = new Promise((r) => (release = r));
  await p.route("**/wordmark.png", async (r) => {
    await delayed;
    await r.continue();
  });
  await p.goto(process.env.PREVIEW_URL || "http://127.0.0.1:5173/", {
    waitUntil: "domcontentloaded",
  });
  await p.locator(".iris").waitFor();
  await p.mouse.wheel(0, 850);
  await p.waitForTimeout(5700);
  assert.equal(await p.locator(".capture,.ready").count(), 0);
  release();
  for (const selector of [
    ".introBrand .introMark",
    ".introBrand .introText",
    ".iris.capture",
    ".ready canvas",
  ]) {
    await p.locator(selector).waitFor();
    console.log(selector);
  }
  console.log(workers);
  assert.ok(workers.length >= 3);
  await p.locator("nav").getByText("Work").click();
  await p.getByRole("button", { name: /Physiotherapy/ }).click();
  await p.waitForTimeout(2400);
  for (const title of ["Photo Session", "Live Streaming", "Before & After"]) {
    await p.locator("footer button").first().click();
    await p.waitForFunction(
      (title) =>
        Array.from(document.querySelectorAll(".cameraStrip video")).some(
          (v) => v.ariaLabel === title && !v.paused && v.currentTime > 0,
        ),
      title,
    );
    console.log(title);
    await p.waitForTimeout(1200);
  }
} finally {
  await b.close();
}
