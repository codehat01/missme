import { expect, test, type Page } from "@playwright/test";

type Win = Window & { start(o: object): void; ago(d: number): number; handle: { update(o: object): void; clean(): void; destroy(): void }; cleaned: number; ready: boolean; lib: { missme: Function; dust: { draw: Function }; ice: { draw: Function }; plant: { draw: Function } } };
declare const window: Win;

async function open(page: Page, days: number, extra: object = {}) {
  await page.goto("/test/browser/plain.html");
  await page.waitForFunction(() => window.ready);
  await page.evaluate(([d, o]) => window.start({ since: window.ago(d as number), ...(o as object) }), [days, extra] as const);
  if (days >= 7) await painted(page);
}

const painted = (page: Page) => page.waitForFunction(() => {
  const canvas = document.querySelector<HTMLCanvasElement>("#card [data-missme] canvas");
  if (!canvas || canvas.width < 10) return false;
  return canvas.getContext("2d")!.getImageData(0, 0, canvas.width, canvas.height).data.some(v => v > 0);
});

const alpha = (page: Page, top = 0, bottom = 1) => page.evaluate(([a, b]) => {
  const canvas = document.querySelector<HTMLCanvasElement>("#card [data-missme] canvas")!;
  const y = Math.floor(canvas.height * a!);
  const data = canvas.getContext("2d")!.getImageData(0, y, canvas.width, Math.floor(canvas.height * b!) - y).data;
  let sum = 0;
  for (let i = 3; i < data.length; i += 4) sum += data[i]!;
  return sum / (data.length / 4);
}, [top, bottom]);

async function rub(page: Page, until = 1) {
  const box = (await page.locator("#card").boundingBox())!;
  for (let y = 10, flip = false; y < box.height * until; y += 22, flip = !flip) {
    await page.mouse.move(box.x + (flip ? box.width - 3 : 3), box.y + y);
    await page.mouse.move(box.x + (flip ? 3 : box.width - 3), box.y + y, { steps: 6 });
  }
}

const cleaned = (page: Page) => page.evaluate(() => window.cleaned);
const layers = (page: Page) => page.locator("[data-missme]");

test("a fresh card is left alone", async ({ page }) => {
  await open(page, 2);
  await expect(layers(page)).toHaveCount(0);
  expect(await page.locator("#card").getAttribute("style")).toBeFalsy();
});

test("a missing date is left alone", async ({ page }) => {
  await open(page, 0, { since: null });
  await expect(layers(page)).toHaveCount(0);
});

test("dust grows with age", async ({ page }) => {
  await open(page, 8);
  const young = await alpha(page);
  await page.evaluate(() => window.handle.update({ since: window.ago(88) }));
  await painted(page);
  expect(await alpha(page)).toBeGreaterThan(young * 1.3);
  await expect(page.locator("[data-missme] svg")).toHaveCount(0);
  await page.evaluate(() => window.handle.update({ since: window.ago(95) }));
  await expect(page.locator("[data-missme] svg")).toHaveCount(1);
});

test("rubbing cleans, reports once and leaves nothing behind", async ({ page }) => {
  await open(page, 95);
  const before = await alpha(page, 0, 0.3);
  await rub(page, 0.4);
  expect(await alpha(page, 0, 0.3)).toBeLessThan(before * 0.5);
  expect(await cleaned(page)).toBe(0);
  await rub(page);
  expect(await cleaned(page)).toBe(1);
  await expect(layers(page)).toHaveCount(0);
  await expect(page.locator("[data-missme-air]")).toHaveCount(0, { timeout: 8000 });
  await rub(page);
  expect(await cleaned(page)).toBe(1);
  expect(await page.locator("#card").getAttribute("style")).toBeFalsy();
});

test("buttons under the dust still work", async ({ page }) => {
  await open(page, 95);
  await page.evaluate(() => document.getElementById("inside")!.addEventListener("click", () => { document.title = "paid"; }));
  await page.locator("#inside").click();
  await expect(page).toHaveTitle("paid");
  await expect(layers(page)).toHaveCount(1);
});

