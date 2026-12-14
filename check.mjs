import { chromium } from "playwright";
const b = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
const p = await b.newPage({ viewport: { width: 1200, height: 750 } });
p.on("pageerror", (e) => console.log(e.message));
p.on("console", (m) => {
  if (["warning", "error"].includes(m.type()))
    console.log(m.text().slice(0, 500));
});
await p.goto(process.env.PREVIEW_URL || "http://127.0.0.1:5173/");
await p.waitForSelector(".ready", { timeout: 18000 });
async function shot(name) {
  await p.waitForTimeout(2600);
  await p.screenshot({ path: ".test" + name + ".jpg", quality: 85 });
}
await shot("hero");
await p.getByText("Work", { exact: true }).click();
await shot("work");
const link = p.getByRole("link", { name: /watch reel/i });
if (
  (await link.getAttribute("href")) !==
    "https://www.instagram.com/reel/DVGMYXwiFVi/" ||
  (await link.getAttribute("target")) !== "_blank"
)
  throw Error("Incorrect reel link");
await p.setViewportSize({ width: 390, height: 844 });
await shot("mobile");
await p.getByRole("button", { name: "MULTIMEDIA home" }).click();
await shot("phone");
await p.getByText("Contact", { exact: true }).first().click();
await shot("end");
await p.getByText("Let’s have a talk").click();
await p.locator("form").waitFor();
await p.keyboard.press("Escape");
await p.setViewportSize({ width: 1440, height: 820 });
await p.getByText("Services", { exact: true }).first().click();
await shot("service");
await p.locator("nav").getByText("Work").click();
await p.getByRole("button", { name: "Robotics" }).waitFor();
for (const name of [
  "Physiotherapy & Breastfeeding Specialist",
  "Robotics",
  "General Surgery",
]) {
  await p.getByRole("button", { name, exact: true }).click();
  await p.waitForTimeout(2000);
  console.log(await p.locator("section").innerText());
}
await p.mouse.wheel(0, 820);
await shot("wheel");
for (const title of ["Photo Session", "Live Streaming", "Before & After"]) {
  await p.locator("footer button").first().click();
  await p.waitForFunction(
    (title) =>
      Array.from(document.querySelectorAll(".cameraStrip video")).some(
        (v) => v.ariaLabel === title && !v.paused && v.currentTime > 0,
      ),
    title,
  );
  await shot(title.replaceAll(" ", ""));
}
await p.emulateMedia({ reducedMotion: "reduce" });
await p.reload();
await p.locator(".flat").waitFor();
await p.getByText("Work", { exact: true }).click();
await p.locator(".still").click();
await p.locator("video, iframe").waitFor();
console.log("fallback passed");
await b.close();
