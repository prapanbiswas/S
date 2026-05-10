/**
 * ShokherSrity — Firebase Gallery Hydration
 * Fetches gallery_page from Firebase Realtime Database, transforms the data
 * into the format expected by script.js, and builds the gallery/featured grids.
 *
 * Loaded after firebase-config.js and script.js on gallery.html and index.html.
 */

(function () {
  "use strict";

  function shuffleArray(arr) {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function transformFirebaseGallery(snapshot) {
    const catalog = [];
    const data = snapshot.val();
    if (!data) return catalog;

    Object.entries(data).forEach(([category, images]) => {
      if (!images || typeof images !== "object") return;
      Object.entries(images).forEach(([key, img]) => {
        if (!img || img.isActive === false) return;
        catalog.push({
          src:      img.image_source,
          category: img.category || category,
          label:    img.label    || (category.charAt(0).toUpperCase() + category.slice(1)),
          width:    img.width    || 4000,
          height:   img.height   || 6000
        });
      });
    });

    return shuffleArray(catalog);
  }

  function buildGalleryGridFromData(data) {
    const grid = document.getElementById("gallery-grid");
    if (!grid) return;
    grid.innerHTML = "";

    const fragment = document.createDocumentFragment();
    data.forEach((item) => {
      const div = document.createElement("div");
      div.className = "masonry-item";
      div.dataset.category = item.category;

      div.innerHTML = `
        <div class="stretchy-frame" style="aspect-ratio: ${item.width} / ${item.height};">
          <img src="${item.src}" loading="lazy" class="loaded decode-loaded" alt="${item.label} Photography">
        </div>
        <div class="masonry-overlay">
          <span class="masonry-category">${item.label}</span>
          <h4 class="masonry-title">${item.label}</h4>
        </div>
        <div class="masonry-zoom">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <circle cx="11" cy="11" r="8"></circle>
            <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
            <line x1="11" y1="8" x2="11" y2="14"></line>
            <line x1="8" y1="11" x2="14" y2="11"></line>
          </svg>
        </div>
      `;
      fragment.appendChild(div);
    });
    grid.appendChild(fragment);

    if (typeof AOS !== "undefined") AOS.refresh();
  }

  function buildHomepageFeaturedFromData(data) {
    const grid = document.getElementById("homepage-featured-grid");
    if (!grid) return;
    grid.innerHTML = "";

    const picks = [];
    const categoryMap = {};
    data.forEach((item) => {
      if (!categoryMap[item.category]) categoryMap[item.category] = [];
      if (categoryMap[item.category].length < 2) {
        categoryMap[item.category].push(item);
        picks.push(item);
      }
    });

    const finalPicks = shuffleArray(picks);
    const fragment = document.createDocumentFragment();
    finalPicks.forEach((item, idx) => {
      const div = document.createElement("div");
      div.className = "featured-item";
      div.dataset.category = item.category;
      div.setAttribute("data-aos", "fade-up");
      if (idx > 0) div.setAttribute("data-aos-delay", String(Math.min(idx * 100, 400)));

      div.innerHTML = `
        <div class="stretchy-frame" style="aspect-ratio: ${item.width} / ${item.height};">
          <img src="${item.src}" loading="lazy" class="loaded decode-loaded" alt="${item.label} Photography">
        </div>
        <div class="featured-overlay">
          <span class="featured-category">${item.label}</span>
          <h4 class="featured-title">${item.label}</h4>
        </div>
      `;
      fragment.appendChild(div);
    });
    grid.appendChild(fragment);

    if (typeof AOS !== "undefined") AOS.refresh();
  }

  function hydrateGallery() {
    if (!window.db) {
      console.warn("[firebase-gallery] Firebase db not ready.");
      return;
    }

    window.db.ref("gallery_page").once("value")
      .then((snapshot) => {
        const catalog = transformFirebaseGallery(snapshot);
        if (catalog.length === 0) {
          console.warn("[firebase-gallery] No active gallery images found in Firebase.");
          return;
        }

        window.globalGalleryData = catalog;

        buildGalleryGridFromData(catalog);
        buildHomepageFeaturedFromData(catalog);

        if (typeof initGalleryFilter === "function") initGalleryFilter();
        if (typeof initLightbox === "function")       initLightbox();
      })
      .catch((err) => {
        console.error("[firebase-gallery] Failed to fetch gallery_page:", err);
      });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", hydrateGallery);
  } else {
    hydrateGallery();
  }
})();