test("keyboard users can dust it off without losing their place", async ({ page, browserName }) => {
  await open(page, 40, { label: "Dust off invoice 12" });
  const button = page.getByRole("button", { name: "Dust off invoice 12" });
  if (browserName === "webkit") await button.focus();
  else {
    await page.locator("#inside").focus();
    await page.keyboard.press("Tab");
  }
  await expect(button).toBeFocused();
  expect((await button.boundingBox())!.height).toBeGreaterThan(24);
  await page.keyboard.press("Enter");
  expect(await cleaned(page)).toBe(1);
  await expect(page.locator("#card")).toBeFocused();
  await expect(layers(page)).toHaveCount(0);
});

test("reduced motion cleans without particles", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page, 95);
  await rub(page, 0.4);
  await expect(page.locator("[data-missme-air]")).toHaveCount(0);
  await rub(page);
  expect(await cleaned(page)).toBe(1);
  await expect(layers(page)).toHaveCount(0);
});

test("half-done wiping survives a resize", async ({ page }) => {
  await open(page, 60);
  await rub(page, 0.5);
  const wiped = await alpha(page, 0, 0.3);
  await page.evaluate(() => { document.getElementById("card")!.style.width = "520px"; });
  await page.waitForFunction(() => document.querySelector<HTMLCanvasElement>("[data-missme] canvas")!.width >= 520);
  expect(Math.abs(await alpha(page, 0, 0.3) - wiped)).toBeLessThan(12);
  await rub(page);
  expect(await cleaned(page)).toBe(1);
});

test("a hidden card gets dusty when it appears, and scaling keeps the brush in place", async ({ page }) => {
  await page.goto("/test/browser/plain.html");
  await page.waitForFunction(() => window.ready);
  await page.evaluate(() => {
    const card = document.getElementById("card")!;
    card.style.display = "none";
    window.start({ since: window.ago(40) });
    card.style.display = "";
    card.style.transform = "scale(.5)";
    card.style.transformOrigin = "0 0";
  });
  await painted(page);
  await rub(page, 0.4);
  expect(await alpha(page, 0, 0.3)).toBeLessThan(await alpha(page, 0.7, 1) * 0.6);
});

test("nothing is printed", async ({ page }) => {
  await open(page, 95);
  await page.evaluate(() => dispatchEvent(new Event("beforeprint")));
  await expect(layers(page)).toBeHidden();
  await page.evaluate(() => dispatchEvent(new Event("afterprint")));
  await expect(layers(page)).toBeVisible();
});

test("destroy, disable, clean and update behave", async ({ page }) => {
  await open(page, 40);
  await page.evaluate(() => window.handle.update({ disabled: true }));
  await expect(layers(page)).toHaveCount(0);
  await page.evaluate(() => window.handle.update({ disabled: false }));
  await expect(layers(page)).toHaveCount(1);
  await painted(page);
  await page.evaluate(() => { window.handle.clean(); window.handle.update({ since: Date.now() }); });
  await expect(layers(page)).toHaveCount(0);
  expect(await cleaned(page)).toBe(0);
  await page.evaluate(() => window.handle.update({ since: window.ago(50) }));
  await expect(layers(page)).toHaveCount(1);
  await page.evaluate(() => { window.handle.destroy(); window.handle.update({ since: window.ago(70) }); });
  await expect(layers(page)).toHaveCount(0);
  expect(await page.locator("#card").getAttribute("style")).toBeFalsy();
});

test("subtle has no web, paper or spider", async ({ page }) => {
  await open(page, 400, { intensity: "subtle" });
  await expect(page.locator("[data-missme] svg")).toHaveCount(0);
  expect(await alpha(page)).toBeLessThan(60);
});

