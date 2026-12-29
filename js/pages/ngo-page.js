import {
  subscribeAvailableDonations,
  subscribeNgoClaims,
  claimDonation,
} from "../services/donation-service.js";
import { reportReturnedFood } from "../services/return-service.js";
import { renderDonationCard } from "../components/donation-card.js";
import { renderMapContainer, initOrUpdateMap } from "../components/map-view.js";
import { showToast } from "../utils/toast.js";
import { subscribeToLiveTracking } from "../services/tracking-service.js";
import { createLiveMap } from "../components/live-map.js";

export function renderNgoPage(user) {
  const container = document.createElement("div");
  container.className = "page-container";

  container.innerHTML = `
    <div class="panel">
      <h3>Available Surplus Food</h3>
      <div class="filter-bar">
        <label><input type="checkbox" id="filter-refrig"> Refrigeration required only</label>
        <select id="filter-allergen" style="padding:6px 10px;border-radius:6px;border:1px solid #cbd5e1;">
          <option value="">All listings (any allergen)</option>
          <option value="Dairy">Hide Dairy</option>
          <option value="Nuts">Hide Nuts</option>
          <option value="Gluten">Hide Gluten</option>
          <option value="Eggs">Hide Eggs</option>
        </select>
      </div>
      <div id="ngo-map-slot"></div>
      <div class="cards-grid" id="available-list"></div>
    </div>

    <div class="panel">
      <h3>Your Claimed Donations</h3>
      <div class="cards-grid" id="claimed-list"></div>
    </div>
  `;

  const mapSlot = container.querySelector("#ngo-map-slot");
  mapSlot.appendChild(renderMapContainer("ngo-map"));

  const availableList = container.querySelector("#available-list");
  const claimedList = container.querySelector("#claimed-list");
  const filterRefrig = container.querySelector("#filter-refrig");
  const filterAllergen = container.querySelector("#filter-allergen");

  let latestAvailable = [];
  let mapInstance = null;

  // Track active live map listeners so we can clean them up on re-render or tab switch
  const trackingCleanups = [];

  function clearTracking() {
    trackingCleanups.forEach((fn) => fn());
    trackingCleanups.length = 0;
  }

  function renderAvailable() {
    const onlyRefrig = filterRefrig.checked;
    const hideAllergen = filterAllergen.value;

    const filtered = latestAvailable.filter((item) => {
      if (onlyRefrig && !item.requiresRefrigeration) return false;
      if (hideAllergen && (item.allergens || []).includes(hideAllergen)) return false;
      return true;
    });

    availableList.innerHTML = "";
    if (!filtered.length) {
      availableList.innerHTML = `<p style="color:#64748b;">No matching available donations right now.</p>`;
    } else {
      filtered.forEach((item) => {
        availableList.appendChild(
          renderDonationCard(item, [
            {
              label: "Claim Donation",
              className: "btn-primary",
              onClick: async () => {
                try {
                  const otp = await claimDonation(item.id, user);
                  showToast(`Claimed! Pickup OTP: ${otp}`, "success");
                } catch (err) {
                  showToast(err.message || "Could not claim donation", "error");
                }
              },
            },
          ])
        );
      });
    }

    if (mapInstance) mapInstance.remove();
    mapInstance = initOrUpdateMap("ngo-map", filtered);
  }

  filterRefrig.addEventListener("change", renderAvailable);
  filterAllergen.addEventListener("change", renderAvailable);

  const unsubAvail = subscribeAvailableDonations((items) => {
    latestAvailable = items;
    renderAvailable();
  });

  const unsubClaims = subscribeNgoClaims(user.uid, (items) => {
    clearTracking();
    claimedList.innerHTML = "";

    if (!items.length) {
      claimedList.innerHTML = `<p style="color:#64748b;">You haven't claimed any donations yet.</p>`;
      return;
    }

    items.forEach((item) => {
      const actions = [];
      if (["claimed", "picked_up"].includes(item.status)) {
        actions.push({
          label: "Report Issue / Return",
          className: "btn-warning",
          onClick: async () => {
            const reason = prompt(
              "Reason for returning / quarantining this food (e.g. damaged packaging, temp compromised):"
            );
            if (!reason) return;
            await reportReturnedFood(item.id, user, reason);
            showToast("Food quarantined and sent to admin review.", "info");
          },
        });
      }

      const donorPhoneDigits = item.donorPhone
        ? item.donorPhone.replace(/\D/g, "")
        : "";

      const showContact = ["claimed", "picked_up"].includes(item.status) && item.donorPhone;
      const showOtp = item.pickupOTP && item.status === "claimed";

      const extra =
        showContact || showOtp
          ? `<div class="safety-callout" style="background:#f0fdf4;border-color:#16a34a;color:#14532d;">
               ${
                 showContact
                   ? `<strong>Donor Contact:</strong> <a href="tel:${item.donorPhone}">${item.donorPhone}</a>
                      · <a href="https://wa.me/${donorPhoneDigits}" target="_blank" rel="noopener">WhatsApp</a><br>`
                   : ""
               }
               ${showOtp ? `<strong>Pickup OTP:</strong> <code>${item.pickupOTP}</code>` : ""}
             </div>`
          : "";

      const card = renderDonationCard(item, actions, extra);
      claimedList.appendChild(card);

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
    unsubAvail();
    unsubClaims();
    if (mapInstance) mapInstance.remove();
  };

  return container;
}