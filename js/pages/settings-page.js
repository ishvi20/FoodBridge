import { subscribeDonorDonations } from "../services/donation-service.js";
import { renderDonationCard } from "../components/donation-card.js";
import { logoutUser } from "../services/auth-service.js";
import { showToast } from "../utils/toast.js";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { db } from "../services/firebase-config.js";
import { doc, getDoc, setDoc } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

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

      <form id="profile-phone-form" style="margin-top: 16px; display: flex; gap: 10px; flex-wrap: wrap; align-items: flex-end;">
        <div class="form-group" style="flex: 1; min-width: 220px; margin-bottom: 0;">
          <label for="settings-phone-input">Contact Phone Number</label>
          <input
            type="tel"
            id="settings-phone-input"
            placeholder="e.g., +919876543210"
          >
        </div>
        <button type="submit" class="btn btn-primary" id="save-phone-btn">
          Save Phone
        </button>
      </form>
      <p class="settings-subtext" style="margin-top: 6px;">
        Only shared with the donor or NGO after a donation is claimed.
      </p>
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

  // Load existing phone number from Firestore
  const phoneInput = container.querySelector("#settings-phone-input");
  const phoneForm = container.querySelector("#profile-phone-form");
  const savePhoneBtn = container.querySelector("#save-phone-btn");

  if (user?.uid) {
    getDoc(doc(db, "users", user.uid))
      .then((snap) => {
        if (snap.exists() && snap.data().phone) {
          phoneInput.value = snap.data().phone;
        }
      })
      .catch(() => {
        // Ignore initial load error silently
      });
  }

  // Save phone number to Firestore users/{uid}
  phoneForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const phone = phoneInput.value.trim();
    if (!phone) {
      showToast("Please enter a valid phone number.", "error");
      return;
    }

    savePhoneBtn.disabled = true;
    savePhoneBtn.textContent = "Saving...";
    try {
      await setDoc(
        doc(db, "users", user.uid),
        {
          name: displayName,
          email: user?.email || "",
          phone,
        },
        { merge: true }
      );
      showToast("Phone number saved!", "success");
    } catch (err) {
      showToast(err.message || "Could not save phone number", "error");
    } finally {
      savePhoneBtn.disabled = false;
      savePhoneBtn.textContent = "Save Phone";
    }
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