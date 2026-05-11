/**
 * ShokherSrity — Firebase Footer Hydration
 * Fetches site_settings/footer from Firebase and updates the shared
 * footer that appears on every public page: brand text, email, phone,
 * social links and the copyright year.
 * Load this script AFTER firebase-config.js on every public page.
 */

(function () {
  "use strict";

  function hydrateFooter(footer) {
    if (!footer || footer.isActive === false) return;

    const brandEl = document.querySelector(".footer-brand p");
    if (brandEl && footer.brand_text) brandEl.textContent = footer.brand_text;

    document.querySelectorAll(".footer .footer-links a").forEach((a) => {
      if (a.getAttribute("href") && a.getAttribute("href").startsWith("mailto:") && footer.email) {
        a.href = "mailto:" + footer.email;
        for (const node of a.childNodes) {
          if (node.nodeType === 3 && node.textContent.trim()) {
            node.textContent = footer.email;
            break;
          }
        }
      }
      if (a.getAttribute("href") && a.getAttribute("href").startsWith("tel:") && footer.phone_raw) {
        a.href = "tel:" + footer.phone_raw;
        for (const node of a.childNodes) {
          if (node.nodeType === 3 && node.textContent.trim()) {
            node.textContent = footer.phone_display || footer.phone_raw;
            break;
          }
        }
      }
    });

    const social = footer.social || {};
    const MAP = {
      Facebook:  social.facebook,
      Instagram: social.instagram,
      WhatsApp:  social.whatsapp,
      YouTube:   social.youtube,
      TikTok:    social.tiktok
    };
    Object.entries(MAP).forEach(([label, url]) => {
      if (!url) return;
      const a = document.querySelector(`.footer-social a[aria-label="${label}"]`);
      if (a) a.href = url;
    });

    document.querySelectorAll("[data-copyright-year]").forEach((el) => {
      el.textContent = new Date().getFullYear();
    });
  }

  function initFooter() {
    if (!window.db) {
      console.warn("[firebase-footer] Firebase db not ready.");
      return;
    }
    window.db.ref("site_settings/footer").once("value")
      .then((snap) => { hydrateFooter(snap.val()); })
      .catch((err) => { console.error("[firebase-footer] Failed:", err); });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initFooter);
  } else {
    initFooter();
  }
})();
