/**
 * ShokherSrity — Packages page Coming Soon modal
 * (Extracted from packages.html inline script for strict CSP compliance)
 */
(function () {
  document.addEventListener("DOMContentLoaded", () => {
    const modal = document.getElementById("coming-soon-modal");
    if (!modal) return;

    modal.addEventListener("click", function (e) {
      if (e.target === this) closeComingSoonModal();
    });
  });
})();

function openComingSoonModal() {
  const modal = document.getElementById("coming-soon-modal");
  if (modal) {
    modal.classList.add("active");
    document.body.classList.add("no-scroll");
  }
}

function closeComingSoonModal() {
  const modal = document.getElementById("coming-soon-modal");
  if (modal) {
    modal.classList.remove("active");
    document.body.classList.remove("no-scroll");
  }
}
