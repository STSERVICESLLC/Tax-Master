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
