const STORAGE_KEY = "gis-point-saver.points";

const map = L.map("map").setView([20, 0], 2);
const mapErrorElement = document.querySelector("#map-error");

L.tileLayer("https://maps.wikimedia.org/osm-intl/{z}/{x}/{y}.png", {
  maxZoom: 19,
  attribution:
    '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors | <a href="https://wikimediafoundation.org/">Wikimedia</a>',
})
  .on("tileerror", () => {
    mapErrorElement.hidden = false;
  })
  .addTo(map);

const coordinatesElement = document.querySelector("#coordinates");
const pointNameInput = document.querySelector("#point-name");
const saveButton = document.querySelector("#save-button");
const pointForm = document.querySelector("#point-form");
const pointList = document.querySelector("#point-list");
const pointCount = document.querySelector("#point-count");
const emptyMessage = document.querySelector("#empty-message");
const statusMessage = document.querySelector("#status-message");

let points = loadPoints();
let selectedLocation = null;
let selectionMarker = null;
const pointMarkers = new Map();

function loadPoints() {
  try {
    const storedPoints = localStorage.getItem(STORAGE_KEY);
    if (!storedPoints) return [];

    const parsedPoints = JSON.parse(storedPoints);
    if (
      !Array.isArray(parsedPoints) ||
      parsedPoints.some(
        (point) =>
          typeof point.id !== "string" ||
          typeof point.name !== "string" ||
          typeof point.lat !== "number" ||
          typeof point.lng !== "number",
      )
    ) {
      throw new Error("Saved places have an unexpected format.");
    }

    return parsedPoints;
  } catch (error) {
    console.error("Saved places could not be loaded.", error);
    showMessage("Saved places could not be loaded from this browser.");
    return [];
  }
}

function showMessage(message) {
  statusMessage.textContent = message;
}

function formatCoordinates(lat, lng) {
  return `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
}

function savePoints(nextPoints) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(nextPoints));
    return true;
  } catch (error) {
    console.error("Saved places could not be written to local storage.", error);
    showMessage("Could not save your place. Check your browser storage settings.");
    return false;
  }
}

function renderPoints() {
  pointList.replaceChildren();
  pointMarkers.forEach((marker) => marker.remove());
  pointMarkers.clear();

  points.forEach((point) => {
    const marker = L.marker([point.lat, point.lng])
      .addTo(map)
      .bindPopup(`<strong>${escapeHtml(point.name)}</strong>`);
    pointMarkers.set(point.id, marker);

    const item = document.createElement("li");
    item.className = "point-item";

    const details = document.createElement("div");
    details.className = "point-details";

    const name = document.createElement("span");
    name.className = "point-name";
    name.textContent = point.name;

    const coordinates = document.createElement("span");
    coordinates.className = "point-coordinates";
    coordinates.textContent = formatCoordinates(point.lat, point.lng);

    const actions = document.createElement("div");
    actions.className = "point-actions";

    const showButton = document.createElement("button");
    showButton.type = "button";
    showButton.textContent = "Show";
    showButton.setAttribute("aria-label", `Show ${point.name} on map`);
    showButton.addEventListener("click", () => {
      map.flyTo([point.lat, point.lng], Math.max(map.getZoom(), 12));
      marker.openPopup();
    });

    const deleteButton = document.createElement("button");
    deleteButton.type = "button";
    deleteButton.className = "delete-button";
    deleteButton.textContent = "Delete";
    deleteButton.setAttribute("aria-label", `Delete ${point.name}`);
    deleteButton.addEventListener("click", () => deletePoint(point.id));

    details.append(name, coordinates);
    actions.append(showButton, deleteButton);
    item.append(details, actions);
    pointList.append(item);
  });

  pointCount.textContent = String(points.length);
  emptyMessage.hidden = points.length > 0;
}

function escapeHtml(text) {
  const element = document.createElement("div");
  element.textContent = text;
  return element.innerHTML;
}

function deletePoint(pointId) {
  const nextPoints = points.filter((point) => point.id !== pointId);
  if (!savePoints(nextPoints)) return;

  points = nextPoints;
  showMessage("");
  renderPoints();
}

map.on("click", (event) => {
  selectedLocation = event.latlng;
  coordinatesElement.textContent = formatCoordinates(
    selectedLocation.lat,
    selectedLocation.lng,
  );
  saveButton.disabled = false;
  showMessage("");

  if (selectionMarker) {
    selectionMarker.setLatLng(selectedLocation);
  } else {
    selectionMarker = L.marker(selectedLocation).addTo(map);
  }
});

pointForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const name = pointNameInput.value.trim();

  if (!selectedLocation) {
    showMessage("Click the map to choose a location first.");
    return;
  }

  if (!name) {
    showMessage("Enter a name for this place.");
    pointNameInput.focus();
    return;
  }

  const nextPoints = [
    ...points,
    {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      name,
      lat: selectedLocation.lat,
      lng: selectedLocation.lng,
    },
  ];

  if (!savePoints(nextPoints)) return;

  points = nextPoints;
  pointNameInput.value = "";
  selectedLocation = null;
  coordinatesElement.textContent = "No location selected";
  saveButton.disabled = true;
  if (selectionMarker) {
    selectionMarker.remove();
    selectionMarker = null;
  }
  showMessage("Place saved.");
  renderPoints();
});

renderPoints();
