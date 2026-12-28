import { createDonation, subscribeDonorDonations } from "../services/donation-service.js";
import { renderDonationForm } from "../components/donation-form.js";
import { renderDonationCard } from "../components/donation-card.js";
import { showToast } from "../utils/toast.js";
import { subscribeToLiveTracking } from "../services/tracking-service.js";
import { createLiveMap } from "../components/live-map.js";

export function renderDonorPage(user) {
  const container = document.createElement("div");
  container.className = "page-container";

  const form = renderDonationForm(async (payload) => {
    try {
      await createDonation(payload, user);
      showToast("Donation posted successfully!", "success");
    } catch (err) {
      showToast(err.message || "Could not post donation", "error");
    }
  });

  const listPanel = document.createElement("div");
  listPanel.className = "panel";
  listPanel.innerHTML = `<h3>Your Donations</h3><div class="cards-grid" id="donor-list"></div>`;

  container.append(form, listPanel);

  const listEl = listPanel.querySelector("#donor-list");

  // Track active live map listeners so we can clean them up on re-render or tab switch
  const trackingCleanups = [];

  function clearTracking() {
    trackingCleanups.forEach((fn) => fn());
    trackingCleanups.length = 0;
  }

  const unsubscribe = subscribeDonorDonations(user.uid, (items) => {
    clearTracking();
    listEl.innerHTML = "";

    if (!items.length) {
      listEl.innerHTML = `<p style="color:#64748b;">No donations posted yet.</p>`;
      return;
    }

    items.forEach((item) => {
      const extraHtml =
        item.status === "claimed" && item.pickupOTP
          ? `<div class="safety-callout" style="background:#fefce8;border-color:#ca8a04;color:#713f12;">
               <strong>Claimed by:</strong> ${item.claimedByName || "NGO"}<br>
               <strong>Pickup OTP:</strong> <code>${item.pickupOTP}</code> (share with volunteer on pickup)
             </div>`
          : "";

      const card = renderDonationCard(item, [], extraHtml);
      listEl.appendChild(card);

      // Attach live tracking map for active claimed/picked_up donations
      if (["claimed", "picked_up"].includes(item.status)) {
        const liveMap = createLiveMap({ title: "Volunteer Live Location" });
        card.appendChild(liveMap);

        const unsubscribeTracking = subscribeToLiveTracking(item.id, (data) => {
          if (data) {
            liveMap.updateLocation(data);
          }
        });

        trackingCleanups.push(() => {
          unsubscribeTracking();
          liveMap.cleanup();
        });
      }
    });
  });

  container.cleanup = () => {
    clearTracking();
    unsubscribe();
  };

  return container;
}