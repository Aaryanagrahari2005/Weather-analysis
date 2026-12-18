const cityInput = document.getElementById("cityInput");
const searchBtn = document.getElementById("searchBtn");
const suggestions = document.getElementById("suggestions");
const message = document.getElementById("message");

let selectedCity = null;
let debounceTimer;

document.getElementById("currentDate").textContent =
    new Date().toLocaleDateString("en-US", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric"
    });


cityInput.addEventListener("input", () => {

    clearTimeout(debounceTimer);

    selectedCity = null;

    const city = cityInput.value.trim();

    suggestions.innerHTML = "";

    if (city.length < 2) return;

    debounceTimer = setTimeout(() => {
        findCities(city);
    }, 400);

});


async function findCities(city) {

    try {

        const url =
            `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=5&language=en&format=json`;

        const response = await fetch(url);

        if (!response.ok) {
            throw new Error("City search failed");
        }

        const data = await response.json();

        suggestions.innerHTML = "";

        if (!data.results || data.results.length === 0) {
            message.textContent = "No matching cities found.";
            return;
        }

        message.textContent = "";

        data.results.forEach(location => {

            const option = document.createElement("button");

            option.textContent =
                `${location.name}, ${location.admin1 ? location.admin1 + ", " : ""}${location.country}`;

            option.addEventListener("click", () => {

                selectedCity = location;

                cityInput.value =
                    `${location.name}, ${location.country}`;

                suggestions.innerHTML = "";

                getWeather(location);

            });

            suggestions.appendChild(option);

        });

    } catch (error) {

        message.textContent = "Unable to search cities.";

    }

}


// =====================================
// SEARCH BUTTON AND ENTER KEY
// =====================================

searchBtn.addEventListener("click", searchWeather);

cityInput.addEventListener("keydown", event => {

    if (event.key === "Enter") {
        searchWeather();
    }

    if (event.key === "Escape") {
        suggestions.innerHTML = "";
    }

});


async function searchWeather() {

    const city = cityInput.value.trim();

    if (!city) {

        message.textContent = "Please enter a city name.";

        return;

    }

    suggestions.innerHTML = "";

    if (selectedCity) {

        getWeather(selectedCity);

    } else {

        await findAndLoadCity(city);

    }

}


// =====================================
// FIND CITY
// =====================================

async function findAndLoadCity(city) {

    try {

        message.textContent = "Searching for city...";

        const url =
            `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=en&format=json`;

        const response = await fetch(url);

        if (!response.ok) {
            throw new Error("Search failed");
        }

        const data = await response.json();

        if (!data.results || data.results.length === 0) {

            message.textContent =
                "City not found. Please try another city.";

            return;

        }

        selectedCity = data.results[0];

        getWeather(selectedCity);

    } catch (error) {

        message.textContent =
            "Unable to find city. Check your internet connection.";

    }

}


// =====================================
// WEATHER CONDITION
// =====================================

function getWeatherCondition(code) {

    if (code === 0) return "Clear Sky";

    if ([1, 2, 3].includes(code)) return "Partly Cloudy";

    if ([45, 48].includes(code)) return "Foggy";

    if ([51, 53, 55, 56, 57].includes(code))
        return "Drizzle";

    if ([61, 63, 65, 66, 67].includes(code))
        return "Rainy";

    if ([71, 73, 75, 77].includes(code))
        return "Snowy";

    if ([80, 81, 82].includes(code))
        return "Rain Showers";

    if ([85, 86].includes(code))
        return "Snow Showers";

    if ([95, 96, 99].includes(code))
        return "Thunderstorm";

    return "Unknown";

}


// =====================================
// WEATHER ICON
// =====================================

function getWeatherIcon(code) {

    if (code === 0) return "sun";

    if ([1, 2].includes(code)) return "cloud-sun";

    if (code === 3) return "cloud";

    if ([45, 48].includes(code)) return "cloud-fog";

    if (
        [51, 53, 55, 56, 57,
            61, 63, 65, 66, 67,
            80, 81, 82
        ].includes(code)
    ) return "cloud-rain";

    if ([71, 73, 75, 77, 85, 86].includes(code))
        return "cloud-snow";

    if ([95, 96, 99].includes(code))
        return "cloud-lightning";

    return "cloud";

}




async function getWeather(location) {

    try {

        message.textContent = "Loading weather data...";

        searchBtn.disabled = true;

        const url =
            `https://api.open-meteo.com/v1/forecast?latitude=${location.latitude}&longitude=${location.longitude}&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,wind_speed_10m,pressure_msl&hourly=temperature_2m,precipitation_probability,weather_code,visibility&daily=weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset&forecast_days=7&timezone=auto`;

        const response = await fetch(url);

        if (!response.ok) {
            throw new Error("Weather data unavailable");
        }

        const data = await response.json();

        if (!data.current || !data.daily || !data.hourly) {
            throw new Error("Incomplete weather data");
        }

        updateCurrentWeather(location, data);

        updateHourlyForecast(data);

        updateWeeklyForecast(data);

        message.textContent = "";

    } catch (error) {

        message.textContent =
            "Unable to load weather. Please try again.";

        console.error(error);

    } finally {

        searchBtn.disabled = false;

    }

}


