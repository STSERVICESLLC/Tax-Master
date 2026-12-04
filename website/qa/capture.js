// Screenshot + behaviour capture for the Tax Master website.
// Usage: node qa/capture.js --url http://127.0.0.1:8099/approved/Tax_Master_Final_Website.html --out qa/baseline [--fonts]
// --fonts injects the bundled OFL font files into a page that does not load them (used to
// produce a font-matched baseline of the approved prototype for pixel comparison).
const { chromium } = require("playwright");
const fs = require("fs");
const path = require("path");

const args = process.argv.slice(2);
const arg = (k, d) => {
  const i = args.indexOf(k);
  return i >= 0 ? args[i + 1] : d;
};
const URL_ = arg("--url");
const OUT = arg("--out");
const FONTS = args.includes("--fonts");
const ORIGIN = new URL(URL_).origin;
fs.mkdirSync(OUT, { recursive: true });

const FONT_CSS = `
@font-face{font-family:"Funnel Display";src:url("${ORIGIN}/src/assets/fonts/funnel-display-latin-wght-normal.woff2") format("woff2");font-weight:300 800;font-display:block}
@font-face{font-family:"Geist";src:url("${ORIGIN}/src/assets/fonts/geist-latin-wght-normal.woff2") format("woff2");font-weight:100 900;font-display:block}
@font-face{font-family:"Geist Mono";src:url("${ORIGIN}/src/assets/fonts/geist-mono-latin-wght-normal.woff2") format("woff2");font-weight:100 900;font-display:block}`;

const VIEWPORTS = [
  { w: 390, h: 844, reduced: false },
  { w: 768, h: 1024, reduced: false },
  { w: 1440, h: 900, reduced: false },
  { w: 390, h: 844, reduced: true },
  { w: 1440, h: 900, reduced: true },
];

const SECTIONS = [
  ["01-hero", ".hero"],
  ["02-audience", "#investors"],
  ["03-expertise-intro", "#services"],
  ["08-process", "#process"],
  ["09-faq", "#faq"],
  ["10-closing", ".closing"],
  ["11-footer", ".footer"],
];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function prep(page) {
  if (FONTS) await page.addStyleTag({ content: FONT_CSS });
  await page.evaluate(() => document.fonts.ready);
  await sleep(300);
}

async function scrollToY(page, y) {
  await page.evaluate((y) => {
    document.documentElement.style.scrollBehavior = "auto";
    window.scrollTo(0, y);
  }, y);
  await sleep(120);
  await page.evaluate(() => {
    document.documentElement.style.scrollBehavior = "";
  });
  await sleep(650);
}

