/**
 * ShokherSrity — Reels page interaction script
 * (Extracted from reels.html inline script for strict CSP compliance)
 * Note: reels.js only runs if firebase-reels.js has NOT already built the feed.
 * firebase-reels.js rebuilds the feed dynamically and calls initReelBehavior itself.
 * This file serves as a static fallback for when Firebase is unavailable.
 */
(function () {
  document.addEventListener("DOMContentLoaded", () => {
    const feed = document.getElementById("reels-feed");
    if (!feed || feed.children.length === 0) return;

    const reelItems    = document.querySelectorAll(".reel-item");
    const progressDots = document.querySelectorAll(".reel-progress-dot");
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
  });
})();
