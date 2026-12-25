import { renderAuthPage } from "./auth-page.js";

export function renderWelcomePage() {
  const container = document.createElement("div");
  container.className = "hero-fullscreen";

  container.innerHTML = `
    <div class="hero-cta-overlay">
      <button type="button" class="btn-get-started" id="open-auth-btn">
        Get Started →
      </button>
    </div>

    <div class="auth-modal-backdrop" id="auth-modal" style="display: none;">
      <div class="auth-modal-box">
        <button type="button" class="auth-modal-close" id="close-auth-btn" aria-label="Close">×</button>
        <div id="auth-modal-slot"></div>
      </div>
    </div>
  `;

  const openBtn = container.querySelector("#open-auth-btn");
  const modal = container.querySelector("#auth-modal");
  const closeBtn = container.querySelector("#close-auth-btn");
  const slot = container.querySelector("#auth-modal-slot");

  openBtn.addEventListener("click", () => {
    if (!slot.hasChildNodes()) {
      slot.appendChild(renderAuthPage("login"));
    }
    modal.style.display = "flex";
    openBtn.style.display = "none";
  });

  function closeModal() {
    modal.style.display = "none";
    openBtn.style.display = "inline-flex";
  }

  closeBtn.addEventListener("click", closeModal);
  modal.addEventListener("click", (e) => {
    if (e.target === modal) closeModal();
  });

  return container;
}