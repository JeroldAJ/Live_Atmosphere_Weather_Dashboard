const CONFIG = {
  WEATHER_KEY: "19db5cc0b2392c228afc16a10a750479",
  MAPS_KEY: "AIzaSyDG5T4TmCycISlvfOZi-i0UT0phushBsA0",
  INITIAL_CITY: "Coimbatore"
};

let map = null;
let mapMarker = null;

const CLIMATE_BACKDROPS = {
  Clear: "https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=800&q=80",
  Clouds: "https://images.unsplash.com/photo-1534088568595-a066f410bcda?auto=format&fit=crop&w=800&q=80",
  Rain: "https://images.unsplash.com/photo-1519692933481-e162a57d6721?auto=format&fit=crop&w=800&q=80",
  Drizzle: "https://images.unsplash.com/photo-1541919329513-35f7af297129?auto=format&fit=crop&w=800&q=80",
  Thunderstorm: "https://images.unsplash.com/photo-1605727216801-e27ce1d0cc28?auto=format&fit=crop&w=800&q=80",
  Snow: "https://images.unsplash.com/photo-1491002052546-bf38f186af56?auto=format&fit=crop&w=800&q=80",
  Mist: "https://images.unsplash.com/photo-1487621167305-5d248087c724?auto=format&fit=crop&w=800&q=80",
  Fog: "https://images.unsplash.com/photo-1487621167305-5d248087c724?auto=format&fit=crop&w=800&q=80",
  Default: "https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=800&q=80"
};

const MAP_DARK_STYLES = [
  { "elementType": "geometry", "stylers": [{ "color": "#1e293b" }] },
  { "elementType": "labels.text.fill", "stylers": [{ "color": "#94a3b8" }] },
  { "elementType": "labels.text.stroke", "stylers": [{ "color": "#0f172a" }] },
  { "featureType": "administrative.locality", "elementType": "labels.text.fill", "stylers": [{ "color": "#cbd5e1" }] },
  { "featureType": "road", "elementType": "geometry", "stylers": [{ "color": "#334155" }] },
  { "featureType": "road", "elementType": "geometry.stroke", "stylers": [{ "color": "#1e293b" }] },
  { "featureType": "water", "elementType": "geometry", "stylers": [{ "color": "#0f172a" }] },
  { "featureType": "water", "elementType": "labels.text.fill", "stylers": [{ "color": "#64748b" }] }
];

