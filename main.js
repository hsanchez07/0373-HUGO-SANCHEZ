// =====================
// DADES DE LES CIUTATS
// =====================
const cities = {
  barcelona: {
    name: "Barcelona",
    country: "Espanya",
    lat: 41.3851,
    lon: 2.1734,
    currency: "EUR"
  },
  london: {
    name: "London",
    country: "Regne Unit",
    lat: 51.5074,
    lon: -0.1278,
    currency: "GBP"
  },
  paris: {
    name: "Paris",
    country: "França",
    lat: 48.8566,
    lon: 2.3522,
    currency: "EUR"
  },
  new_york: {
    name: "New York",
    country: "Estats Units",
    lat: 40.7128,
    lon: -74.006,
    currency: "USD"
  },
  tokyo: {
    name: "Tokyo",
    country: "Japó",
    lat: 35.6895,
    lon: 139.6917,
    currency: "JPY"
  }
};

// =====================
// SELECTORS DOM
// =====================
const citySelect      = document.getElementById("citySelect");
const dashboard       = document.getElementById("dashboard");
const loader          = document.getElementById("loader");
const errorMsg        = document.getElementById("errorMsg");

const resumCity       = document.getElementById("resumCity");
const resumCountry    = document.getElementById("resumCountry");
const resumTemp       = document.getElementById("resumTemp");
const resumCurrency   = document.getElementById("resumCurrency");

const weatherTemp     = document.getElementById("weatherTemp");
const weatherRainIcon = document.getElementById("weatherRainIcon");
const weatherRainText = document.getElementById("weatherRainText");
const rainBarFill     = document.getElementById("rainBarFill");
const rainPercent     = document.getElementById("rainPercent");

const currencyTarget  = document.getElementById("currencyTarget");
const eurInput        = document.getElementById("eurAmount");
const convertBtn      = document.getElementById("convertBtn");
const resultText      = document.getElementById("resultText");
const travelMessage   = document.getElementById("travelMessage");

// Variables globals
let currentCity = null;
let currentRate = null;
let currentTemp = null;
let currentRain = null;

// =====================
// EVENT LISTENERS
// =====================
citySelect.addEventListener("change", () => {
  const key = citySelect.value;
  if (!key) return;
  currentCity = cities[key];
  loadDashboard(currentCity);

  // Actualitza cada 60 segons
  clearInterval(window.autoRefresh);
  window.autoRefresh = setInterval(() => {
    loadDashboard(currentCity);
  }, 60000);
});

convertBtn.addEventListener("click", () => {
  if (!currentRate) return;
  const amount = parseFloat(eurInput.value);
  if (isNaN(amount) || amount < 0) {
    resultText.textContent = "Introdueix una quantitat vàlida.";
    return;
  }
  const converted = truncateDecimals(amount * currentRate, 2).toFixed(2);
  resultText.textContent = `${amount} EUR = ${converted} ${currentCity.currency}`;
  updateTravelMessage();
});

// =====================
// FUNCIONS PRINCIPALS
// =====================
async function loadDashboard(city) {
  showLoader(true);
  showError("");
  showDashboard(false);
  currentRate = null;
  currentTemp = null;
  currentRain = null;

  try {
    const [weather, rate] = await Promise.all([
      fetchWeather(city.lat, city.lon),
      fetchExchangeRate(city.currency)
    ]);

    currentTemp = weather.temp;
    currentRain = weather.rain;
    currentRate = rate;

    renderResum(city, weather.temp);
    renderWeather(weather.temp, weather.rain);
    renderCurrency(city.currency, rate);
    updateTravelMessage();

    showDashboard(true);
  } catch (err) {
    showError("⚠️ Error carregant les dades. Comprova la connexió i torna-ho a intentar.");
    console.error(err);
  } finally {
    showLoader(false);
  }
}

