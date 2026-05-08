// Get the route states from the result page
const routeStates = Array.from(document.querySelectorAll(".state-pill")).map(
  function (pill) {
    return pill.textContent.trim();
  }
);

// Create the map
const map = L.map("map", {
  center: [39.5, -98.35],
  zoom: 4,
  scrollWheelZoom: false
});

// Add map background
L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
  maxZoom: 18,
  attribution: "&copy; OpenStreetMap contributors"
}).addTo(map);

// Style for each state
function getStateStyle(feature) {
  const stateName = feature.properties.name;

  if (routeStates.includes(stateName)) {
    return {
      fillColor: "#7b2cbf",
      color: "#4b148c",
      weight: 2,
      fillOpacity: 0.75
    };
  }

  return {
    fillColor: "#eee6ff",
    color: "#b892ff",
    weight: 1,
    fillOpacity: 0.35
  };
}

// Popup for each state
function onEachState(feature, layer) {
  const stateName = feature.properties.name;

  if (routeStates.includes(stateName)) {
    layer.bindPopup(stateName + " is on your route!");
  } else {
    layer.bindPopup(stateName);
  }
}

// Load US states GeoJSON
fetch("https://raw.githubusercontent.com/PublicaMundi/MappingAPI/master/data/geojson/us-states.json")
  .then(function (response) {
    return response.json();
  })
  .then(function (statesData) {
    L.geoJson(statesData, {
      style: getStateStyle,
      onEachFeature: onEachState
    }).addTo(map);
  })
  .catch(function (error) {
    console.error("Error loading map data:", error);
  });