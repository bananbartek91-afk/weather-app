// Ustaw własny klucz API OpenWeatherMap w poniższej zmiennej.
const API_KEY = "1e73f980b756c4b64c97706596f1b19f";
const DEFAULT_CITY = "Warszawa";
const GEO_URL = "https://api.openweathermap.org/geo/1.0/direct";
const WEATHER_URL = "https://api.openweathermap.org/data/2.5/weather";
const FORECAST_URL = "https://api.openweathermap.org/data/2.5/forecast";
const AIR_URL = "https://api.openweathermap.org/data/2.5/air_pollution";

const state = {
  currentCity: null,
  currentWeather: null,
  hourly: [],
  daily: [],
  favoriteCities: [],
  recentCities: [],
  chart: null,
  isLightTheme: false,
};

const searchForm = document.getElementById("searchForm");
const cityInput = document.getElementById("cityInput");
const messageEl = document.getElementById("message");
const loader = document.getElementById("loader");
const installBanner = document.getElementById("installBanner");
const installButton = document.getElementById("installButton");
const themeToggle = document.getElementById("themeToggle");
const locationButton = document.getElementById("locationButton");
const favoriteButton = document.getElementById("favoriteButton");
const recentSearchesList = document.getElementById("recentSearches");
const favoriteList = document.getElementById("favoriteList");

const cityNameEl = document.getElementById("cityName");
const weatherIconEl = document.getElementById("weatherIcon");
const temperatureEl = document.getElementById("temperature");
const feelsLikeEl = document.getElementById("feelsLike");
const weatherDescriptionEl = document.getElementById("weatherDescription");
const humidityEl = document.getElementById("humidity");
const pressureEl = document.getElementById("pressure");
const windEl = document.getElementById("wind");
const cloudsEl = document.getElementById("clouds");
const visibilityEl = document.getElementById("visibility");
const updatedAtEl = document.getElementById("updatedAt");
const sunTimesEl = document.getElementById("sunTimes");
const hourlyForecastEl = document.getElementById("hourlyForecast");
const dailyForecastEl = document.getElementById("dailyForecast");
const airQualityEl = document.getElementById("airQuality");
const chartCanvas = document.getElementById("temperatureChart");

init();

function init() {
  loadTheme();
  loadFavorites();
  loadRecentSearches();
  bindEvents();
  registerServiceWorker();
  initInstallPrompt();
  registerOnlineStatusHandlers();
  fetchWeatherForCity(DEFAULT_CITY);
}

function bindEvents() {
  searchForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const city = cityInput.value.trim();
    if (!city) {
      showMessage("Wpisz nazwę miasta.", "error");
      return;
    }
    fetchWeatherForCity(city);
  });

  themeToggle.addEventListener("click", toggleTheme);

  locationButton.addEventListener("click", getUserLocation);

  favoriteButton.addEventListener("click", toggleFavoriteCity);
}

function registerServiceWorker() {
  if (!("serviceWorker" in navigator)) {
    return;
  }

  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./service-worker.js").then((registration) => {
      if (registration.waiting) {
        handleServiceWorkerUpdate(registration);
      }

      registration.addEventListener("updatefound", () => {
        const newWorker = registration.installing;
        if (!newWorker) {
          return;
        }

        newWorker.addEventListener("statechange", () => {
          if (newWorker.state === "installed" && navigator.serviceWorker.controller) {
            handleServiceWorkerUpdate(registration);
          }
        });
      });
    }).catch(() => {
      console.warn("Service worker nie został zarejestrowany.");
    });
  });
}

function handleServiceWorkerUpdate(registration) {
  const message = "Dostępna jest nowa wersja aplikacji. Zostanie odświeżona automatycznie.";
  showMessage(message, "success");

  if (registration.waiting) {
    registration.waiting.postMessage({ type: "SKIP_WAITING" });
    window.location.reload();
  }
}

function initInstallPrompt() {
  let deferredPrompt = null;

  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    deferredPrompt = event;
    installBanner.classList.remove("hidden");
  });

  installButton.addEventListener("click", async () => {
    if (!deferredPrompt) {
      return;
    }

    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === "accepted") {
      installBanner.classList.add("hidden");
    }
    deferredPrompt = null;
  });

  window.addEventListener("appinstalled", () => {
    installBanner.classList.add("hidden");
  });
}