// =====================
// FETCH WEATHER
// =====================
async function fetchWeather(lat, lon) {
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current_weather=true&hourly=precipitation_probability&forecast_days=1&timezone=auto`;
  const res = await fetch(url);
  if (!res.ok) throw new Error("Error API Meteo");
  const data = await res.json();

  const temp = data.current_weather.temperature;
  const rain = data.hourly.precipitation_probability[new Date().getHours()] ?? 0;

  return { temp, rain };
}

// =====================
// FETCH MONEDA
// =====================
async function fetchExchangeRate(targetCurrency) {
  if (targetCurrency === "EUR") return 1;
  const url = `https://open.er-api.com/v6/latest/EUR`;
  const res = await fetch(url);
  if (!res.ok) throw new Error("Error API Moneda");
  const data = await res.json();
  return data.rates[targetCurrency];
}

// =====================
// RENDER FUNCIONS
// =====================
function renderResum(city, temp) {
  resumCity.textContent     = city.name;
  resumCountry.textContent  = city.country;
  resumTemp.textContent     = `${temp}°C`;
  resumCurrency.textContent = city.currency;
}

function renderWeather(temp, rain) {
  weatherTemp.textContent     = temp;
  const { icon, text }        = getRainDescription(rain);
  weatherRainIcon.textContent = icon;
  weatherRainText.textContent = text;
  rainBarFill.style.width     = `${rain}%`;
  rainPercent.textContent     = `${rain}%`;
}

function renderCurrency(currency, rate) {
  currencyTarget.textContent = currency;
  resultText.textContent     = "—";
  if (rate !== null) {
    const amount    = parseFloat(eurInput.value) || 100;
    const converted = truncateDecimals(amount * rate, 2).toFixed(2);
    resultText.textContent = `${amount} EUR = ${converted} ${currency}`;
  }
}

// =====================
// HELPERS
// =====================
function getRainDescription(rainProbability) {
  if (rainProbability < 20) {
    return { icon: "☀️", text: "Sense pluja" };
  } else if (rainProbability < 50) {
    return { icon: "🌦", text: "Possible pluja" };
  } else {
    return { icon: "🌧", text: "Alta probabilitat de pluja" };
  }
}

function truncateDecimals(value, decimals) {
  const factor = Math.pow(10, decimals);
  return Math.trunc(value * factor) / factor;
}

function buildTravelMessage() {
  if (!currentCity || currentTemp === null || currentRain === null) return "—";
  const { name, currency } = currentCity;
  const amount    = parseFloat(eurInput.value) || 100;
  const converted = currentRate !== null ? truncateDecimals(amount * currentRate, 2).toFixed(2) : "—";

  const tempMsg = currentTemp < 10
    ? `🧥 Recorda portar abric: fa ${currentTemp}°C a ${name}.`
    : currentTemp > 25
    ? `😎 Fa bon temps a ${name} amb ${currentTemp}°C. Ideal per sortir!`
    : `🌤 La temperatura a ${name} és de ${currentTemp}°C. Agradable!`;

  const rainMsg = currentRain >= 50
    ? "☔ Alta probabilitat de pluja, porta paraigua."
    : currentRain >= 20
    ? "🌂 Possible pluja, millor prevenir."
    : "No s'espera pluja.";

  const currMsg = currency !== "EUR"
    ? `💰 ${amount} EUR equivalen a ${converted} ${currency}.`
    : "";

  return [tempMsg, rainMsg, currMsg].filter(Boolean).join(" ");
}

function updateTravelMessage() {
  travelMessage.textContent = buildTravelMessage();
}

// =====================
// UI HELPERS
// =====================
function showLoader(show) {
  loader.classList.toggle("hidden", !show);
}

function showDashboard(show) {
  dashboard.classList.toggle("hidden", !show);
}

function showError(msg) {
  if (msg) {
    errorMsg.textContent = msg;
    errorMsg.classList.remove("hidden");
  } else {
    errorMsg.classList.add("hidden");
  }
}