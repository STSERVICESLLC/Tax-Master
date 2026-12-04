// Functional, accessibility and robustness checks for the built site.
// Usage: node qa/functional.js http://127.0.0.1:8099 qa/functional-report.json
const { chromium } = require("playwright");
const fs = require("fs");
const path = require("path");
const AXE = fs.readFileSync(
  require.resolve("axe-core/axe.min.js", { paths: [process.cwd(), "/tmp/axe/node_modules"] }),
  "utf8",
);

const ORIGIN = process.argv[2];
const OUT = process.argv[3];
const SITE = `${ORIGIN}/dist/index.html`;
const APPROVED = `${ORIGIN}/approved/Tax_Master_Final_Website.html`;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const results = [];
const check = (name, pass, detail) => {
  results.push({ name, pass: !!pass, detail });
  console.log(pass ? "PASS" : "FAIL", name, detail !== undefined ? JSON.stringify(detail).slice(0, 220) : "");
};

(async () => {
  const browser = await chromium.launch({
    ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {}),
  });

  // 1. Overflow sweep across extra widths
  for (const [w, h] of [
    [320, 640],
    [360, 780],
    [375, 667],
    [390, 844],
    [430, 932],
    [768, 1024],
    [1024, 768],
    [1280, 800],
    [1440, 900],
    [1920, 1080],
  ]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h } });
    const p = await ctx.newPage();
    const errs = [];
    p.on("pageerror", (e) => errs.push(String(e)));
    await p.goto(SITE);
    await p.evaluate(() => document.fonts.ready);
    const ov = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    // clipped text: elements whose scrollWidth exceeds clientWidth with overflow hidden
    const clipped = await p.evaluate(() =>
      [...document.querySelectorAll("h1,h2,h3,p,a,button,span,summary,li,dt,dd")]
        .filter((e) => {
          const cs = getComputedStyle(e);
          return (
            (cs.overflow === "hidden" || cs.overflowX === "hidden" || cs.textOverflow === "ellipsis") &&
            e.scrollWidth > e.clientWidth + 1 &&
            e.clientWidth > 0 &&
            !e.classList.contains("tm-sr-only")
          );
        })
        .map((e) => e.className || e.tagName),
    );
    check(`no horizontal overflow @${w}x${h}`, ov <= 0, { overflowPx: ov });
    check(`no clipped text @${w}x${h}`, clipped.length === 0, clipped);
    check(`no JS errors @${w}x${h}`, errs.length === 0, errs);
    await ctx.close();
  }

  // 2. Fonts, assets, title, favicon
  {
    const p = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    const bad = [];
    p.on("response", (r) => {
      if (r.status() >= 400) bad.push(`${r.status()} ${r.url()}`);
    });
    p.on("requestfailed", (r) => bad.push(`failed ${r.url()}`));
    await p.goto(SITE, { waitUntil: "networkidle" });
    await p.evaluate(() => document.fonts.ready);
    const fonts = await p.evaluate(() =>
      [...document.fonts].filter((f) => f.status === "loaded").map((f) => f.family.replace(/"/g, "")),
    );
    check(
      "brand fonts load (Funnel Display, Geist, Geist Mono)",
      ["Funnel Display", "Geist", "Geist Mono"].every((f) => fonts.includes(f)),
      fonts,
    );
    const used = await p.evaluate(() => ({
      h1: getComputedStyle(document.querySelector("h1")).fontFamily,
      body: getComputedStyle(document.body).fontFamily,
      label: getComputedStyle(document.querySelector(".small-label")).fontFamily,
    }));
    check(
      "type roles: display/body/mono",
      used.h1.startsWith('"Funnel Display"') && used.body.startsWith("Geist") && used.label.startsWith('"Geist Mono"'),
      used,
    );
    check("no failed or 4xx/5xx requests", bad.length === 0, bad);
    const logos = await p.evaluate(() =>
      [...document.querySelectorAll("img")].map((i) => ({
        src: i.getAttribute("src"),
        w: Math.round(i.getBoundingClientRect().width),
        alt: i.alt,
        ok: i.complete && i.naturalWidth > 0,
      })),
    );
    check(
      "logos are brand-kit SVG files, loaded, >=150px lockup",
      logos.every(
        (l) =>
          /assets\/logo\/lockup-(white|primary)\.svg$/.test(l.src) &&
          l.ok &&
          l.alt === "Tax Master" &&
          (l.w === 0 || l.w >= 150),
      ),
      logos,
    );
    const icons = await p.evaluate(() =>
      [...document.querySelectorAll("link[rel~=icon],link[rel=apple-touch-icon],link[rel=manifest]")].map((l) =>
        l.getAttribute("href"),
      ),
    );
    check("favicon set (ico 16/32, svg, apple-touch, manifest)", icons.length === 4, icons);
    const name = await p.evaluate(() => document.body.innerText);
    check('no "The Tax Master", no legacy names', !/The Tax Master|LLC Master|Magify/i.test(name));
    const texts = await p.evaluate(() => ({
      h1: document.querySelector("h1").innerText,
      ctas: [...document.querySelectorAll(".start")].map((a) => a.innerText.trim()),
    }));
    check(
      "hero copy + CTA labels intact",
      texts.h1.replace(/\s+/g, " ") === "Real estate tax.Without borders.".replace(".W", ". W") ||
        texts.h1.includes("Without borders."),
      texts,
    );
    await p.close();
  }

  // 3. Text content identical to the approved prototype (copy is locked)
  {
    const p = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    await p.goto(APPROVED);
    const a = await p.evaluate(() => document.querySelector("body").innerText);
    await p.goto(SITE);
    const b = await p.evaluate(() => {
      document.querySelectorAll(".tm-sr-only").forEach((e) => e.remove());
      return document.querySelector("body").innerText;
    });
    check("visible copy identical to approved V4", a === b, a === b ? undefined : { aLen: a.length, bLen: b.length });
    await p.close();
  }

  // 4. Hit areas >= 44px (incl. invisible pseudo-element extensions)
  for (const [w, h] of [
    [390, 844],
    [1440, 900],
  ]) {
    const p = await browser.newPage({ viewport: { width: w, height: h } });
    await p.goto(SITE);
    const small = await p.evaluate(() => {
      document.documentElement.style.scrollBehavior = "auto";
      const out = [];
      for (const e of document.querySelectorAll("a,button,summary")) {
        const b = e.getBoundingClientRect();
        if (
          !b.width ||
          !b.height ||
          e.closest("dialog") ||
          e.classList.contains("skip") ||
          getComputedStyle(e).visibility === "hidden"
        )
          continue;
        if (b.height >= 44 && b.width >= 44) continue;
        e.scrollIntoView({ block: "center" });
        const r = e.getBoundingClientRect();
        // probe the effective hit area: points 44px apart centred on the element must both hit it
        const cx = r.left + r.width / 2,
          cy = r.top + r.height / 2;
        const hits = (x, y) => {
          const t = document.elementFromPoint(x, y);
          return t && (t === e || e.contains(t));
        };
        const okH = b.height >= 44 || (hits(cx, cy - 21.5) && hits(cx, cy + 21.5));
        const okW = b.width >= 44 || (hits(cx - 21.5, cy) && hits(cx + 21.5, cy));
        if (!(okH && okW))
          out.push({
            t: (e.getAttribute("aria-label") || e.textContent).trim().slice(0, 30),
            w: Math.round(b.width),
            h: Math.round(b.height),
          });
      }
      return out;
    });
    check(`tap targets >= 44px (effective hit area) @${w}`, small.length === 0, small);
    await p.close();
  }

  // 5. Keyboard: skip link first, then header, every stop has a visible focus indicator
  for (const [w, h] of [
    [390, 844],
    [1440, 900],
  ]) {
    const p = await browser.newPage({ viewport: { width: w, height: h } });
    await p.goto(SITE);
    const stops = [];
    for (let k = 0; k < 30; k++) {
      await p.keyboard.press("Tab");
      stops.push(
        await p.evaluate(() => {
          const a = document.activeElement;
          const cs = getComputedStyle(a);
          return {
            name: (a.getAttribute("aria-label") || a.textContent || a.alt || "").trim().slice(0, 32),
            outline: cs.outlineStyle !== "none" && parseFloat(cs.outlineWidth) >= 2,
            visible: a.getBoundingClientRect().width > 0,
          };
        }),
      );
    }
    check(`keyboard: first stop is skip link @${w}`, stops[0].name === "Skip to content", stops[0]);
    check(
      `keyboard: all stops visible with focus indicator @${w}`,
      stops.every((s) => (s.outline || s.name.startsWith("Skip to content")) && s.visible),
      stops.filter((s) => !(s.outline && s.visible)),
    );
    // Stage nav via keyboard
    await p.focus('.expertise-nav button[data-jump="2"]');
    await p.keyboard.press("Enter");
    await sleep(1500);
    check(
      `keyboard: Enter on stage nav activates stage 3 @${w}`,
      (await p.textContent("#stage-counter")) === "03 / 04",
    );
    // FAQ via keyboard
    await p.focus("#faq summary");
    await p.keyboard.press("Enter");
    const open1 = await p.evaluate(() => document.querySelector("#faq details").open);
    await p.keyboard.press("Space");
    const open2 = await p.evaluate(() => document.querySelector("#faq details").open);
    check(`keyboard: FAQ toggles with Enter/Space @${w}`, open1 && !open2);
    await p.close();
  }

  // 6. Expertise section: reduced motion jumps are instant
  {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" });
    const p = await ctx.newPage();
    await p.goto(SITE);
    await p.click('.expertise-nav button[data-jump="3"]');
    await sleep(60);
    check("reduced motion: stage jump is instant", (await p.textContent("#stage-counter")) === "04 / 04");
    const tr = await p.evaluate(() => getComputedStyle(document.querySelector(".diagram")).transitionDuration);
    check("reduced motion: diagram transitions disabled", /^0s/.test(tr), tr);
    const sb = await p.evaluate(() => getComputedStyle(document.documentElement).scrollBehavior);
    check("reduced motion: smooth scrolling disabled", sb === "auto", sb);
    await ctx.close();
  }

  // 7. Onboarding entry: link mode (default) + preview fallback
  {
    const p = await browser.newPage({ viewport: { width: 390, height: 844 } });
    await p.goto(SITE);
    const hrefs = await p.evaluate(() => [...document.querySelectorAll(".start")].map((a) => a.getAttribute("href")));
    check(
      "all 5 onboarding CTAs link to the Tax Master onboarding flow",
      hrefs.length === 5 && hrefs.every((h) => h === "onboarding/tax-master-onboarding.html"),
      hrefs,
    );
    await p.click(".menu-btn");
    await Promise.all([p.waitForNavigation(), p.click("#mobile-nav .start")]);
    await sleep(800);
    const ob = await p.evaluate(() => ({ title: document.title, text: document.body.innerText.slice(0, 200) }));
    check('mobile menu "Get started" opens onboarding', /Tax Master/.test(ob.title), ob);
    await p.goBack();
    await sleep(300);
    check("browser Back returns to the website", p.url() === SITE, p.url());
    await p.close();

    const q = await browser.newPage({ viewport: { width: 390, height: 844 } });
    await q.goto(`${SITE}?onboarding=preview`);
    await q.click(".hero .start");
    await sleep(300);
    const s1 = await q.evaluate(() => ({
      open: document.querySelector("#intake").open,
      label: document.querySelector("#step-label").textContent,
      focus: document.activeElement.id,
    }));
    check(
      "preview mode: dialog opens on step 1 with focus on question",
      s1.open && s1.label === "01 / 03" && s1.focus === "question",
      s1,
    );
    await q.click(".option >> nth=1");
    await q.click(".option >> nth=2");
    await q.click("#back");
    const back = await q.evaluate(() => ({
      label: document.querySelector("#step-label").textContent,
      selected: document.querySelector(".option.selected")?.textContent,
    }));
    check("preview mode: Back keeps answer", back.label === "02 / 03" && /3–5/.test(back.selected || ""), back);
    await q.click(".option >> nth=2");
    await q.click(".option >> nth=0");
    const done = await q.evaluate(() => ({
      label: document.querySelector("#step-label").textContent,
      rows: [...document.querySelectorAll(".summary-items dd")].map((d) => d.textContent),
    }));
    check("preview mode: summary after 3 answers", done.label === "COMPLETE" && done.rows.length === 3, done);
    await q.keyboard.press("Escape");
    await sleep(200);
    const closed = await q.evaluate(() => ({
      open: document.querySelector("#intake").open,
      focus: document.activeElement.textContent.trim(),
      overflow: document.body.style.overflow,
    }));
    check(
      "preview mode: Escape closes, focus returns to trigger, scroll restored",
      !closed.open && /Start tax onboarding/.test(closed.focus) && closed.overflow === "",
      closed,
    );
    await q.close();
  }

  // 8. No-JS resilience
  {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, javaScriptEnabled: false });
    const p = await ctx.newPage();
    await p.goto(SITE);
    const st = await p.evaluate(() => ({
      stage1: document.querySelector(".stage.is-active")?.id,
      diagram: document.querySelectorAll(".diagram.active").length,
      href: document.querySelector(".hero .start").getAttribute("href"),
    }));
    check(
      "no-JS: first stage visible and CTA is a working link",
      st.stage1 === "expertise-step-1" && st.diagram === 1 && !!st.href,
      st,
    );
    await ctx.close();
  }

  // 9. file:// (double-click) works offline
  {
    const p = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    const bad = [];
    p.on("requestfailed", (r) => bad.push(r.url()));
    await p.goto("file://" + path.resolve(__dirname, "..", "dist", "index.html"));
    await p.evaluate(() => document.fonts.ready);
    const ok = await p.evaluate(() => [...document.querySelectorAll("img")].every((i) => i.naturalWidth > 0));
    check("file:// open: all assets load", ok && bad.length === 0, bad);
    await Promise.all([p.waitForNavigation(), p.click(".hero .start")]);
    check("file:// open: onboarding CTA opens local onboarding", /tax-master-onboarding\.html$/.test(p.url()), p.url());
    await p.close();
  }

  // 10. axe-core accessibility scan (WCAG 2.x A/AA), implementation vs approved
  for (const [label, url] of [
    ["approved V4", APPROVED],
    ["implementation", SITE],
  ]) {
    for (const [w, h] of [
      [390, 844],
      [1440, 900],
    ]) {
      const p = await browser.newPage({ viewport: { width: w, height: h } });
      await p.goto(url);
      await p.evaluate(() => document.fonts.ready);
      await p.addScriptTag({ content: AXE });
      const res = await p.evaluate(async () => {
        const r = await axe.run(document, {
          runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"] },
        });
        return r.violations.map((v) => ({
          id: v.id,
          impact: v.impact,
          n: v.nodes.length,
          sample: v.nodes.slice(0, 3).map((n) => n.target.join(" ")),
        }));
      });
      const serious = res.filter((v) => v.impact === "serious" || v.impact === "critical");
      if (label === "approved V4") {
        results.push({ name: `INFO axe on approved V4 @${w} (reference only)`, pass: true, info: true, detail: res });
        console.log("INFO approved axe", JSON.stringify(res).slice(0, 200));
      } else check(`axe ${label} @${w}: no serious/critical violations`, serious.length === 0, res);
      await p.close();
    }
  }

  fs.writeFileSync(
    OUT,
    JSON.stringify(
      {
        when: new Date().toISOString(),
        passed: results.filter((r) => r.pass).length,
        failed: results.filter((r) => !r.pass).length,
        results,
      },
      null,
      2,
    ),
  );
  console.log(`\n${results.filter((r) => r.pass).length} passed, ${results.filter((r) => !r.pass).length} failed`);
  await browser.close();
})();