function registerOnlineStatusHandlers() {
  window.addEventListener("online", () => {
    showMessage("Połączenie przywrócono. Możesz pobrać aktualne dane pogodowe.", "success");
  });

  window.addEventListener("offline", () => {
    showMessage("Jesteś offline. Zapisane dane są dostępne, ale pobranie nowych informacji pogodowych wymaga internetu.", "warning");
  });
}

function isApiConfigured() {
  return API_KEY && !API_KEY.includes("YOUR_");
}

function buildDemoWeather(city) {
  const safeCity = city?.trim() || DEFAULT_CITY;
  const seed = Array.from(safeCity).reduce((sum, char) => sum + char.charCodeAt(0), 0);
  const weatherTemplates = [
    { main: "Clear", description: "bezchmurnie", temp: 24, feelsLike: 25, humidity: 38, pressure: 1016, windSpeed: 4.2, clouds: 12, visibility: 10000, icon: "01d" },
    { main: "Clouds", description: "zachmurzenie", temp: 18, feelsLike: 17, humidity: 70, pressure: 1009, windSpeed: 5.8, clouds: 74, visibility: 9000, icon: "04d" },
    { main: "Rain", description: "deszcz", temp: 15, feelsLike: 14, humidity: 82, pressure: 1002, windSpeed: 7.1, clouds: 88, visibility: 7000, icon: "10d" },
    { main: "Snow", description: "śnieg", temp: 1, feelsLike: -2, humidity: 90, pressure: 1018, windSpeed: 3.3, clouds: 90, visibility: 6000, icon: "13d" },
    { main: "Thunderstorm", description: "burza", temp: 21, feelsLike: 22, humidity: 65, pressure: 1004, windSpeed: 10.5, clouds: 92, visibility: 5000, icon: "11d" },
  ];

  const template = weatherTemplates[seed % weatherTemplates.length];
  const now = Math.floor(Date.now() / 1000);
  const current = {
    dt: now,
    sunrise: now - 3 * 3600,
    sunset: now + 3 * 3600,
    temp: template.temp + (seed % 5),
    feels_like: template.feelsLike + (seed % 4),
    humidity: template.humidity,
    pressure: template.pressure,
    wind_speed: template.windSpeed,
    clouds: template.clouds,
    visibility: template.visibility,
    weather: [{ main: template.main, description: template.description, icon: template.icon }],
    airQuality: 60 + (seed % 40),
  };

  const hourly = Array.from({ length: 8 }, (_, index) => ({
    dt: now + index * 3600,
    temp: template.temp + Math.sin(index) * 3 + (index % 3),
    weather: [{ main: template.main, description: template.description, icon: template.icon }],
  }));

  const daily = Array.from({ length: 7 }, (_, index) => ({
    dt: now + index * 86400,
    temp: { min: template.temp - 4 + index, max: template.temp + 4 + index },
    weather: [{ main: template.main, description: template.description, icon: template.icon }],
  }));

  return {
    cityName: safeCity,
    country: "PL",
    current,
    hourly,
    daily,
  };
}

function normalizeWeatherResponse(data, airQuality = null) {
  return {
    temp: data.main.temp,
    feels_like: data.main.feels_like,
    humidity: data.main.humidity,
    pressure: data.main.pressure,
    wind_speed: data.wind?.speed ?? 0,
    clouds: data.clouds?.all ?? 0,
    visibility: data.visibility ?? 0,
    dt: data.dt,
    sunrise: data.sys?.sunrise ?? 0,
    sunset: data.sys?.sunset ?? 0,
    weather: data.weather || [],
    airQuality,
  };
}

function buildForecastFromList(forecastList) {
  const hourly = forecastList.slice(0, 8).map((item) => ({
    dt: item.dt,
    temp: item.main.temp,
    weather: item.weather,
  }));

  const dailyMap = {};
  forecastList.forEach((item) => {
    const date = new Date(item.dt * 1000);
    const dayKey = date.toISOString().split("T")[0];
    const existing = dailyMap[dayKey];

    if (!existing) {
      dailyMap[dayKey] = {
        dt: item.dt,
        temp: {
          min: item.main.temp_min,
          max: item.main.temp_max,
        },
        weather: item.weather,
      };
      return;
    }

    existing.temp.min = Math.min(existing.temp.min, item.main.temp_min);
    existing.temp.max = Math.max(existing.temp.max, item.main.temp_max);

    const existingHour = new Date(existing.dt * 1000).getHours();
    const itemHour = date.getHours();
    if (Math.abs(itemHour - 12) < Math.abs(existingHour - 12)) {
      existing.weather = item.weather;
      existing.dt = item.dt;
    }
  });

  return {
    hourly,
    daily: Object.values(dailyMap).slice(0, 7),
  };
}

