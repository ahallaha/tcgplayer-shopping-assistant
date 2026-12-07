import { get, set } from "./storage";

const preferredInput = document.getElementById("preferred-sellers-input");
const undesiredInput = document.getElementById("undesired-sellers-input");
const saveButton = document.getElementById("save-button");
const saveError = document.getElementById("save-error");
let savedPreferred = null;
let savedUndesired = null;

saveButton.addEventListener("click", () => {
  const preferred = parseSellers(preferredInput.value);
  const undesired = parseSellers(undesiredInput.value);
  const addedPreferred = preferred
    .map((seller) => seller.toLowerCase())
    .filter((seller) => !savedPreferred.includes(seller));
  const addedUndesired = undesired
    .map((seller) => seller.toLowerCase())
    .filter((seller) => !savedUndesired.includes(seller));
  const conflict = preferred.find(
    (seller) =>
      addedPreferred.includes(seller.toLowerCase()) &&
      addedUndesired.includes(seller.toLowerCase())
  );

  saveError.textContent = "";
  if (conflict) {
    saveError.textContent = `Cannot add "${conflict}" to both lists at the same time.`;
    return;
  }

  set({
    preferred: preferred
      .filter((seller) => !addedUndesired.includes(seller.toLowerCase()))
      .join("; "),
    undesired: undesired
      .filter((seller) => !addedPreferred.includes(seller.toLowerCase()))
      .join("; "),
  });
  window.close();
});

window.onload = function () {
  get("preferred", (result) => {
    preferredInput.value = result.preferred || "";
    savedPreferred = parseSellers(preferredInput.value).map((seller) =>
      seller.toLowerCase()
    );
    saveButton.disabled = savedUndesired === null;
  });

  get("undesired", (result) => {
    undesiredInput.value = result.undesired || "";
    savedUndesired = parseSellers(undesiredInput.value).map((seller) =>
      seller.toLowerCase()
    );
    saveButton.disabled = savedPreferred === null;
  });
};

function parseSellers(value) {
  return value
    .split(/[,;\n]/)
    .map((seller) => seller.trim())
    .filter(Boolean);
}