for (const look of ["dust", "ice", "plant"] as const) test(`text stays readable under the thickest ${look}`, async ({ page }) => {
  await page.goto("/test/browser/plain.html");
  await page.waitForFunction(() => window.ready);
  const worst = await page.evaluate(name => {
    const width = 400;
    const height = 200;
    const cell = 20;
    const lum = (rgb: number[]) => {
      const [r, g, b] = rgb.map(v => v / 255).map(v => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
      return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
    };
    let lowest = 99;
    for (let round = 0; round < 40; round++) {
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
      window.lib[name].draw(ctx, { width, height, level: 1, stage: 4, progress: 0, taps: 0, random: Math.random });
      const data = ctx.getImageData(0, 0, width, height).data;
      const rim = name === "dust" ? 0 : cell;
      for (let y = 100; y < height - rim; y += cell) for (let x = rim; x < width - rim; x += cell) {
        const sums = [0, 0, 0, 0];
        for (let j = 0; j < cell; j++) for (let i = 0; i < cell; i++) {
          const at = ((y + j) * width + x + i) * 4;
          const a = data[at + 3]! / 255;
          for (let c = 0; c < 3; c++) sums[c]! += (data[at + c]! * a) / cell / cell;
          sums[3]! += (1 - a) / cell / cell;
        }
        for (const [text, back] of [[51, 255], [238, 26]] as const) {
          const one = lum([0, 1, 2].map(c => sums[c]! + text * sums[3]!));
          const two = lum([0, 1, 2].map(c => sums[c]! + back * sums[3]!));
          lowest = Math.min(lowest, (Math.max(one, two) + 0.05) / (Math.min(one, two) + 0.05));
        }
      }
    }
    return lowest;
  }, look);
  console.log(look, "lowest contrast", worst.toFixed(2));
  expect(worst).toBeGreaterThan(4.5);
});

test("a custom theme is used", async ({ page }) => {
  await page.goto("/test/browser/plain.html");
  await page.waitForFunction(() => window.ready);
  await page.evaluate(() => window.start({ since: window.ago(40), theme: { draw: (ctx: CanvasRenderingContext2D, s: { width: number; height: number }) => { ctx.fillStyle = "#f00"; ctx.fillRect(0, 0, s.width, s.height); }, wipe() {} } }));
  await painted(page);
  expect(await alpha(page)).toBe(255);
  await rub(page);
  expect(await cleaned(page)).toBe(1);
});

test("a finger rubs sideways and still scrolls", async ({ browser, browserName }) => {
  test.skip(browserName !== "chromium", "needs raw touch input");
  const context = await browser.newContext({ hasTouch: true, isMobile: true, viewport: { width: 480, height: 600 } });
  const page = await context.newPage();
  await open(page, 40);
  await page.evaluate(() => { document.body.style.height = "3000px"; });
  const cdp = await context.newCDPSession(page);
  const swipe = async (points: [number, number][]) => {
    const send = (type: string, touchPoints: object[]) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints } as never);
    await send("touchStart", [{ x: points[0]![0], y: points[0]![1] }]);
    for (const [x, y] of points.slice(1)) await send("touchMove", [{ x, y }]);
    await send("touchEnd", []);
  };
  for (let y = 50; y < 240; y += 22) await swipe(Array.from({ length: 12 }, (_, i) => [45 + i * 35, y] as [number, number]));
  expect(await cleaned(page)).toBe(1);
  await page.evaluate(() => window.handle.update({ since: window.ago(45) }));
  await painted(page);
  await swipe(Array.from({ length: 12 }, (_, i) => [200, 230 - i * 18] as [number, number]));
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(50);
  expect(await cleaned(page)).toBe(1);
  await context.close();
});

