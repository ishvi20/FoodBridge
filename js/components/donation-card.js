import { getExpiryStatus } from "../utils/safety.js";

function formatDateTime(ts) {
  if (!ts) return "—";
  const d = ts.toDate ? ts.toDate() : new Date(ts);
  return d.toLocaleString();
}

export function renderDonationCard(item, actions = [], extraHtml = "") {
  const card = document.createElement("div");
  card.className = "donation-card";

  const expiry = getExpiryStatus(item.useByTime);
  const statusBadge = `<span class="badge badge-gray">${item.status.replace(/_/g, " ")}</span>`;
  const allergens = (item.allergens || ["None"])
    .map((a) => `<span class="allergen-chip">${a}</span>`)
    .join("");

  card.innerHTML = `
    <div class="card-header">
      <h4 class="card-title">${item.foodName} (${item.quantity})</h4>
      <span class="badge ${expiry.badgeClass}">${expiry.label}</span>
    </div>
    <div class="card-meta">
      <div><strong>Donor:</strong> ${item.donorName || "—"}</div>
      <div><strong>Address:</strong> ${item.location?.address || "—"}</div>
      <div><strong>Prepared:</strong> ${formatDateTime(item.preparationTime)}</div>
      <div><strong>Use-by:</strong> ${formatDateTime(item.useByTime)}</div>
      <div><strong>Storage:</strong> ${item.storageCondition || "—"} ${
        item.requiresRefrigeration ? "· Refrigeration required" : ""
      }</div>
      <div><strong>Status:</strong> ${statusBadge}</div>
    </div>
    <div>${allergens}</div>
    <div class="safety-callout">${item.safetyInstructions || "Handle safely."}</div>
    ${extraHtml}
    <div class="card-actions"></div>
  `;

  const actionsContainer = card.querySelector(".card-actions");
  actions.forEach(({ label, className = "btn-primary", onClick }) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `btn ${className}`;
    btn.textContent = label;
    btn.addEventListener("click", onClick);
    actionsContainer.appendChild(btn);
  });

  return card;
}