(function () {
  "use strict";

  /* ========================================================
     CONSTANTS — replace ALL placeholder values before deploy
  ======================================================== */
  const TARGET_ADMIN_UID = "TARGET_ADMIN_UID"; // Replace with your Firebase UID

  /**
   * R2_WORKER_URL: full URL of your deployed Cloudflare Worker, no trailing slash.
   * Example: "https://shokhersrity-media.YOUR_SUBDOMAIN.workers.dev"
   */
  const R2_WORKER_URL = "https://YOUR_WORKER.workers.dev";

  /* ========================================================
     UI HELPERS
  ======================================================== */
  let toastTimer;
  function showToast(msg, isError) {
    const t = document.getElementById("admin-toast");
    if (!t) return;
    t.textContent = msg;
    t.style.borderColor = isError ? "rgba(220,50,50,0.4)" : "rgba(212,175,55,0.3)";
    t.style.color       = isError ? "#ff7878" : "#D4AF37";
    t.classList.add("visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove("visible"), 4000);
  }

  function val(id)      { return document.getElementById(id)?.value.trim() || ""; }
  function setVal(id,v) { const el = document.getElementById(id); if (el) el.value = v ?? ""; }

  /* ========================================================
     R2 HELPERS
  ======================================================== */

  /** Get current Firebase user's ID token for auth with the Worker. */
  async function getIdToken() {
    const user = window.auth?.currentUser;
    if (!user) throw new Error("Not authenticated. Please sign in again.");
    return user.getIdToken(/* forceRefresh */ false);
  }

  /**
   * Upload a File/Blob to R2 via the Worker's /upload endpoint.
   * keyPrefix: path prefix without trailing slash, e.g. "gallery/wedding"
   * Returns: { publicUrl, key }
   */
  async function r2Upload(file, keyPrefix) {
    const ext  = (file.name || "file").split(".").pop().toLowerCase() || "bin";
    const key  = `${keyPrefix}_${Date.now()}.${ext}`;
    const token = await getIdToken();

    const formData = new FormData();
    formData.append("file", file);
    formData.append("key", key);
    formData.append("contentType", file.type || "application/octet-stream");

    const res = await fetch(`${R2_WORKER_URL}/upload`, {
      method: "PUT",
      headers: { "Authorization": "Bearer " + token },
      body: formData,
    });

    if (!res.ok) {
      const msg = await res.text().catch(() => res.statusText);
      throw new Error(`Upload failed (${res.status}): ${msg}`);
    }

    return res.json(); // { publicUrl, key }
  }

  /**
   * Delete an object from R2. Silently ignores errors (logs them).
   */
  async function deleteFromR2(key) {
    if (!key || !key.trim()) return;
    try {
      const token = await getIdToken();
      const res = await fetch(`${R2_WORKER_URL}/delete`, {
        method: "DELETE",
        headers: {
          "Authorization": "Bearer " + token,
          "Content-Type":  "application/json",
        },
        body: JSON.stringify({ key }),
      });
      if (!res.ok) console.warn("[admin] R2 delete failed:", res.status, await res.text());
    } catch (e) {
      console.warn("[admin] R2 delete error:", e.message);
    }
  }

  /* ========================================================
     IMAGE HELPERS
  ======================================================== */
  function getImageDimensions(file) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      const url = URL.createObjectURL(file);
      img.onload  = () => { resolve({ width: img.naturalWidth, height: img.naturalHeight }); URL.revokeObjectURL(url); };
      img.onerror = () => { reject(new Error("Could not read image dimensions")); URL.revokeObjectURL(url); };
      img.src = url;
    });
  }

  function canvasToBlob(canvas, type = "image/webp", quality = 0.92) {
    return new Promise((resolve) => canvas.toBlob(resolve, type, quality));
  }

  function setProgress(zoneId, percent, statusText) {
    const progressEl = document.getElementById(zoneId + "-progress");
    const fillEl     = document.getElementById(zoneId + "-fill");
    const statusEl   = document.getElementById(zoneId + "-status");
    if (!progressEl) return;
    progressEl.classList.toggle("visible", percent >= 0);
    if (fillEl)   fillEl.style.width = Math.max(0, Math.min(100, percent)) + "%";
    if (statusEl && statusText !== undefined) statusEl.textContent = statusText;
  }

  /* ========================================================
     AUTH
  ======================================================== */
  const loginForm = document.getElementById("login-form");
  const authError = document.getElementById("auth-error");

  loginForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const email    = val("auth-email");
    const password = val("auth-password");
    authError.classList.remove("visible");
    if (!window.auth) {
      authError.textContent = "Firebase not configured.";
      authError.classList.add("visible");
      return;
    }
    window.auth.signInWithEmailAndPassword(email, password).catch((err) => {
      authError.textContent = err.message || "Login failed. Check credentials.";
      authError.classList.add("visible");
    });
  });

  document.getElementById("logout-btn").addEventListener("click", () => {
    if (window.auth) window.auth.signOut();
  });

  if (window.auth) {
    window.auth.onAuthStateChanged((user) => {
      if (user && user.uid === TARGET_ADMIN_UID) {
        document.getElementById("auth-screen").style.display = "none";
        document.getElementById("admin-app").style.display   = "block";
        document.getElementById("admin-email-display").textContent = user.email;
        loadAllData();
      } else if (user) {
        window.auth.signOut();
        authError.textContent = "Access denied. This account is not authorised as admin.";
        authError.classList.add("visible");
      } else {
        document.getElementById("auth-screen").style.display = "flex";
        document.getElementById("admin-app").style.display   = "none";
      }
    });
  }

  /* ========================================================
     NAVIGATION
  ======================================================== */
  const navItems   = document.querySelectorAll(".admin-nav-item[data-panel]");
  const panels     = document.querySelectorAll(".admin-panel");
  const panelTitle = document.getElementById("panel-title");
  const panelNames = {
    dashboard: "Dashboard", homepage: "Homepage",
    gallery: "Gallery",     reels: "Reels",
    packages: "Packages",   contact: "Contact",
  };

  navItems.forEach((btn) => {
    btn.addEventListener("click", () => {
      navItems.forEach((b) => b.classList.remove("active"));
      panels.forEach((p)   => p.classList.remove("active"));
      btn.classList.add("active");
      const panel = document.getElementById("panel-" + btn.dataset.panel);
      if (panel) panel.classList.add("active");
      panelTitle.textContent = panelNames[btn.dataset.panel] || "";
    });
  });

  /* Mobile sidebar toggle */
  const menuToggle = document.getElementById("sidebar-toggle");
  const sidebar    = document.querySelector(".admin-sidebar");
  if (menuToggle && sidebar) {
    menuToggle.addEventListener("click", () => sidebar.classList.toggle("open"));
  }

  /* ========================================================
     LOAD ALL DATA
  ======================================================== */
  function loadAllData() {
    loadDashboardStats();
    loadHomepageData();
    loadGalleryData("all");
    loadReelsData();
    loadPackagesData();
    loadContactData();
  }

  /* ========================================================
     DASHBOARD STATS
  ======================================================== */
  function loadDashboardStats() {
    if (!window.db) return;
    window.db.ref("gallery_page").once("value").then((snap) => {
      let total = 0;
      const data = snap.val() || {};
      Object.values(data).forEach((cat) => {
        if (typeof cat === "object") total += Object.values(cat).filter((i) => i.isActive !== false).length;
      });
      const el = document.getElementById("stat-gallery");
      if (el) el.textContent = total;
    });
    window.db.ref("reel_page/videos").once("value").then((snap) => {
      const data  = snap.val() || {};
      const count = Object.values(data).filter((r) => r.isActive !== false).length;
      const el = document.getElementById("stat-reels");
      if (el) el.textContent = count;
    });
    window.db.ref("package_page/tiers").once("value").then((snap) => {
      const data  = snap.val() || {};
      const tiers = Object.values(data).filter((t) => t.isActive !== false);
      let pkgCount = 0;
      tiers.forEach((t) => {
        pkgCount += Object.values(t.packages || {}).filter((p) => p.isActive !== false).length;
      });
      const tierEl = document.getElementById("stat-tiers");
      const pkgEl  = document.getElementById("stat-packages");
      if (tierEl) tierEl.textContent = tiers.length;
      if (pkgEl)  pkgEl.textContent  = pkgCount;
    });
  }

  /* ========================================================
     HOMEPAGE
  ======================================================== */
  function loadHomepageData() {
    if (!window.db) return;
    window.db.ref("homepage").once("value").then((snap) => {
      const data  = snap.val() || {};
      const hero  = data.hero          || {};
      const about = data.about_section || {};

      setVal("hero-title",   hero.title);
      setVal("hero-tagline", hero.tagline);

      /* Hero image previews */
      refreshHeroPreviews(hero);

      setVal("about-heading",          about.heading);
      setVal("about-heading-gradient", about.heading_gradient);
      setVal("about-p1",               about.paragraph_1);
      setVal("about-p2",               about.paragraph_2);
      setVal("about-signature",        about.signature);
      setVal("about-years",    about.stat_years);
      setVal("about-weddings", about.stat_weddings);
      setVal("about-moments",  about.stat_moments);

      renderTestimonialsList(data.testimonials || {});
    });
  }

  function refreshHeroPreviews(hero) {
    const lImg  = document.getElementById("hero-landscape-preview");
    const pImg  = document.getElementById("hero-portrait-preview");
    const lInfo = document.getElementById("hero-landscape-info");
    const pInfo = document.getElementById("hero-portrait-info");

    if (lImg && hero.landscape_image) {
      lImg.src           = hero.landscape_image;
      lImg.style.display = "block";
      if (lInfo) lInfo.textContent = hero.landscape_width && hero.landscape_height
        ? `${hero.landscape_width} × ${hero.landscape_height} px`
        : hero.landscape_image;
    } else if (lImg) {
      lImg.style.display = "none";
      if (lInfo) lInfo.textContent = "No image set";
    }

    if (pImg && hero.portrait_image) {
      pImg.src           = hero.portrait_image;
      pImg.style.display = "block";
      if (pInfo) pInfo.textContent = hero.portrait_width && hero.portrait_height
        ? `${hero.portrait_width} × ${hero.portrait_height} px`
        : hero.portrait_image;
    } else if (pImg) {
      pImg.style.display = "none";
      if (pInfo) pInfo.textContent = "No image set";
    }
  }

  window.saveHero = function () {
    if (!window.db) return;
    window.db.ref("homepage/hero")
      .update({ title: val("hero-title"), tagline: val("hero-tagline") })
      .then(() => showToast("Hero text saved ✓"))
      .catch(() => showToast("Error saving hero.", true));
  };

  window.saveAbout = function () {
    if (!window.db) return;
    window.db.ref("homepage/about_section").update({
      heading:          val("about-heading"),
      heading_gradient: val("about-heading-gradient"),
      paragraph_1:      val("about-p1"),
      paragraph_2:      val("about-p2"),
      signature:        val("about-signature"),
      stat_years:       Number(val("about-years")),
      stat_weddings:    Number(val("about-weddings")),
      stat_moments:     Number(val("about-moments")),
    })
      .then(() => showToast("About section saved ✓"))
      .catch(() => showToast("Error saving about.", true));
  };

  function renderTestimonialsList(testimonials) {
    const container = document.getElementById("testimonials-list");
    if (!container) return;
    const entries = Object.entries(testimonials);
    if (!entries.length) {
      container.innerHTML = "<p style='color:#aaa;font-size:0.875rem;'>No testimonials yet.</p>";
      return;
    }
    container.innerHTML = entries.map(([key, t]) => `
      <div class="admin-item-row">
        <div class="admin-item-info">
          <div class="admin-item-title">${escHtml(t.author_name || key)}</div>
          <div class="admin-item-sub">${escHtml((t.text || "").slice(0, 80))}…</div>
        </div>
        <div class="admin-item-actions">
          <label class="toggle-switch" title="isActive">
            <input type="checkbox" ${t.isActive !== false ? "checked" : ""}
              onchange="toggleNode('homepage/testimonials/${key}/isActive', this.checked)">
            <span class="toggle-slider"></span>
          </label>
          <button class="admin-delete-btn"
            onclick="deleteNode('homepage/testimonials/${key}', this)">Delete</button>
        </div>
      </div>`).join("");
  }

  window.addTestimonial = function () {
    if (!window.db) return;
    const data = {
      text:            val("new-testimonial-text"),
      author_name:     val("new-testimonial-name"),
      author_role:     val("new-testimonial-role"),
      author_initials: val("new-testimonial-initials") || "??",
      rating: 5,
      isActive: true,
    };
    if (!data.text || !data.author_name) { showToast("Fill text and author name.", true); return; }
    const key = "testimonial_" + Date.now();
    window.db.ref("homepage/testimonials/" + key).set(data)
      .then(() => {
        showToast("Testimonial added ✓");
        loadHomepageData();
        ["new-testimonial-text","new-testimonial-name","new-testimonial-role","new-testimonial-initials"]
          .forEach((id) => setVal(id, ""));
      })
      .catch(() => showToast("Error adding testimonial.", true));
  };

  /* ========================================================
     HERO IMAGE UPLOAD + CROPPER
  ======================================================== */
  let _heroLandscapeFile = null;
  let _cropperInstance   = null;

  /** Called when admin selects a file from the hero file input. */
  window.startHeroCrop = function (input) {
    const file = input.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      showToast("Please select an image file.", true);
      input.value = "";
      return;
    }

    _heroLandscapeFile = file;

    const reader = new FileReader();
    reader.onload = (e) => {
      const cropImg = document.getElementById("cropper-img");
      if (!cropImg) return;

      /* Destroy any previous instance */
      if (_cropperInstance) { _cropperInstance.destroy(); _cropperInstance = null; }
      cropImg.src = e.target.result;

      const modal = document.getElementById("cropper-modal");
      if (modal) modal.classList.add("visible");

      /* Cropper.js — portrait 9:16 locked */
      _cropperInstance = new Cropper(cropImg, {
        aspectRatio: 9 / 16,
        viewMode:    2,
        movable:     true,
        zoomable:    true,
        rotatable:   false,
        scalable:    false,
        autoCropArea: 0.85,
        background:  false,
        guides:      true,
        highlight:   true,
      });
    };
    reader.readAsDataURL(file);
    input.value = ""; /* allow re-selecting same file */
  };

  window.closeCropper = function () {
    const modal = document.getElementById("cropper-modal");
    if (modal) modal.classList.remove("visible");
    if (_cropperInstance) { _cropperInstance.destroy(); _cropperInstance = null; }
    _heroLandscapeFile = null;
    const btn = document.getElementById("crop-confirm-btn");
    if (btn) { btn.textContent = "Confirm & Upload Both"; btn.disabled = false; }
  };

  window.confirmCrop = async function () {
    if (!_cropperInstance || !_heroLandscapeFile) return;
    if (!window.db) { showToast("Firebase not ready.", true); return; }

    const btn = document.getElementById("crop-confirm-btn");
    if (btn) { btn.textContent = "Uploading…"; btn.disabled = true; }

    try {
      /* ① Get existing R2 keys so we can clean up orphans */
      const oldSnap = await window.db.ref("homepage/hero").once("value");
      const oldHero = oldSnap.val() || {};

      /* ② Upload landscape original */
      showToast("Uploading landscape image…");
      const { publicUrl: landscapeUrl, key: landscapeKey } =
        await r2Upload(_heroLandscapeFile, "hero/landscape");

      /* ③ Render portrait crop to canvas (720 × 1280 → good mobile quality) */
      const croppedCanvas = _cropperInstance.getCroppedCanvas({ width: 720, height: 1280 });
      const portraitBlob  = await canvasToBlob(croppedCanvas, "image/webp", 0.92);
      const portraitFile  = new File([portraitBlob], "portrait.webp", { type: "image/webp" });

      /* ④ Upload portrait crop */
      showToast("Uploading portrait crop…");
      const { publicUrl: portraitUrl, key: portraitKey } =
        await r2Upload(portraitFile, "hero/portrait");

      /* ⑤ Get landscape dimensions */
      const dims = await getImageDimensions(_heroLandscapeFile);

      /* ⑥ Save URLs + metadata to Firebase */
      await window.db.ref("homepage/hero").update({
        landscape_image:  landscapeUrl,
        portrait_image:   portraitUrl,
        landscape_key:    landscapeKey,
        portrait_key:     portraitKey,
        landscape_width:  dims.width,
        landscape_height: dims.height,
        portrait_width:   720,
        portrait_height:  1280,
      });

      showToast("Hero images saved ✓");

      /* ⑦ Delete orphaned R2 objects (non-blocking) */
      if (oldHero.landscape_key && oldHero.landscape_key !== landscapeKey) {
        deleteFromR2(oldHero.landscape_key);
      }
      if (oldHero.portrait_key && oldHero.portrait_key !== portraitKey) {
        deleteFromR2(oldHero.portrait_key);
      }

      /* ⑧ Refresh previews */
      refreshHeroPreviews({
        landscape_image: landscapeUrl, landscape_width: dims.width, landscape_height: dims.height,
        portrait_image:  portraitUrl,  portrait_width: 720,         portrait_height: 1280,
      });

      window.closeCropper();
    } catch (err) {
      showToast("Upload failed: " + err.message, true);
      if (btn) { btn.textContent = "Confirm & Upload Both"; btn.disabled = false; }
    }
  };

  /* ========================================================
     GALLERY
  ======================================================== */
  let allGalleryData = {};

  function loadGalleryData(catFilter) {
    if (!window.db) return;
    window.db.ref("gallery_page").once("value").then((snap) => {
      allGalleryData = snap.val() || {};
      renderGalleryAdmin(catFilter || "all");
    });
  }

  window.filterGalleryAdmin = function (cat) { renderGalleryAdmin(cat); };

  function renderGalleryAdmin(catFilter) {
    const container = document.getElementById("gallery-admin-list");
    if (!container) return;

    let rows = [];
    Object.entries(allGalleryData).forEach(([cat, imgs]) => {
      if (catFilter !== "all" && cat !== catFilter) return;
      if (!imgs || typeof imgs !== "object") return;
      Object.entries(imgs).forEach(([key, img]) => { rows.push({ cat, key, img }); });
    });

    if (!rows.length) {
      container.innerHTML = "<p style='color:#aaa;font-size:0.875rem;padding:1rem 0;'>No images in this category.</p>";
      return;
    }

    container.innerHTML = rows.slice(0, 60).map(({ cat, key, img }) => `
      <div class="admin-item-row">
        <img class="admin-item-thumb" src="${escAttr(img.image_source || "")}"
          alt="" loading="lazy" onerror="this.style.opacity='0.2'">
        <div class="admin-item-info">
          <div class="admin-item-title">${escHtml(img.label || cat)} — ${escHtml(key)}</div>
          <div class="admin-item-sub">${escHtml((img.image_source || "").slice(-60))}
            ${img.width ? `(${img.width}×${img.height})` : ""}</div>
        </div>
        <div class="admin-item-actions">
          <label class="toggle-switch" title="isActive">
            <input type="checkbox" ${img.isActive !== false ? "checked" : ""}
              onchange="toggleNode('gallery_page/${cat}/${key}/isActive', this.checked)">
            <span class="toggle-slider"></span>
          </label>
          <button class="admin-delete-btn"
            onclick="deleteNode('gallery_page/${cat}/${key}', this, '${escAttr(img.r2_key || "")}')">
            Delete
          </button>
        </div>
      </div>`).join("");

    if (rows.length > 60) {
      container.innerHTML += `<p style='color:#aaa;font-size:0.8rem;padding:0.5rem 0;'>
        Showing first 60 of ${rows.length}. Use the category filter to narrow down.</p>`;
    }
  }

  /** Upload a gallery image file to R2, then auto-fill the URL + dimension fields. */
  window.uploadGalleryFile = async function (input) {
    const file = input.files?.[0];
    if (!file) return;

    const cat = document.getElementById("new-img-cat")?.value || "wedding";
    setProgress("gallery-upload", 20, "Getting upload URL…");

    try {
      setProgress("gallery-upload", 50, "Uploading to R2…");
      const { publicUrl, key } = await r2Upload(file, `gallery/${cat}`);

      setProgress("gallery-upload", 90, "Reading dimensions…");
      const dims = await getImageDimensions(file);

      setVal("new-img-src",    publicUrl);
      setVal("new-img-width",  String(dims.width));
      setVal("new-img-height", String(dims.height));

      /* Stash r2_key for addGalleryImage */
      let kInput = document.getElementById("new-img-r2-key");
      if (!kInput) {
        kInput = document.createElement("input");
        kInput.type = "hidden"; kInput.id = "new-img-r2-key";
        document.body.appendChild(kInput);
      }
      kInput.value = key;

      setProgress("gallery-upload", 100, "Upload complete ✓");
      showToast("Image uploaded to R2 ✓ — now click Add Image to save.");
      setTimeout(() => setProgress("gallery-upload", -1, ""), 3000);
    } catch (err) {
      setProgress("gallery-upload", -1, "");
      showToast("Upload failed: " + err.message, true);
    }
    input.value = "";
  };

  window.addGalleryImage = function () {
    if (!window.db) return;
    const src    = val("new-img-src");
    const cat    = val("new-img-cat");
    const width  = parseInt(val("new-img-width"))  || 4000;
    const height = parseInt(val("new-img-height")) || 6000;
    const r2Key  = document.getElementById("new-img-r2-key")?.value || "";

    if (!src) { showToast("Image URL required — upload a file or paste a URL.", true); return; }

    const labels = {
      baby: "Baby Photoshoot", babyshower: "Baby Shower", bride: "Bride",
      engagement: "Engagement", reception: "Reception", wedding: "Wedding",
    };
    const key  = "img_" + Date.now();
    const data = {
      title: labels[cat] || cat, image_source: src,
      width, height, category: cat, label: labels[cat] || cat, isActive: true,
    };
    if (r2Key) data.r2_key = r2Key;

    window.db.ref("gallery_page/" + cat + "/" + key).set(data)
      .then(() => {
        showToast("Image added ✓");
        loadGalleryData(document.getElementById("gallery-cat-filter")?.value || "all");
        ["new-img-src","new-img-width","new-img-height"].forEach((id) => setVal(id, ""));
        const kInput = document.getElementById("new-img-r2-key");
        if (kInput) kInput.value = "";
        setProgress("gallery-upload", -1, "");
        loadDashboardStats();
      })
      .catch(() => showToast("Error adding image.", true));
  };

  /* ========================================================
     REELS
  ======================================================== */
  function loadReelsData() {
    if (!window.db) return;
    window.db.ref("reel_page/videos").once("value").then((snap) => {
      renderReelsAdmin(snap.val() || {});
    });
  }

  function renderReelsAdmin(data) {
    const container = document.getElementById("reels-admin-list");
    if (!container) return;
    const entries = Object.entries(data).sort((a, b) => (a[1].order || 0) - (b[1].order || 0));
    if (!entries.length) {
      container.innerHTML = "<p style='color:#aaa;font-size:0.875rem;'>No reels yet.</p>";
      return;
    }
    container.innerHTML = entries.map(([key, reel]) => `
      <div class="admin-item-row">
        <div class="admin-item-info">
          <div class="admin-item-title">${escHtml(reel.title || key)}</div>
          <div class="admin-item-sub">${escHtml((reel.video_source || "").slice(-60))}
            — Order: ${reel.order ?? "?"}</div>
        </div>
        <div class="admin-item-actions">
          <label class="toggle-switch" title="isActive">
            <input type="checkbox" ${reel.isActive !== false ? "checked" : ""}
              onchange="toggleNode('reel_page/videos/${key}/isActive', this.checked)">
            <span class="toggle-slider"></span>
          </label>
          <button class="admin-delete-btn"
            onclick="deleteNode('reel_page/videos/${key}', this, '${escAttr(reel.r2_key || "")}')">
            Delete
          </button>
        </div>
      </div>`).join("");
  }

  /** Upload a reel video to R2 and auto-fill the source field. */
  window.uploadReelFile = async function (input) {
    const file = input.files?.[0];
    if (!file) return;

    setProgress("reel-upload", 20, "Getting upload URL…");

    try {
      setProgress("reel-upload", 50, "Uploading video to R2…");
      const { publicUrl, key } = await r2Upload(file, "reels/reel");

      setVal("new-reel-src", publicUrl);

      let kInput = document.getElementById("new-reel-r2-key");
      if (!kInput) {
        kInput = document.createElement("input");
        kInput.type = "hidden"; kInput.id = "new-reel-r2-key";
        document.body.appendChild(kInput);
      }
      kInput.value = key;

      setProgress("reel-upload", 100, "Upload complete ✓");
      showToast("Video uploaded to R2 ✓ — fill title and click Add Reel.");
      setTimeout(() => setProgress("reel-upload", -1, ""), 3000);
    } catch (err) {
      setProgress("reel-upload", -1, "");
      showToast("Upload failed: " + err.message, true);
    }
    input.value = "";
  };

  window.addReel = function () {
    if (!window.db) return;
    const title = val("new-reel-title");
    const desc  = val("new-reel-desc");
    const src   = val("new-reel-src");
    const order = parseInt(val("new-reel-order")) || 99;
    const r2Key = document.getElementById("new-reel-r2-key")?.value || "";

    if (!title || !src) { showToast("Title and video source required.", true); return; }

    const key  = "reel_" + Date.now();
    const data = { title, description: desc, video_source: src, order, isActive: true };
    if (r2Key) data.r2_key = r2Key;

    window.db.ref("reel_page/videos/" + key).set(data)
      .then(() => {
        showToast("Reel added ✓");
        loadReelsData();
        ["new-reel-title","new-reel-desc","new-reel-src","new-reel-order"].forEach((id) => setVal(id, ""));
        const kInput = document.getElementById("new-reel-r2-key");
        if (kInput) kInput.value = "";
        setProgress("reel-upload", -1, "");
        loadDashboardStats();
      })
      .catch(() => showToast("Error adding reel.", true));
  };

  /* ========================================================
     PACKAGES
  ======================================================== */
  function loadPackagesData() {
    if (!window.db) return;
    window.db.ref("package_page/tiers").once("value").then((snap) => {
      renderPackagesAdmin(snap.val() || {});
    });
  }

  function renderPackagesAdmin(data) {
    const container = document.getElementById("packages-admin-list");
    if (!container) return;
    const tiers = Object.entries(data).sort((a, b) => (a[1].order || 0) - (b[1].order || 0));
    if (!tiers.length) {
      container.innerHTML = "<p style='color:#aaa;font-size:0.875rem;'>No tiers found.</p>";
      return;
    }
    container.innerHTML = tiers.map(([tierKey, tier]) => {
      const pkgs = Object.entries(tier.packages || {}).sort((a, b) => (a[1].order || 0) - (b[1].order || 0));
      return `
        <div class="admin-card">
          <div class="admin-card-header">
            <div class="admin-card-title">${escHtml(tier.tier_name || tierKey)}</div>
            <label class="toggle-switch" title="Tier isActive">
              <input type="checkbox" ${tier.isActive !== false ? "checked" : ""}
                onchange="toggleNode('package_page/tiers/${tierKey}/isActive', this.checked)">
              <span class="toggle-slider"></span>
            </label>
          </div>
          ${pkgs.map(([pkgKey, pkg]) => `
            <div class="admin-item-row">
              <div class="admin-item-info">
                <div class="admin-item-title">${escHtml(pkg.name || pkgKey)} — ${escHtml(pkg.price || "")}</div>
                <div class="admin-item-sub">${(pkg.features || []).slice(0,2).map(escHtml).join(", ")}</div>
              </div>
              <div class="admin-item-actions">
                <label class="toggle-switch" title="isActive">
                  <input type="checkbox" ${pkg.isActive !== false ? "checked" : ""}
                    onchange="toggleNode('package_page/tiers/${tierKey}/packages/${pkgKey}/isActive', this.checked)">
                  <span class="toggle-slider"></span>
                </label>
              </div>
            </div>`).join("")}
        </div>`;
    }).join("");
  }

  /* ========================================================
     CONTACT
  ======================================================== */
  function loadContactData() {
    if (!window.db) return;
    window.db.ref("contact_page").once("value").then((snap) => {
      const data  = snap.val() || {};
      const info  = data.contact_info   || {};
      const hours = data.business_hours || {};
      const stats = data.stats          || {};

      setVal("c-phone1-name", info.phone_1_name);
      setVal("c-phone1",      info.phone_1);
      setVal("c-phone1-raw",  info.phone_1_raw);
      setVal("c-phone2-name", info.phone_2_name);
      setVal("c-phone2",      info.phone_2);
      setVal("c-phone2-raw",  info.phone_2_raw);
      setVal("c-email",       info.email);
      setVal("c-location",    info.location);
      setVal("c-map-src",     info.map_src);

      setVal("c-weekdays", hours.weekdays);
      setVal("c-saturday", hours.saturday);
      setVal("c-sunday",   hours.sunday);
      setVal("c-wedding",  hours.wedding_days);

      setVal("c-satisfaction",  stats.satisfaction);
      setVal("c-experience",    stats.experience);
      setVal("c-weddings-stat", stats.weddings);
    });
  }

  window.saveContactInfo = function () {
    if (!window.db) return;
    window.db.ref("contact_page/contact_info").update({
      phone_1_name: val("c-phone1-name"), phone_1: val("c-phone1"), phone_1_raw: val("c-phone1-raw"),
      phone_2_name: val("c-phone2-name"), phone_2: val("c-phone2"), phone_2_raw: val("c-phone2-raw"),
      email:        val("c-email"),
      location:     val("c-location"),
      map_src:      val("c-map-src"),
    })
      .then(() => showToast("Contact info saved ✓"))
      .catch(() => showToast("Error saving contact info.", true));
  };

  window.saveBusinessHours = function () {
    if (!window.db) return;
    window.db.ref("contact_page/business_hours").update({
      weekdays:     val("c-weekdays"),
      saturday:     val("c-saturday"),
      sunday:       val("c-sunday"),
      wedding_days: val("c-wedding"),
    })
      .then(() => showToast("Business hours saved ✓"))
      .catch(() => showToast("Error saving hours.", true));
  };

  window.saveContactStats = function () {
    if (!window.db) return;
    window.db.ref("contact_page/stats").update({
      satisfaction: val("c-satisfaction"),
      experience:   val("c-experience"),
      weddings:     val("c-weddings-stat"),
    })
      .then(() => showToast("Stats saved ✓"))
      .catch(() => showToast("Error saving stats.", true));
  };

  /* ========================================================
     SHARED: TOGGLE & DELETE (with dual R2 cleanup)
  ======================================================== */
  window.toggleNode = function (path, value) {
    if (!window.db) return;
    window.db.ref(path).set(value)
      .then(() => showToast((value ? "Activated" : "Deactivated") + " ✓"))
      .catch(() => showToast("Error updating status.", true));
  };

  /**
   * Delete a Firebase node. If r2Key is provided (non-empty string), also
   * deletes the corresponding object from R2 storage — preventing orphaned files.
   *
   * @param {string}      path   Firebase RTDB path to remove
   * @param {HTMLElement} btn    The clicked button (used to find the row)
   * @param {string}      [r2Key] R2 object key stored alongside the record
   */
  window.deleteNode = async function (path, btn, r2Key) {
    if (!window.db) return;

    const hasR2 = r2Key && r2Key.trim().length > 0;
    const msg   = hasR2
      ? "Permanently delete this item from Firebase AND remove the file from R2 storage? This cannot be undone."
      : "Permanently delete this item from Firebase? This cannot be undone.";

    if (!confirm(msg)) return;

    /* Disable button while working */
    if (btn) { btn.disabled = true; btn.textContent = "Deleting…"; }

    try {
      /* 1 — Remove from Firebase */
      await window.db.ref(path).remove();

      /* 2 — Remove from R2 (non-blocking, errors are logged but don't fail the UI) */
      if (hasR2) {
        showToast("Removing file from R2…");
        await deleteFromR2(r2Key.trim());
      }

      showToast("Item deleted ✓");

      /* Remove the row from the DOM */
      const row = btn?.closest(".admin-item-row");
      if (row) row.remove();

      loadDashboardStats();
    } catch (err) {
      showToast("Error deleting item: " + err.message, true);
      if (btn) { btn.disabled = false; btn.textContent = "Delete"; }
    }
  };

  /* ========================================================
     SECURITY HELPERS (XSS prevention for dynamic HTML)
  ======================================================== */
  function escHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;").replace(/</g, "&lt;")
      .replace(/>/g, "&gt;").replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }
  function escAttr(str) {
    return String(str ?? "").replace(/'/g, "\\'").replace(/"/g, "&quot;");
  }

})();