async function fetchWeatherForCity(city) {
  showLoader();
  clearMessage();

  try {
    if (!isApiConfigured()) {
      const demoWeather = buildDemoWeather(city);
      state.currentCity = { name: demoWeather.cityName, country: demoWeather.country };
      state.currentWeather = demoWeather.current;
      state.hourly = demoWeather.hourly;
      state.daily = demoWeather.daily;
      addRecentCity(demoWeather.cityName);
      renderAll();
      showMessage(`Pokażę pogodę demo dla ${demoWeather.cityName}.`, "success");
      return;
    }

    const geoData = await fetchJson(`${GEO_URL}?q=${encodeURIComponent(city)}&limit=1&appid=${API_KEY}`);
    if (!geoData.length) {
      throw new Error("Nie znaleziono takiego miasta.");
    }

    const { lat, lon, name, country } = geoData[0];
    const weatherData = await fetchJson(`${WEATHER_URL}?lat=${lat}&lon=${lon}&units=metric&lang=pl&appid=${API_KEY}`);
    const forecastData = await fetchJson(`${FORECAST_URL}?lat=${lat}&lon=${lon}&units=metric&lang=pl&appid=${API_KEY}`);

    let airQuality = null;
    try {
      const airData = await fetchJson(`${AIR_URL}?lat=${lat}&lon=${lon}&appid=${API_KEY}`);
      airQuality = airData.list?.[0]?.main?.aqi ?? null;
    } catch {
      airQuality = null;
    }

    const normalizedForecast = buildForecastFromList(forecastData.list || []);

    state.currentCity = { name, country };
    state.currentWeather = normalizeWeatherResponse(weatherData, airQuality);
    state.hourly = normalizedForecast.hourly;
    state.daily = normalizedForecast.daily;

    addRecentCity(name);
    renderAll();
    showMessage(`Pomyślnie pobrano dane dla ${name}, ${country}.`, "success");
  } catch (error) {
    if (!isApiConfigured()) {
      const demoWeather = buildDemoWeather(city);
      state.currentCity = { name: demoWeather.cityName, country: demoWeather.country };
      state.currentWeather = demoWeather.current;
      state.hourly = demoWeather.hourly;
      state.daily = demoWeather.daily;
      addRecentCity(demoWeather.cityName);
      renderAll();
      showMessage(`Klucz API nie jest skonfigurowany. Pokażę pogodę demo dla ${demoWeather.cityName}.`, "warning");
      return;
    }

    const userMessage = error.message || "Nie udało się pobrać danych. Sprawdź połączenie z internetem lub spróbuj ponownie.";
    showMessage(userMessage, "error");
  } finally {
    hideLoader();
  }
}

async function getUserLocation() {
  if (!navigator.geolocation) {
    showMessage("Twoja przeglądarka nie obsługuje geolokalizacji.", "error");
    return;
  }

  showLoader();
  try {
    if (!isApiConfigured()) {
      const demoWeather = buildDemoWeather("Twoja lokalizacja");
      state.currentCity = { name: demoWeather.cityName, country: demoWeather.country };
      state.currentWeather = demoWeather.current;
      state.hourly = demoWeather.hourly;
      state.daily = demoWeather.daily;
      addRecentCity(demoWeather.cityName);
      renderAll();
      showMessage("Pobrano pogodę demo dla Twojej lokalizacji.", "success");
      return;
    }

    const position = await new Promise((resolve, reject) => {
      navigator.geolocation.getCurrentPosition(resolve, reject, {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0,
      });
    });

    const { latitude, longitude } = position.coords;
    const [weatherData, forecastData, geoData] = await Promise.all([
      fetchJson(`${WEATHER_URL}?lat=${latitude}&lon=${longitude}&units=metric&lang=pl&appid=${API_KEY}`),
      fetchJson(`${FORECAST_URL}?lat=${latitude}&lon=${longitude}&units=metric&lang=pl&appid=${API_KEY}`),
      fetchJson(`${GEO_URL.replace("/direct", "/reverse")}?lat=${latitude}&lon=${longitude}&limit=1&appid=${API_KEY}`),
    ]);

    const city = geoData[0] || { name: "Twoja lokalizacja", country: "" };

    let airQuality = null;
    try {
      const airData = await fetchJson(`${AIR_URL}?lat=${latitude}&lon=${longitude}&appid=${API_KEY}`);
      airQuality = airData.list?.[0]?.main?.aqi ?? null;
    } catch {
      airQuality = null;
    }

    const normalizedForecast = buildForecastFromList(forecastData.list || []);

    state.currentCity = { name: city.name || "Twoja lokalizacja", country: city.country || "" };
    state.currentWeather = normalizeWeatherResponse(weatherData, airQuality);
    state.hourly = normalizedForecast.hourly;
    state.daily = normalizedForecast.daily;

    addRecentCity(state.currentCity.name);
    renderAll();
    showMessage(`Pobrano pogodę dla ${state.currentCity.name}.`, "success");
  } catch (error) {
    if (!isApiConfigured()) {
      const demoWeather = buildDemoWeather("Twoja lokalizacja");
      state.currentCity = { name: demoWeather.cityName, country: demoWeather.country };
      state.currentWeather = demoWeather.current;
      state.hourly = demoWeather.hourly;
      state.daily = demoWeather.daily;
      addRecentCity(demoWeather.cityName);
      renderAll();
      showMessage("Klucz API nie jest skonfigurowany. Pokażę pogodę demo dla Twojej lokalizacji.", "warning");
      return;
    }

    const userMessage = getLocationErrorMessage(error);
    showMessage(userMessage, "error");
  } finally {
    hideLoader();
  }
}

