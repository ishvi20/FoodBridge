import {
  STORAGE_OPTIONS,
  ALLERGEN_OPTIONS,
  SAFETY_CHECKLIST_ITEMS,
  validateDonationSafety,
} from "../utils/safety.js";
import { showToast } from "../utils/toast.js";
import { attachFieldMic } from "../utils/field-voice.js";

export function renderDonationForm(onSubmit) {
  const wrapper = document.createElement("div");
  wrapper.className = "panel";

  const storageHtml = STORAGE_OPTIONS.map(
    (opt) => `<option value="${opt.value}">${opt.label}</option>`
  ).join("");

  const allergensHtml = ALLERGEN_OPTIONS.map(
    (a) => `<label><input type="checkbox" name="allergen" value="${a}"> ${a}</label>`
  ).join("");

  const checklistHtml = SAFETY_CHECKLIST_ITEMS.map(
    (item) =>
      `<label><input type="checkbox" class="safety-check" data-id="${item.id}" required> ${item.label}</label>`
  ).join("");

  wrapper.innerHTML = `
    <h3>Post Surplus Food Donation</h3>
    <form id="donation-form">
      <div class="form-grid">
        <div class="form-group">
          <label>Food Name *</label>
          <input type="text" id="foodName" placeholder="e.g., Veg Biryani Meal Packets" required>
        </div>
        <div class="form-group">
          <label>Quantity (servings / packets) *</label>
          <input type="number" id="quantity" min="1" placeholder="e.g., 30" required>
        </div>
        <div class="form-group">
          <label>Preparation Date & Time *</label>
          <input type="datetime-local" id="prepTime" required>
        </div>
        <div class="form-group">
          <label>Use-By / Expiry Date & Time *</label>
          <input type="datetime-local" id="useByTime" required>
        </div>
        <div class="form-group">
          <label>Storage Condition *</label>
          <select id="storageCondition">${storageHtml}</select>
        </div>
        <div class="form-group">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
            <label style="margin-bottom:0;">Pickup Address *</label>
            <button type="button" id="use-location-btn" class="locate-btn">
              Use My Location
            </button>
          </div>
          <input type="text" id="pickupAddress" placeholder="Street, area, city" required style="margin-top:6px;">
          <small id="location-coords-status" class="coords-status"></small>
        </div>
      </div>

      <div class="form-group" style="margin-top: 14px;">
        <label style="font-weight: 600;">Food Photo (optional — helps NGOs verify quality)</label>
        <div class="photo-upload-box">
          <input
            type="file"
            id="foodPhotoInput"
            accept="image/*"
            capture="environment"
            style="display: none;"
          >
          <button type="button" id="foodPhotoBtn" class="locate-btn" style="padding: 6px 14px; font-size: 0.85rem;">
            Take / Upload Photo
          </button>
          <button type="button" id="foodPhotoRemoveBtn" class="btn btn-secondary" style="display: none; padding: 5px 10px; font-size: 0.8rem;">
            Remove
          </button>
        </div>
        <img id="foodPhotoPreview" class="food-photo-preview" alt="Food preview" style="display: none;">
      </div>

      <div style="margin-top: 12px;">
        <label style="display:flex;align-items:center;gap:8px;font-weight:600;font-size:0.9rem;">
          <input type="checkbox" id="requiresRefrigeration"> Requires refrigeration during transport/storage
        </label>
      </div>

      <div style="margin-top: 14px;">
        <strong style="font-size:0.88rem;">Allergens present:</strong>
        <div class="checkbox-grid">${allergensHtml}</div>
      </div>

      <div style="margin-top: 14px;">
        <strong style="font-size:0.88rem;">Food Safety Checklist (all required):</strong>
        <div class="checklist-group">${checklistHtml}</div>
      </div>

      <button type="submit" class="btn btn-primary" style="margin-top: 14px;">
        Post Donation
      </button>
    </form>
  `;

  const form = wrapper.querySelector("#donation-form");
  const storageSelect = wrapper.querySelector("#storageCondition");
  const refrigCheck = wrapper.querySelector("#requiresRefrigeration");
  const addressInput = wrapper.querySelector("#pickupAddress");
  const locateBtn = wrapper.querySelector("#use-location-btn");
  const coordsStatus = wrapper.querySelector("#location-coords-status");

  const photoInput = wrapper.querySelector("#foodPhotoInput");
  const photoBtn = wrapper.querySelector("#foodPhotoBtn");
  const photoRemoveBtn = wrapper.querySelector("#foodPhotoRemoveBtn");
  const photoPreview = wrapper.querySelector("#foodPhotoPreview");

  let selectedLat = null;
  let selectedLng = null;
  let selectedPhotoDataUrl = null;

  // Attach per-field mic buttons
  attachFieldMic(wrapper.querySelector("#foodName"));
  attachFieldMic(wrapper.querySelector("#quantity"), { isNumber: true });
  attachFieldMic(addressInput);

  // Compress photo to keep Firestore doc small and fast
  function compressImage(file, maxWidth = 800, quality = 0.65) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
          const scale = Math.min(1, maxWidth / img.width);
          const canvas = document.createElement("canvas");
          canvas.width = img.width * scale;
          canvas.height = img.height * scale;
          const ctx = canvas.getContext("2d");
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          resolve(canvas.toDataURL("image/jpeg", quality));
        };
        img.onerror = reject;
        img.src = e.target.result;
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }

  function resetPhoto() {
    selectedPhotoDataUrl = null;
    photoInput.value = "";
    photoPreview.src = "";
    photoPreview.style.display = "none";
    photoRemoveBtn.style.display = "none";
    photoBtn.textContent = "Take / Upload Photo";
  }

  photoBtn.addEventListener("click", () => photoInput.click());

  photoInput.addEventListener("change", async () => {
    const file = photoInput.files?.[0];
    if (!file) return;
    try {
      selectedPhotoDataUrl = await compressImage(file);
      photoPreview.src = selectedPhotoDataUrl;
      photoPreview.style.display = "block";
      photoRemoveBtn.style.display = "inline-block";
      photoBtn.textContent = "Change Photo";
    } catch {
      showToast("Could not process that image.", "error");
    }
  });

  photoRemoveBtn.addEventListener("click", resetPhoto);

  // "Use My Location" GPS handler
  locateBtn.addEventListener("click", () => {
    if (!navigator.geolocation) {
      showToast("Geolocation is not supported in this browser.", "error");
      return;
    }

    locateBtn.disabled = true;
    locateBtn.textContent = "Locating...";
    coordsStatus.textContent = "";

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        selectedLat = Number(pos.coords.latitude.toFixed(6));
        selectedLng = Number(pos.coords.longitude.toFixed(6));
        coordsStatus.textContent = `GPS pinned: ${selectedLat}, ${selectedLng}`;

        // Reverse-geocode into a readable street address
        try {
          const res = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${selectedLat}&lon=${selectedLng}`
          );
          if (res.ok) {
            const data = await res.json();
            if (data.display_name) {
              addressInput.value = data.display_name;
            }
          }
        } catch {
          // Keep manual address if reverse lookup fails
        }

        locateBtn.disabled = false;
        locateBtn.textContent = "Location Pinned";
        showToast("Current location added!", "success");
      },
      (err) => {
        locateBtn.disabled = false;
        locateBtn.textContent = "Use My Location";
        showToast(err.message || "Could not get location", "error");
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  });

  // Auto-toggle refrigeration checkbox based on storage selection
  storageSelect.addEventListener("change", () => {
    const selected = STORAGE_OPTIONS.find((o) => o.value === storageSelect.value);
    refrigCheck.checked = Boolean(selected?.requiresRefrig);
  });

  form.addEventListener("submit", async (e) => {
    e.preventDefault();

    const prepTime = wrapper.querySelector("#prepTime").value;
    const useByTime = wrapper.querySelector("#useByTime").value;
    const allergens = Array.from(
      wrapper.querySelectorAll('input[name="allergen"]:checked')
    ).map((el) => el.value);

    const safetyChecklist = {};
    wrapper.querySelectorAll(".safety-check").forEach((el) => {
      safetyChecklist[el.dataset.id] = el.checked;
    });

    const error = validateDonationSafety({ prepTime, useByTime, checklist: safetyChecklist });
    if (error) {
      showToast(error, "error");
      return;
    }

    const payload = {
      foodName: wrapper.querySelector("#foodName").value,
      quantity: wrapper.querySelector("#quantity").value,
      prepTime,
      useByTime,
      storageCondition: storageSelect.value,
      requiresRefrigeration: refrigCheck.checked,
      allergens: allergens.length ? allergens : ["None"],
      safetyChecklist,
      location: {
        address: addressInput.value.trim(),
        lat: selectedLat,
        lng: selectedLng,
      },
      photoUrl: selectedPhotoDataUrl,
    };

    await onSubmit(payload);
    form.reset();
    resetPhoto();
    selectedLat = null;
    selectedLng = null;
    coordsStatus.textContent = "";
    locateBtn.textContent = "Use My Location";
  });

  return wrapper;
}