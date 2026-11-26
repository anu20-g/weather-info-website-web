// Modern Meteorological Dashboard with Open-Meteo REST API
// Implements Async/Await, Fetch API, and dynamic DOM manipulation

const WMO_MAP = {
    0: { desc: "Clear Sky", icon: "☀️" },
    1: { desc: "Mainly Clear", icon: "🌤️" },
    2: { desc: "Partly Cloudy", icon: "⛅" },
    3: { desc: "Overcast", icon: "☁️" },
    45: { desc: "Foggy", icon: "🌫️" },
    48: { desc: "Depositing Rime Fog", icon: "🌫️" },
    51: { desc: "Light Drizzle", icon: "🌦️" },
    53: { desc: "Moderate Drizzle", icon: "🌧️" },
    55: { desc: "Dense Drizzle", icon: "🌧️" },
    61: { desc: "Slight Rain", icon: "🌦️" },
    63: { desc: "Moderate Rain", icon: "🌧️" },
    65: { desc: "Heavy Rain", icon: "🌧️" },
    71: { desc: "Slight Snowfall", icon: "🌨️" },
    73: { desc: "Moderate Snowfall", icon: "❄️" },
    75: { desc: "Heavy Snowfall", icon: "❄️" },
    80: { desc: "Rain Showers", icon: "🌦️" },
    81: { desc: "Heavy Rain Showers", icon: "⛈️" },
    82: { desc: "Violent Showers", icon: "⛈️" },
    95: { desc: "Thunderstorm", icon: "⚡" },
    96: { desc: "Thunderstorm with Hail", icon: "⛈️" }
};

const dom = {
    form: document.getElementById('weatherForm'),
    input: document.getElementById('cityInput'),
    chips: document.querySelectorAll('.city-chip'),
    loader: document.getElementById('loader'),
    error: document.getElementById('errorBanner'),
    card: document.getElementById('weatherCard'),
    resolvedCity: document.getElementById('resolvedCity'),
    localTime: document.getElementById('localTime'),
    weatherBadge: document.getElementById('weatherBadge'),
    weatherIcon: document.getElementById('weatherIcon'),
    tempValue: document.getElementById('tempValue'),
    conditionDesc: document.getElementById('conditionDesc'),
    apparentTemp: document.getElementById('apparentTemp'),
    humidityVal: document.getElementById('humidityVal'),
    windVal: document.getElementById('windVal'),
    precipVal: document.getElementById('precipVal'),
    forecastRow: document.getElementById('forecastRow')
};

// 1. Geocoding Fetch (Async/Await)
async function fetchCoordinates(city) {
    const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=en&format=json`;
    const response = await fetch(geoUrl);
    if (!response.ok) throw new Error(`Geocoding HTTP error: ${response.status}`);
    const data = await response.json();
    if (!data.results || data.results.length === 0) {
        throw new Error(`Location "${city}" could not be resolved. Please verify the spelling.`);
    }
    const loc = data.results[0];
    return {
        name: loc.name,
        country: loc.country || '',
        latitude: loc.latitude,
        longitude: loc.longitude,
        timezone: loc.timezone || 'auto'
    };
}

// 2. Weather Metrics Fetch (Async/Await)
async function fetchWeatherData(lat, lon, timezone) {
    const weatherUrl = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,wind_speed_10m&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=${encodeURIComponent(timezone)}`;
    const response = await fetch(weatherUrl);
    if (!response.ok) throw new Error(`Weather API HTTP error: ${response.status}`);
    return await response.json();
}

// 3. UI Update Engine
function updateDOM(location, weather) {
    const cur = weather.current;
    const daily = weather.daily;
    const info = WMO_MAP[cur.weather_code] || { desc: "Moderate Weather", icon: "🌤️" };

    dom.resolvedCity.textContent = `${location.name}, ${location.country}`;
    dom.localTime.textContent = `Reported: ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
    dom.weatherBadge.textContent = "Satellite Active";
    dom.weatherIcon.textContent = info.icon;
    dom.tempValue.textContent = Math.round(cur.temperature_2m);
    dom.conditionDesc.textContent = info.desc;

    dom.apparentTemp.textContent = `${Math.round(cur.apparent_temperature)}°C`;
    dom.humidityVal.textContent = `${cur.relative_humidity_2m}%`;
    dom.windVal.textContent = `${cur.wind_speed_10m} km/h`;
    dom.precipVal.textContent = `${cur.precipitation} mm`;

    // Populate 5-day forecast
    dom.forecastRow.innerHTML = '';
    const daysCount = Math.min(daily.time.length, 5);
    const dayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

    for (let i = 0; i < daysCount; i++) {
        const d = new Date(daily.time[i]);
        const dayLabel = i === 0 ? "Today" : dayNames[d.getDay()];
        const code = daily.weather_code[i];
        const dayInfo = WMO_MAP[code] || { desc: "Clear", icon: "🌤️" };
        const maxT = Math.round(daily.temperature_2m_max[i]);
        const minT = Math.round(daily.temperature_2m_min[i]);

        const card = document.createElement('div');
        card.className = 'forecast-card';
        card.innerHTML = `
            <div class="forecast-day">${dayLabel}</div>
            <div class="forecast-icon">${dayInfo.icon}</div>
            <div class="forecast-temp">${maxT}° / <span style="opacity:0.7">${minT}°</span></div>
        `;
        dom.forecastRow.appendChild(card);
    }

    dom.loader.classList.add('hidden');
    dom.error.classList.add('hidden');
    dom.card.classList.remove('hidden');
}

// 4. Main Query Orchestrator
async function queryWeather(city) {
    if (!city || city.trim() === '') return;

    dom.card.classList.add('hidden');
    dom.error.classList.add('hidden');
    dom.loader.classList.remove('hidden');

    try {
        const location = await fetchCoordinates(city.trim());
        const weather = await fetchWeatherData(location.latitude, location.longitude, location.timezone);
        updateDOM(location, weather);
    } catch (err) {
        console.error("Telemetry query failure:", err);
        dom.loader.classList.add('hidden');
        dom.error.textContent = `[Telemetry Alert] ${err.message}`;
        dom.error.classList.remove('hidden');
    }
}

// Event Listeners
dom.form.addEventListener('submit', (e) => {
    e.preventDefault();
    queryWeather(dom.input.value);
});

dom.chips.forEach(chip => {
    chip.addEventListener('click', () => {
        const city = chip.getAttribute('data-city');
        dom.input.value = city;
        queryWeather(city);
    });
});

// Initial boot query
queryWeather('London');