for (const look of ["dust", "ice", "plant"] as const) test(`a hundred ${look} cards stay smooth`, async ({ page, browserName }) => {
  test.skip(browserName !== "chromium", "one engine is enough for timing");
  await page.goto("/test/browser/plain.html");
  await page.waitForFunction(() => window.ready);
  const result = await page.evaluate(async name => {
    const grid = document.createElement("div");
    grid.style.cssText = "display:grid;grid-template-columns:repeat(3,1fr);gap:16px";
    document.body.append(grid);
    const began = performance.now();
    for (let i = 0; i < 100; i++) {
      const card = document.createElement("div");
      card.style.cssText = "height:200px;background:#fff";
      grid.append(card);
      window.lib.missme(card, { since: window.ago(95), theme: window.lib[name] });
    }
    const setup = performance.now() - began;
    const frames: number[] = [];
    let last = performance.now();
    for (let i = 0; i < 150; i++) {
      scrollBy(0, 45);
      await new Promise(requestAnimationFrame);
      const now = performance.now();
      frames.push(now - last);
      last = now;
    }
    frames.sort((a, b) => a - b);
    const live = [...document.querySelectorAll<HTMLCanvasElement>("[data-missme] canvas")].filter(c => c.width > 1).length;
    return { setup, median: frames[75]!, p95: frames[142]!, live };
  }, look);
  console.log("hundred cards", look, JSON.stringify(result));
  expect(result.live).toBeLessThan(40);
  expect(result.median).toBeLessThan(25);
  expect(result.p95).toBeLessThan(60);
});

test("react: one layer in strict mode, clean stays clean, latest callback runs", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  page.on("console", message => message.type() === "error" && errors.push(message.text()));
  await page.goto("/test/browser/react.html");
  await painted(page);
  await expect(layers(page)).toHaveCount(1);
  await expect(page.locator("#card")).toHaveClass("mine");
  expect(await layers(page).evaluate(node => getComputedStyle(node).borderRadius)).toBe("18px");
  await page.locator("#ref").click();
  await expect(page.locator("#card")).toHaveAttribute("data-ref", "yes");
  await page.locator("#render").click();
  await rub(page);
  await expect(page.locator("output")).toHaveText("cleaned 1 at 1");
  await expect(layers(page)).toHaveCount(0);
  await page.locator("#render").click();
  await page.locator("#save").click();
  await expect(layers(page)).toHaveCount(0);
  await expect(page.locator("#card")).toContainText("body 2");
  await page.locator("#age").click();
  await expect(layers(page)).toHaveCount(1);
  await page.locator("#toggle").click();
  await expect(layers(page)).toHaveCount(0);
  expect(errors).toEqual([]);
});

const freeze = async (page: Page, days = 95) => {
  await open(page, 2);
  await page.evaluate(d => window.handle.update({ since: window.ago(d), theme: window.lib.ice as never }), days);
  await painted(page);
};

test("ice cracks on the third tap", async ({ page }) => {
  await freeze(page);
  const box = (await page.locator("#card").boundingBox())!;
  for (const [x, y] of [[60, 60], [300, 50]]) await page.mouse.click(box.x + x!, box.y + y!);
  expect(await cleaned(page)).toBe(0);
  await page.mouse.click(box.x + 200, box.y + 170);
  expect(await cleaned(page)).toBe(1);
  await expect(layers(page)).toHaveCount(0);
  expect(await page.locator("#card").getAttribute("style")).toBeFalsy();
});

test("ice also melts by rubbing, and its button works by keyboard", async ({ page }) => {
  await freeze(page);
  await rub(page);
  expect(await cleaned(page)).toBe(1);
  await expect(layers(page)).toHaveCount(0);
  await page.evaluate(() => window.handle.update({ since: window.ago(50) }));
  await painted(page);
  await page.getByRole("button", { name: "Break the ice (untouched for 50 days)" }).focus();
  await page.keyboard.press("Enter");
  expect(await cleaned(page)).toBe(2);
  await expect(layers(page)).toHaveCount(0);
});

