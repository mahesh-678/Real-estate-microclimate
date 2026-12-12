# TerraScore — Real Estate Micro-Climate Scorer

A responsive React web application that evaluates a location using environmental, walkability, and natural-disaster context. Built with Vite, React, and plain CSS. No API keys are required for the public endpoints used here.

## Features

### Required task features
- Address / city / postcode search.
- Address-to-latitude/longitude geocoding.
- Live air-quality data: US AQI and PM2.5.
- Nearby amenity discovery within a 1 km radius, used as a walkability proxy.
- Natural-disaster indicators: recent nearby earthquake events and a transparent flood-screening proxy.
- Overall Location Score combining available indicator scores.
- Separate dashboard sections for environmental data, walkability, and risk indicators.
- Responsive, clean UI; loading state; graceful per-provider error handling; empty states.
- Modular code and setup/deployment documentation.

### Bonus features included
- Save / bookmark locations (browser localStorage).
- Local display-name profile (browser localStorage; demo only, not secure authentication).
- Small data visualizations and score bars.
- Responsive layout and transitions/hover states.

## Tech stack
- React + Vite
- CSS (responsive custom styling)
- Fetch API
- Open-Meteo Geocoding, Air Quality, Forecast, and Elevation APIs
- OpenStreetMap Overpass API for nearby amenities
- USGS Earthquake Catalog API

## Run locally

Requires Node.js 18+.

```bash
npm install
npm run dev
```

Open the local URL printed by Vite (normally `http://localhost:5173`).

Create a production build:

```bash
npm run build
npm run preview
```

## Deployment

### Vercel
1. Push this project to a public GitHub repository.
2. Import the repository in Vercel.
3. Framework preset: **Vite**.
4. Build command: `npm run build`.
5. Output directory: `dist`.
6. Deploy. No environment variables are required.

### Netlify
1. Import the GitHub repository in Netlify.
2. Build command: `npm run build`.
3. Publish directory: `dist`.
4. Deploy.

The included `vercel.json` and `netlify.toml` configure SPA fallback routing.

## Application flow

`User input → Open-Meteo geocoding → latitude/longitude → parallel API requests → normalize data → calculate indicator scores → weighted overall score → dashboard`

## APIs and data details

| Data | Provider | What is requested |
|---|---|---|
| Geocoding | Open-Meteo Geocoding | First matching place, coordinates, region and timezone |
| Air quality | Open-Meteo Air Quality | Current/nearest hourly US AQI and PM2.5 |
| Amenities | OpenStreetMap Overpass | Food, schools, healthcare, transit and daily-needs POIs within 1 km |
| Earthquakes | USGS Earthquake Catalog | M2.5+ events in the last 30 days within 100 km |
| Flood screening | Open-Meteo Forecast + Elevation | Next 24-hour precipitation sum and terrain elevation |

Public services can rate-limit or temporarily fail. Each API request is handled independently; the UI displays whatever data is available and reports failed providers. Overpass is a community-run service, so availability and completeness vary.

## Scoring methodology

Every indicator is normalized to 0–100, where higher is better. The overall score is a weighted average of available indicator scores; missing data is excluded and the data coverage percentage is shown.

| Indicator | Weight | Current prototype formula |
|---|---:|---|
| Air quality | 30% | `clamp(100 - (US_AQI / 300 × 100))` |
| Walkability | 30% | `clamp(amenities within 1 km / 35 × 100)` |
| Earthquake activity | 20% | `clamp(100 - event_count × 7 - strongest_magnitude × 5)` |
| Flood screening | 20% | `clamp(100 - rainfall_penalty - elevation_penalty)`; rainfall penalty is `min(65, next_24h_mm × 1.8)`, elevation penalty is 25 below 10 m and 12 below 30 m |

`clamp` limits values to the 0–100 range. The overall score is `sum(indicator_score × indicator_weight) / sum(available_indicator_weights)`.

**Interpretation and limitations:** These are transparent demonstration heuristics, not calibrated scientific risk models. Amenity density is only a walkability proxy; it does not measure sidewalk quality, crossing safety, slope, or transit frequency. Recent earthquake counts are not a forecast of seismic hazard. The flood indicator is only a short-term rainfall/elevation screening proxy and must not be presented as an official flood-risk map or property-level flood assessment. Air quality is a time-sensitive modelled feed, not a site-specific sensor reading. Verify decisions with local authorities, official hazard maps, environmental measurements, and qualified professionals.

## Project structure

```text
real-estate-microclimate/
├── index.html
├── package.json
├── vite.config.js
├── vercel.json
├── netlify.toml
├── README.md
└── src/
    ├── main.jsx
    ├── App.jsx
    ├── styles.css
    └── lib/
        ├── api.js
        └── scoring.js
```

## Notes before submission
- Run the app locally and test several addresses.
- Confirm all API providers are reachable from the network where the evaluator tests it.
- Add your own GitHub repository URL and deployed URL to this README after publishing.
- Do not describe the demo local profile as production-grade authentication.
- Do not describe the flood proxy as an authoritative flood-risk classification.
