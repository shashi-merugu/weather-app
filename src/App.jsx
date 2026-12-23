
import { useState, useEffect } from "react";
import "./App.css";

// Default cities
const cities = [
  "Hyderabad",
  "Delhi",
  "Mumbai",
  "Karimnagar",
  "Warangal",
  "Goa"
];

// Weather condition
function getWeatherCondition(code) {
  if (code === 0) return "Clear Sky ☀️";
  if ([1, 2, 3].includes(code)) return "Cloudy 🌤️";
  if ([45, 48].includes(code)) return "Foggy 🌫️";
  if ([51, 53, 55, 61, 63, 65].includes(code)) return "Rainy 🌧️";
  if ([71, 73, 75].includes(code)) return "Snowy ❄️";
  if ([95, 96, 99].includes(code)) return "Thunderstorm ⛈️";

  return "Unknown";
}

// Get weather for a city
async function getWeather(city) {
  // First API: Get city coordinates
  const geoResponse = await fetch(
    `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=en&format=json`
  );

  if (!geoResponse.ok) {
    throw new Error("Unable to search for this city");
  }

  const geoData = await geoResponse.json();

  if (!geoData.results || geoData.results.length === 0) {
    throw new Error("City not found");
  }

  const { latitude, longitude, name, country } = geoData.results[0];

  // Second API: Get weather information
  const weatherResponse = await fetch(
    `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m&timezone=auto`
  );

  if (!weatherResponse.ok) {
    throw new Error("Unable to fetch weather data");
  }

  const weatherData = await weatherResponse.json();

  return {
    name,
    country,
    temperature: weatherData.current.temperature_2m,
    humidity: weatherData.current.relative_humidity_2m,
    feelsLike: weatherData.current.apparent_temperature,
    windSpeed: weatherData.current.wind_speed_10m,
    condition: getWeatherCondition(
      weatherData.current.weather_code
    )
  };
}

function App() {
  const [weatherList, setWeatherList] = useState([]);
  const [city, setCity] = useState("");
  const [searchWeather, setSearchWeather] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Load six default cities
  useEffect(() => {
    async function loadCities() {
      const results = await Promise.allSettled(
        cities.map((cityName) => getWeather(cityName))
      );

      setWeatherList(
        results
          .filter((result) => result.status === "fulfilled")
          .map((result) => result.value)
      );
    }

    loadCities();
  }, []);

  // Search any city
  async function searchCity() {
    if (!city.trim()) {
      setError("Please enter a city name");
      setSearchWeather(null);
      return;
    }

    setLoading(true);
    setError("");
    setSearchWeather(null);

    try {
      const data = await getWeather(city.trim());
      setSearchWeather(data);
    } catch (err) {
      setError(err.message || "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  // Display weather card
  function WeatherCard({ data }) {
    return (
      <div className="weather-card">
        <h2>{data.name}</h2>
        <p>{data.country}</p>

        <h1>{data.temperature}°C</h1>

        <h3>{data.condition}</h3>

        <div className="weather-details">
          <p>💧 Humidity: {data.humidity}%</p>
          <p>🌬️ Wind: {data.windSpeed} km/h</p>
          <p>🌡️ Feels Like: {data.feelsLike}°C</p>
        </div>
      </div>
    );
  }

  return (
    <div className="app">
      <h1>🌤️ Weather Application</h1>

      <p className="subtitle">
        Check weather information of different cities
      </p>

      {/* Search Section */}
      <div className="search-box">
        <input
          type="text"
          placeholder="Enter city name..."
          value={city}
          onChange={(e) => setCity(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") searchCity();
          }}
        />

        <button onClick={searchCity} disabled={loading}>
          {loading ? "Searching..." : "Search"}
        </button>
      </div>

      {error && <p className="error">{error}</p>}

      {/* Search Result */}
      {searchWeather && (
        <section>
          <h2>Search Result</h2>
          <div className="weather-container">
            <WeatherCard data={searchWeather} />
          </div>
        </section>
      )}

      {/* Default Cities */}
      <h2>Weather of Indian Cities</h2>

      {weatherList.length === 0 ? (
        <p>Loading city weather...</p>
      ) : (
        <div className="weather-container">
          {weatherList.map((data) => (
            <WeatherCard key={data.name} data={data} />
          ))}
        </div>
      )}
    </div>
  );
}

export default App;