// =====================================
// UPDATE CURRENT WEATHER
// =====================================

function updateCurrentWeather(location, data) {

    const weather = data.current;

    document.getElementById("cityName").textContent =
        location.name;

    document.getElementById("countryName").textContent =
        `${location.admin1 ? location.admin1 + ", " : ""}${location.country}`;

    document.getElementById("temperature").textContent =
        `${Math.round(weather.temperature_2m)}°C`;

    document.getElementById("condition").textContent =
        getWeatherCondition(weather.weather_code);

    document.getElementById("feelsLike").textContent =
        `${Math.round(weather.apparent_temperature)}°C`;

    document.getElementById("humidity").textContent =
        `${weather.relative_humidity_2m}%`;

    document.getElementById("wind").textContent =
        `${Math.round(weather.wind_speed_10m)} km/h`;

    document.getElementById("pressure").textContent =
        `${Math.round(weather.pressure_msl)} hPa`;

    const hourly = data.hourly;

    const currentIndex = getCurrentHourIndex(data);

    const visibility = hourly.visibility[currentIndex];

    document.getElementById("visibility").textContent =
        visibility != null ?
        `${(visibility / 1000).toFixed(1)} km` :
        "N/A";

    document.getElementById("sunrise").textContent =
        formatTime(data.daily.sunrise[0]);

    document.getElementById("sunset").textContent =
        formatTime(data.daily.sunset[0]);

    document.getElementById("weatherDescription").textContent =
        `Wind ${Math.round(weather.wind_speed_10m)} km/h · Humidity ${weather.relative_humidity_2m}%`;

    const icon = getWeatherIcon(weather.weather_code);

    document.getElementById("mainIcon").innerHTML =
        `<i data-lucide="${icon}"></i>`;

    lucide.createIcons();

}


// =====================================
// FIND CURRENT HOURLY INDEX
// =====================================

function getCurrentHourIndex(data) {

    const currentTime = data.current.time;

    let index = data.hourly.time.findIndex(time =>
        time.slice(0, 13) === currentTime.slice(0, 13)
    );

    if (index === -1) {
        index = data.hourly.time.findIndex(time =>
            time >= currentTime
        );
    }

    return Math.max(index, 0);

}


// =====================================
// FORMAT TIME
// =====================================

function formatTime(dateString) {

    if (!dateString) return "N/A";

    return dateString.split("T")[1];

}


// =====================================
// HOURLY FORECAST
// =====================================

function updateHourlyForecast(data) {

    const container =
        document.getElementById("hourlyForecast");

    container.innerHTML = "";

    const hourly = data.hourly;

    const startIndex = getCurrentHourIndex(data);

    const endIndex = Math.min(
        startIndex + 8,
        hourly.time.length
    );

    for (let i = startIndex; i < endIndex; i++) {

        const time = hourly.time[i];

        const hour = time.split("T")[1];

        const icon = getWeatherIcon(
            hourly.weather_code[i]
        );

        const temperature = Math.round(
            hourly.temperature_2m[i]
        );

        const item = document.createElement("div");

        item.className = "hourly-item";

        item.innerHTML = `
            <p>${hour}</p>

            <i data-lucide="${icon}"></i>

            <h3>${temperature}°C</h3>
        `;

        container.appendChild(item);

    }

    lucide.createIcons();

}


// =====================================
// 7 DAY FORECAST
// =====================================

function updateWeeklyForecast(data) {

    const container =
        document.getElementById("weeklyForecast");

    container.innerHTML = "";

    const daily = data.daily;

    for (let i = 0; i < daily.time.length; i++) {

        const date = new Date(
            daily.time[i] + "T12:00:00"
        );

        const day = date.toLocaleDateString(
            "en-US", { weekday: "long" }
        );

        const condition = getWeatherCondition(
            daily.weather_code[i]
        );

        const icon = getWeatherIcon(
            daily.weather_code[i]
        );

        const maxTemp = Math.round(
            daily.temperature_2m_max[i]
        );

        const minTemp = Math.round(
            daily.temperature_2m_min[i]
        );

        const item = document.createElement("div");

        item.className = "weekly-item";

        item.innerHTML = `
            <div class="weekly-day">${day}</div>

            <div class="weekly-condition">
                <i data-lucide="${icon}"></i>
                <span>${condition}</span>
            </div>

            <div class="weekly-temp">
                ${maxTemp}° / ${minTemp}°
            </div>
        `;

        container.appendChild(item);

    }

    lucide.createIcons();

}


// =====================================
// CLOSE SUGGESTIONS ON OUTSIDE CLICK
// =====================================

document.addEventListener("click", event => {

    if (!event.target.closest(".search-wrapper")) {
        suggestions.innerHTML = "";
    }

});


// =====================================
// DEFAULT CITY
// =====================================

findAndLoadCity("New Delhi");


// INITIALIZE ICONS

lucide.createIcons();