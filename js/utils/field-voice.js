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

function parseNumber(text) {
  const digit = text.match(/\b(\d+)\b/);
  if (digit) return digit[1];
  for (const w of text.toLowerCase().replace(/[^a-z\s]/g, " ").split(/\s+/)) {
    if (WORD_TO_NUM[w] !== undefined) return String(WORD_TO_NUM[w]);
  }
  return text.replace(/[^\d.]/g, "");
}

export function attachFieldMic(inputEl, { lang = "en-IN", isNumber = false } = {}) {
  const SpeechRecognition =
    window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRecognition || !inputEl) return;

  // Wrap the input so the mic sits cleanly beside it
  const wrapper = document.createElement("div");
  wrapper.className = "input-with-mic";
  inputEl.parentNode.insertBefore(wrapper, inputEl);
  wrapper.appendChild(inputEl);

  const micBtn = document.createElement("button");
  micBtn.type = "button";
  micBtn.className = "field-mic-btn";
  micBtn.title = "Speak to fill this field";
  micBtn.setAttribute("aria-label", "Speak to fill this field");
  micBtn.innerHTML = `
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/>
      <path d="M19 10v2a7 7 0 0 1-14 0v-2"/>
      <line x1="12" x2="12" y1="19" y2="22"/>
    </svg>
  `;
  wrapper.appendChild(micBtn);

  let recognition = null;
  let listening = false;

  micBtn.addEventListener("click", () => {
    if (listening && recognition) {
      recognition.stop();
      return;
    }

    recognition = new SpeechRecognition();
    recognition.lang = lang;
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    recognition.onstart = () => {
      listening = true;
      micBtn.classList.add("listening");
    };

    recognition.onresult = (event) => {
      const spoken = event.results[0][0].transcript.trim();
      inputEl.value = isNumber ? parseNumber(spoken) : spoken;
      inputEl.dispatchEvent(new Event("input", { bubbles: true }));
      inputEl.dispatchEvent(new Event("change", { bubbles: true }));
    };

    recognition.onend = () => {
      listening = false;
      micBtn.classList.remove("listening");
    };

    recognition.onerror = () => {
      listening = false;
      micBtn.classList.remove("listening");
    };

    recognition.start();
  });
}