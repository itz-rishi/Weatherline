# Weatherline

Weatherline is a Vite-powered weather dashboard for checking current conditions, daylight times, and local weather details.

## Features

- Search for weather by city, region, country, or postcode
- Detect weather for your current location
- View temperature, feels-like temperature, high and low, wind, and humidity
- View sunrise and sunset times
- Adapts the visual theme to the current weather and time of day

## Requirements

- Node.js 18 or newer
- An OpenWeather API key

## Setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Create a file named `.env.local` in the project root:

   ```env
   VITE_OPENWEATHER_API_KEY=your_openweather_api_key
   ```

   Keep this file private. It is excluded from Git by `.gitignore`.

## Development

Start the local development server:

```bash
npm run dev
```

Open the local URL printed by Vite in your browser. Location-based weather requires browser permission.

## Production build

Create a production build:

```bash
npm run build
```

Preview the production build locally:

```bash
npm run preview
```

Weather data is provided by [OpenWeather](https://openweathermap.org/).