function getWeather() {
    const city = document.getElementById('cityInput').value.trim() || 'New York';
    document.getElementById('cityName').textContent = city.toUpperCase();
    document.getElementById('temp').textContent = Math.floor(Math.random() * 15 + 15) + '°C';
    document.getElementById('cond').textContent = ['Sunny', 'Scattered Clouds', 'Light Showers'][Math.floor(Math.random() * 3)];
    document.getElementById('humidity').textContent = Math.floor(Math.random() * 30 + 50) + '%';
    document.getElementById('wind').textContent = Math.floor(Math.random() * 15 + 5) + ' km/h';
    document.getElementById('weatherReport').classList.remove('hidden');
}