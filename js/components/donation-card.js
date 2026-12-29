import { renderStatusTimeline, getExpiryBadge } from "../utils/status-ui.js";

function formatDateTime(ts) {
  if (!ts) return "—";
  const d = ts.toDate ? ts.toDate() : new Date(ts);
  return d.toLocaleString();
}

export function renderDonationCard(item, actions = [], extraHtml = "") {
  const card = document.createElement("div");
  card.className = "donation-card";

  const allergens = (item.allergens || ["None"])
    .map((a) => `<span class="allergen-chip">${a}</span>`)
    .join("");

  const photoHtml = item.photoUrl
    ? `<img src="${item.photoUrl}" alt="${item.foodName}" class="donation-card-photo">`
    : "";

  card.innerHTML = `
    <div class="card-header">
      <h4 class="card-title">${item.foodName} (${item.quantity})</h4>
      ${getExpiryBadge(item.useByTime)}
    </div>
    ${photoHtml}
    <div class="card-meta">
      <div><strong>Donor:</strong> ${item.donorName || "—"}</div>
      <div><strong>Address:</strong> ${item.location?.address || "—"}</div>
      <div><strong>Prepared:</strong> ${formatDateTime(item.preparationTime)}</div>
      <div><strong>Use-by:</strong> ${formatDateTime(item.useByTime)}</div>
      <div><strong>Storage:</strong> ${item.storageCondition || "—"} ${
        item.requiresRefrigeration ? "· Refrigeration required" : ""
      }</div>
    </div>
    <div>${allergens}</div>
    <div class="safety-callout">${item.safetyInstructions || "Handle safely."}</div>
    ${renderStatusTimeline(item.status)}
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