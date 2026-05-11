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

    const yearEl     = document.querySelector('.stat-number[data-stat="years"]');
    const weddingsEl = document.querySelector('.stat-number[data-stat="weddings"]');
    const momentsEl  = document.querySelector('.stat-number[data-stat="moments"]');
    const suf = "+";
    if (yearEl     && aboutData.stat_years)    { yearEl.dataset.count     = aboutData.stat_years;    yearEl.textContent     = aboutData.stat_years    + suf; }
    if (weddingsEl && aboutData.stat_weddings) { weddingsEl.dataset.count = aboutData.stat_weddings; weddingsEl.textContent = aboutData.stat_weddings + suf; }
    if (momentsEl  && aboutData.stat_moments)  { momentsEl.dataset.count  = aboutData.stat_moments;  momentsEl.textContent  = aboutData.stat_moments  + suf; }
  }

  const STARS_HTML = Array(5).fill(
    `<svg viewBox="0 0 24 24"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/></svg>`
  ).join("");

  function hydrateTestimonials(testimonialsData) {
    if (!testimonialsData) return;
    const grid = document.querySelector(".testimonials-grid");
    if (!grid) return;

    const active = Object.values(testimonialsData)
      .filter((t) => t.isActive !== false)
      .sort((a, b) => (a.order || 0) - (b.order || 0));

    if (active.length === 0) return;

    grid.innerHTML = active.map((t, i) => `
      <div class="testimonial-card stagger-children" data-aos="fade-up"${i > 0 ? ` data-aos-delay="${i * 100}"` : ""}>
        <div class="testimonial-stars">${STARS_HTML}</div>
        <p class="testimonial-text">&ldquo;${t.text || ""}&rdquo;</p>
        <div class="testimonial-author">
          <div class="testimonial-avatar">${t.author_initials || ""}</div>
          <div>
            <div class="testimonial-name">${t.author_name || ""}</div>
            <div class="testimonial-role">${t.author_role || ""}</div>
          </div>
        </div>
      </div>`).join("");

    if (typeof AOS !== "undefined") AOS.refresh();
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
