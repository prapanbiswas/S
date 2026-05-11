/**
 * ShokherSrity — Firebase Contact Page Hydration
 * Fetches contact_page from Firebase and updates the contact cards,
 * business hours, map, stats, and WhatsApp inquiry buttons.
 * Loaded after firebase-config.js and script.js on contact.html.
 */

(function () {
  "use strict";

  function hydrateContactInfo(info) {
    if (!info || info.isActive === false) return;

    const phoneCard = document.querySelector(".contact-card:nth-child(1) .contact-card-info");
    if (phoneCard) {
      const lines = [];
      if (info.phone_1_name && info.phone_1_raw && info.phone_1)
        lines.push(`<p><a href="tel:${info.phone_1_raw}">${info.phone_1_name}: ${info.phone_1}</a></p>`);
      if (info.phone_2_name && info.phone_2_raw && info.phone_2)
        lines.push(`<p><a href="tel:${info.phone_2_raw}">${info.phone_2_name}: ${info.phone_2}</a></p>`);
      if (lines.length) phoneCard.innerHTML = lines.join("");
    }

    const emailCard = document.querySelector(".contact-card:nth-child(2) .contact-card-info");
    if (emailCard && info.email) {
      emailCard.innerHTML = `
        <p><a href="mailto:${info.email}">${info.email}</a></p>
        <p class="contact-card-hint">We reply within 24 hours</p>`;
    }

    const locationCard = document.querySelector(".contact-card:nth-child(3) .contact-card-info");
    if (locationCard && info.location) {
      locationCard.innerHTML = `
        <p>${info.location}</p>
        <p class="contact-card-hint">Available for travel nationwide</p>`;
    }

    const mapFrame = document.querySelector(".map-frame iframe");
    if (mapFrame && info.map_src) {
      mapFrame.src = info.map_src;
    }

    const mapAddr = document.querySelector(".map-card-address");
    if (mapAddr && info.location) {
      mapAddr.innerHTML = `<span aria-hidden="true">📍</span> ${info.location}`;
    }

    if (info.phone_1_raw) {
      const rawNum = info.phone_1_raw.replace("+", "");
      document.querySelectorAll("[data-whatsapp]").forEach((el) => {
        el.dataset.whatsapp = rawNum;
      });
      const waBtn = document.querySelector(".whatsapp-btn");
      if (waBtn) {
        const msg = encodeURIComponent("Hello! I would like to inquire about your wedding photography services.");
        waBtn.href = `https://wa.me/${rawNum}?text=${msg}`;
      }
    }
  }

  function hydrateBusinessHours(hours) {
    if (!hours || hours.isActive === false) return;

    const hourItems = document.querySelectorAll(".hour-item");
    if (hourItems.length >= 1 && hours.weekdays) {
      const timeEl = hourItems[0].querySelector(".hour-time");
      if (timeEl) timeEl.textContent = hours.weekdays;
    }
    if (hourItems.length >= 2 && hours.saturday) {
      const timeEl = hourItems[1].querySelector(".hour-time");
      if (timeEl) timeEl.textContent = hours.saturday;
    }
    if (hourItems.length >= 3 && hours.sunday) {
      const timeEl = hourItems[2].querySelector(".hour-time");
      if (timeEl) timeEl.textContent = hours.sunday;
    }
    if (hourItems.length >= 4 && hours.wedding_days) {
      const timeEl = hourItems[3].querySelector(".hour-time");
      if (timeEl) timeEl.textContent = hours.wedding_days;
    }
  }

  function hydrateStats(stats) {
    if (!stats || stats.isActive === false) return;

    const statEls = document.querySelectorAll(".contact-stat");
    if (statEls[0] && stats.satisfaction) {
      const numEl = statEls[0].querySelector(".contact-stat-num");
      if (numEl) numEl.textContent = stats.satisfaction;
    }
    if (statEls[1] && stats.experience) {
      const numEl = statEls[1].querySelector(".contact-stat-num");
      if (numEl) numEl.textContent = stats.experience;
    }
    if (statEls[2] && stats.weddings) {
      const numEl = statEls[2].querySelector(".contact-stat-num");
      if (numEl) numEl.textContent = stats.weddings;
    }
  }

  function hydrateContact() {
    if (!window.db) {
      console.warn("[firebase-contact] Firebase db not ready.");
      return;
    }

    window.db.ref("contact_page").once("value")
      .then((snapshot) => {
        const data = snapshot.val();
        if (!data) return;

        hydrateContactInfo(data.contact_info);
        hydrateBusinessHours(data.business_hours);
        hydrateStats(data.stats);
      })
      .catch((err) => {
        console.error("[firebase-contact] Failed to fetch contact_page:", err);
      });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", hydrateContact);
  } else {
    hydrateContact();
  }
})();
