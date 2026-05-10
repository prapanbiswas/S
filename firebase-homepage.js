/**
 * ShokherSrity — Firebase Homepage Hydration
 * Fetches homepage node and updates: hero, about section, stats, testimonials, CTA.
 * Loaded after firebase-config.js and script.js on index.html.
 */

(function () {
  "use strict";

  function hydrateHero(heroData) {
    if (!heroData || heroData.isActive === false) return;
    const titleEl   = document.querySelector(".hero-title");
    const taglineEl = document.querySelector(".hero-tagline");
    if (titleEl   && heroData.title)   titleEl.textContent   = heroData.title;
    if (taglineEl && heroData.tagline) taglineEl.textContent = heroData.tagline;

    const hero = document.querySelector(".hero");
    if (hero) {
      const landscape = heroData.landscape_image || "attached_assets/L.webp";
      const portrait  = heroData.portrait_image  || "attached_assets/Wedding Photoshooot/19.webp";
      const mq = window.matchMedia("(min-width: 769px)");
      const setHeroBg = (isDesktop) => {
        hero.style.setProperty("--hero-bg-image", `url('${isDesktop ? landscape : portrait}')`);
      };
      setHeroBg(mq.matches);
      mq.addEventListener("change", (e) => setHeroBg(e.matches));
    }
  }

  function hydrateAbout(aboutData) {
    if (!aboutData || aboutData.isActive === false) return;

    const labelEl = document.querySelector(".about-content .section-label");
    if (labelEl && aboutData.subheading) labelEl.textContent = aboutData.subheading;

    const titleEl = document.querySelector(".about-content .section-title");
    if (titleEl) {
      const h = aboutData.heading         || "Where Every Moment";
      const g = aboutData.heading_gradient || "Becomes Art";
      titleEl.innerHTML = `${h} <span class="text-gradient">${g}</span>`;
    }

    const paras = document.querySelectorAll(".about-content > p:not(.about-signature)");
    if (paras[0] && aboutData.paragraph_1) paras[0].textContent = aboutData.paragraph_1;
    if (paras[1] && aboutData.paragraph_2) paras[1].textContent = aboutData.paragraph_2;

    const sigEl = document.querySelector(".about-signature");
    if (sigEl && aboutData.signature) sigEl.textContent = aboutData.signature;

    const aboutImg = document.querySelector(".about-image img");
    if (aboutImg && aboutData.about_image) {
      aboutImg.src = aboutData.about_image;
      aboutImg.alt = "About ShokherSrity Photography";
    }

    const statEls = document.querySelectorAll(".stat-number[data-count]");
    statEls.forEach((el) => {
      const suffix = el.dataset.suffix || "";
      const oldCount = parseInt(el.dataset.count);
      if (oldCount === 5   && aboutData.stat_years)    { el.dataset.count = aboutData.stat_years;    el.textContent = aboutData.stat_years    + suffix; }
      if (oldCount === 200 && aboutData.stat_weddings) { el.dataset.count = aboutData.stat_weddings; el.textContent = aboutData.stat_weddings + suffix; }
      if (oldCount === 20000 && aboutData.stat_moments){ el.dataset.count = aboutData.stat_moments;  el.textContent = aboutData.stat_moments  + suffix; }
    });
  }

  function hydrateTestimonials(testimonialsData) {
    if (!testimonialsData) return;
    const cards = document.querySelectorAll(".testimonial-card");
    const active = Object.values(testimonialsData)
      .filter((t) => t.isActive !== false)
      .sort((a, b) => (a.order || 0) - (b.order || 0));

    active.forEach((t, idx) => {
      const card = cards[idx];
      if (!card) return;

      const textEl   = card.querySelector(".testimonial-text");
      const nameEl   = card.querySelector(".testimonial-name");
      const roleEl   = card.querySelector(".testimonial-role");
      const avatarEl = card.querySelector(".testimonial-avatar");

      if (textEl   && t.text)            textEl.textContent   = `"${t.text}"`;
      if (nameEl   && t.author_name)     nameEl.textContent   = t.author_name;
      if (roleEl   && t.author_role)     roleEl.textContent   = t.author_role;
      if (avatarEl && t.author_initials) avatarEl.textContent = t.author_initials;
    });
  }

  function hydrateCTA(ctaData) {
    if (!ctaData || ctaData.isActive === false) return;
    const ctaSection = document.querySelector(".cta-section");
    if (!ctaSection) return;

    const headingEl = ctaSection.querySelector("h2");
    if (headingEl) {
      const h = ctaData.heading         || "Ready to Capture Your";
      const g = ctaData.heading_gradient || "Special Day?";
      headingEl.innerHTML = `${h} <span class="text-gradient">${g}</span>`;
    }

    const bodyEl = ctaSection.querySelector("p");
    if (bodyEl && ctaData.body) bodyEl.textContent = ctaData.body;
  }

  function hydrateHomepage() {
    if (!window.db) {
      console.warn("[firebase-homepage] Firebase db not ready.");
      return;
    }

    window.db.ref("homepage").once("value")
      .then((snapshot) => {
        const data = snapshot.val();
        if (!data) return;

        hydrateHero(data.hero);
        hydrateAbout(data.about_section);
        hydrateTestimonials(data.testimonials);
        hydrateCTA(data.cta_section);
      })
      .catch((err) => {
        console.error("[firebase-homepage] Failed to fetch homepage:", err);
      });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", hydrateHomepage);
  } else {
    hydrateHomepage();
  }
})();
