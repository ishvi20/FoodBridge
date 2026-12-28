export function createLiveMap({ initialLat = 27.1767, initialLng = 78.0081, title = "Live Pickup Map" } = {}) {
  const wrapper = document.createElement("div");
  wrapper.className = "live-map-wrapper";
  wrapper.innerHTML = `
    <div class="live-map-header">
      <span class="live-dot"></span>
      <strong class="live-map-title">${title}</strong>
      <span class="live-map-status" id="live-map-status">Waiting for GPS...</span>
    </div>
    <div class="map-container live-map-canvas"></div>
  `;

  const mapEl = wrapper.querySelector(".live-map-canvas");
  const statusEl = wrapper.querySelector("#live-map-status");

  let map = null;
  let marker = null;

  // Delay slightly so container is mounted in DOM before Leaflet measures it
  requestAnimationFrame(() => {
    if (!window.L) {
      statusEl.textContent = "Map library (Leaflet) not loaded.";
      return;
    }

    map = window.L.map(mapEl).setView([initialLat, initialLng], 14);
    window.L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "&copy; OpenStreetMap contributors",
    }).addTo(map);

    marker = window.L.marker([initialLat, initialLng]).addTo(map);
  });

  wrapper.updateLocation = ({ lat, lng, status, volunteerEmail }) => {
    if (!lat || !lng) return;
    if (map && marker) {
      marker.setLatLng([lat, lng]);
      map.panTo([lat, lng], { animate: true });
    }
    statusEl.textContent =
      status === "en_route"
        ? `Live • ${volunteerEmail || "Volunteer"}`
        : "Tracking paused";
  };

  wrapper.cleanup = () => {
    if (map) {
      map.remove();
      map = null;
    }
  };

  return wrapper;
}