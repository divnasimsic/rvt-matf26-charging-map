const API_URL = new URLSearchParams(location.search)
  .get("api")?.replace(/\/$/, "");

const SERBIA_CENTER = [44.0165, 21.0059];
const status = document.querySelector("#status");
// >>> referenca na <select> iz HTML-a i pomoćna funkcija za listu gradova.
const citySelect = document.querySelector("#citySelect");
const townInput = document.querySelector("#town");

const renderCityOptions = (cities, selectedCity = "") => {
  if (!citySelect) return;

  const selectedKey = String(selectedCity || "").trim().toLowerCase();
  citySelect.innerHTML = '<option value="">Izaberi grad...</option>';

  for (const item of cities || []) {
    const option = document.createElement("option");
    option.value = item.city;
    option.textContent = item.city;
    option.selected = String(item.city || "").toLowerCase() === selectedKey;
    citySelect.appendChild(option);
  }
};
// <<<
const map = L.map("map").setView(SERBIA_CENTER, 7);

L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
  attribution: "&copy; OpenStreetMap contributors",
}).addTo(map);

const markers = L.layerGroup().addTo(map);

const orNA = (value) => value ?? "N/A";


const popupFor = (charger) => {
  const popup = document.createElement("div");

  // >>> prikaz razrešenog grada (city_resolver)
  const rows = [
    ["Naziv", orNA(charger.title)],
    ["Adresa", orNA(charger.addressLine1)],
    ["Grad", orNA(charger.city ?? charger.town)],
    ["Izvorni grad", orNA(charger.townRaw ?? charger.town)],
    // <<< 
    ["Poštanski broj", orNA(charger.postcode)],
    ["Broj priključaka", orNA(charger.numberOfPoints)],
    [
      "Verifikovan",
      charger.isRecentlyVerified === undefined
        ? "N/A"
        : charger.isRecentlyVerified ? "Da" : "Ne"
    ],
    ["ID", orNA(charger.charger_id)],
  ];

  for (const [label, value] of rows) {
    const row = document.createElement("div");
    row.textContent = `${label}: ${value}`;
    popup.appendChild(row);
  }

  return popup;
};


const showChargers = (data) => {
  markers.clearLayers();

  const validChargers = data.chargers.filter(
    (charger) =>
      Number.isFinite(Number(charger.latitude)) &&
      Number.isFinite(Number(charger.longitude))
  );

  const coordinates = [];

  for (const charger of validChargers) {
    const point = [
      Number(charger.latitude),
      Number(charger.longitude)
    ];

    coordinates.push(point);

    L.marker(point)
      .bindPopup(popupFor(charger))
      .addTo(markers);
  }

  if (coordinates.length > 0) {
    map.fitBounds(coordinates, { padding: [40, 40] });
  }

  // >>> osvežavanje padajuće liste gradova iz data.cities (cities_summary).
  renderCityOptions(data.cities, townInput?.value || "");
  // <<<

  status.textContent = `Prikazano ${data.count} punjača`;
};


const loadChargers = async (town) => {
  if (!API_URL) {
    throw new Error(
      "Nedostaje API adresa. Dodajte ?api=<URL iz npm run url>."
    );
  }

  status.textContent = "Učitavanje punjača...";

  const response = await fetch(
    `${API_URL}/?town=${encodeURIComponent(town)}`
  );

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error ?? `HTTP greška ${response.status}`);
  }

  showChargers(data);
};


document.querySelector("#search").addEventListener("submit", (event) => {
  event.preventDefault();

  loadChargers(document.querySelector("#town").value).catch((error) => {
    status.textContent = `Greška: ${error.message}`;
    console.error(error);
  });
});

// >>> izbor grada iz <select> pokreće pretragu.
citySelect?.addEventListener("change", () => {
  if (!citySelect.value) return;
  if (townInput) {
    townInput.value = citySelect.value;
  }

  loadChargers(citySelect.value).catch((error) => {
    status.textContent = `Greška: ${error.message}`;
    console.error(error);
  });
});
// <<< 


if (!API_URL) {
  status.textContent =
    "Dodaj ?api=<URL iz npm run url> na kraj adrese stranice.";
}