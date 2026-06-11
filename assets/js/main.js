/* ============================================================================
   SALUTE! — Concept "Notte" · orchestration GSAP + Lenis
   Partagé entre index.html et epicerie.html. Chaque effet est protégé par la
   présence de son hook DOM, donc le fichier est sûr sur les deux pages.
   ========================================================================== */
(function () {
  "use strict";

  var REDUCED = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var hasGSAP = !!window.gsap;
  var $  = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };

  /* --- Dégradé gracieux : pas de GSAP → on révèle tout et on s'arrête ------- */
  if (!hasGSAP) {
    var pl = $("[data-preloader]"); if (pl) pl.style.display = "none";
    var ce = $("[data-curtains]"); if (ce) ce.style.display = "none";
    document.documentElement.classList.remove("is-entering");
    return;
  }

  var gsap = window.gsap;
  gsap.registerPlugin(window.ScrollTrigger);
  var ST = window.ScrollTrigger;
  if (REDUCED) document.body.classList.add("reduced");

  /* ------------------------------------------------------ Smooth scroll --- */
  var lenis = null;
  function initLenis() {
    if (REDUCED || !window.Lenis) return;
    lenis = new window.Lenis({ lerp: 0.1, wheelMultiplier: 1, smoothWheel: true });
    lenis.on("scroll", ST.update);
    gsap.ticker.add(function (t) { lenis.raf(t * 1000); });
    gsap.ticker.lagSmoothing(0);
    window.__lenis = lenis;
  }

  /* ----------------------------------------------------- Custom cursor ---- */
  function initCursor() {
    var dot = $("[data-cursor-dot]"), ring = $("[data-cursor-ring]");
    if (!dot || !ring || window.matchMedia("(pointer: coarse)").matches) return;
    var label = $(".drag-label", ring);
    var xT = gsap.quickTo(ring, "x", { duration: 0.18, ease: "power3" });
    var yT = gsap.quickTo(ring, "y", { duration: 0.18, ease: "power3" });
    var xd = gsap.quickTo(dot, "x", { duration: 0.06, ease: "power3" });
    var yd = gsap.quickTo(dot, "y", { duration: 0.06, ease: "power3" });
    window.addEventListener("mousemove", function (e) {
      xT(e.clientX); yT(e.clientY); xd(e.clientX); yd(e.clientY);
    }, { passive: true });

    $$("[data-cursor], a, button").forEach(function (el) {
      var mode = el.getAttribute("data-cursor");
      el.addEventListener("mouseenter", function () {
        ring.classList.add("is-hover"); dot.classList.add("is-hover");
        if (mode === "drag") { ring.classList.add("is-drag"); if (label) label.textContent = "glisser"; }
        else if (mode === "view") { ring.classList.add("is-drag"); if (label) label.textContent = "voir"; }
      });
      el.addEventListener("mouseleave", function () {
        ring.classList.remove("is-hover", "is-drag"); dot.classList.remove("is-hover");
      });
    });
    document.addEventListener("mouseleave", function () { gsap.to([dot, ring], { opacity: 0, duration: 0.3 }); });
    document.addEventListener("mouseenter", function () { gsap.to([dot, ring], { opacity: 1, duration: 0.3 }); });
  }

  /* ------------------------------------------------------- Magnetic ------- */
  function initMagnetic() {
    if (REDUCED || window.matchMedia("(pointer: coarse)").matches) return;
    $$(".btn, .brand").forEach(function (el) {
      var strength = el.classList.contains("brand") ? 0.25 : 0.4;
      el.addEventListener("mousemove", function (e) {
        var r = el.getBoundingClientRect();
        gsap.to(el, {
          x: (e.clientX - (r.left + r.width / 2)) * strength,
          y: (e.clientY - (r.top + r.height / 2)) * strength,
          duration: 0.5, ease: "power3.out"
        });
      });
      el.addEventListener("mouseleave", function () {
        gsap.to(el, { x: 0, y: 0, duration: 0.7, ease: "elastic.out(1, 0.4)" });
      });
    });
  }

  /* --------------------------------------------- Préchargement + entrée --- */
  function runPreloader(done) {
    var pre = $("[data-preloader]");
    var curtains = $$("[data-curtains] .curtains__panel");
    if (!pre) { done(); return; }
    window.__saluteBooted = true;

    var counter = $("[data-count]");
    var dots = $$("[data-preloader] .preloader__dots span");
    var mark = $(".preloader__mark");
    var tag  = $(".preloader__tagline span");

    gsap.set(mark, { y: 30, opacity: 0 });
    gsap.set(tag, { y: "110%" });

    var tl = gsap.timeline({ onComplete: done });
    tl.to(mark, { y: 0, opacity: 1, duration: 0.8, ease: "power3.out" })
      .to(tag, { y: "0%", duration: 0.7, ease: "power3.out" }, "-=0.5")
      .to(dots, { scale: 1, duration: 0.5, stagger: 0.09, ease: "back.out(2)" }, "-=0.4")
      .to({ v: 0 }, {
        v: 100, duration: 1.5, ease: "power2.inOut",
        onUpdate: function () { if (counter) counter.textContent = Math.round(this.targets()[0].v); }
      }, 0.2)
      .to(".preloader__inner, .preloader__tagline, .preloader__count", { opacity: 0, duration: 0.5, ease: "power2.in" }, "+=0.15")
      .set(pre, { display: "none" })
      .to(curtains, { yPercent: -100, duration: 0.9, stagger: 0.08, ease: "expo.inOut" }, "-=0.1");
  }

  // États initiaux du héros posés tôt (avant lever de rideau) → pas de flash
  function prepHero() {
    var hero = $("[data-hero]");
    if (!hero) return;
    var lines = $$(".hero__title .line > span");
    var rest = [$("[data-hero-eyebrow]"), $("[data-hero-lede]"), $("[data-hero-scroll]")];
    if (REDUCED) {
      gsap.set(lines, { yPercent: 0, opacity: 1 });
      gsap.set(rest, { opacity: 1, y: 0 });
      return;
    }
    gsap.set(lines, { yPercent: 115 });
    gsap.set(rest, { opacity: 0, y: 24 });
  }

  function heroIntro() {
    var hero = $("[data-hero]");
    if (!hero || REDUCED) return;
    var lines = $$(".hero__title .line > span");
    var eyebrow = $("[data-hero-eyebrow]");
    var lede = $("[data-hero-lede]");
    var scroll = $("[data-hero-scroll]");
    var tl = gsap.timeline({ delay: 0.1 });
    tl.to(eyebrow, { opacity: 1, y: 0, duration: 0.7, ease: "power3.out" })
      .to(lines, { yPercent: 0, duration: 1.1, stagger: 0.12, ease: "power4.out" }, "-=0.4")
      .to(lede, { opacity: 1, y: 0, duration: 0.8, ease: "power3.out" }, "-=0.7")
      .to(scroll, { opacity: 1, y: 0, duration: 0.6 }, "-=0.5");
  }

  /* ----------------------------------------------------------- Marquee ---- */
  function initMarquee() {
    var track = $("[data-marquee]");
    if (!track || REDUCED) return;
    var loop = gsap.to(track, { xPercent: -50, duration: 24, ease: "none", repeat: -1 });
    var spans = $$("span", track);
    var skewSetter = gsap.quickSetter(spans, "skewX", "deg");
    var proxy = { skew: 0 };
    ST.create({
      onUpdate: function (self) {
        var v = gsap.utils.clamp(-40, 40, self.getVelocity() / -60);
        if (Math.abs(v) > Math.abs(proxy.skew)) {
          proxy.skew = v;
          gsap.to(proxy, {
            skew: 0, duration: 0.7, ease: "power3",
            overwrite: true,
            onUpdate: function () { skewSetter(proxy.skew); }
          });
        }
        loop.timeScale(1 + Math.min(Math.abs(self.getVelocity()) / 1200, 4));
      }
    });
  }

  /* --------------------------------------------------- Generic reveals ---- */
  function initReveals() {
    var items = $$("[data-reveal]");
    items.forEach(function (el) { gsap.set(el, { opacity: 0, y: 34 }); });
    ST.batch(items, {
      start: "top 88%",
      onEnter: function (els) {
        gsap.to(els, { opacity: 1, y: 0, duration: 0.9, stagger: 0.08, ease: "power3.out", overwrite: true });
      }
    });
    // Variante reduced : tout visible
    if (REDUCED) gsap.set(items, { opacity: 1, y: 0 });
  }

  /* ------------------------------------------ Manifesto word read-along --- */
  function initWords() {
    var el = $("[data-words]");
    if (!el || !window.SplitText) return;
    var split = new window.SplitText(el, { type: "words" });
    if (REDUCED) { gsap.set(split.words, { opacity: 1 }); return; }
    gsap.set(split.words, { opacity: 0.14 });
    gsap.to(split.words, {
      opacity: 1, stagger: 0.06, ease: "none",
      scrollTrigger: { trigger: el, start: "top 78%", end: "bottom 60%", scrub: 1 }
    });
  }

  /* ------------------------------------------ Horizontal pinned gallery --- */
  function initGallery() {
    var section = $("[data-gallery]");
    var pin = $("[data-gallery-pin]");
    var track = $("[data-gallery-track]");
    if (!section || !pin || !track || REDUCED) return;

    var getDistance = function () { return track.scrollWidth - window.innerWidth; };
    var horizontal = gsap.to(track, {
      x: function () { return -getDistance(); },
      ease: "none",
      scrollTrigger: {
        trigger: pin,
        start: "top top",
        end: function () { return "+=" + getDistance(); },
        pin: true,
        scrub: 1,
        invalidateOnRefresh: true,
        anticipatePin: 1
      }
    });

    // Parallax horizontal interne à chaque carte (pilotée par l'anim horizontale).
    // Les cartes restent toujours visibles — aucun risque d'écran vide.
    $$(".g-card", track).forEach(function (card) {
      var img = $(".g-card__media img", card);
      if (!img) return;
      gsap.fromTo(img, { xPercent: -7 }, {
        xPercent: 7, ease: "none",
        scrollTrigger: { trigger: card, containerAnimation: horizontal, start: "left right", end: "right left", scrub: true }
      });
    });
  }

  /* ----------------------------------------------------------- Parallax --- */
  function initParallax() {
    if (REDUCED) return;
    $$("[data-parallax]").forEach(function (img) {
      gsap.fromTo(img, { yPercent: -10 }, {
        yPercent: 10, ease: "none",
        scrollTrigger: { trigger: img.closest("[data-parallax-wrap]") || img, start: "top bottom", end: "bottom top", scrub: true }
      });
    });
  }

  /* ----------------------------------------------------- Reviews reveal --- */
  function initReviews() {
    var q = $("[data-quote]");
    if (!q) return;
    if (window.SplitText) {
      var split = new window.SplitText(q, { type: "words" });
      gsap.set(split.words, { opacity: 0, y: 20 });
      gsap.to(split.words, {
        opacity: 1, y: 0, stagger: 0.025, duration: 0.7, ease: "power3.out",
        scrollTrigger: { trigger: q, start: "top 80%" }
      });
      if (REDUCED) gsap.set(split.words, { opacity: 1, y: 0 });
    }
    var big = $(".reviews__big");
    if (big && !REDUCED) {
      gsap.fromTo(big, { yPercent: 8 }, {
        yPercent: -8, ease: "none",
        scrollTrigger: { trigger: "[data-reviews]", start: "top bottom", end: "bottom top", scrub: true }
      });
    }
  }

  /* ----------------------------------------------- Hours + live status ---- */
  var HOURS = [
    { day: "Lundi", closed: true },
    { day: "Mardi", spans: [["10:00", "14:00"], ["15:30", "19:30"]] },
    { day: "Mercredi", spans: [["10:00", "14:00"], ["15:30", "19:30"]] },
    { day: "Jeudi", spans: [["10:00", "14:00"], ["15:30", "19:30"]] },
    { day: "Vendredi", spans: [["10:00", "14:00"], ["15:30", "19:30"]] },
    { day: "Samedi", spans: [["10:00", "19:30"]] },
    { day: "Dimanche", closed: true }
  ];
  function toMin(hhmm) { var p = hhmm.split(":"); return (+p[0]) * 60 + (+p[1]); }
  function fmt(hhmm) { return hhmm.replace(":", "h").replace("h00", "h"); }

  function initHours() {
    var wrap = $("[data-hours]");
    var now = new Date();
    var di = (now.getDay() + 6) % 7;          // 0 = Lundi
    var mins = now.getHours() * 60 + now.getMinutes();

    if (wrap) {
      var html = "";
      HOURS.forEach(function (d, i) {
        var open = !d.closed && d.spans.some(function (s) { return mins >= toMin(s[0]) && mins < toMin(s[1]); });
        var val = d.closed ? "Fermé" : d.spans.map(function (s) { return fmt(s[0]) + "–" + fmt(s[1]); }).join(" · ");
        var cls = "row" + (i === di && open ? " is-open" : "");
        var todayStyle = i === di ? ' style="color:var(--cream)"' : "";
        html += '<div class="' + cls + '"' + todayStyle + '><span class="day">' + d.day + "</span><span>" + val + "</span></div>";
      });
      wrap.innerHTML = html;
    }

    // Indicateur "Ouvert maintenant"
    var live = $("[data-live]"), txt = $("[data-live-text]");
    if (live && txt) {
      var today = HOURS[di], status = "", isOpen = false, nextStr = "";
      if (!today.closed) {
        var cur = today.spans.find(function (s) { return mins >= toMin(s[0]) && mins < toMin(s[1]); });
        if (cur) { isOpen = true; status = "Ouvert · ferme à " + fmt(cur[1]); }
        else {
          var up = today.spans.find(function (s) { return mins < toMin(s[0]); });
          if (up) status = "Fermé · ouvre à " + fmt(up[0]);
        }
      }
      if (!isOpen && !status) {
        for (var k = 1; k <= 7; k++) {
          var nd = HOURS[(di + k) % 7];
          if (!nd.closed) { status = "Fermé · ouvre " + nd.day.toLowerCase() + " à " + fmt(nd.spans[0][0]); break; }
        }
      }
      txt.textContent = status || "Fermé";
      var pulse = $(".pulse", live);
      if (pulse) pulse.style.background = isOpen ? "var(--basil)" : "var(--salami)";
    }
  }

  /* ------------------------------------------------- Page transitions ----- */
  function leaveTransition(href) {
    var panels = $$("[data-transition] .transition__panel");
    var labelWrap = $("[data-transition-label]");
    if (!panels.length) { window.location.href = href; return; }
    sessionStorage.setItem("saluteTransition", "1");
    if (lenis) lenis.stop();
    gsap.set(panels, { transformOrigin: "bottom" });
    var tl = gsap.timeline({ onComplete: function () { window.location.href = href; } });
    tl.to(panels, { scaleY: 1, duration: 0.6, stagger: 0.06, ease: "power4.inOut" })
      .to(labelWrap, { opacity: 1, duration: 0.3 }, "-=0.3");
  }

  function enterTransition() {
    var panels = $$("[data-transition] .transition__panel");
    var labelWrap = $("[data-transition-label]");
    // Masque définitivement le préchargement (sinon il réapparaît une fois la
    // classe .is-entering retirée, car .preloader n'a pas de display:none propre).
    var pre = $("[data-preloader]"); if (pre) pre.style.display = "none";
    var cur = $("[data-curtains]"); if (cur) cur.style.display = "none";
    document.documentElement.classList.remove("is-entering");
    sessionStorage.removeItem("saluteTransition");
    if (!panels.length) return;
    gsap.set(panels, { scaleY: 1, transformOrigin: "top" });
    if (labelWrap) gsap.set(labelWrap, { opacity: 1 });
    var tl = gsap.timeline({ delay: 0.05 });
    tl.to(labelWrap, { opacity: 0, duration: 0.3 })
      .to(panels, { scaleY: 0, duration: 0.7, stagger: 0.06, ease: "power4.inOut" }, "-=0.1");
    // Filet de sécurité : gsap.set est synchrone (sans ticker) — garantit que les
    // panneaux ne restent jamais bloqués à l'écran même si la timeline cale.
    setTimeout(function () { gsap.set(panels, { scaleY: 0 }); if (labelWrap) gsap.set(labelWrap, { opacity: 0 }); }, 1400);
  }

  function bindTransitionLinks() {
    $$("[data-transition-link]").forEach(function (a) {
      a.addEventListener("click", function (e) {
        var href = a.getAttribute("href");
        if (!href || a.target === "_blank") return;
        e.preventDefault();
        leaveTransition(href);
      });
    });
  }

  /* ------------------------------------------------- Menu mobile (burger) -- */
  function initMobileMenu() {
    var burger = $("[data-burger]");
    var menu = $("[data-menu]");
    if (!burger || !menu) return;
    var items = $$(".menu__list li > a", menu);
    var eyebrow = $(".menu__eyebrow", menu);
    var footCols = $$(".menu__foot > *", menu);
    var isOpen = false;

    function hideItems() {
      if (REDUCED) return;
      gsap.set(items, { yPercent: 120 });
      gsap.set([eyebrow].concat(footCols), { opacity: 0, y: 16 });
    }
    hideItems();

    function open() {
      if (isOpen) return; isOpen = true;
      burger.classList.add("is-open");
      burger.setAttribute("aria-expanded", "true");
      menu.setAttribute("aria-hidden", "false");
      menu.classList.add("is-visible");
      if (lenis) lenis.stop(); else document.body.style.overflow = "hidden";

      if (REDUCED) {
        menu.classList.add("is-open");
        gsap.set(items, { yPercent: 0 });
        gsap.set([eyebrow].concat(footCols), { opacity: 1, y: 0 });
      } else {
        hideItems();
        requestAnimationFrame(function () { menu.classList.add("is-open"); });
        gsap.to(eyebrow, { opacity: 1, y: 0, duration: 0.6, delay: 0.15, ease: "power3.out" });
        gsap.to(items, { yPercent: 0, duration: 0.8, stagger: 0.07, delay: 0.2, ease: "power4.out" });
        gsap.to(footCols, { opacity: 1, y: 0, duration: 0.6, stagger: 0.08, delay: 0.42, ease: "power3.out" });
      }
      if (items[0]) items[0].focus({ preventScroll: true });
    }

    function close(instant) {
      if (!isOpen) return; isOpen = false;
      burger.classList.remove("is-open");
      burger.setAttribute("aria-expanded", "false");
      menu.setAttribute("aria-hidden", "true");
      menu.classList.remove("is-open");
      if (lenis) lenis.start(); else document.body.style.overflow = "";

      if (REDUCED || instant) {
        menu.classList.remove("is-visible");
      } else {
        gsap.to(items, { yPercent: 120, duration: 0.4, stagger: 0.03, ease: "power3.in" });
        gsap.to([eyebrow].concat(footCols), { opacity: 0, duration: 0.3 });
        gsap.delayedCall(0.7, function () { if (!isOpen) menu.classList.remove("is-visible"); });
      }
      burger.focus({ preventScroll: true });
    }

    burger.addEventListener("click", function () { isOpen ? close() : open(); });
    menu.addEventListener("click", function (e) {
      if (e.target === menu || (e.target.classList && e.target.classList.contains("menu__bg"))) close();
    });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && isOpen) close(); });

    // Piège à focus simple
    menu.addEventListener("keydown", function (e) {
      if (e.key !== "Tab" || !isOpen) return;
      var f = items.concat($$(".menu__foot a", menu)).filter(Boolean);
      if (!f.length) return;
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    });

    // Comportement des liens : ancre → scroll doux ; lien de transition → géré globalement
    items.forEach(function (link) {
      link.addEventListener("click", function (e) {
        if (link.hasAttribute("data-transition-link")) { close(true); return; }
        var href = link.getAttribute("href") || "";
        if (href.charAt(0) === "#") {
          e.preventDefault();
          var target = document.querySelector(href);
          close();
          gsap.delayedCall(REDUCED ? 0 : 0.55, function () {
            if (lenis && target) lenis.scrollTo(target, { offset: -40 });
            else if (target) target.scrollIntoView({ behavior: REDUCED ? "auto" : "smooth" });
          });
        } else { close(true); }
      });
    });

    // Fermer si l'on repasse en desktop
    var mq = window.matchMedia("(min-width: 761px)");
    var onMq = function (e) { if (e.matches && isOpen) close(true); };
    if (mq.addEventListener) mq.addEventListener("change", onMq);
    else if (mq.addListener) mq.addListener(onMq);
  }

  /* ----------------------------------------------------------- Boot -------- */
  function boot() {
    prepHero();
    initLenis();
    initCursor();
    initMagnetic();
    initMarquee();
    initReveals();
    initWords();
    initGallery();
    initParallax();
    initReviews();
    initHours();
    bindTransitionLinks();
    initMobileMenu();

    if (window.SaluteEpicerie) window.SaluteEpicerie(gsap, ST, REDUCED);

    ST.refresh();
  }

  // Entrée via transition interne (epicerie <-> index) → pas de préchargement
  var entering = document.documentElement.classList.contains("is-entering");

  // Démarrage au DOM prêt — jamais sur window.load (sinon la transition/le
  // préchargement attendraient images + CDN de polices et pourraient rester figés).
  function start() {
    // Mouvement réduit : pas de cinématique, on montre l'état final immédiatement
    if (REDUCED) {
      var pre = $("[data-preloader]"); if (pre) pre.style.display = "none";
      var cur = $("[data-curtains]"); if (cur) cur.style.display = "none";
      document.documentElement.classList.remove("is-entering");
      sessionStorage.removeItem("saluteTransition");
      boot();
      return;
    }
    boot();
    if (entering) {
      enterTransition();
      heroIntro();         // no-op si pas de héros
    } else if ($("[data-preloader]")) {
      runPreloader(function () { heroIntro(); ST.refresh(); });
    } else {
      heroIntro();
    }
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();

  window.addEventListener("load", function () { if (window.ScrollTrigger) window.ScrollTrigger.refresh(); });
})();