// Theme Switcher
function initTheme() {
  const savedTheme = localStorage.getItem("theme_pref") || 
    (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
  applyTheme(savedTheme);

  document.getElementById("themeToggleBtn").addEventListener("click", () => {
    const next = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
    applyTheme(next);
    localStorage.setItem("theme_pref", next);
  });
}

function applyTheme(theme) {
  document.documentElement.setAttribute("data-theme", theme);
  const isDark = theme === "dark";
  
  const icon = document.getElementById("themeIcon");
  if (isDark) {
    icon.innerHTML = '<circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/>';
  } else {
    icon.innerHTML = '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>';
  }

  if (map) {
    map.setOptions({ styles: isDark ? MAP_DARK_STYLES : [] });
  }
}

// Google Maps Initializer
window.initMap = function(lat = 11.0168, lng = 76.9558) {
  const isDark = document.documentElement.getAttribute("data-theme") === "dark";
  const startPos = { lat, lng };

  map = new google.maps.Map(document.getElementById("map"), {
    zoom: 10,
    center: startPos,
    disableDefaultUI: true,
    zoomControl: true,
    styles: isDark ? MAP_DARK_STYLES : []
  });

  // Draggable Interactive Pin
  mapMarker = new google.maps.Marker({
    position: startPos,
    map: map,
    draggable: true,
    animation: google.maps.Animation.DROP
  });

  // 1. Map Click Selection Handler
  map.addListener("click", (e) => {
    const clickedLat = e.latLng.lat();
    const clickedLng = e.latLng.lng();
    syncMarkerPosition(clickedLat, clickedLng);
    fetchWeatherByCoordinates(clickedLat, clickedLng, "Map Coordinates");
  });

  // 2. Marker Drag Selection Handler
  mapMarker.addListener("dragend", (e) => {
    const draggedLat = e.latLng.lat();
    const draggedLng = e.latLng.lng();
    fetchWeatherByCoordinates(draggedLat, draggedLng, "Map Selection");
  });

  // Initial Query
  fetchWeatherByCity(CONFIG.INITIAL_CITY);
};

function syncMarkerPosition(lat, lng) {
  if (!map || !mapMarker) return;
  const point = new google.maps.LatLng(lat, lng);
  mapMarker.setPosition(point);
  map.panTo(point);
}

// Pipeline: City Name Query
async function fetchWeatherByCity(cityName) {
  toggleError(false);
  const url = `https://api.openweathermap.org/data/2.5/weather?q=${encodeURIComponent(cityName)}&units=metric&appid=${CONFIG.WEATHER_KEY}`;
  
  try {
    const res = await fetch(url);
    if (!res.ok) throw new Error("City not found");
    const payload = await res.json();
    renderWeatherView(payload, `${payload.name}, ${payload.sys.country || ""}`);
    syncMarkerPosition(payload.coord.lat, payload.coord.lon);
  } catch (err) {
    toggleError(true);
  }
}

// Pipeline: Map Coordinate Selection Query
async function fetchWeatherByCoordinates(lat, lng, sourceLabel = "Map Selection") {
  toggleError(false);
  const url = `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lng}&units=metric&appid=${CONFIG.WEATHER_KEY}`;
  
  try {
    const res = await fetch(url);
    if (!res.ok) throw new Error("Coordinate lookup failed");
    const payload = await res.json();
    
    const resolvedName = payload.name ? `${payload.name}, ${payload.sys.country || ""}` : `${lat.toFixed(2)}°, ${lng.toFixed(2)}°`;
    renderWeatherView(payload, resolvedName, sourceLabel);
  } catch (err) {
    toggleError(true);
  }
}

function renderWeatherView(data, displayLocation, sourceLabel = "City Lookup") {
  document.getElementById("cityName").textContent = displayLocation;
  document.getElementById("sourceBadge").textContent = sourceLabel;
  document.getElementById("coordsLabel").textContent = `Lat: ${data.coord.lat.toFixed(3)}  Lon: ${data.coord.lon.toFixed(3)}`;
  
  document.getElementById("tempDisplay").textContent = `${Math.round(data.main.temp)}°`;
  document.getElementById("conditionDisplay").textContent = data.weather[0].description;
  
  document.getElementById("valFeelsLike").textContent = `${Math.round(data.main.feels_like)}°C`;
  document.getElementById("valHumidity").textContent = `${data.main.humidity}%`;
  document.getElementById("valWind").textContent = `${(data.wind.speed * 3.6).toFixed(1)} km/h`;
  document.getElementById("valPressure").textContent = `${data.main.pressure} hPa`;

  const now = new Date();
  document.getElementById("timestamp").textContent = `Updated ${now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;

  // Backdrop change
  const condition = data.weather[0].main;
  const bgUrl = CLIMATE_BACKDROPS[condition] || CLIMATE_BACKDROPS.Default;
  document.getElementById("heroBanner").style.backgroundImage = `url('${bgUrl}')`;
}

function toggleError(show) {
  document.getElementById("statusMessage").style.display = show ? "block" : "none";
}

// UI Input Bindings
document.getElementById("searchBtn").addEventListener("click", () => {
  const q = document.getElementById("cityInput").value.trim();
  if (q) fetchWeatherByCity(q);
});

document.getElementById("cityInput").addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    const q = e.target.value.trim();
    if (q) fetchWeatherByCity(q);
  }
});

// Boot
initTheme();

(function loadGoogleMaps() {
  const script = document.createElement("script");
  script.src = `https://maps.googleapis.com/maps/api/js?key=${CONFIG.MAPS_KEY}&callback=initMap`;
  script.async = true;
  script.defer = true;
  document.head.appendChild(script);
})();