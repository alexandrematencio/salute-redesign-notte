/* ============================================================================
   SALUTE! — Page Épicerie : entrée, révélation des cartes, filtres par rayon.
   Exposé via window.SaluteEpicerie(gsap, ST, REDUCED), appelé par main.js::boot.
   ========================================================================== */
window.SaluteEpicerie = function (gsap, ST, REDUCED) {
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var $ = function (s, c) { return (c || document).querySelector(s); };

  var titleLines = $$(".sub-hero__title .line > span");
  var cards = $$("[data-shop-grid] .p-card");
  var filterBtns = $$("[data-filters] button");

  /* ---- Entrée du titre ---- */
  if (REDUCED) {
    gsap.set(titleLines, { yPercent: 0 });
  } else {
    gsap.set(titleLines, { yPercent: 115 });
    gsap.to(titleLines, { yPercent: 0, duration: 1.1, stagger: 0.12, ease: "power4.out", delay: 0.55 });
  }

  /* ---- Révélation des cartes au scroll ---- */
  if (REDUCED) {
    gsap.set(cards, { opacity: 1, y: 0 });
  } else {
    gsap.set(cards, { opacity: 0, y: 40 });
    ST.batch(cards, {
      start: "top 90%",
      onEnter: function (els) {
        gsap.to(els, { opacity: 1, y: 0, scale: 1, duration: 0.8, stagger: 0.07, ease: "power3.out", overwrite: true });
      }
    });
  }

  /* ---- Filtres ---- */
  function applyFilter(key) {
    cards.forEach(function (card) {
      var match = key === "tous" || card.getAttribute("data-cat") === key;
      card.classList.toggle("is-hidden", !match);
    });
    var visible = cards.filter(function (c) { return !c.classList.contains("is-hidden"); });
    if (!REDUCED) {
      gsap.fromTo(visible,
        { opacity: 0, y: 22, scale: 0.985 },
        { opacity: 1, y: 0, scale: 1, duration: 0.6, stagger: 0.04, ease: "power3.out", overwrite: true });
    } else {
      gsap.set(visible, { opacity: 1, y: 0 });
    }
    if (ST) ST.refresh();
  }

  filterBtns.forEach(function (btn) {
    btn.addEventListener("click", function () {
      filterBtns.forEach(function (b) { b.classList.remove("is-active"); });
      btn.classList.add("is-active");
      applyFilter(btn.getAttribute("data-filter"));
    });
  });
};
