import {
  subscribeVolunteerJobs,
  acceptPickup,
  confirmPickupWithOTP,
  markDelivered,
} from "../services/donation-service.js";
import { reportReturnedFood } from "../services/return-service.js";
import { renderDonationCard } from "../components/donation-card.js";
import { showToast } from "../utils/toast.js";
import { startLiveTracking } from "../services/tracking-service.js";
import { createLiveMap } from "../components/live-map.js";

export function renderVolunteerPage(user) {
  const container = document.createElement("div");
  container.className = "page-container";
  container.innerHTML = `
    <div class="panel">
      <h3>Active Pickup & Delivery Tasks</h3>
      <div class="cards-grid" id="volunteer-list"></div>
    </div>
  `;

  const listEl = container.querySelector("#volunteer-list");

  // Keep track of active GPS watchers & maps so we can clean them up
  const activeTrackers = new Map();

  function stopAllTracking() {
    activeTrackers.forEach(({ stop, map }) => {
      stop?.();
      map?.cleanup?.();
    });
    activeTrackers.clear();
  }

  const unsubscribe = subscribeVolunteerJobs((items) => {
    stopAllTracking();
    listEl.innerHTML = "";

    if (!items.length) {
      listEl.innerHTML = `<p style="color:#64748b;">No active pickup tasks right now.</p>`;
      return;
    }

    items.forEach((item) => {
      const actions = [];

      if (item.status === "claimed" && !item.volunteerId) {
        actions.push({
          label: "Accept Pickup",
          className: "btn-primary",
          onClick: async () => {
            await acceptPickup(item.id, user);
            showToast("Pickup assigned to you!", "success");
          },
        });
      }

      if (item.status === "claimed" && item.volunteerId === user.uid) {
        actions.push({
          label: "Confirm Pickup (OTP)",
          className: "btn-primary",
          onClick: async () => {
            const entered = prompt("Enter the 4-digit pickup OTP from the donor/NGO:");
            if (!entered) return;
            try {
              await confirmPickupWithOTP(item.id, entered, item.pickupOTP);
              showToast("Pickup verified!", "success");
            } catch (err) {
              showToast(err.message, "error");
            }
          },
        });
      }

      if (item.status === "picked_up" && item.volunteerId === user.uid) {
        actions.push({
          label: "Mark Delivered",
          className: "btn-primary",
          onClick: async () => {
            await markDelivered(item.id);
            showToast("Marked as delivered — thank you!", "success");
          },
        });
      }

      if (item.volunteerId === user.uid) {
        actions.push({
          label: "Report Issue / Return",
          className: "btn-warning",
          onClick: async () => {
            const reason = prompt("Reason for returning this food:");
            if (!reason) return;
            await reportReturnedFood(item.id, user, reason);
            showToast("Food quarantined for admin review.", "info");
          },
        });
      }

      const extra = `<div class="card-meta"><strong>NGO:</strong> ${item.claimedByName || "—"} | <strong>Volunteer:</strong> ${item.volunteerName || "Unassigned"}</div>`;
      const card = renderDonationCard(item, actions, extra);
      listEl.appendChild(card);

      // Show Start/Stop Live Tracking button only for pickups assigned to this volunteer
      if (
        item.volunteerId === user.uid &&
        ["claimed", "picked_up"].includes(item.status)
      ) {
        const trackBtn = document.createElement("button");
        trackBtn.type = "button";
        trackBtn.className = "btn btn-primary";
        trackBtn.textContent = "Start Live Tracking";

        const mapSlot = document.createElement("div");

        trackBtn.addEventListener("click", () => {
          if (activeTrackers.has(item.id)) {
            const { stop, map } = activeTrackers.get(item.id);
            stop?.();
            map?.cleanup?.();
            activeTrackers.delete(item.id);
            mapSlot.innerHTML = "";
            trackBtn.textContent = "Start Live Tracking";
            trackBtn.classList.replace("btn-danger", "btn-primary");
            return;
          }

          const liveMap = createLiveMap({
            title: `Live Pickup: ${item.foodName || "Donation"}`,
          });
          mapSlot.appendChild(liveMap);

          const stop = startLiveTracking(
            item.id,
            user,
            (coords) => liveMap.updateLocation(coords),
            (errMsg) => showToast(errMsg, "error")
          );

          activeTrackers.set(item.id, { stop, map: liveMap });
          trackBtn.textContent = "Stop Tracking";
          trackBtn.classList.replace("btn-primary", "btn-danger");
        });

        // Append into existing .card-actions if present, otherwise directly on card
        const cardActions = card.querySelector(".card-actions");
        if (cardActions) {
          cardActions.appendChild(trackBtn);
        } else {
          card.appendChild(trackBtn);
        }
        card.appendChild(mapSlot);
      }
    });
  });

  container.cleanup = () => {
    stopAllTracking();
    unsubscribe();
  };

  return container;
}