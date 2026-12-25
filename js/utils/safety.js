export const STORAGE_OPTIONS = [
  { value: "ambient", label: "Ambient / Room Temp", requiresRefrig: false },
  { value: "refrigerated", label: "Refrigerated (≤ 4°C)", requiresRefrig: true },
  { value: "frozen", label: "Frozen (≤ -18°C)", requiresRefrig: true },
  { value: "hot_hold", label: "Hot-Held (≥ 60°C)", requiresRefrig: false },
];

export const ALLERGEN_OPTIONS = [
  "Dairy", "Nuts", "Gluten", "Soy", "Eggs", "Shellfish", "None"
];

export const SAFETY_CHECKLIST_ITEMS = [
  { id: "coveredAndSealed", label: "Food is covered and sealed in clean containers" },
  { id: "storedAtSafeTemp", label: "Stored at a safe temperature since preparation" },
  { id: "noCrossContamination", label: "Handled cleanly with no cross-contamination" },
  { id: "freshAppearance", label: "No signs of spoilage, odor, or damaged packaging" },
];

export function getSafetyInstructions(storageCondition, allergens = []) {
  const map = {
    ambient: "Keep sealed in a cool, dry place away from direct sunlight until serving.",
    refrigerated: "Keep refrigerated (≤ 4°C). Use insulated bags with cold packs during transport.",
    frozen: "Keep frozen (≤ -18°C). Thaw safely inside a refrigerator before reheating.",
    hot_hold: "Maintain above 60°C or refrigerate within 2 hours. Reheat thoroughly before serving.",
  };

  let text = map[storageCondition] || "Keep sealed and handle with clean utensils.";
  const activeAllergens = allergens.filter((a) => a.toLowerCase() !== "none");
  if (activeAllergens.length) {
    text += ` Contains allergens: ${activeAllergens.join(", ")}.`;
  }
  return text;
}

export function getExpiryStatus(useByTimestamp) {
  if (!useByTimestamp) {
    return { expired: false, label: "No expiry set", badgeClass: "badge-amber" };
  }
  const useBy = useByTimestamp?.toDate ? useByTimestamp.toDate() : new Date(useByTimestamp);
  const diffMs = useBy - new Date();

  if (diffMs <= 0) {
    return { expired: true, label: "Expired", badgeClass: "badge-red" };
  }
  const totalMins = Math.floor(diffMs / 60000);
  const hrs = Math.floor(totalMins / 60);
  const mins = totalMins % 60;
  const label = hrs > 0 ? `Expires in ${hrs}h ${mins}m` : `Expires in ${mins}m`;

  if (hrs < 1) return { expired: false, label, badgeClass: "badge-red" };
  if (hrs < 3) return { expired: false, label, badgeClass: "badge-amber" };
  return { expired: false, label, badgeClass: "badge-green" };
}

export function validateDonationSafety({ prepTime, useByTime, checklist }) {
  const prep = new Date(prepTime);
  const useBy = new Date(useByTime);

  if (isNaN(prep) || isNaN(useBy)) {
    return "Please enter valid preparation and use-by dates/times.";
  }
  if (useBy <= prep) {
    return "Use-by time must be after the preparation time.";
  }
  if (useBy <= new Date()) {
    return "This food is already past its use-by time and cannot be listed.";
  }
  const allChecked = SAFETY_CHECKLIST_ITEMS.every((item) => Boolean(checklist[item.id]));
  if (!allChecked) {
    return "Please confirm all items in the food safety checklist.";
  }
  return null;
}