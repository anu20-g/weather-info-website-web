// AeroWeather Observatory Logic with Open-Meteo REST API
// Clean SVGs, Async/Await Fetch, Real-time DOM mutations

const SVG_ICONS = {
    clear: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>',
    cloudy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z"/></svg>',
    rain: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M16 13v8M8 13v8M12 15v8M20 16.58A5 5 0 0 0 18 7h-1.26A8 8 0 1 0 4 15.25"/></svg>',
    snow: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="12" y1="2" x2="12" y2="22"/><line x1="2" y1="12" x2="22" y2="12"/><line x1="4.93" y1="4.93" x2="19.07" y2="19.07"/><line x1="19.07" y1="4.93" x2="4.93" y2="19.07"/></svg>',
    thunder: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>'
};

function getConditionInfo(code) {
    if (code === 0) return { desc: "Clear Sky", icon: SVG_ICONS.clear };
    if ([1, 2, 3].includes(code)) return { desc: "Partly Cloudy", icon: SVG_ICONS.cloudy };
    if ([45, 48].includes(code)) return { desc: "Atmospheric Fog", icon: SVG_ICONS.cloudy };
    if ([51, 53, 55, 61, 63, 65, 80, 81, 82].includes(code)) return { desc: "Precipitation / Rain", icon: SVG_ICONS.rain };
    if ([71, 73, 75].includes(code)) return { desc: "Snowfall", icon: SVG_ICONS.snow };
    if ([95, 96, 99].includes(code)) return { desc: "Thunderstorm", icon: SVG_ICONS.thunder };
    return { desc: "Fair Conditions", icon: SVG_ICONS.cloudy };
}

const dom = {
    form: document.getElementById('searchForm'),
    input: document.getElementById('searchInput'),
    pills: document.querySelectorAll('.city-pill'),
    alert: document.getElementById('statusAlert'),
    cityName: document.getElementById('cityName'),
    localTime: document.getElementById('localTime'),
    conditionBadge: document.getElementById('conditionBadge'),
    weatherIconContainer: document.getElementById('weatherIconContainer'),
    currentTemp: document.getElementById('currentTemp'),
    todayMax: document.getElementById('todayMax'),
    todayMin: document.getElementById('todayMin'),
    todayPrecip: document.getElementById('todayPrecip'),
    hourlyTrack: document.getElementById('hourlyTrack'),
    windSpeed: document.getElementById('windSpeed'),
    humidityVal: document.getElementById('humidityVal'),
    humidityBar: document.getElementById('humidityBar'),
    apparentTempVal: document.getElementById('apparentTempVal'),
    weeklyRows: document.getElementById('weeklyRows')
};

async function fetchCityCoordinates(city) {
    const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=en&format=json`;
    const res = await fetch(url);
    if (!res.ok) throw new Error("Geocoding service unavailable.");
    const data = await res.json();
    if (!data.results || data.results.length === 0) throw new Error(`Location "${city}" was not found.`);
    return data.results[0];
}

async function fetchTelemetry(lat, lon, timezone) {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,wind_speed_10m&hourly=temperature_2m,weather_code&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum&timezone=${encodeURIComponent(timezone || 'auto')}`;
    const res = await fetch(url);
    if (!res.ok) throw new Error("Atmospheric telemetry endpoint failed.");
    return await res.json();
}

function renderUI(cityRecord, data) {
    const cur = data.current;
    const daily = data.daily;
    const hourly = data.hourly;
    const info = getConditionInfo(cur.weather_code);

    dom.cityName.textContent = `${cityRecord.name}, ${cityRecord.country_code || ''}`;
    dom.localTime.textContent = `Observatory Time: ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
    dom.conditionBadge.textContent = info.desc;
    dom.weatherIconContainer.innerHTML = info.icon;
    dom.currentTemp.textContent = Math.round(cur.temperature_2m);

    dom.todayMax.textContent = `${Math.round(daily.temperature_2m_max[0])}°`;
    dom.todayMin.textContent = `${Math.round(daily.temperature_2m_min[0])}°`;
    dom.todayPrecip.textContent = `${daily.precipitation_sum[0]} mm`;

    dom.windSpeed.textContent = cur.wind_speed_10m.toFixed(1);
    dom.humidityVal.textContent = cur.relative_humidity_2m;
    dom.humidityBar.style.width = `${cur.relative_humidity_2m}%`;
    dom.apparentTempVal.textContent = Math.round(cur.apparent_temperature);

    // Hourly forecast (next 12 hours)
    dom.hourlyTrack.innerHTML = '';
    const nowHour = new Date().getHours();
    for (let i = 0; i < 12; i++) {
        const hourIdx = (nowHour + i) % 24;
        const timeStr = `${hourIdx.toString().padStart(2, '0')}:00`;
        const temp = Math.round(hourly.temperature_2m[hourIdx]);
        const hInfo = getConditionInfo(hourly.weather_code[hourIdx]);

        const col = document.createElement('div');
        col.className = 'hourly-col';
        col.innerHTML = `
            <span class="h-time">${i === 0 ? 'Now' : timeStr}</span>
            <span class="h-icon">${hInfo.icon}</span>
            <span class="h-temp">${temp}&deg;</span>
        `;
        dom.hourlyTrack.appendChild(col);
    }

    // 7-day forecast
    dom.weeklyRows.innerHTML = '';
    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const totalDays = Math.min(daily.time.length, 7);

    for (let i = 0; i < totalDays; i++) {
        const d = new Date(daily.time[i]);
        const dayName = i === 0 ? 'Today' : days[d.getDay()];
        const wInfo = getConditionInfo(daily.weather_code[i]);
        const max = Math.round(daily.temperature_2m_max[i]);
        const min = Math.round(daily.temperature_2m_min[i]);

        const row = document.createElement('div');
        row.className = 'week-row';
        row.innerHTML = `
            <div class="week-day">${dayName}</div>
            <div class="week-icon">${wInfo.icon}</div>
            <div class="temp-bar-wrap">
                <div class="temp-bar-fill" style="width: ${Math.min(100, Math.max(20, (max + 10) * 2))}%"></div>
            </div>
            <div class="week-range">${min}&deg; / <b>${max}&deg;</b></div>
        `;
        dom.weeklyRows.appendChild(row);
    }

    dom.alert.classList.add('hidden');
}

async function loadCity(city) {
    try {
        dom.alert.classList.add('hidden');
        const loc = await fetchCityCoordinates(city);
        const data = await fetchTelemetry(loc.latitude, loc.longitude, loc.timezone);
        renderUI(loc, data);
    } catch (err) {
        dom.alert.textContent = `[Telemetry Error] ${err.message}`;
        dom.alert.classList.remove('hidden');
    }
}

// Event bindings
dom.form.addEventListener('submit', (e) => {
    e.preventDefault();
    const q = dom.input.value.trim();
    if (q) loadCity(q);
});

dom.pills.forEach(pill => {
    pill.addEventListener('click', () => {
        dom.pills.forEach(p => p.classList.remove('active'));
        pill.classList.add('active');
        loadCity(pill.dataset.city);
    });
});

// Boot query
loadCity('Tokyo');