(async () => {
  const browser = await chromium.launch({
    ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {}),
  });
  const report = { url: URL_, fonts: FONTS, viewports: {} };
  for (const vp of VIEWPORTS) {
    const tag = `${vp.w}x${vp.h}${vp.reduced ? "-reduced" : ""}`;
    const ctx = await browser.newContext({
      viewport: { width: vp.w, height: vp.h },
      deviceScaleFactor: 1,
      reducedMotion: vp.reduced ? "reduce" : "no-preference",
    });
    const page = await ctx.newPage();
    const errors = [];
    page.on("pageerror", (e) => errors.push(String(e)));
    page.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });
    const failed = [];
    page.on("requestfailed", (r) => failed.push(r.url()));
    await page.goto(URL_, { waitUntil: "load" });
    await prep(page);
    const r = { errors, failed };

    // Fonts actually in use
    r.fonts = await page.evaluate(() =>
      ["Funnel Display", "Geist", "Geist Mono"].map((f) => [
        f,
        document.fonts.check(`16px "${f}"`) &&
          [...document.fonts].some((ff) => ff.family.replace(/"/g, "") === f && ff.status === "loaded"),
      ]),
    );

    // Overflow
    r.overflowX = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    r.docHeight = await page.evaluate(() => document.documentElement.scrollHeight);

    await page.screenshot({ path: path.join(OUT, `${tag}-00-fullpage.png`), fullPage: true });

    // Section viewport shots (section top aligned to viewport top)
    for (const [name, sel] of SECTIONS) {
      const y = await page.evaluate((s) => {
        const e = document.querySelector(s);
        return e.getBoundingClientRect().top + window.scrollY;
      }, sel);
      await scrollToY(page, y);
      await page.screenshot({ path: path.join(OUT, `${tag}-${name}.png`) });
    }

    // Expertise: natural scroll down then up, recording counter + sticky position
    const sec = await page.evaluate(() => {
      const s = document.querySelector("#services");
      const b = s.getBoundingClientRect();
      return { top: b.top + scrollY, h: b.height };
    });
    const down = [],
      up = [];
    const stepPx = 60;
    const probe = async () =>
      page.evaluate(() => ({
        c: document.querySelector("#stage-counter").textContent,
        art: Math.round(document.querySelector(".sticky-art").getBoundingClientRect().top),
        active: [...document.querySelectorAll(".diagram")].findIndex((d) => d.classList.contains("active")),
        nav: [...document.querySelectorAll(".expertise-nav button")].findIndex(
          (b) => b.getAttribute("aria-current") === "step",
        ),
      }));
    for (let y = sec.top - vp.h; y <= sec.top + sec.h; y += stepPx) {
      await page.evaluate((y) => {
        document.documentElement.style.scrollBehavior = "auto";
        window.scrollTo(0, y);
      }, y);
      await sleep(40);
      down.push({ y, ...(await probe()) });
    }
    for (let y = sec.top + sec.h; y >= sec.top - vp.h; y -= stepPx) {
      await page.evaluate((y) => window.scrollTo(0, y), y);
      await sleep(40);
      up.push({ y, ...(await probe()) });
    }
    const seq = (a) => a.map((x) => x.c).filter((c, i, arr) => i === 0 || c !== arr[i - 1]);
    r.expertiseScroll = {
      downSequence: seq(down),
      upSequence: seq(up),
      consistent: down.concat(up).every((x) => x.active === x.nav && Number(x.c.slice(0, 2)) - 1 === x.active),
    };
    // sticky: art top constant across a stretch while stage changes
    const artTops = down.filter((x) => x.art >= 0 && x.art < vp.h).map((x) => x.art);
    r.expertiseScroll.stickyTopMode = artTops
      .sort((a, b) => artTops.filter((v) => v === a).length - artTops.filter((v) => v === b).length)
      .pop();
    // release: after the section, art top must be negative/scrolled away
    r.expertiseScroll.releasedAfter = down[down.length - 1].art < 0;
    await page.evaluate(() => {
      document.documentElement.style.scrollBehavior = "";
    });

    // Stage shots via natural scroll to each stage's trigger position
    for (let i = 0; i < 4; i++) {
      const y = await page.evaluate((i) => {
        const st = document.querySelectorAll(".stage")[i];
        const ht = document.querySelector(".sticky-art").getBoundingClientRect().height;
        const line =
          innerWidth <= 900
            ? Math.min(innerHeight - 45, Math.max(innerHeight * 0.5, ht + 68 + (innerHeight - ht - 68) * 0.42))
            : innerHeight * 0.48;
        return scrollY + st.getBoundingClientRect().top - line + 25;
      }, i);
      await scrollToY(page, y);
      await page.screenshot({
        path: path.join(OUT, `${tag}-${String(4 + i).padStart(2, "0")}-expertise-stage-${i + 1}.png`),
      });
    }

    // Direct stage navigation (click nav buttons, both directions)
    const jumps = [];
    for (const i of [3, 1, 0, 2, 3, 0]) {
      await page.click(`.expertise-nav button[data-jump="${i}"]`);
      await sleep(vp.reduced ? 250 : 1400);
      jumps.push({ target: i + 1, counter: await page.textContent("#stage-counter") });
    }
    r.stageJumps = jumps;
    r.stageJumpsOk = jumps.every((j) => Number(j.counter.slice(0, 2)) === j.target);

    // Keyboard: Tab order reaches stage nav buttons; Enter activates
    await scrollToY(page, 0);
    const tabStops = [];
    for (let k = 0; k < 40; k++) {
      await page.keyboard.press("Tab");
      tabStops.push(
        await page.evaluate(() => {
          const a = document.activeElement;
          const cs = getComputedStyle(a);
          return {
            tag: a.tagName,
            text: (a.getAttribute("aria-label") || a.textContent || "").trim().slice(0, 40),
            visible: a.getBoundingClientRect().width > 0,
            outline: cs.outlineStyle !== "none" && cs.outlineWidth !== "0px",
          };
        }),
      );
    }
    r.tabStops = tabStops;

    // FAQ accordion
    const faq = [];
    const summaries = await page.$$("#faq summary");
    for (let i = 0; i < summaries.length; i++) {
      await summaries[i].scrollIntoViewIfNeeded();
      await summaries[i].click();
      await sleep(150);
      faq.push(await page.evaluate((i) => document.querySelectorAll("#faq details")[i].open, i));
    }
    r.faqOpens = faq;
    await page.evaluate(() => {
      document.documentElement.style.scrollBehavior = "auto";
      document.querySelector("#faq details").scrollIntoView({ block: "center" });
      document.documentElement.style.scrollBehavior = "";
    });
    await sleep(300);
    await page.screenshot({ path: path.join(OUT, `${tag}-09b-faq-open.png`) });
    for (const s of summaries) await s.click();
    r.faqClosed = await page.evaluate(() => [...document.querySelectorAll("#faq details")].every((d) => !d.open));

    // Tap targets (interactive elements that are visible) below 44px
    await scrollToY(page, 0);
    r.smallTargets = await page.evaluate(() =>
      [...document.querySelectorAll("a,button,summary")]
        .filter((e) => {
          const b = e.getBoundingClientRect();
          const cs = getComputedStyle(e);
          return (
            b.width > 0 &&
            b.height > 0 &&
            cs.visibility !== "hidden" &&
            !e.closest("dialog") &&
            !e.classList.contains("skip") &&
            (b.height < 44 || b.width < 44)
          );
        })
        .map((e) => ({
          t: (e.getAttribute("aria-label") || e.textContent).trim().slice(0, 30),
          w: Math.round(e.getBoundingClientRect().width),
          h: Math.round(e.getBoundingClientRect().height),
          inline: !!e.closest("p"),
        })),
    );

    // Mobile nav
    if (vp.w <= 900) {
      await page.click(".menu-btn");
      await sleep(400);
      r.mobileNav = {
        expanded: await page.getAttribute(".menu-btn", "aria-expanded"),
        label: await page.getAttribute(".menu-btn", "aria-label"),
        visible: await page.isVisible("#mobile-nav a"),
      };
      await page.screenshot({ path: path.join(OUT, `${tag}-12-mobile-nav-open.png`) });
      await page.keyboard.press("Escape");
      await sleep(250);
      r.mobileNav.afterEscape = await page.getAttribute(".menu-btn", "aria-expanded");
      r.mobileNav.focusReturned = await page.evaluate(() => document.activeElement.classList.contains("menu-btn"));
      await page.click(".menu-btn");
      await sleep(300);
      await page.click('#mobile-nav a[href="#faq"]');
      await sleep(1200);
      r.mobileNav.linkCloses = (await page.getAttribute(".menu-btn", "aria-expanded")) === "false";
      r.mobileNav.linkScrolled = await page.evaluate(
        () => Math.abs(document.querySelector("#faq").getBoundingClientRect().top) < 140,
      );
    }

    // Onboarding entry point (hero CTA)
    await scrollToY(page, 0);
    const heroCta = page.locator(".hero .start").first();
    r.heroCta = { tag: await heroCta.evaluate((e) => e.tagName), href: await heroCta.getAttribute("href") };
    if (r.heroCta.tag === "BUTTON") {
      await heroCta.click();
      await sleep(400);
      r.onboarding = { mode: "demo-dialog", open: await page.evaluate(() => document.querySelector("#intake").open) };
      await page.screenshot({ path: path.join(OUT, `${tag}-13-onboarding-entry.png`) });
      await page.keyboard.press("Escape");
    } else {
      const [resp] = await Promise.all([page.waitForNavigation({ waitUntil: "load" }), heroCta.click()]);
      await sleep(1200);
      r.onboarding = { mode: "link", landedOn: page.url(), status: resp && resp.status(), title: await page.title() };
      await page.screenshot({ path: path.join(OUT, `${tag}-13-onboarding-entry.png`) });
    }
    report.viewports[tag] = r;
    await ctx.close();
    console.log(
      tag,
      "overflowX",
      r.overflowX,
      "errors",
      errors.length,
      "down",
      r.expertiseScroll.downSequence.join(">"),
      "up",
      r.expertiseScroll.upSequence.join(">"),
      "jumpsOk",
      r.stageJumpsOk,
      "onboarding",
      JSON.stringify(r.onboarding),
    );
  }
  fs.writeFileSync(path.join(OUT, "capture-report.json"), JSON.stringify(report, null, 2));
  await browser.close();
})();