test("ice breaks without shards when motion is reduced", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await freeze(page);
  const box = (await page.locator("#card").boundingBox())!;
  for (let i = 0; i < 3; i++) await page.mouse.click(box.x + 60 + i * 20, box.y + 40);
  await expect(layers(page)).toHaveCount(0);
  await expect(page.locator("[data-missme-air]")).toHaveCount(0);
});

test("half-wiped dust settles again after the person leaves", async ({ page }) => {
  await open(page, 95);
  const full = await alpha(page, 0, 0.3);
  await rub(page, 0.4);
  await page.mouse.move(700, 500);
  await page.waitForTimeout(1500);
  expect(await alpha(page, 0, 0.3)).toBeLessThan(full * 0.5);
  await expect.poll(() => alpha(page, 0, 0.3), { timeout: 6000 }).toBeGreaterThan(full * 0.85);
  await expect(page.locator("[data-missme] svg")).toHaveCount(1);
  await rub(page, 0.4);
  expect(await cleaned(page)).toBe(0);
  await rub(page);
  expect(await cleaned(page)).toBe(1);
});

const leafiness = (page: Page) => page.evaluate(() => {
  const canvas = document.querySelector<HTMLCanvasElement>("#card [data-missme] canvas")!;
  const data = canvas.getContext("2d")!.getImageData(0, 0, canvas.width, canvas.height).data;
  let green = 0;
  for (let i = 0; i < data.length; i += 4) if (data[i + 3]! > 200 && data[i + 1]! > data[i]! * 1.05 && data[i + 1]! > data[i + 2]! * 1.3) green++;
  return green / (canvas.width / 400) ** 2;
});

const pot = async (page: Page, days = 95) => {
  await open(page, 2);
  await page.evaluate(d => window.handle.update({ since: window.ago(d), theme: window.lib.plant as never }), days);
  await painted(page);
};

test("a dry plant turns green as it is watered, then goes away", async ({ page }) => {
  await pot(page);
  expect(await leafiness(page)).toBeLessThan(20);
  await rub(page, 0.6);
  await expect.poll(() => leafiness(page)).toBeGreaterThan(100);
  expect(await cleaned(page)).toBe(0);
  await page.evaluate(() => { document.getElementById("card")!.style.width = "520px"; });
  await page.waitForFunction(() => document.querySelector<HTMLCanvasElement>("[data-missme] canvas")!.width >= 520);
  expect(await leafiness(page)).toBeGreaterThan(50);
  await rub(page);
  expect(await cleaned(page)).toBe(1);
  await expect(layers(page)).toHaveCount(0);
});

test("three taps water a plant", async ({ page }) => {
  await pot(page);
  const box = (await page.locator("#card").boundingBox())!;
  for (let i = 0; i < 3; i++) {
    expect(await cleaned(page)).toBe(0);
    await page.mouse.click(box.x + 60 + i * 20, box.y + 40);
  }
  expect(await cleaned(page)).toBe(1);
  await expect(layers(page)).toHaveCount(0);
});

test("a plant left half watered wilts again", async ({ page }) => {
  await pot(page);
  await rub(page, 0.6);
  await expect.poll(() => leafiness(page)).toBeGreaterThan(100);
  await page.mouse.move(700, 500);
  await expect.poll(() => leafiness(page), { timeout: 8000 }).toBeLessThan(20);
});

test("press mode ignores hovering and counts deliberate rubs", async ({ page }) => {
  await open(page, 95, { rub: "press" });
  const before = await alpha(page);
  await rub(page);
  expect(await alpha(page)).toBeCloseTo(before, 1);
  expect(await cleaned(page)).toBe(0);
  const box = (await page.locator("#card").boundingBox())!;
  await page.mouse.move(box.x + 5, box.y + 5);
  await page.mouse.down();
  await rub(page);
  await page.mouse.up();
  expect(await cleaned(page)).toBe(1);
  expect(await page.evaluate(() => getSelection()!.toString())).toBe("");
  await expect(layers(page)).toHaveCount(0);
  expect(await page.locator("#card").getAttribute("style")).toBeFalsy();
});

