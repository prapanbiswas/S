/**
 * ShokherSrity — Firebase Reels Hydration
 * Fetches reel_page/videos from Firebase and rebuilds the reels feed DOM.
 * Loaded after firebase-config.js on reels.html.
 */

(function () {
  "use strict";

  function buildMuteIcon() {
    return `
      <svg class="icon-unmuted" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon>
        <path d="M19.07 4.93a10 10 0 0 1 0 14.14"></path>
        <path d="M15.54 8.46a5 5 0 0 1 0 7.07"></path>
      </svg>
      <svg class="icon-muted" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon>
        <line x1="23" y1="9" x2="17" y2="15"></line>
        <line x1="17" y1="9" x2="23" y2="15"></line>
      </svg>`;
  }

  function buildReelItem(reel, idx) {
    const div = document.createElement("div");
    div.className = "reel-item";
    div.dataset.index = idx;

    div.innerHTML = `
      <video class="reel-video" src="${reel.video_source}" loop playsinline preload="metadata" poster=""></video>

      <div class="reel-tap-zone reel-tap-left"></div>
      <div class="reel-tap-zone reel-tap-right"></div>

      <div class="reel-play-feedback" id="feedback-${idx}">
        <div class="reel-play-icon">
          <svg viewBox="0 0 24 24" fill="white"><polygon points="5 3 19 12 5 21 5 3"></polygon></svg>
        </div>
        <div class="reel-pause-icon">
          <svg viewBox="0 0 24 24" fill="white">
            <rect x="6" y="4" width="4" height="16"></rect>
            <rect x="14" y="4" width="4" height="16"></rect>
          </svg>
        </div>
      </div>

      <div class="reel-video-progress">
        <div class="reel-video-progress-fill" id="progress-${idx}"></div>
      </div>

      <div class="reel-info">
        <div class="reel-info-left">
          <div class="reel-author-row">
            <div class="reel-author-avatar">
              <img src="attached_assets/logo.webp" alt="ShokherSrity" width="36" height="36">
            </div>
            <span class="reel-author-name">ShokherSrity</span>
          </div>
          <h3 class="reel-title">${reel.title || "Wedding Reel"}</h3>
          <p class="reel-desc">${reel.description || ""}</p>
        </div>
        <div class="reel-info-right">
          <button class="reel-action-btn reel-mute-btn" data-index="${idx}" aria-label="Toggle mute">
            ${buildMuteIcon()}
          </button>
        </div>
      </div>
    `;
    return div;
  }

  function buildProgressDot(idx) {
    const div = document.createElement("div");
    div.className = "reel-progress-dot" + (idx === 0 ? " active" : "");
    div.dataset.index = idx;
    return div;
  }

  function initReelBehavior(reelItems, progressDots) {
    let isMuted = true;

    document.querySelectorAll(".reel-video").forEach((v) => { v.muted = true; });
    document.querySelectorAll(".reel-mute-btn").forEach((b) => { b.classList.add("muted"); });

    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        const video    = entry.target.querySelector(".reel-video");
        const idx      = parseInt(entry.target.dataset.index);
        const feedback = document.getElementById("feedback-" + idx);

        if (entry.isIntersecting) {
          video.play().then(() => {
            if (feedback) feedback.classList.add("playing");
          }).catch(() => {
            if (feedback) feedback.classList.remove("playing");
          });
          progressDots.forEach((d) => d.classList.remove("active"));
          if (progressDots[idx]) progressDots[idx].classList.add("active");
        } else {
          video.pause();
          video.currentTime = 0;
          if (feedback) feedback.classList.remove("playing");
          const prog = document.getElementById("progress-" + idx);
          if (prog) prog.style.width = "0%";
        }
      });
    }, { threshold: 0.6 });

    reelItems.forEach((reel) => observer.observe(reel));

    reelItems.forEach((reel) => {
      const video    = reel.querySelector(".reel-video");
      const idx      = parseInt(reel.dataset.index);
      const feedback = document.getElementById("feedback-" + idx);

      reel.addEventListener("click", (e) => {
        if (e.target.closest(".reel-action-btn")) return;
        if (video.paused) {
          video.play();
          if (feedback) { feedback.classList.add("playing"); feedback.classList.remove("show-play"); }
        } else {
          video.pause();
          if (feedback) { feedback.classList.remove("playing"); feedback.classList.add("show-play"); }
        }
      });

      video.addEventListener("timeupdate", () => {
        if (video.duration) {
          const pct  = (video.currentTime / video.duration) * 100;
          const prog = document.getElementById("progress-" + idx);
          if (prog) prog.style.width = pct + "%";
        }
      });
    });

    document.querySelectorAll(".reel-mute-btn").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        isMuted = !isMuted;
        document.querySelectorAll(".reel-video").forEach((v) => { v.muted = isMuted; });
        document.querySelectorAll(".reel-mute-btn").forEach((b) => { b.classList.toggle("muted", isMuted); });
      });
    });

    progressDots.forEach((dot) => {
      dot.addEventListener("click", () => {
        const idx    = parseInt(dot.dataset.index);
        const target = reelItems[idx];
        if (target) target.scrollIntoView({ behavior: "smooth" });
      });
    });

    document.addEventListener("keydown", (e) => {
      const currentIdx = [...progressDots].findIndex((d) => d.classList.contains("active"));
      if (e.key === "ArrowDown" || e.key === " ") {
        e.preventDefault();
        const next = reelItems[currentIdx + 1];
        if (next) next.scrollIntoView({ behavior: "smooth" });
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        const prev = reelItems[currentIdx - 1];
        if (prev) prev.scrollIntoView({ behavior: "smooth" });
      } else if (e.key === "m" || e.key === "M") {
        isMuted = !isMuted;
        document.querySelectorAll(".reel-video").forEach((v) => { v.muted = isMuted; });
        document.querySelectorAll(".reel-mute-btn").forEach((b) => { b.classList.toggle("muted", isMuted); });
      }
    });
  }

  function hydrateReels() {
    if (!window.db) {
      console.warn("[firebase-reels] Firebase db not ready.");
      return;
    }

    const feed        = document.getElementById("reels-feed");
    const progressBar = document.getElementById("reel-progress");
    if (!feed || !progressBar) return;

    window.db.ref("reel_page/videos").once("value")
      .then((snapshot) => {
        const data = snapshot.val();
        if (!data) {
          console.warn("[firebase-reels] No reel data found in Firebase.");
          return;
        }

        const reels = Object.values(data)
          .filter((r) => r.isActive !== false)
          .sort((a, b) => (a.order || 0) - (b.order || 0));

        if (reels.length === 0) return;

        feed.innerHTML       = "";
        progressBar.innerHTML = "";

        reels.forEach((reel, idx) => {
          feed.appendChild(buildReelItem(reel, idx));
          progressBar.appendChild(buildProgressDot(idx));
        });

        const reelItems    = Array.from(feed.querySelectorAll(".reel-item"));
        const progressDots = Array.from(progressBar.querySelectorAll(".reel-progress-dot"));
        initReelBehavior(reelItems, progressDots);
      })
      .catch((err) => {
        console.error("[firebase-reels] Failed to fetch reel_page/videos:", err);
      });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", hydrateReels);
  } else {
    hydrateReels();
  }
})();
