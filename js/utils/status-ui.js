export function renderStatusTimeline(status = "available") {
  const steps = [
    { key: "available", label: "Posted" },
    { key: "claimed", label: "Claimed" },
    { key: "picked_up", label: "Picked Up" },
    { key: "delivered", label: "Delivered" },
  ];

  const normalized = String(status).toLowerCase().replace(/\s+/g, "_");
  const activeIndex = Math.max(
    0,
    steps.findIndex((s) => s.key === normalized)
  );

  const stepsHtml = steps
    .map((step, idx) => {
      const stateClass =
        idx < activeIndex ? "done" : idx === activeIndex ? "active" : "";
      return `
        <div class="timeline-step ${stateClass}">
          <span class="timeline-dot"></span>
          <span class="timeline-label">${step.label}</span>
        </div>
      `;
    })
    .join("");

  return `<div class="status-timeline">${stepsHtml}</div>`;
}

export function getExpiryBadge(useByTime) {
  if (!useByTime) return "";
  const now = Date.now();
  const target = new Date(useByTime).getTime();
  if (Number.isNaN(target)) return "";

  const diffMs = target - now;
  if (diffMs <= 0) {
    return `<span class="expiry-badge expired">Expired</span>`;
  }

  const totalMins = Math.floor(diffMs / 60000);
  const hours = Math.floor(totalMins / 60);
  const mins = totalMins % 60;

  if (hours < 2) {
    return `<span class="expiry-badge urgent">Expires in ${hours > 0 ? `${hours}h ` : ""}${mins}m</span>`;
  }
  return `<span class="expiry-badge safe">Expires in ${hours}h ${mins}m</span>`;
}