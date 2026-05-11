/**
 * ShokherSrity — Firebase Packages Hydration
 * Fetches package_page/tiers from Firebase and rebuilds the package cards
 * AND the tier section headers.
 * Maintains the exact same HTML structure as the original static markup.
 * Loaded after firebase-config.js and script.js on packages.html.
 */

(function () {
  "use strict";

  const ICONS = {
    camera: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
      <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"></path>
      <circle cx="12" cy="13" r="4"></circle></svg>`,
    star: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
      <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"></path></svg>`,
    award: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
      <circle cx="12" cy="8" r="7"></circle>
      <polyline points="8.21 13.89 7 23 12 20 17 23 15.79 13.88"></polyline></svg>`,
    "star-polygon": `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
      <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon></svg>`,
    diamond: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
      <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"></path>
      <line x1="3" y1="6" x2="21" y2="6"></line>
      <path d="M16 10a4 4 0 0 1-8 0"></path></svg>`
  };

  const CHECK_SVG = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
    <polyline points="20 6 9 17 4 12"></polyline></svg>`;

  function buildFeaturesList(features) {
    return (features || []).map((f) => {
      const isHighlighted = f.includes("[Complementary]");
      const text          = f.replace(" [Complementary]", "");
      if (isHighlighted) {
        return `<li class="feature-highlighted">${CHECK_SVG}${text} <span class="complementary-badge">Complementary</span></li>`;
      }
      return `<li>${CHECK_SVG}${text}</li>`;
    }).join("");
  }

  function buildFeatureListExclusive(features) {
    const darkBorder = 'style="border-bottom-color: rgba(255,255,255,0.06);"';
    return (features || []).map((f) => {
      const isHighlighted = f.includes("[Complementary]");
      const text          = f.replace(" [Complementary]", "");
      if (isHighlighted) {
        return `<li class="feature-highlighted feature-highlighted-dark" ${darkBorder}>${CHECK_SVG}${text} <span class="complementary-badge">Complementary</span></li>`;
      }
      return `<li ${darkBorder}>${CHECK_SVG}${text}</li>`;
    }).join("");
  }

  function buildStandardCard(pkg) {
    const icon = ICONS[pkg.icon_type] || ICONS.camera;
    const waLink = `https://wa.me/8801799334656?text=${encodeURIComponent(pkg.whatsapp_message || "Hello! Please share package details.")}`;
    return `
      <div class="package-icon">${icon}</div>
      <h3 class="package-name">${pkg.name}</h3>
      <div class="package-price">${pkg.price}<span>${pkg.price_unit || "/ day"}</span></div>
      <p class="package-price-note">${pkg.price_note || ""}</p>
      <div class="package-divider"></div>
      <ul class="package-features">${buildFeaturesList(pkg.features)}</ul>
      ${pkg.complementary_note ? `<p class="complementary-note">${pkg.complementary_note}</p>` : ""}
      <a href="${waLink}" target="_blank" class="package-btn" id="${pkg.btn_id || ""}">Book Now</a>`;
  }

  function buildExclusiveInner(pkg) {
    const icon = ICONS[pkg.icon_type] || ICONS.star;
    const waLink = `https://wa.me/8801799334656?text=${encodeURIComponent(pkg.whatsapp_message || "Hello! Please share package details.")}`;
    return `
      <div class="package-icon">${icon}</div>
      <h3 class="package-name" style="color: var(--color-white);">${pkg.name}</h3>
      <div class="package-price">${pkg.price}<span style="color: rgba(255,255,255,0.5);">${pkg.price_unit || "/ day"}</span></div>
      <p class="package-price-note" style="color: rgba(255,255,255,0.5);">${pkg.price_note || ""}</p>
      <div class="package-divider" style="background: linear-gradient(90deg, transparent, rgba(212,175,55,0.3), transparent);"></div>
      <ul class="package-features" style="color: rgba(255,255,255,0.8);">${buildFeatureListExclusive(pkg.features)}</ul>
      ${pkg.complementary_note ? `<p class="complementary-note" style="color: rgba(212,175,55,0.8) !important;">${pkg.complementary_note}</p>` : ""}
      <a href="${waLink}" target="_blank" class="package-btn" id="${pkg.btn_id || ""}"
        ${pkg.name === "Diamond" ? 'style="background: var(--gradient-gold); color: var(--color-black);"' : ""}>Book Now</a>`;
  }

  function renderStandardTier(container, packages) {
    container.innerHTML = "";
    packages.forEach((pkg) => {
      let wrapper;
      if (pkg.is_featured) {
        wrapper = document.createElement("div");
        wrapper.className = "package-card-wrapper";
        wrapper.setAttribute("data-aos", "fade-up");
        wrapper.innerHTML = `<div class="package-badge">${pkg.badge}</div><div class="package-card featured">${buildStandardCard(pkg)}</div>`;
      } else {
        wrapper = document.createElement("div");
        wrapper.className = "package-card";
        wrapper.setAttribute("data-aos", "fade-up");
        wrapper.innerHTML = buildStandardCard(pkg);
      }
      container.appendChild(wrapper);
    });
  }

  function renderPremiumTier(container, packages) {
    container.innerHTML = "";
    container.style.gridTemplateColumns = "repeat(2, 1fr)";
    packages.forEach((pkg) => {
      let wrapper;
      if (pkg.is_featured) {
        wrapper = document.createElement("div");
        wrapper.className = "package-card-wrapper";
        wrapper.setAttribute("data-aos", "fade-up");
        const inner = document.createElement("div");
        inner.className = "package-card liquid-glass";
        inner.innerHTML = buildStandardCard(pkg);
        wrapper.innerHTML = `<div class="package-badge">${pkg.badge}</div>`;
        wrapper.appendChild(inner);
      } else {
        wrapper = document.createElement("div");
        wrapper.className = "package-card liquid-glass";
        wrapper.setAttribute("data-aos", "fade-up");
        wrapper.setAttribute("data-aos-delay", "100");
        wrapper.innerHTML = buildStandardCard(pkg);
      }
      container.appendChild(wrapper);
    });
  }

  function renderExclusiveTier(container, packages) {
    container.innerHTML = "";
    container.style.gridTemplateColumns = "repeat(2, 1fr)";
    packages.forEach((pkg, idx) => {
      let wrapper;
      if (pkg.is_featured) {
        wrapper = document.createElement("div");
        wrapper.className = "package-card-wrapper";
        wrapper.setAttribute("data-aos", "fade-up");
        const inner = document.createElement("div");
        inner.className = "package-card liquid-glass exclusive";
        inner.innerHTML = buildExclusiveInner(pkg);
        wrapper.innerHTML = `<div class="package-badge">${pkg.badge}</div>`;
        wrapper.appendChild(inner);
      } else {
        wrapper = document.createElement("div");
        wrapper.className = "package-card liquid-glass exclusive";
        wrapper.setAttribute("data-aos", "fade-up");
        wrapper.setAttribute("data-aos-delay", "100");
        wrapper.innerHTML = buildExclusiveInner(pkg);
      }
      container.appendChild(wrapper);
    });
  }

  function updateTierHeader(tier) {
    const containerId = tier.tier_id || "";
    const headerId = "tier-header-" + containerId.replace("packages-", "");
    const header = document.getElementById(headerId);
    if (!header) return;
    const labelEl = header.querySelector(".section-label");
    const titleEl = header.querySelector(".section-title");
    if (labelEl && tier.tier_label) labelEl.textContent = tier.tier_label;
    if (titleEl && tier.tier_name) {
      const parts = tier.tier_name.trim().split(" ");
      const last  = parts.pop();
      titleEl.innerHTML = `${parts.join(" ")} <span class="text-gradient">${last}</span>`;
    }
  }

  function hydratePackages() {
    if (!window.db) {
      console.warn("[firebase-packages] Firebase db not ready.");
      return;
    }

    window.db.ref("package_page/tiers").once("value")
      .then((snapshot) => {
        const data = snapshot.val();
        if (!data) return;

        const tiers = Object.values(data)
          .filter((t) => t.isActive !== false)
          .sort((a, b) => (a.order || 0) - (b.order || 0));

        tiers.forEach((tier) => {
          updateTierHeader(tier);

          const container = document.getElementById(tier.tier_id);
          if (!container) return;

          const pkgs = Object.values(tier.packages || {})
            .filter((p) => p.isActive !== false)
            .sort((a, b) => (a.order || 0) - (b.order || 0));

          if (pkgs.length === 0) return;

          const tierIdLower = tier.tier_id || "";
          if (tierIdLower.includes("standard")) {
            renderStandardTier(container, pkgs);
          } else if (tierIdLower.includes("premium")) {
            renderPremiumTier(container, pkgs);
          } else if (tierIdLower.includes("exclusive")) {
            renderExclusiveTier(container, pkgs);
          }
        });

        if (typeof AOS !== "undefined") AOS.refresh();
      })
      .catch((err) => {
        console.error("[firebase-packages] Failed to fetch package_page/tiers:", err);
      });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", hydratePackages);
  } else {
    hydratePackages();
  }
})();
