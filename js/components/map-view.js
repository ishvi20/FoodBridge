import { getExpiryStatus } from "../utils/safety.js";

export function renderMapContainer(id = "foodbridge-map") {
  const div = document.createElement("div");
  div.id = id;
  div.className = "map-container";
  return div;
}

export function initOrUpdateMap(containerId, donations = [], center = [28.6139, 77.209]) {
  if (typeof L === "undefined") return null;

  const container = document.getElementById(containerId);
  if (!container) return null;

  const map = L.map(containerId).setView(center, 12);
  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    attribution: "&copy; OpenStreetMap contributors",
  }).addTo(map);

  const colorMap = {
    "badge-green": "#16a34a",
    "badge-amber": "#d97706",
    "badge-red": "#dc2626",
  };

  donations.forEach((d) => {
    const lat = d.location?.lat;
    const lng = d.location?.lng;
    if (lat == null || lng == null) return;

    const expiry = getExpiryStatus(d.useByTime);
    const color = colorMap[expiry.badgeClass] || "#0f766e";

    L.circleMarker([lat, lng], {
      radius: 9,
      fillColor: color,
      color: "#ffffff",
      weight: 2,
      fillOpacity: 0.9,
    })
      .addTo(map)
      .bindPopup(
        `<strong>${d.foodName}</strong> (${d.quantity})<br>${expiry.label}<br>${d.location?.address || ""}`
      );
  });

  return map;
}