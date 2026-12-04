/* ---- navigation.js ---- */
/*
 * Header: responsive menu.
 * Behaviour preserved from the approved V4 prototype:
 * - menu button toggles #mobile-nav, keeps aria-expanded and its label in sync
 * - choosing a link closes the menu
 * - Escape closes it and returns focus to the button
 * - widening past 900px closes it
 * Exposes TaxMaster.setMenu for the onboarding entry point.
 */
(function () {
  "use strict";
  var TM = (window.TaxMaster = window.TaxMaster || {});
  var menuButton = document.querySelector(".menu-btn");
  var mobileNav = document.querySelector(".mobile-nav");
  if (!menuButton || !mobileNav) return;

  function setMenu(open, returnFocus) {
    mobileNav.classList.toggle("open", open);
    menuButton.setAttribute("aria-expanded", open ? "true" : "false");
    menuButton.setAttribute("aria-label", open ? "Close navigation" : "Open navigation");
    if (returnFocus) menuButton.focus();
  }

  function isOpen() {
    return menuButton.getAttribute("aria-expanded") === "true";
  }

  menuButton.addEventListener("click", function () {
    setMenu(!isOpen());
  });

  mobileNav.querySelectorAll("a").forEach(function (link) {
    link.addEventListener("click", function () {
      setMenu(false);
    });
  });

  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape" && isOpen()) setMenu(false, true);
  });

  window.addEventListener("resize", function () {
    if (window.innerWidth > 900) setMenu(false);
  });

  TM.setMenu = setMenu;
  TM.menuButton = menuButton;
})();

/* ---- expertise.js ---- */
/*
 * "Your properties. Your entities. Your taxes. Connected." — the connected expertise section.
 *
 * Behaviour preserved from the approved V4 prototype:
 * - The illustration column is CSS-sticky; this script only decides which of the four
 *   stages is active. Scrolling is never hijacked, there is no autoplay and no delay.
 * - A stage becomes active once its text crosses a trigger line. Scrolling back up
 *   reverses the stages naturally because the same rule is evaluated on every frame.
 * - Stage text, diagram, progress bar, counter ("01 / 04") and the stage nav
 *   (aria-current="step") are always updated together.
 * - Stage nav buttons scroll the page to the stage's trigger position; smooth by
 *   default, instant when the visitor prefers reduced motion.
 * The trigger-line formula is the approved one, including the mobile variant that
 * accounts for the sticky illustration's height.
 */
(function () {
  "use strict";
  var section = document.querySelector("#services");
  if (!section) return;

  var stages = Array.prototype.slice.call(section.querySelectorAll(".stage"));
  var diagrams = Array.prototype.slice.call(section.querySelectorAll(".diagram"));
  var bars = Array.prototype.slice.call(section.querySelectorAll(".art-progress span"));
  var navButtons = Array.prototype.slice.call(section.querySelectorAll(".expertise-nav button"));
  var counter = section.querySelector("#stage-counter");
  var stickyArt = section.querySelector(".sticky-art");
  var TOTAL = "04";
  var MOBILE_BREAKPOINT = 900;

  var stageIndex = -1;
  var ticking = false;

  function pad(n) {
    return String(n).padStart(2, "0");
  }

  /* Y position (in viewport px) a stage's top must pass to become active. */
  function triggerLine() {
    if (window.innerWidth <= MOBILE_BREAKPOINT) {
      var artHeight = stickyArt.getBoundingClientRect().height;
      return Math.min(
        window.innerHeight - 45,
        Math.max(window.innerHeight * 0.5, artHeight + 68 + (window.innerHeight - artHeight - 68) * 0.42),
      );
    }
    return window.innerHeight * 0.48;
  }

  function setStage(i) {
    if (i === stageIndex) return;
    stageIndex = i;
    stages.forEach(function (el, j) {
      el.classList.toggle("is-active", i === j);
    });
    diagrams.forEach(function (el, j) {
      el.classList.toggle("active", i === j);
    });
    bars.forEach(function (el, j) {
      el.classList.toggle("active", i === j);
    });
    counter.textContent = pad(i + 1) + " / " + TOTAL;
    navButtons.forEach(function (button, j) {
      if (j === i) button.setAttribute("aria-current", "step");
      else button.removeAttribute("aria-current");
    });
  }

  function updateStage() {
    var line = triggerLine();
    var active = 0;
    stages.forEach(function (el, j) {
      if (el.getBoundingClientRect().top < line) active = j;
    });
    setStage(active);
    ticking = false;
  }

  function requestStage() {
    if (!ticking) {
      ticking = true;
      window.requestAnimationFrame(updateStage);
    }
  }

  window.addEventListener("scroll", requestStage, { passive: true });
  window.addEventListener("resize", requestStage);
  updateStage();

  navButtons.forEach(function (button) {
    button.addEventListener("click", function () {
      var target = stages[Number(button.dataset.jump)];
      var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      window.scrollTo({
        top: window.scrollY + target.getBoundingClientRect().top - triggerLine() + 25,
        behavior: reduce ? "instant" : "smooth",
      });
    });
  });
})();

