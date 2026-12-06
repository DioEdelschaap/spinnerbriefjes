"use strict";

const sheet = document.querySelector("#sheet");
const clearButton = document.querySelector("#clear");
const clearDialog = document.querySelector("#clear-dialog");
const printHelp = document.querySelector("#print-help");
let printStarted = false;
let printHelpTimer;
const storageKey = "spinnerbriefjes-invulblad-v1";
const statusOptions = { in: ["N", "H", "S"], out: ["H", "S", "X"] };

function input(name, label, options = {}) {
  const { mode, unit, multiline, placeholder } = options;
  const attributes = `name="${name}" aria-label="${label}" autocomplete="off"`;
  const control = multiline
    ? `<textarea ${attributes} rows="2"></textarea>`
    : `<input ${attributes} type="text"${mode ? ` inputmode="${mode}"` : ""}${placeholder ? ` placeholder="${placeholder}"` : ""}>`;
  return `<span class="entry">${control}<span class="print-value" aria-hidden="true"></span>${unit ? `<span class="unit">${unit}</span>` : ""}</span>`;
}

function field(name, label, options = {}) {
  return `<label class="field"><span>${options.caption || label}</span>${input(name, label, options)}</label>`;
}

function status(name, label, direction) {
  return `<span class="entry select-entry"><select name="${name}" aria-label="${label}">
    <option value="">${statusOptions[direction].join(" / ")}</option>
    ${statusOptions[direction].map(option => `<option value="${option}">${option}</option>`).join("")}
  </select><span class="print-value" aria-hidden="true"></span></span>`;
}

function lifetime(name, label) {
  return `<div class="lifetime">
    <span class="row-title">Leeftijd</span><strong>IN</strong><strong>UIT</strong>
    <span class="row-title">Uren</span>
    ${input(name + "-hours-in", label + " uren in", { mode: "decimal" })}
    ${input(name + "-hours-out", label + " uren uit", { mode: "decimal" })}
    <span class="row-title">Status</span>
    ${status(name + "-status-in", label + " status in", "in")}
    ${status(name + "-status-out", label + " status uit", "out")}
  </div>`;
}

function checkbox(name, label) {
  return `<label class="check"><span>${label}</span><input type="checkbox" name="${name}"><span class="print-check" aria-hidden="true"></span></label>`;
}

function briefje(number) {
  return `<div class="slot"><form class="card" aria-label="Briefje ${number}" autocomplete="off">
    <header class="card-heading"><h3>Spinnerbriefje</h3></header>
    <section class="block pair">
      ${field("assembly", "Assemblage")}
      ${field("assembly-date", "Datum assemblage", { caption: "Datum" })}
      ${field("inspection", "Controle")}
      ${field("inspection-date", "Datum controle", { caption: "Datum" })}
    </section>
    <section class="block">
      <div class="pair">
        ${field("spinner-number", "Spinner nr.")}
        ${field("spinner-type", "Type")}
      </div>
      ${lifetime("spinner", "Spinner")}
      <div class="alignment">
        <div class="line-heading"><strong>Afgesteld</strong><span>A–C &amp; B–D &lt; 0,2</span></div>
        <div class="alignment-details">
          <svg class="diagram" viewBox="0 0 92 77" role="img" aria-label="Meetpunten A linksboven, B rechtsboven, C rechtsonder, D linksonder">
            <circle cx="46" cy="38.5" r="29"></circle>
            <path d="m25.5 18 41 41m0-41-41 41"></path>
            <text x="12" y="16">A</text><text x="72" y="16">B</text>
            <text x="72" y="69">C</text><text x="12" y="69">D</text>
          </svg>
          <div class="point-fields">
            ${field("point-a", "Meetpunt A", { caption: "A", mode: "decimal", placeholder: "0" })}
            ${field("point-b", "B", { mode: "decimal" })}
            ${field("point-c", "C", { mode: "decimal" })}
            ${field("point-d", "D", { mode: "decimal" })}
          </div>
        </div>
      </div>
    </section>
    <section class="block">
      ${field("hub-number", "Nek/hub nr.")}
      ${lifetime("hub", "Nek/hub")}
      <div class="line-heading measurement">
        ${field("maximum", "Meting max.", { mode: "decimal", unit: "mm" })}
        <span>A-lijn 0,6 · D-lijn 0,45</span>
      </div>
    </section>
    <section class="block">
      ${field("basket-number", "Korf/basket nr.")}
      ${lifetime("basket", "Korf/basket")}
    </section>
    <section class="block">
      <div class="pair">
        ${field("installed", "Geplaatst op")}
        ${field("head", "Kop")}
        ${field("install-crew", "Ploeg plaatsing", { caption: "Ploeg" })}
        <span aria-hidden="true"></span>
        ${checkbox("clean", "As/binnenbrander schoon")}
        ${field("vulring-mm", "Vulring", { mode: "decimal", unit: "mm" })}
        ${checkbox("height-ok", "Afstelhoogte goed")}
        <hr class="pair-divider">
        ${field("removed", "Uit op")}
        ${field("remove-crew", "Ploeg uitname", { caption: "Ploeg" })}
      </div>
      <div class="full-fields">
        ${field("reason", "Reden")}
        ${field("notes", "Bijzonderheden", { multiline: true })}
      </div>
    </section>
  </form></div>`;
}

