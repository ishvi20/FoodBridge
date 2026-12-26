export function parseDonationSpeech(transcript) {
  const text = transcript.trim();
  const lower = text.toLowerCase();
  const extracted = {};

  // 1. Quantity (e.g. "30 packets", "50 servings", "20 meals", "15 kg")
  const qtyMatch = lower.match(
    /\b(\d+)\s*(packets?|servings?|meals?|plates?|boxes?|kg|kilos?|liters?|litres?|people|persons?)?\b/
  );
  if (qtyMatch) {
    extracted.quantity = qtyMatch[1];
  }

  // 2. Storage condition
  if (
    lower.includes("fridge") ||
    lower.includes("refrigerat") ||
    lower.includes("cold") ||
    lower.includes("chilled") ||
    lower.includes("freezer") ||
    lower.includes("ठंडा") ||
    lower.includes("फ्रिज")
  ) {
    extracted.storageCondition = "Refrigerated";
    extracted.requiresRefrigeration = true;
  } else if (
    lower.includes("hot") ||
    lower.includes("warm") ||
    lower.includes("गरम") ||
    lower.includes("गर्म")
  ) {
    extracted.storageCondition = "Hot / Insulated";
  } else if (
    lower.includes("room temp") ||
    lower.includes("ambient") ||
    lower.includes("normal temp")
  ) {
    extracted.storageCondition = "Ambient / Room Temp";
  }

  // 3. Allergens
  const allergenMap = {
    dairy: ["dairy", "milk", "paneer", "cheese", "butter", "ghee", "curd", "dahi"],
    nuts: ["nuts", "nut", "peanut", "almond", "cashew", "kaju", "badam"],
    gluten: ["gluten", "wheat", "roti", "naan", "bread", "flour", "maida", "atta"],
    soy: ["soy", "soya", "tofu"],
    eggs: ["egg", "eggs", "anda", "ande"],
    shellfish: ["shellfish", "shrimp", "prawn", "crab"],
  };

  if (lower.includes("no allergen") || lower.includes("allergen free") || lower.includes("none")) {
    extracted.allergens = ["None"];
  } else {
    const found = [];
    for (const [key, keywords] of Object.entries(allergenMap)) {
      if (keywords.some((kw) => lower.includes(kw))) {
        found.push(key.charAt(0).toUpperCase() + key.slice(1));
      }
    }
    if (found.length > 0) extracted.allergens = found;
  }

  // 4. Pickup address (looks after "address", "from", "at", "pickup")
  const addrMatch = text.match(
    /(?:pickup\s+address|address\s+is|pickup\s+from|pick\s+up\s+from|located\s+at|from)\s+([^,.!?]+)/i
  );
  if (addrMatch && addrMatch[1]) {
    extracted.pickupAddress = addrMatch[1].trim();
  }

  // 5. Food name (looks after "have", "donate", "donating", "got", "sharing")
  const foodMatch = text.match(
    /(?:donating|donate|have|got|sharing)\s+(?:\d+\s*(?:packets?|servings?|meals?|plates?|boxes?|kg|kilos?)?\s*(?:of\s+)?)?([a-zA-Z\s]{3,40}?)(?:\s+(?:prepared|made|cooked|from|at|address|pickup|keep|stored|store|refrigerat|room|no\s+allergen|allergen|expir|use)|[,.!?]|$)/i
  );
  if (foodMatch && foodMatch[1]) {
    const cleaned = foodMatch[1].trim();
    if (cleaned.length >= 3) {
      extracted.foodName = cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
    }
  }

  // 6. Expiry / preparation hints (relative hours -> datetime-local format)
  const now = new Date();
  const prepHoursMatch = lower.match(/(?:prepared|made|cooked)\s+(\d+)\s*hours?\s*ago/);
  if (prepHoursMatch) {
    const d = new Date(now.getTime() - Number(prepHoursMatch[1]) * 3600000);
    extracted.preparedAt = toDateTimeLocal(d);
  }

  const expiryHoursMatch = lower.match(
    /(?:expires?|use\s+within|valid\s+for|good\s+for)\s+(?:in\s+)?(\d+)\s*hours?/
  );
  if (expiryHoursMatch) {
    const d = new Date(now.getTime() + Number(expiryHoursMatch[1]) * 3600000);
    extracted.expiryAt = toDateTimeLocal(d);
  }

  return extracted;
}

function toDateTimeLocal(date) {
  const pad = (n) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours()
  )}:${pad(date.getMinutes())}`;
}