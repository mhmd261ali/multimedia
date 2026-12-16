import { chromium } from "playwright";
import { createServer } from "vite";
const server = await createServer({ server: { port: 5198 } });
await server.listen();
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({ viewport: { width: 1280, height: 650 } });
  const workerReady = p.waitForEvent("worker", (w) =>
    w.url().includes("reels.worker"),
  );
  await p.goto(server.resolvedUrls.local[0]);
  await p.waitForSelector(".ready");

  await p.locator("nav").getByText("Work").click();
  await p.getByRole("button", { name: "General Surgery" }).click();
  await workerReady;
  await p.waitForSelector(
    'button[aria-label="General Surgery"][aria-current="true"]',
  );
  await p.waitForTimeout(1200);
  await p.getByRole("button", { name: "Robotics" }).click();
  await p.waitForSelector('button[aria-label="Robotics"][aria-current="true"]');
  await p.waitForTimeout(1300);
  await p.evaluate(() =>
    window.scrollTo(0, document.documentElement.scrollHeight - 5 * innerHeight),
  );
  await p.waitForTimeout(900);

  async function verify(index) {
    await p.waitForFunction(
      (index) => {
        const screen = document.querySelector(".cameraScreen");
        const video = document.querySelectorAll(".cameraStrip video")[index];
        return (
          video &&
          !video.paused &&
          Math.abs(
            screen.getBoundingClientRect().left -
              video.getBoundingClientRect().left,
          ) < 2
        );
      },
      index,
      { timeout: 7000 },
    );
    console.log("Playing clip", index + 1);
  }
  // A fast approach plus residual wheel events must stop at the first clip.
  await p.evaluate(() => {
    for (let i = 0; i < 10; i++) {
      setTimeout(
        () =>
          document.body.dispatchEvent(
            new WheelEvent("wheel", {
              deltaY: i ? 90 : 1300,
              cancelable: true,
              bubbles: true,
            }),
          ),
        i * 90,
      );
    }
  });
  await p.waitForTimeout(1600);
  await verify(0);
  await p.mouse.wheel(0, 120);
  await verify(1);
  await p.waitForFunction(() => {
    const third = document.querySelectorAll(".cameraStrip video")[2];
    return (
      third.currentSrc.startsWith("blob:") &&
      third.readyState >= 3 &&
      third.paused
    );
  });
  console.log("Third clip buffered before selection");
  const toggle = p.getByLabel("Toggle fullscreen");
  async function switchMode(full, height, index) {
    await toggle.click();
    await p.waitForFunction(
      (full) => !!document.fullscreenElement === full,
      full,
    );
    // Headless Chrome keeps the same viewport unless resized explicitly.
    await p.setViewportSize({ width: 1280, height });
    await p.waitForTimeout(700);
    console.log({
      full,
      height,
      chapter: await p.evaluate(() => scrollY / innerHeight),
    });
    await verify(index);
    await p.locator(".cameraScreen").hover();
  }
  await switchMode(true, 1000, 1);
  await p.mouse.wheel(0, 120);
  await verify(2);
  await p.waitForTimeout(650);
  await switchMode(false, 650, 2);
  await p.mouse.wheel(0, -120);
  await verify(1);
  await p.waitForTimeout(650);
  await switchMode(true, 1000, 1);
  for (const [delta, index] of [
    [120, 2],
    [-120, 1],
    [-120, 0],
    [120, 1],
  ]) {
    await p.mouse.wheel(0, delta);
    await verify(index);
    await p.waitForTimeout(650);
  }
  await p.mouse.wheel(0, 120);
  await verify(2);
  await p.waitForTimeout(650);
  await p.mouse.wheel(0, 120);
  await p.waitForSelector("section.cameraChapter", {
    state: "detached",
    timeout: 5000,
  });
  console.log("Scrolled beyond the camera");
} finally {
  await browser.close();
  await server.close();
}