test("dragging across ice is not a tap", async ({ page }) => {
  await freeze(page);
  const box = (await page.locator("#card").boundingBox())!;
  for (let i = 0; i < 4; i++) {
    await page.mouse.move(box.x + 40, box.y + 40);
    await page.mouse.down();
    await page.mouse.move(box.x + 200, box.y + 44, { steps: 4 });
    await page.mouse.up();
  }
  expect(await cleaned(page)).toBe(0);
});

test("the button says how long it has been, in any language", async ({ page }) => {
  await open(page, 40);
  await expect(page.getByRole("button", { name: "Dust off (untouched for 40 days)" })).toHaveCount(1);
  await page.evaluate(() => window.handle.update({ label: (days: number) => `${days} din` }));
  await expect(page.getByRole("button", { name: "40 din" })).toHaveCount(1);
});

test("particles only cover the area they fly in", async ({ page }) => {
  await open(page, 95);
  await rub(page, 0.4);
  const air = page.locator("[data-missme-air]");
  await expect(air).toHaveCount(1);
  const [share, box] = await air.evaluate((node: HTMLCanvasElement) => [(node.width * node.height) / (innerWidth * innerHeight), node.getBoundingClientRect().toJSON()] as const);
  expect(share).toBeLessThan(0.6);
  const card = (await page.locator("#card").boundingBox())!;
  expect(box.left).toBeLessThan(card.x + card.width);
  expect(box.right).toBeGreaterThan(card.x);
  expect(box.bottom).toBeGreaterThan(card.y);
});

const withText = (page: Page) => page.evaluate(() => {
  document.getElementById("card")!.insertAdjacentHTML("afterbegin", '<p id="words" style="margin:0;padding:20px">Harbour Seafoods invoice</p><input id="field" value="hello">');
});
const selected = (page: Page) => page.evaluate(() => getSelection()!.toString().trim());

test("quick clicks and dragging do not select text while dirty", async ({ page }) => {
  await freeze(page);
  await withText(page);
  const box = (await page.locator("#words").boundingBox())!;
  await page.mouse.click(box.x + 60, box.y + 28, { clickCount: 2 });
  expect(await selected(page)).toBe("");
  await page.mouse.move(box.x + 25, box.y + 28);
  await page.mouse.down();
  await page.mouse.move(box.x + 160, box.y + 30, { steps: 5 });
  await page.mouse.up();
  expect(await selected(page)).toBe("");
  await page.mouse.click(box.x + 60, box.y + 28, { clickCount: 3 });
  expect(await cleaned(page)).toBe(1);
  expect(await selected(page)).toBe("");
});

test("holding the button past the end of a rub does not select text", async ({ page }) => {
  await open(page, 95);
  await withText(page);
  const box = (await page.locator("#words").boundingBox())!;
  await page.mouse.move(box.x + 25, box.y + 28);
  await page.mouse.down();
  await rub(page);
  expect(await cleaned(page)).toBe(1);
  await page.waitForTimeout(700);
  await page.mouse.move(box.x + 25, box.y + 28);
  await page.mouse.move(box.x + 160, box.y + 30, { steps: 5 });
  await page.mouse.up();
  expect(await selected(page)).toBe("");
});

test("fields stay usable while dirty, and text can be selected once clean", async ({ page }) => {
  await open(page, 95);
  await withText(page);
  await page.locator("#field").dblclick();
  expect(await page.locator("#field").evaluate((node: HTMLInputElement) => node.value.slice(node.selectionStart!, node.selectionEnd!))).toBe("hello");
  await page.evaluate(() => window.handle.clean());
  await expect(layers(page)).toHaveCount(0);
  await page.waitForTimeout(700);
  await page.locator("#words").dblclick({ position: { x: 60, y: 28 } });
  expect(await selected(page)).not.toBe("");
});