sheet.innerHTML = Array.from({ length: 4 }, (_, index) => briefje(index + 1)).join("");
const forms = [...sheet.querySelectorAll("form")];

function controls(form) {
  return [...form.elements];
}

function updatePrintValues() {
  for (const form of forms) {
    for (const control of controls(form)) {
      if (control.type === "checkbox") continue;
      const printValue = control.nextElementSibling;
      const fallback = control.tagName === "SELECT" ? control.options[0].text : control.placeholder;
      printValue.textContent = control.value || fallback || "";
      const hasValue = control.value !== "";
      control.classList.toggle("filled", hasValue);
      printValue.classList.toggle("filled", hasValue);
    }
  }
}

function save() {
  const drafts = forms.map(form => Object.fromEntries(controls(form).map(control => [
    control.name, control.type === "checkbox" ? control.checked : control.value
  ])));
  try {
    localStorage.setItem(storageKey, JSON.stringify(drafts));
  } catch {
    // De briefjes blijven invulbaar wanneer browseropslag niet beschikbaar is.
  }
}

try {
  const drafts = JSON.parse(localStorage.getItem(storageKey) || "[]");
  forms.forEach((form, index) => {
    for (const control of controls(form)) {
      const value = drafts[index]?.[control.name];
      if (control.type === "checkbox") control.checked = value === true;
      else if (typeof value === "string") control.value = value;
    }
  });
} catch {
  // Bij onleesbare browseropslag begint het invulblad leeg.
}

updatePrintValues();
sheet.addEventListener("submit", event => event.preventDefault());
sheet.addEventListener("input", () => {
  save();
  updatePrintValues();
});
document.querySelector("#print").addEventListener("click", () => {
  clearTimeout(printHelpTimer);
  printStarted = false;
  printHelp.hidden = true;
  updatePrintValues();
  window.print();
  printHelpTimer = setTimeout(() => {
    document.querySelector("#print-new-tab").hidden = window.self === window.top;
    printHelp.hidden = printStarted;
  }, 1000);
});
window.addEventListener("beforeprint", () => {
  printStarted = true;
  printHelp.hidden = true;
  updatePrintValues();
});
clearButton.addEventListener("click", () => {
  clearDialog.returnValue = "";
  clearDialog.showModal();
});
clearDialog.addEventListener("close", () => {
  if (clearDialog.returnValue !== "clear") return;
  for (const form of forms) form.reset();
  save();
  updatePrintValues();
});
