const WORD_TO_NUM = {
  zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5,
  six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
  eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15,
  sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19,
  twenty: 20, thirty: 30, forty: 40, fifty: 50,
  sixty: 60, seventy: 70, eighty: 80, ninety: 90, hundred: 100,
  ek: 1, do: 2, teen: 3, char: 4, paanch: 5, panch: 5,
  das: 10, bees: 20, tees: 30, chaalis: 40, pachaas: 50, sau: 100,
};

function extractQuantity(lower) {
  // 1. Direct digits (e.g. "30 packets", "50 servings", "20")
  const qtyMatch = lower.match(
    /\b(\d+)\s*(packets?|servings?|meals?|plates?|boxes?|kg|kilos?|liters?|litres?|people|persons?)?\b/
  );
  if (qtyMatch) return qtyMatch[1];

  // 2. Spoken number words (e.g. "twenty packets", "five", "thirty")
  const words = lower.replace(/[^a-z\s]/g, " ").split(/\s+/);
  for (const w of words) {
    if (WORD_TO_NUM[w] !== undefined) {
      return String(WORD_TO_NUM[w]);
    }
  }

  return null;
}

export function parseDonationSpeech(transcript) {
  const text = transcript.trim();
  const lower = text.toLowerCase();
  const extracted = {};

  // 1. Quantity (digits or spoken words)
  const quantity = extractQuantity(lower);
  if (quantity !== null) {
    extracted.quantity = quantity;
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