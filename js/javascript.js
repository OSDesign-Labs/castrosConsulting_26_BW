/* JAVASCRIPT | Navigation, interactions and animations */
(function () {
    /* ==========================================================
       NAVBAR: SHOW ON SCROLL UP, HIDE ON SCROLL DOWN
       (the only script that hides/shows the navbar; the pages'
       inline scripts used to do it too and the two fought)
       - Inside the hero (the home carousel, or a sub-page's header):
         always visible, exactly as before.
       - Past the hero:
           scrolling down  -> hides at once and stays hidden;
           scrolling up    -> shows, then hides again after 4s
                              without scrolling up / using it.
           pointer at the top edge of the window (computers) -> shows,
                              same as scrolling up.
       - Never hides while it is in use: phone menu or dropdown
         open, pointer over it, keyboard focus inside it.
       - Direction comes from what the visitor does (wheel, finger,
         keys). When the page settles on a section by itself (section
         snap), that small move is ignored, so it can't flash the
         navbar back in or out.
       ========================================================== */
    const navbar = document.getElementById("mainNavbar");
    const offcanvasEl = document.getElementById("mobileNavbar");
    const backTop = document.getElementById("backTop");
    const IDLE_HIDE = 4000;     // ms visible after a scroll up
    const MIN_MOVE = 6;         // px: smaller moves are jitter
    const INTENT_MS = 900;      // ms a wheel/finger/key gesture counts for
    let hideTimer = null;
    let inHero = true;
    let lastY = window.scrollY;
    let intent = { dir: 0, t: 0 };     // last gesture: 1 = down, -1 = up
    const canHover = window.matchMedia("(hover: hover)");

    function isBusy() {
        return Boolean(
            (offcanvasEl && offcanvasEl.classList.contains("show")) ||
            navbar.querySelector(".dropdown-menu.show") ||
            (canHover.matches && navbar.matches(":hover")) ||   // phones: a tap leaves a "sticky" hover behind
            navbar.querySelector(":focus-visible")          // keyboard focus (not a link just clicked)
        );
    }

    function setHidden(hidden) {
        navbar.classList.toggle("navbar-hidden", hidden);
        navbar.classList.remove("navbar-hovered");   // the loader's "keep visible" flag would block hiding
    }

    function hide() {
        clearTimeout(hideTimer);
        if (inHero || isBusy()) return;
        setHidden(true);
    }

    function show() {
        setHidden(false);
        clearTimeout(hideTimer);
        if (inHero) return;                           // the hero keeps it up for good
        hideTimer = setTimeout(function check() {
            if (inHero) return;
            if (isBusy()) { hideTimer = setTimeout(check, 1000); return; }
            setHidden(true);
        }, IDLE_HIDE);
    }

    if (navbar) {
        const now = function () { return performance.now(); };
        const gesture = function (dir) { intent = { dir: dir, t: now() }; };

        window.addEventListener("wheel", function (e) {
            if (e.deltaY) gesture(e.deltaY > 0 ? 1 : -1);
        }, { passive: true });

        let touchY = null;
        window.addEventListener("touchstart", function (e) { touchY = e.touches[0].clientY; }, { passive: true });
        window.addEventListener("touchmove", function (e) {
            if (touchY === null) return;
            const y = e.touches[0].clientY;
            if (Math.abs(y - touchY) > MIN_MOVE) { gesture(y < touchY ? 1 : -1); touchY = y; }
        }, { passive: true });

        window.addEventListener("keydown", function (e) {
            if (/^(ArrowDown|PageDown|End| )$/.test(e.key)) gesture(1);
            else if (/^(ArrowUp|PageUp|Home)$/.test(e.key)) gesture(-1);
        });

        window.addEventListener("scroll", function () {
            const y = window.scrollY;
            const delta = y - lastY;
            if (Math.abs(delta) < MIN_MOVE) return;
            lastY = y;
            if (inHero) return;
            const dir = delta > 0 ? 1 : -1;
            const recent = now() - intent.t < INTENT_MS;
            // the page moving against the visitor's last gesture = snap settling / momentum: ignore
            if (recent && intent.dir && dir !== intent.dir) return;
            if (dir > 0) hide(); else show();
        }, { passive: true });

        // pointer at the very top of the window (computers): the hidden navbar comes back,
        // like scrolling up; it stays while the pointer is on it and hides 4s after it leaves
        const REVEAL_ZONE = 24;     // px from the top edge
        document.addEventListener("mousemove", function (e) {
            if (!canHover.matches || inHero || e.clientY > REVEAL_ZONE) return;
            if (!navbar.classList.contains("navbar-hidden")) return;
            if (document.body.classList.contains("modal-open") ||
                document.documentElement.classList.contains("g-lb-on")) return;   // not over an open pop-up or photo
            show();
        }, { passive: true });

        // using the navbar keeps it up; leaving it starts the 4s again
        navbar.addEventListener("mouseenter", function () { if (canHover.matches) { clearTimeout(hideTimer); setHidden(false); } });
        navbar.addEventListener("mouseleave", function () { if (canHover.matches && !navbar.classList.contains("navbar-hidden")) show(); });
        navbar.addEventListener("focusin", function () {
            if (navbar.querySelector(":focus-visible")) { clearTimeout(hideTimer); setHidden(false); }
        });
    }

    /* HERO STATE: the home carousel, or the header of a sub-page */
    const heroSection = document.querySelector("main > .hero, main > .page-hero");
    if (navbar && heroSection && "IntersectionObserver" in window) {
        let first = true;
        new IntersectionObserver(function (entries) {
            inHero = entries[0].isIntersecting;
            if (inHero) { clearTimeout(hideTimer); setHidden(false); }
            else if (first) show();                  // page opened below the hero: visible, then the 4s rule
            else hide();                             // just scrolled down out of the hero
            first = false;
        }, { rootMargin: "-110px 0px 0px 0px", threshold: 0 }).observe(heroSection);
    } else {
        inHero = false;
    }

    /* ==========================================================
       BACK TO TOP
       ========================================================== */
    window.addEventListener("scroll", function () {
        if (backTop) backTop.classList.toggle("show", window.scrollY > 500);
    }, { passive: true });

    if (backTop) {
        backTop.addEventListener("click", function () {
            window.scrollTo({ top: 0, behavior: "smooth" });
        });
    }

    /* ==========================================================
       SERVICES ACCORDION
       The home page has its own (phones: tap again to close), marked
       data-accordion="inline"; running both made a tap open and close at once.
       ========================================================== */
    const tabsWrap = document.getElementById("servicesTabs");
    if (tabsWrap && tabsWrap.dataset.accordion !== "inline") {
        tabsWrap.addEventListener("click", function (event) {
            const button = event.target.closest(".tab-item");
            if (!button || button.classList.contains("active")) return;

            tabsWrap.querySelectorAll(".tab-item").forEach(function (tab) {
                tab.classList.remove("active");
                tab.setAttribute("aria-expanded", "false");
            });

            button.classList.add("active");
            button.setAttribute("aria-expanded", "true");
        });
    }

    /* ==========================================================
       REVEAL ANIMATIONS
       ========================================================== */
    const revealElements = document.querySelectorAll(".reveal");
    if ("IntersectionObserver" in window) {
        const revealObserver = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                if (entry.isIntersecting) {
                    entry.target.classList.add("is-visible");
                    revealObserver.unobserve(entry.target);
                }
            });
        }, { threshold: 0.15 });

        revealElements.forEach(function (element) {
            revealObserver.observe(element);
        });
    } else {
        revealElements.forEach(function (element) {
            element.classList.add("is-visible");
        });
    }

    /* ==========================================================
       COUNTERS
       ========================================================== */
    let counted = false;

    function animateCounters() {
        if (counted) return;
        counted = true;

        document.querySelectorAll("[data-count]").forEach(function (element) {
            const target = parseInt(element.getAttribute("data-count"), 10);
            const duration = 1300;
            let start = null;

            function step(timestamp) {
                if (!start) start = timestamp;

                const progress = Math.min((timestamp - start) / duration, 1);
                const eased = 1 - Math.pow(1 - progress, 3);

                element.textContent = "+" + Math.round(eased * target);

                if (progress < 1) requestAnimationFrame(step);
            }

            requestAnimationFrame(step);
        });
    }

    setTimeout(animateCounters, 500);
})();


