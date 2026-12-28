import { subscribeDonorDonations } from "../services/donation-service.js";
import { renderDonationCard } from "../components/donation-card.js";
import { logoutUser } from "../services/auth-service.js";
import { showToast } from "../utils/toast.js";

export function renderSettingsPage(user) {
  const container = document.createElement("div");
  container.className = "page-container";

  const isDark = document.body.classList.contains("dark-theme");
  const displayName = user?.displayName || user?.email?.split("@")[0] || "FoodBridge User";
  const initials = displayName.charAt(0).toUpperCase();

  container.innerHTML = `
    <!-- 1. Appearance (Light / Dark Mode) -->
    <div class="panel settings-section">
      <h3>Appearance</h3>
      <div class="settings-row">
        <div>
          <strong>Theme Mode</strong>
          <p class="settings-subtext">Switch between light and dark display.</p>
        </div>
        <label class="theme-switch" aria-label="Toggle dark mode">
          <input type="checkbox" id="dark-mode-toggle" ${isDark ? "checked" : ""}>
          <span class="theme-slider"></span>
        </label>
      </div>
    </div>

    <!-- 2. Profile Details -->
    <div class="panel settings-section">
      <h3>Profile Details</h3>
      <div class="profile-card">
        <div class="profile-avatar">${initials}</div>
        <div class="profile-info">
          <p><strong>Name:</strong> ${displayName}</p>
          <p><strong>Email:</strong> ${user?.email || "—"}</p>
          <p><strong>Account ID:</strong> <code>${user?.uid || "—"}</code></p>
        </div>
      </div>
    </div>

    <!-- 3. Your Donations -->
    <div class="panel settings-section">
      <h3>Your Donations</h3>
      <div class="cards-grid" id="settings-donations-list">
        <p style="color:#64748b;">Loading your donations...</p>
      </div>
    </div>

    <!-- 4. Sign Out -->
    <div class="panel settings-section settings-danger-zone">
      <div class="settings-row">
        <div>
          <strong>Sign Out</strong>
          <p class="settings-subtext">Log out of your FoodBridge account on this device.</p>
        </div>
        <button type="button" class="btn btn-danger" id="settings-logout-btn">
          Sign Out
        </button>
      </div>
    </div>
  `;

  // Dark / Light Mode toggle logic
  const themeToggle = container.querySelector("#dark-mode-toggle");
  themeToggle.addEventListener("change", () => {
    const enableDark = themeToggle.checked;
    document.body.classList.toggle("dark-theme", enableDark);
    localStorage.setItem("fb_theme", enableDark ? "dark" : "light");
    showToast(`Switched to ${enableDark ? "Dark" : "Light"} mode`, "info");
  });

  // Load user's donations live from Firestore
  const donationsList = container.querySelector("#settings-donations-list");
  const unsubscribe = subscribeDonorDonations(user.uid, (items) => {
    donationsList.innerHTML = "";
    if (!items.length) {
      donationsList.innerHTML = `<p style="color:#64748b;">You haven't posted any donations yet.</p>`;
      return;
    }
    items.forEach((item) => {
      donationsList.appendChild(renderDonationCard(item, []));
    });
  });

  // Sign out button
  const logoutBtn = container.querySelector("#settings-logout-btn");
  logoutBtn.addEventListener("click", async () => {
    try {
      await logoutUser();
    } catch (err) {
      showToast(err.message || "Could not sign out", "error");
    }
  });

  container.cleanup = () => {
    unsubscribe?.();
  };

  return container;
}