function renderAll() {
  renderCurrentWeather();
  renderHourlyForecast();
  renderDailyForecast();
  renderAirQuality();
  renderChart();
  renderRecentSearches();
  renderFavorites();
  updateFavoriteButton();
  updateBackground();
}

function renderCurrentWeather() {
  const data = state.currentWeather;
  const city = state.currentCity;

  if (!data || !city) {
    return;
  }

  cityNameEl.textContent = `${city.name}, ${city.country}`;
  temperatureEl.textContent = `${Math.round(data.temp)}°C`;
  feelsLikeEl.textContent = `Odczuwalnie: ${Math.round(data.feels_like)}°C`;
  weatherDescriptionEl.textContent = capitalize(data.weather?.[0]?.description || "brak danych");
  humidityEl.textContent = `${data.humidity}%`;
  pressureEl.textContent = `${data.pressure} hPa`;
  windEl.textContent = `${data.wind_speed} m/s`;
  cloudsEl.textContent = `${data.clouds}%`;
  visibilityEl.textContent = `${(data.visibility / 1000).toFixed(1)} km`;
  updatedAtEl.textContent = formatTime(data.dt);
  sunTimesEl.textContent = `${formatTime(data.sunrise)} / ${formatTime(data.sunset)}`;

  const iconCode = data.weather?.[0]?.icon || "01d";
  weatherIconEl.src = `https://openweathermap.org/img/wn/${iconCode}@2x.png`;
  weatherIconEl.alt = data.weather?.[0]?.description || "Pogoda";
}

function renderHourlyForecast() {
  if (!state.hourly.length) {
    hourlyForecastEl.innerHTML = "<p class=\"secondary-text\">Brak danych.</p>";
    return;
  }

  hourlyForecastEl.innerHTML = state.hourly
    .map((item) => {
      const icon = item.weather?.[0]?.icon || "01d";
      return `
        <article class="forecast-card">
          <strong>${formatHour(item.dt)}</strong>
          <img src="https://openweathermap.org/img/wn/${icon}.png" alt="${item.weather?.[0]?.description}" />
          <span>${Math.round(item.temp)}°C</span>
          <small>${capitalize(item.weather?.[0]?.description || "")}</small>
        </article>
      `;
    })
    .join("");
}

function renderDailyForecast() {
  if (!state.daily.length) {
    dailyForecastEl.innerHTML = "<p class=\"secondary-text\">Brak danych.</p>";
    return;
  }

  dailyForecastEl.innerHTML = state.daily
    .map((item) => {
      const icon = item.weather?.[0]?.icon || "01d";
      return `
        <article class="daily-card">
          <strong>${formatDate(item.dt)}</strong>
          <img src="https://openweathermap.org/img/wn/${icon}.png" alt="${item.weather?.[0]?.description}" />
          <div>
            <p>${capitalize(item.weather?.[0]?.description || "")}</p>
            <small>${Math.round(item.temp.min)}° / ${Math.round(item.temp.max)}°</small>
          </div>
        </article>
      `;
    })
    .join("");
}