/* ---- onboarding-entry.js ---- */
/*
 * Onboarding entry point for every "Start tax onboarding" / "Get started" CTA (.start).
 *
 * Two modes, set on <html data-onboarding-mode="..." data-onboarding-url="...">:
 *
 *   link     (default) CTAs are real links to the Tax Master onboarding flow at
 *            data-onboarding-url. Nothing is intercepted; they also work without JS.
 *   preview  CTAs open the approved V4 three-question illustrative preview dialog
 *            (#intake). Demo only: nothing is submitted or saved.
 *
 * Reviewers can force the preview with ?onboarding=preview in the page URL.
 * The preview logic below is the approved prototype's, unchanged in behaviour.
 */
(function () {
  "use strict";
  var TM = (window.TaxMaster = window.TaxMaster || {});
  var root = document.documentElement;
  var params = new URLSearchParams(window.location.search);
  var mode = params.get("onboarding") === "preview" ? "preview" : root.dataset.onboardingMode || "link";
  var ctas = Array.prototype.slice.call(document.querySelectorAll(".start"));

  if (mode === "link") {
    ctas.forEach(function (cta) {
      cta.addEventListener("click", function () {
        if (TM.setMenu) TM.setMenu(false);
      });
    });
    return;
  }

  /* ---------- Illustrative preview (approved V4 demo) ---------- */
  var questions = [
    {
      title: "Where do you live?",
      desc: "Let us understand your starting point.",
      label: "Residency",
      choices: ["In the United States", "Outside the United States", "Not sure which applies"],
    },
    {
      title: "How many U.S. properties do you own?",
      desc: "A single property or a growing portfolio, both are a starting point.",
      label: "Properties",
      choices: ["None yet", "1–2 properties", "3–5 properties", "6–9 properties", "10+ properties"],
    },
    {
      title: "What would you like help with?",
      desc: "Choose the area that best fits your needs.",
      label: "Support",
      choices: [
        "Tax returns",
        "Real estate bookkeeping",
        "Both tax returns and bookkeeping",
        "I need help figuring it out",
      ],
    },
  ];

  var dialog = document.querySelector("#intake");
  if (!dialog) return;
  var content = dialog.querySelector("#dialog-content");
  var progress = dialog.querySelector(".dialog-progress");
  var back = dialog.querySelector("#back");
  var stepLabel = dialog.querySelector("#step-label");
  var step = 0;
  var answers = [];
  var trigger = null;

  function el(tag, text, cls) {
    var e = document.createElement(tag);
    if (text) e.textContent = text;
    if (cls) e.className = cls;
    return e;
  }

  function render(focus) {
    if (focus === undefined) focus = true;
    content.replaceChildren();
    var done = step === questions.length;
    stepLabel.textContent = done ? "COMPLETE" : String(step + 1).padStart(2, "0") + " / 03";
    progress.setAttribute("aria-valuenow", step);
    progress.querySelector("i").style.width = (step / 3) * 100 + "%";
    back.disabled = step === 0;

    var heading = el("h2", done ? "Your starting point." : questions[step].title);
    heading.id = "question";
    heading.tabIndex = -1;
    content.append(
      heading,
      el(
        "p",
        done
          ? "Here is the information you selected. This preview does not create an application or determine your filing requirements."
          : questions[step].desc,
      ),
    );

    if (done) {
      var list = el("dl", "", "summary-items");
      questions.forEach(function (q, i) {
        var row = el("div");
        row.append(el("dt", q.label), el("dd", answers[i]));
        list.append(row);
      });
      var finish = el("button", "Return to website", "primary");
      finish.type = "button";
      finish.addEventListener("click", function () {
        dialog.close();
      });
      content.append(list, finish);
    } else {
      var options = el("div", "", "options");
      questions[step].choices.forEach(function (choice) {
        var selected = answers[step] === choice;
        var b = el("button", choice, "option" + (selected ? " selected" : ""));
        b.type = "button";
        b.setAttribute("aria-pressed", String(selected));
        b.addEventListener("click", function () {
          answers[step] = choice;
          step++;
          render();
        });
        b.append(el("span", "→"));
        options.append(b);
      });
      content.append(options);
    }
    if (focus) heading.focus({ preventScroll: true });
  }

  ctas.forEach(function (cta) {
    cta.addEventListener("click", function (event) {
      event.preventDefault();
      trigger = cta.closest(".mobile-nav") ? TM.menuButton : cta;
      if (TM.setMenu) TM.setMenu(false);
      step = 0;
      answers = [];
      render(false);
      dialog.showModal();
      document.body.style.overflow = "hidden";
      dialog.querySelector("#question").focus();
    });
  });

  back.addEventListener("click", function () {
    if (step > 0) {
      step--;
      render();
    }
  });
  dialog.querySelector(".close").addEventListener("click", function () {
    dialog.close();
  });
  dialog.addEventListener("close", function () {
    document.body.style.overflow = "";
    answers = [];
    if (trigger) trigger.focus();
  });
})();
