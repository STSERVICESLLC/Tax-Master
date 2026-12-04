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
