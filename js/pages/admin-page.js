import {
  subscribeAllUsers,
  setUserVerification,
  subscribeAllDonations,
  calculateImpactStats,
} from "../services/admin-service.js";
import { sweepExpiredDonations } from "../services/donation-service.js";
import {
  subscribeQuarantinedDonations,
  discardQuarantinedFood,
} from "../services/return-service.js";
import { renderDonationCard } from "../components/donation-card.js";
import { showToast } from "../utils/toast.js";

export function renderAdminPage() {
  const container = document.createElement("div");
  container.className = "page-container";

  container.innerHTML = `
    <div class="stats-grid" id="admin-stats"></div>

    <div class="tabs">
      <button class="tab-btn active" data-tab="quarantine">Returned / Quarantined Food</button>
      <button class="tab-btn" data-tab="users">User Verification</button>
      <button class="tab-btn" data-tab="donations">All Donations</button>
      <button class="btn btn-secondary" id="sweep-btn" style="margin-left:auto;">Sweep Expired Listings</button>
    </div>

    <div class="panel" id="tab-quarantine"><div class="cards-grid" id="quarantine-list"></div></div>
    <div class="panel" id="tab-users" style="display:none;"><div id="users-table-slot"></div></div>
    <div class="panel" id="tab-donations" style="display:none;"><div class="cards-grid" id="all-donations-list"></div></div>
  `;

  // Tab switching
  const tabBtns = container.querySelectorAll(".tab-btn");
  tabBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      tabBtns.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      ["quarantine", "users", "donations"].forEach((t) => {
        container.querySelector(`#tab-${t}`).style.display = t === btn.dataset.tab ? "block" : "none";
      });
    });
  });

  // Expiry sweep button
  container.querySelector("#sweep-btn").addEventListener("click", async () => {
    const count = await sweepExpiredDonations();
    showToast(`Marked ${count} overdue listing(s) as expired.`, "info");
  });

  // Subscriptions
  const unsubStats = subscribeAllDonations((donations) => {
    const stats = calculateImpactStats(donations);
    container.querySelector("#admin-stats").innerHTML = `
      <div class="stat-card"><div class="stat-value">${stats.totalMealsSaved}</div><div class="stat-label">Meals Saved</div></div>
      <div class="stat-card"><div class="stat-value">${stats.co2SavedKg} kg</div><div class="stat-label">Est. CO₂ Prevented</div></div>
      <div class="stat-card"><div class="stat-value">${stats.quarantinedCount}</div><div class="stat-label">Quarantined Items</div></div>
      <div class="stat-card"><div class="stat-value">${stats.expiredCount}</div><div class="stat-label">Expired Listings</div></div>
    `;

    const allList = container.querySelector("#all-donations-list");
    allList.innerHTML = "";
    donations.forEach((d) => allList.appendChild(renderDonationCard(d)));
  });

  const unsubQuarantine = subscribeQuarantinedDonations((items) => {
    const qList = container.querySelector("#quarantine-list");
    qList.innerHTML = "";
    if (!items.length) {
      qList.innerHTML = `<p style="color:#64748b;">No returned food awaiting review.</p>`;
      return;
    }
    items.forEach((item) => {
      const extra = `<div class="safety-callout" style="background:#fef2f2;border-color:#dc2626;color:#7f1d1d;">
        <strong>Returned by:</strong> ${item.returnInfo?.returnedByName || "—"}<br>
        <strong>Reason:</strong> ${item.returnInfo?.reason || "—"}
      </div>`;
      qList.appendChild(
        renderDonationCard(
          item,
          [
            {
              label: "Mark Discarded (Close)",
              className: "btn-danger",
              onClick: async () => {
                await discardQuarantinedFood(item.id);
                showToast("Item marked discarded and permanently closed.", "success");
              },
            },
          ],
          extra
        )
      );
    });
  });

  const unsubUsers = subscribeAllUsers((users) => {
    const slot = container.querySelector("#users-table-slot");
    slot.innerHTML = `
      <table class="data-table">
        <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Status</th><th>Action</th></tr></thead>
        <tbody>
          ${users
            .map(
              (u) => `
            <tr>
              <td>${u.name}</td>
              <td>${u.email}</td>
              <td>${u.role}</td>
              <td><span class="badge ${u.verified ? "badge-green" : "badge-amber"}">${u.verified ? "Verified" : "Pending"}</span></td>
              <td><button class="btn ${u.verified ? "btn-secondary" : "btn-primary"} verify-toggle" data-uid="${u.id}" data-next="${!u.verified}">${u.verified ? "Revoke" : "Verify"}</button></td>
            </tr>`
            )
            .join("")}
        </tbody>
      </table>
    `;
    slot.querySelectorAll(".verify-toggle").forEach((btn) => {
      btn.addEventListener("click", async () => {
        await setUserVerification(btn.dataset.uid, btn.dataset.next === "true");
        showToast("User verification updated.", "success");
      });
    });
  });

  container.cleanup = () => {
    unsubStats();
    unsubQuarantine();
    unsubUsers();
  };
  return container;
}