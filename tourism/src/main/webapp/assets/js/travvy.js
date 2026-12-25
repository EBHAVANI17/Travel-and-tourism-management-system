/* Travvy front-end: motion and small UX helpers. No dependencies. */
(function () {
  "use strict";
  document.documentElement.classList.add("js");
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  document.addEventListener("DOMContentLoaded", function () {
    // Sticky nav becomes solid after scrolling
    var nav = document.querySelector("[data-nav]");
    var onScroll = function () { if (nav) nav.classList.toggle("is-solid", window.scrollY > 40); };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });

    // Mobile menu
    var toggle = document.querySelector("[data-nav-toggle]");
    var menu = document.getElementById("nav-menu");
    if (toggle && menu) {
      toggle.addEventListener("click", function () {
        var open = menu.classList.toggle("is-open");
        toggle.setAttribute("aria-expanded", String(open));
      });
    }

    // Scroll reveal with stagger
    var items = document.querySelectorAll("[data-reveal]");
    if ("IntersectionObserver" in window && !reduce) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          if (e.isIntersecting) { e.target.classList.add("is-visible"); io.unobserve(e.target); }
        });
      }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
      items.forEach(function (el) {
        var siblings = Array.prototype.filter.call(el.parentElement.children, function (c) { return c.hasAttribute("data-reveal"); });
        el.style.setProperty("--d", (siblings.indexOf(el) % 6) * 0.08 + "s");
        io.observe(el);
      });
    } else {
      items.forEach(function (el) { el.classList.add("is-visible"); });
    }

    // Count-up stats
    var counters = document.querySelectorAll("[data-count]");
    if ("IntersectionObserver" in window && !reduce) {
      var co = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          if (!e.isIntersecting) return;
          var el = e.target, target = parseInt(el.getAttribute("data-count"), 10) || 0, start = null;
          var step = function (t) {
            if (!start) start = t;
            var p = Math.min((t - start) / 1400, 1);
            el.textContent = Math.round(target * (1 - Math.pow(1 - p, 3))).toLocaleString("en-IN");
            if (p < 1) requestAnimationFrame(step);
          };
          requestAnimationFrame(step);
          co.unobserve(el);
        });
      }, { threshold: 0.6 });
      counters.forEach(function (c) { c.textContent = "0"; co.observe(c); });
    }

    // Hero collage 3D tilt following the pointer
    var tilt = document.querySelector("[data-tilt]");
    if (tilt && !reduce && window.matchMedia("(pointer: fine)").matches) {
      document.querySelector(".hero").addEventListener("mousemove", function (e) {
        var x = e.clientX / window.innerWidth - 0.5, y = e.clientY / window.innerHeight - 0.5;
        tilt.style.transform = "perspective(1000px) rotateY(" + x * 10 + "deg) rotateX(" + -y * 8 + "deg)";
      });
    }

    // Live booking total
    var booking = document.querySelector("[data-booking]");
    if (booking) {
      var price = parseFloat(booking.getAttribute("data-price")) || 0;
      var input = booking.querySelector("[data-travelers]");
      var total = booking.querySelector("[data-total]");
      var update = function () {
        var n = Math.max(parseInt(input.value, 10) || 0, 0);
        total.textContent = "\u20B9" + Math.round(price * n).toLocaleString("en-IN");
        total.classList.add("bump");
        setTimeout(function () { total.classList.remove("bump"); }, 180);
      };
      input.addEventListener("input", update);
    }

    // Toasts auto-dismiss
    document.querySelectorAll("[data-toast]").forEach(function (t) {
      var hide = function () { t.classList.add("is-hiding"); setTimeout(function () { t.remove(); }, 400); };
      t.querySelector("[data-toast-close]").addEventListener("click", hide);
      setTimeout(hide, 6000);
    });

    // Confirm before destructive actions
    document.querySelectorAll("form[data-confirm]").forEach(function (f) {
      f.addEventListener("submit", function (e) { if (!window.confirm(f.getAttribute("data-confirm"))) e.preventDefault(); });
    });

    // Show/hide password
    document.querySelectorAll("[data-password-toggle]").forEach(function (b) {
      b.addEventListener("click", function () {
        var i = b.previousElementSibling, show = i.type === "password";
        i.type = show ? "text" : "password";
        b.textContent = show ? "Hide" : "Show";
      });
    });

    // Print
    document.querySelectorAll("[data-print]").forEach(function (b) { b.addEventListener("click", function () { window.print(); }); });

    // Packing checklist saved on this device
    document.querySelectorAll("[data-persist]").forEach(function (c) {
      var key = "travvy:" + c.getAttribute("data-persist");
      try { c.checked = localStorage.getItem(key) === "1"; } catch (e) { /* storage blocked */ }
      c.addEventListener("change", function () { try { localStorage.setItem(key, c.checked ? "1" : "0"); } catch (e) { /* ignore */ } });
    });

    // Highlight current guide section
    var toc = document.querySelectorAll(".guide__toc a");
    if (toc.length && "IntersectionObserver" in window) {
      var so = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          if (e.isIntersecting) toc.forEach(function (a) { a.classList.toggle("is-active", a.getAttribute("href") === "#" + e.target.id); });
        });
      }, { rootMargin: "-40% 0px -55% 0px" });
      document.querySelectorAll(".guide__body article[id]").forEach(function (s) { so.observe(s); });
    }
  });
})();