/* ==========================================================
   LINKS TO THE CONTACT FORM (and other same-page anchors)
   - Contact links point at #contact-form, the form card itself.
   - Links in the mobile menu or in a pop-up (modal): close it first,
     then scroll. (data-bs-dismiss on an <a> makes Bootstrap cancel the
     link, which is why the mobile "Contacto" button did nothing; and a
     link inside an open pop-up only scrolled the page hidden behind it.)
     A link to something inside the same pop-up scrolls normally.
   - Arriving from another page (index.html#contact-form): once
     everything has loaded, line the target up again; images and
     fonts loading above it can push it down.
   ========================================================== */
(function () {
    "use strict";

    var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    function findTarget(hash) {
        if (!hash || hash.length < 2) return null;
        try { return document.getElementById(decodeURIComponent(hash.slice(1))); } catch (e) { return null; }
    }

    function jumpTo(target, smooth) {
        var html = document.documentElement;
        var before = html.style.scrollBehavior;
        if (!smooth) html.style.scrollBehavior = "auto";          // the CSS sets smooth for the whole page
        target.scrollIntoView({ behavior: smooth && !reduceMotion ? "smooth" : "auto", block: "start" });
        if (!smooth) html.style.scrollBehavior = before;
    }

    // mobile menu or pop-up → same-page section
    document.addEventListener("click", function (event) {
        if (event.defaultPrevented || event.button !== 0 ||
            event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        var link = event.target.closest && event.target.closest(".offcanvas a[href*='#'], .modal a[href*='#']");
        if (!link || !window.bootstrap || link.hasAttribute("data-event-action")) return;   // events.js runs its own
        var menu = link.closest(".offcanvas, .modal");
        var isModal = menu.classList.contains("modal");
        var url = new URL(link.getAttribute("href"), window.location.href);
        if (url.pathname !== window.location.pathname || url.search !== window.location.search) return;  // other page
        var target = findTarget(url.hash);
        if (!target || !menu.classList.contains("show") || menu.contains(target)) return;

        event.preventDefault();
        menu.addEventListener(isModal ? "hidden.bs.modal" : "hidden.bs.offcanvas", function () {
            if (window.history && history.pushState && window.location.hash !== url.hash) {
                history.pushState(null, "", url.hash);
                // pushState doesn't fire hashchange; listeners (e.g. the services accordion) need it
                window.dispatchEvent(new HashChangeEvent("hashchange"));
            }
            if (!target.classList.contains("modal")) jumpTo(target, true);   // a pop-up opens itself (below)
        }, { once: true });
        (isModal ? bootstrap.Modal : bootstrap.Offcanvas).getOrCreateInstance(menu).hide();
    });

    // arrived with a #hash: re-align after load, unless the visitor already scrolled
    var userScrolled = false;
    ["wheel", "touchmove", "keydown"].forEach(function (type) {
        window.addEventListener(type, function () { userScrolled = true; }, { once: true, passive: true });
    });

    function realign() {
        var target = findTarget(window.location.hash);
        if (!target || userScrolled || target.classList.contains("modal")) return;
        var margin = parseFloat(getComputedStyle(target).scrollMarginTop) || 0;
        if (Math.abs(target.getBoundingClientRect().top - margin) > 2) jumpTo(target, false);
    }

    window.addEventListener("load", function () {
        realign();
        if (document.fonts && document.fonts.ready) document.fonts.ready.then(realign);
    }, { once: true });

    /* A #hash that names a pop-up opens it (the nav's "Organização de Eventos" → espacos.html#modalEventos).
       Closing it drops the hash, so the same nav link opens it again. */
    function openModalFromHash() {
        var target = findTarget(window.location.hash);
        if (!target || !target.classList.contains("modal") || !window.bootstrap) return;
        bootstrap.Modal.getOrCreateInstance(target).show();
    }
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", openModalFromHash);   // Bootstrap loads after this file
    else openModalFromHash();
    window.addEventListener("hashchange", openModalFromHash);
    document.addEventListener("hidden.bs.modal", function (event) {
        if (window.location.hash === "#" + event.target.id && window.history && history.replaceState) {
            history.replaceState(null, "", window.location.pathname + window.location.search);
        }
    });
})();
