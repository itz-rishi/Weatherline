const API_KEY = String(import.meta.env.VITE_OPENWEATHER_API_KEY || '').trim();
const weatherUrl = 'https://api.openweathermap.org/data/2.5/weather';

const form = document.querySelector('#search-form');
const input = document.querySelector('#city-search');
const status = document.querySelector('#app-status');
const forecastList = document.querySelector('#forecast-list');
const weatherDashboard = document.querySelector('#weather-dashboard');
const locationButton = document.querySelector('#use-location');

const iconMap = {
  '01': '☀', '02': '◒', '03': '☁', '04': '☁', '09': '☂', '10': '☂', '11': 'ϟ', '13': '❄', '50': '≋'
};

const formatTime = (unixSeconds, timezoneOffset = 0) => {
  const date = new Date((unixSeconds + timezoneOffset) * 1000);
  return new Intl.DateTimeFormat('en', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'UTC' }).format(date);
};

function setStatus(message = '', type = '') {
  status.textContent = message;
  status.className = `app-status ${type}`;
}

function getWeatherTheme(weather, currentTime, sunrise, sunset) {
  const condition = weather.main.toLowerCase();
  const code = Number(weather.id);
  const isNight = currentTime < sunrise || currentTime > sunset;
  if (isNight) return 'weather-night';
  if (condition === 'clear') return 'weather-sunny';
  if (condition === 'clouds') return 'weather-cloudy';
  if (condition === 'drizzle') return 'weather-drizzle';
  if (condition === 'rain') return 'weather-rain';
  if (condition === 'thunderstorm' || (code >= 200 && code < 300)) return 'weather-storm';
  if (condition === 'snow') return 'weather-snow';
  if (['mist', 'fog', 'haze', 'smoke', 'dust', 'sand', 'ash', 'squall', 'tornado'].includes(condition)) return 'weather-foggy';
  return 'weather-cloudy';
}

function renderWeather(data) {
  const { main, wind, weather, sys, name } = data;
  const currentWeather = weather[0];
  const theme = getWeatherTheme(currentWeather, data.dt, sys.sunrise, sys.sunset);
  const icon = iconMap[currentWeather.icon.slice(0, 2)] || '◒';
  const temperature = Math.round(main.temp);
  const sunrise = formatTime(sys.sunrise, data.timezone);
  const sunset = formatTime(sys.sunset, data.timezone);

  document.body.className = theme;
  document.querySelector('#location-name').textContent = `${name}, ${sys.country}`;
  document.querySelector('#current-icon').textContent = icon;
  document.querySelector('#current-temp').textContent = temperature;
  document.querySelector('#current-condition').textContent = currentWeather.description;
  document.querySelector('#feels-like').textContent = Math.round(main.feels_like);
  document.querySelector('#today-high').textContent = Math.round(main.temp_max);
  document.querySelector('#today-low').textContent = Math.round(main.temp_min);
  document.querySelector('#wind-speed').textContent = `${Math.round(wind.speed * 3.6)} km/h`;
  document.querySelector('#humidity').textContent = `${main.humidity}%`;
  document.querySelector('#sunrise').textContent = sunrise;
  document.querySelector('#sunset').textContent = sunset;
  document.querySelector('#daylight-note').textContent = theme === 'weather-night'
    ? 'The sky is quiet for the night.'
    : `${currentWeather.description[0].toUpperCase()}${currentWeather.description.slice(1)} with a high of ${Math.round(main.temp_max)}° today.`;
  forecastList.innerHTML = '<div class="forecast-row current-summary"><span class="forecast-day">Now</span><span class="forecast-condition"><i aria-hidden="true"></i></span><span class="forecast-temp"><b></b><span></span></span></div>';
  forecastList.querySelector('i').textContent = icon;
  forecastList.querySelector('.forecast-condition').append(currentWeather.description);
  forecastList.querySelector('b').textContent = `${temperature}°`;
  forecastList.querySelector('.forecast-temp span').textContent = `${main.humidity}% RH`;
  weatherDashboard.classList.add('is-loaded');
  document.querySelector('#updated-time').textContent = `Updated ${formatTime(data.dt, data.timezone)}`;
}

async function fetchWeather(params) {
  const response = await fetch(`${weatherUrl}?${params}`);
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    if (response.status === 401) throw new Error('OpenWeather rejected the API key. Check .env.local and restart Vite.');
    if (response.status === 404) throw new Error('City not found. Try another search.');
    throw new Error(data.message || 'Weather data is unavailable right now.');
  }
  return data;
}

// Only the latest user action may update the dashboard.
let latestRequest = 0;

async function loadWeather(query) {
  const request = ++latestRequest;
  locationButton.disabled = false;
  if (!API_KEY || API_KEY === 'YOUR_API_KEY') {
    setStatus('Add your OpenWeather key to .env.local first.', 'error');
    return;
  }
  setStatus('Reading the sky…', 'loading');
  try {
    const data = await fetchWeather(new URLSearchParams({ q: query, appid: API_KEY, units: 'metric' }));
    if (request !== latestRequest) return;
    renderWeather(data);
    setStatus('');
  } catch (error) {
    if (request !== latestRequest) return;
    setStatus(error.message || 'Something went wrong. Please try again.', 'error');
  }
}

function detectLocation() {
  if (!API_KEY || API_KEY === 'YOUR_API_KEY') {
    setStatus('Add your OpenWeather key to .env.local first.', 'error');
    return;
  }
  if (!navigator.geolocation) {
    setStatus('Unable to access your location. Please search for a city manually.', 'error');
    return;
  }

  const request = ++latestRequest;
  locationButton.disabled = true;
  setStatus('Detecting your location…', 'loading');
  navigator.geolocation.getCurrentPosition(async ({ coords }) => {
    if (request !== latestRequest) return;
    try {
      const params = new URLSearchParams({ lat: coords.latitude, lon: coords.longitude, appid: API_KEY, units: 'metric' });
      const data = await fetchWeather(params);
      if (request !== latestRequest) return;
      renderWeather(data);
      setStatus('');
    } catch (error) {
      if (request !== latestRequest) return;
      setStatus(error.message || 'Unable to load your local weather. Please search for a city manually.', 'error');
    } finally {
      if (request === latestRequest) locationButton.disabled = false;
    }
  }, (error) => {
    if (request !== latestRequest) return;
    const message = error.code === error.PERMISSION_DENIED
      ? 'Location permission was denied. Please search for a city manually.'
      : error.code === error.TIMEOUT
        ? 'Location detection timed out. Please search for a city manually.'
        : 'Unable to determine your location. Please search for a city manually.';
    setStatus(message, 'error');
    locationButton.disabled = false;
  }, { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 });
}

form.addEventListener('submit', (event) => {
  event.preventDefault();
  const query = input.value.trim();
  if (query) loadWeather(query);
  else {
    latestRequest++;
    locationButton.disabled = false;
    setStatus('Enter a city or postcode.', 'error');
  }
});

locationButton.addEventListener('click', detectLocation);
detectLocation();
