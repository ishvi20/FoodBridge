import { createDonation, subscribeDonorDonations } from "../services/donation-service.js";
import { renderDonationForm } from "../components/donation-form.js";
import { renderDonationCard } from "../components/donation-card.js";
import { showToast } from "../utils/toast.js";
import { subscribeToLiveTracking } from "../services/tracking-service.js";
import { createLiveMap } from "../components/live-map.js";

export function renderImpactStats(donations = []) {
  const totalMeals = donations.reduce(
    (sum, d) => sum + (parseInt(d.quantity, 10) || 0),
    0
  );
  const activeCount = donations.filter(
    (d) => d.status && d.status !== "delivered"
  ).length;
  const deliveredCount = donations.filter(
    (d) => d.status === "delivered"
  ).length;

  const strip = document.createElement("div");
  strip.className = "impact-stats-strip";
  strip.innerHTML = `
    <div class="impact-stat-card">
      <span class="impact-stat-value">${totalMeals}</span>
      <span class="impact-stat-label">Meals Shared</span>
    </div>
    <div class="impact-stat-card">
      <span class="impact-stat-value">${activeCount}</span>
      <span class="impact-stat-label">Active Listings</span>
    </div>
    <div class="impact-stat-card">
      <span class="impact-stat-value">${deliveredCount}</span>
      <span class="impact-stat-label">Delivered</span>
    </div>
  `;
  return strip;
}

export function renderDonorPage(user) {
  const container = document.createElement("div");
  container.className = "page-container";

  // Initial empty stats strip at the top
  container.appendChild(renderImpactStats([]));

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
    // Update the Impact Stats Strip live
    const existingStrip = container.querySelector(".impact-stats-strip");
    const newStrip = renderImpactStats(items);
    if (existingStrip) {
      existingStrip.replaceWith(newStrip);
    } else {
      container.prepend(newStrip);
    }

    clearTracking();
    listEl.innerHTML = "";

    if (!items.length) {
      listEl.innerHTML = `<p style="color:#64748b;">No donations posted yet.</p>`;
      return;
    }

    items.forEach((item) => {
      const phoneDigits = item.claimedByPhone
        ? item.claimedByPhone.replace(/\D/g, "")
        : "";

      const extraHtml =
        ["claimed", "picked_up"].includes(item.status) && item.pickupOTP
          ? `<div class="safety-callout" style="background:#fefce8;border-color:#ca8a04;color:#713f12;">
               <strong>Claimed by:</strong> ${item.claimedByName || "NGO"}<br>
               ${
                 item.claimedByPhone
                   ? `<strong>NGO Contact:</strong> <a href="tel:${item.claimedByPhone}">${item.claimedByPhone}</a>
                      · <a href="https://wa.me/${phoneDigits}" target="_blank" rel="noopener">WhatsApp</a><br>`
                   : ""
               }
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