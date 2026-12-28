import { parseDonationSpeech } from "../utils/voice-form-parser.js";

export function createVoiceAssistant({ onNavigate, onLogout }) {
  const container = document.createElement("div");
  container.className = "voice-assistant-wrapper";

  const SpeechRecognition =
    window.SpeechRecognition || window.webkitSpeechRecognition;

  container.innerHTML = `
    <div class="voice-assistant-toast" id="voice-toast" aria-live="polite" hidden>
      <span class="voice-status-dot"></span>
      <span id="voice-status-text">Listening...</span>
    </div>

    <div class="voice-controls">
      <select id="voice-lang-select" class="voice-lang-select" title="Speech Language" aria-label="Speech Language">
        <option value="en-IN">EN</option>
        <option value="hi-IN">हिं</option>
      </select>

      <button
        type="button"
        class="voice-fab"
        id="voice-fab-btn"
        title="Speak to autofill donation form"
        aria-label="Activate voice assistant"
      >
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/>
          <path d="M19 10v2a7 7 0 0 1-14 0v-2"/>
          <line x1="12" x2="12" y1="19" y2="22"/>
        </svg>
      </button>
    </div>
  `;

  const fabBtn = container.querySelector("#voice-fab-btn");
  const langSelect = container.querySelector("#voice-lang-select");
  const toast = container.querySelector("#voice-toast");
  const statusText = container.querySelector("#voice-status-text");

  let isListening = false;
  let isStopped = false;
  let retryCount = 0;
  let lastMissingKey = "";
  const MAX_RETRIES = 2;
  let hideTimer = null;
  let reListenTimer = null;
  let recognition = null;

  function showStatus(message, autoHideMs = 0) {
    clearTimeout(hideTimer);
    statusText.textContent = message;
    toast.hidden = false;
    if (autoHideMs > 0) {
      hideTimer = setTimeout(() => {
        toast.hidden = true;
      }, autoHideMs);
    }
  }

  function stopAllVoice() {
    isStopped = true;
    clearTimeout(reListenTimer);
    window.speechSynthesis?.cancel();
    if (recognition) {
      try {
        recognition.abort();
      } catch {
        // Ignore if not running
      }
    }
    isListening = false;
    fabBtn.classList.remove("listening");
  }

  function speakAndThenListen(text, shouldReListen = false) {
    if (!("speechSynthesis" in window)) {
      if (shouldReListen && !isStopped && recognition && !isListening) {
        try {
          recognition.start();
        } catch {}
      }
      return;
    }

    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = langSelect.value;
    utterance.rate = 0.96;

    utterance.onend = () => {
      if (shouldReListen && !isStopped && recognition && !isListening) {
        // Short buffer so the mic doesn't hear speaker echo
        reListenTimer = setTimeout(() => {
          if (!isStopped && !isListening) {
            try {
              recognition.start();
            } catch {
              // Ignore if already started
            }
          }
        }, 300);
      }
    };

    window.speechSynthesis.speak(utterance);
  }

  // Finds a form input by matching its label text, placeholder, name, or id
  function findInput(keywords) {
    const inputs = Array.from(
      document.querySelectorAll("input, select, textarea")
    );
    for (const el of inputs) {
      const label = el.id
        ? document.querySelector(`label[for="${el.id}"]`)?.textContent || ""
        : el.closest(".form-group")?.querySelector("label")?.textContent || "";
      const haystack = `${label} ${el.placeholder || ""} ${el.name || ""} ${el.id || ""}`.toLowerCase();
      if (keywords.some((kw) => haystack.includes(kw))) {
        return el;
      }
    }
    return null;
  }

  function setInputValue(el, value) {
    if (!el || value == null || value === "") return false;
    el.value = value;
    el.dispatchEvent(new Event("input", { bubbles: true }));
    el.dispatchEvent(new Event("change", { bubbles: true }));
    return true;
  }

  function autofillDonationForm(extracted) {
    const fieldMap = [
      { key: "foodName", keywords: ["food name", "biryani", "food"] },
      { key: "quantity", keywords: ["quantity", "servings", "packets"] },
      { key: "preparedAt", keywords: ["preparation", "prepared"] },
      { key: "expiryAt", keywords: ["expiry", "use-by", "expires"] },
      { key: "pickupAddress", keywords: ["pickup address", "address", "street"] },
    ];

    const filledLabels = [];

    for (const item of fieldMap) {
      if (extracted[item.key]) {
        const el = findInput(item.keywords);
        if (setInputValue(el, extracted[item.key])) {
          filledLabels.push(item.key);
        }
      }
    }

    // Storage condition dropdown
    if (extracted.storageCondition) {
      const storageEl = findInput(["storage condition", "storage"]);
      if (storageEl && storageEl.tagName === "SELECT") {
        const matchOpt = Array.from(storageEl.options).find((opt) =>
          opt.text
            .toLowerCase()
            .includes(extracted.storageCondition.toLowerCase().split(" ")[0])
        );
        if (matchOpt) {
          setInputValue(storageEl, matchOpt.value);
          filledLabels.push("storageCondition");
        }
      }
    }

    // Refrigeration checkbox
    if (extracted.requiresRefrigeration) {
      const refEl = findInput(["requires refrigeration", "refrigeration"]);
      if (refEl && refEl.type === "checkbox") {
        refEl.checked = true;
        refEl.dispatchEvent(new Event("change", { bubbles: true }));
      }
    }

    // Checkboxes for allergens
    if (Array.isArray(extracted.allergens)) {
      const checkboxes = Array.from(
        document.querySelectorAll('input[type="checkbox"]')
      );
      extracted.allergens.forEach((allergen) => {
        const target = allergen.toLowerCase();
        const match = checkboxes.find((cb) => {
          const text = `${cb.value} ${cb.parentElement?.textContent || ""}`.toLowerCase();
          return text.includes(target);
        });
        if (match) {
          match.checked = true;
          match.dispatchEvent(new Event("change", { bubbles: true }));
        }
      });
    }

    return filledLabels;
  }

  function getMissingFields() {
    const checks = [
      { label: "food name", keywords: ["food name", "biryani"] },
      { label: "quantity", keywords: ["quantity", "servings"] },
      { label: "pickup address", keywords: ["pickup address", "street"] },
      { label: "preparation time", keywords: ["preparation", "prepared"] },
      { label: "expiry time", keywords: ["expiry", "use-by"] },
    ];

    const missing = [];
    for (const check of checks) {
      const el = findInput(check.keywords);
      if (el && !String(el.value || "").trim()) {
        missing.push(check.label);
      }
    }
    return missing;
  }

  function handleCommand(rawTranscript) {
    if (isStopped) return;

    const cmd = rawTranscript.toLowerCase().trim();

    // Quick navigation / logout commands
    if (cmd.includes("go to volunteer") || cmd.includes("open volunteer")) {
      onNavigate("volunteer");
      showStatus("Opening Volunteer dashboard.", 3000);
      speakAndThenListen("Opening Volunteer dashboard.", false);
      return;
    }
    if (cmd.includes("show ngo") || cmd.includes("open ngo")) {
      onNavigate("ngo");
      showStatus("Opening NGO view.", 3000);
      speakAndThenListen("Opening NGO view.", false);
      return;
    }
    if (
      cmd.includes("log out") ||
      cmd.includes("logout") ||
      cmd.includes("sign out")
    ) {
      showStatus("Logging you out...", 2000);
      speakAndThenListen("Logging you out now.", false);
      setTimeout(() => onLogout?.(), 700);
      return;
    }

    // Allow saying "stop" or "cancel" to exit immediately
    if (cmd === "stop" || cmd === "cancel" || cmd === "never mind") {
      stopAllVoice();
      showStatus("Voice assistant stopped.", 2500);
      return;
    }

    // Ensure Donate form is open before autofilling
    const isDonateFormVisible = Boolean(findInput(["food name", "biryani"]));
    if (!isDonateFormVisible) {
      onNavigate("donor");
    }

    // Parse & autofill
    const extracted = parseDonationSpeech(rawTranscript);
    const filled = autofillDonationForm(extracted);
    const missing = getMissingFields();

    if (missing.length === 0 && filled.length > 0) {
      retryCount = 0;
      lastMissingKey = "";
      const msg =
        "All main details are filled! Please check the safety checklist and tap submit.";
      showStatus(msg, 6000);
      speakAndThenListen(msg, false);
      return;
    }

    // Track retries so it never loops endlessly on the same missing field
    const currentMissingKey = missing.slice(0, 2).join(",");
    if (currentMissingKey === lastMissingKey) {
      retryCount++;
    } else {
      lastMissingKey = currentMissingKey;
      retryCount = 0;
    }

    if (retryCount >= MAX_RETRIES) {
      stopAllVoice();
      const pauseMsg = `Paused. Please type the ${missing
        .slice(0, 2)
        .join(" and ")} or tap the mic again.`;
      showStatus(pauseMsg, 5000);
      return;
    }

    if (missing.length > 0) {
      const filledNote =
        filled.length > 0
          ? `Got it! I filled ${filled.length} detail${
              filled.length > 1 ? "s" : ""
            }. `
          : "";
      const prompt = `${filledNote}Please tell me the ${missing
        .slice(0, 2)
        .join(" and ")}.`;
      showStatus(prompt);
      speakAndThenListen(prompt, true);
    } else {
      const retry =
        "I didn't catch the food details. Please say the food name, quantity, and pickup address.";
      showStatus(retry);
      speakAndThenListen(retry, true);
    }
  }

  if (!SpeechRecognition) {
    fabBtn.addEventListener("click", () => {
      showStatus("Voice input needs Chrome, Edge, or Safari.", 4000);
    });
    return container;
  }

  recognition = new SpeechRecognition();
  recognition.interimResults = false;
  recognition.maxAlternatives = 1;

  recognition.onstart = () => {
    isListening = true;
    fabBtn.classList.add("listening");
    showStatus("Listening... tell me about the food");
  };

  recognition.onresult = (event) => {
    const transcript = event.results[0][0].transcript;
    handleCommand(transcript);
  };

  recognition.onerror = (event) => {
    if (event.error !== "no-speech") {
      showStatus(`Mic error: ${event.error}`, 3500);
    }
  };

  recognition.onend = () => {
    isListening = false;
    fabBtn.classList.remove("listening");
  };

  fabBtn.addEventListener("click", () => {
    recognition.lang = langSelect.value;
    if (isListening || window.speechSynthesis?.speaking) {
      stopAllVoice();
      showStatus("Voice assistant stopped.", 2000);
    } else {
      isStopped = false;
      retryCount = 0;
      lastMissingKey = "";
      try {
        recognition.start();
      } catch {
        // Ignore duplicate start calls
      }
    }
  });

  container.cleanup = () => {
    clearTimeout(hideTimer);
    stopAllVoice();
  };

  return container;
}