function renderAirQuality() {
  const aqi = state.currentWeather?.airQuality;
  if (aqi === null || typeof aqi === "undefined") {
    airQualityEl.innerHTML = '<span class="aqi-value">--</span><p class="secondary-text">Brak danych</p>';
    return;
  }

  const label = getAirQualityLabel(aqi);
  airQualityEl.innerHTML = `
    <span class="aqi-value">${aqi}</span>
    <p class="secondary-text">${label}</p>
  `;
}

function renderChart() {
  const labels = state.hourly.map((item) => formatHour(item.dt));
  const data = state.hourly.map((item) => Math.round(item.temp));
  const isSmallScreen = window.innerWidth <= 480;

  if (state.chart) {
    state.chart.destroy();
  }

  state.chart = new Chart(chartCanvas, {
    type: "line",
    data: {
      labels,
      datasets: [
        {
          label: "Temperatura (°C)",
          data,
          borderColor: "#8fd0ff",
          backgroundColor: "rgba(143, 208, 255, 0.2)",
          tension: 0.35,
          fill: true,
          borderWidth: isSmallScreen ? 2 : 3,
          pointRadius: isSmallScreen ? 2.5 : 4,
          pointHoverRadius: isSmallScreen ? 3.5 : 5,
          pointBackgroundColor: "#8fd0ff",
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      animation: false,
      plugins: {
        legend: { display: false },
        tooltip: {
          enabled: true,
          callbacks: {
            label: (context) => `${context.raw}°C`,
          },
        },
      },
      scales: {
        y: {
          beginAtZero: false,
          ticks: {
            color: "#8ca0c0",
            maxTicksLimit: isSmallScreen ? 5 : 8,
            font: { size: isSmallScreen ? 10 : 12 },
          },
          grid: { color: "rgba(140, 160, 192, 0.18)" },
        },
        x: {
          ticks: {
            color: "#8ca0c0",
            maxTicksLimit: isSmallScreen ? 4 : 8,
            autoSkip: true,
            maxRotation: 0,
            minRotation: 0,
            font: { size: isSmallScreen ? 10 : 12 },
          },
          grid: { display: false },
        },
      },
    },
  });
}

function renderRecentSearches() {
  recentSearchesList.innerHTML = state.recentCities.length
    ? state.recentCities
        .slice(0, 6)
        .map((city) => `<li><button type="button" data-city="${city}">${city}</button></li>`)
        .join("")
    : '<li class="secondary-text">Brak historii wyszukiwań.</li>';

  recentSearchesList.querySelectorAll("button").forEach((button) => {
    button.addEventListener("click", () => fetchWeatherForCity(button.dataset.city));
  });
}

function renderFavorites() {
  favoriteList.innerHTML = state.favoriteCities.length
    ? state.favoriteCities
        .map((city) => `<li><button type="button" data-city="${city}">${city}</button></li>`)
        .join("")
    : '<li class="secondary-text">Dodaj ulubione miasta.</li>';

  favoriteList.querySelectorAll("button").forEach((button) => {
    button.addEventListener("click", () => fetchWeatherForCity(button.dataset.city));
  });
}

function toggleFavoriteCity() {
  if (!state.currentCity) {
    showMessage("Najpierw pobierz dane pogody.", "error");
    return;
  }

  const cityName = state.currentCity.name;
  const isFavorite = state.favoriteCities.includes(cityName);

  if (isFavorite) {
    state.favoriteCities = state.favoriteCities.filter((item) => item !== cityName);
    showMessage(`${cityName} usunięto z ulubionych.`, "success");
  } else {
    state.favoriteCities.push(cityName);
    showMessage(`${cityName} dodano do ulubionych.`, "success");
  }

  saveFavorites();
  renderFavorites();
  updateFavoriteButton();
}

function updateFavoriteButton() {
  if (!state.currentCity) {
    favoriteButton.textContent = "♡";
    return;
  }

  const isFavorite = state.favoriteCities.includes(state.currentCity.name);
  favoriteButton.textContent = isFavorite ? "♥" : "♡";
}

function addRecentCity(cityName) {
  const cleaned = cityName.trim();
  if (!cleaned) {
    return;
  }

  state.recentCities = [cleaned, ...state.recentCities.filter((item) => item !== cleaned)].slice(0, 8);
  localStorage.setItem("weatherRecentCities", JSON.stringify(state.recentCities));
}

function loadRecentSearches() {
  const stored = localStorage.getItem("weatherRecentCities");
  if (stored) {
    state.recentCities = JSON.parse(stored);
  }
}

function loadFavorites() {
  const stored = localStorage.getItem("weatherFavoriteCities");
  if (stored) {
    state.favoriteCities = JSON.parse(stored);
  }
}

function saveFavorites() {
  localStorage.setItem("weatherFavoriteCities", JSON.stringify(state.favoriteCities));
}

function toggleTheme() {
  state.isLightTheme = !state.isLightTheme;
  document.body.classList.toggle("light-theme", state.isLightTheme);
  themeToggle.textContent = state.isLightTheme ? "🌙" : "☀️";
  localStorage.setItem("weatherTheme", state.isLightTheme ? "light" : "dark");
}

function loadTheme() {
  const savedTheme = localStorage.getItem("weatherTheme");
  state.isLightTheme = savedTheme === "light";
  document.body.classList.toggle("light-theme", state.isLightTheme);
  themeToggle.textContent = state.isLightTheme ? "🌙" : "☀️";
}

function updateBackground() {
  const condition = state.currentWeather?.weather?.[0]?.main?.toLowerCase() || "default";
  const gradients = {
    clear: "linear-gradient(135deg, rgba(255, 215, 89, 0.34), rgba(7, 17, 31, 0.8))",
    clouds: "linear-gradient(135deg, rgba(100, 120, 145, 0.34), rgba(12, 20, 39, 0.9))",
    rain: "linear-gradient(135deg, rgba(64, 100, 190, 0.35), rgba(7, 17, 31, 0.9))",
    snow: "linear-gradient(135deg, rgba(199, 233, 255, 0.34), rgba(12, 20, 39, 0.9))",
    thunderstorm: "linear-gradient(135deg, rgba(96, 78, 255, 0.38), rgba(7, 17, 31, 0.9))",
    drizzle: "linear-gradient(135deg, rgba(92, 140, 255, 0.3), rgba(7, 17, 31, 0.9))",
    mist: "linear-gradient(135deg, rgba(134, 148, 165, 0.3), rgba(7, 17, 31, 0.9))",
  };

  document.body.style.background = gradients[condition] || "var(--bg)";
}

function showLoader() {
  loader.classList.remove("hidden");
}

function hideLoader() {
  loader.classList.add("hidden");
}

function showMessage(message, type = "info") {
  messageEl.textContent = message;
  messageEl.className = `message ${type}`;
}

function clearMessage() {
  messageEl.textContent = "";
  messageEl.className = "message";
}

async function fetchJson(url) {
  try {
    const response = await fetch(url);
    if (!response.ok) {
      let message = `Błąd API: ${response.status}`;
      const contentType = response.headers.get("content-type") || "";
      if (contentType.includes("application/json")) {
        const errorData = await response.json();
        if (errorData.message) {
          message += `: ${errorData.message}`;
        }
      } else {
        const text = await response.text();
        if (text) {
          message += `: ${text}`;
        }
      }
      throw new Error(message);
    }
    return response.json();
  } catch (error) {
    if (error instanceof TypeError) {
      throw new Error("Brak połączenia z internetem lub problem z dostępem do API.");
    }
    throw error;
  }
}

function getLocationErrorMessage(error) {
  if (error?.code === 1) {
    return "Dostęp do lokalizacji został odrzucony. Włącz lokalizację w ustawieniach przeglądarki lub wpisz miasto ręcznie.";
  }

  if (error?.code === 2) {
    return "Nie można uzyskać lokalizacji. Sprawdź połączenie z internetem lub ustawienia geolokalizacji.";
  }

  if (error?.code === 3) {
    return "Upłynął limit czasu na pobranie lokalizacji. Spróbuj ponownie.";
  }

  if (error?.message) {
    return error.message;
  }

  return "Nie udało się pobrać pogody dla Twojej lokalizacji.";
}

function formatTime(timestamp) {
  return new Date(timestamp * 1000).toLocaleTimeString("pl-PL", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatHour(timestamp) {
  return new Date(timestamp * 1000).toLocaleTimeString("pl-PL", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatDate(timestamp) {
  return new Date(timestamp * 1000).toLocaleDateString("pl-PL", {
    weekday: "short",
    day: "2-digit",
    month: "short",
  });
}

function capitalize(text) {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function getAirQualityLabel(aqi) {
  if (aqi <= 50) return "Bardzo dobra";
  if (aqi <= 100) return "Dobra";
  if (aqi <= 150) return "Umiarkowana";
  if (aqi <= 200) return "Słaba";
  return "Niebezpieczna";
}
