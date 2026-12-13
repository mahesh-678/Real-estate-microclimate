# 🌍 TerraScore – Real Estate Location Intelligence

**TerraScore** is a web-based location intelligence platform that evaluates the environmental conditions, nearby amenities and selected natural-disaster indicators of a location.

It combines multiple publicly available data sources to generate a composite score that helps users explore and compare locations before making real-estate and location-related decisions.

---

## 📌 Project Overview

Choosing a suitable location involves considering more than just property prices. Environmental quality, accessibility to essential services and potential natural hazards can all influence the suitability of a location.

TerraScore brings these indicators together in a single interactive dashboard.

Users can search for a city or location and receive an analysis across four major dimensions:

- Air Quality
- Walkability and Nearby Amenities
- Recent Earthquake Activity
- Preliminary Flood Screening

Each indicator receives an individual score, which contributes to an overall TerraScore Composite Index.

---

## 🔄 Application Flow

1. Input: User enters a city or location.
2. Geocoding: Open-Meteo Geocoding API converts the location into coordinates.
3. API Integration: The application fetches air quality, nearby amenities, earthquake activity, rainfall and elevation data.
4. Processing: The scoring module calculates individual indicator scores and the weighted composite TerraScore.
5. Output: The dashboard displays individual scores, the overall score, data completeness and location information.

## ✨ Key Features

| Feature | Description |
|---|---|
| Location Search | Search and analyze locations using geographic search. |
| Air Quality Analysis | Retrieves air quality information, including AQI and particulate matter data. |
| Walkability Analysis | Evaluates nearby amenities and category diversity. |
| Earthquake Monitoring | Retrieves recent earthquake activity near the selected location. |
| Flood Screening | Uses recent rainfall and elevation as preliminary screening indicators. |
| Composite Scoring | Combines the four indicators into an overall score out of 100. |
| Data Coverage | Indicates how much of the scoring data is available. |
| Saved Locations | Save locations for convenient access and comparison. |
| Interactive Dashboard | Displays location information, scores and environmental indicators. |
| Multi-location Analysis | Supports analysis of locations across different countries. |

---

## 🧮 Scoring Methodology

TerraScore uses a weighted scoring model to combine four indicators.

### Indicator Weights

| Indicator | Weight |
|---|---:|
| Air Quality | 35% |
| Walkability | 30% |
| Recent Earthquake Activity | 15% |
| Preliminary Flood Screening | 20% |
| **Total** | **100%** |

### 1. Air Quality Score

Air quality scoring is based on the US Air Quality Index (AQI).

Lower AQI values receive higher scores, while higher AQI values receive lower scores.

### 2. Walkability Score

Walkability considers the availability and diversity of nearby amenities.

The application considers five categories:

- Food and Cafés
- Education
- Healthcare
- Transit
- Daily Needs

The score combines:

- Category Diversity: 50%
- Amenity Density: 50%

Amenity density uses logarithmic scaling to reduce the influence of extremely high amenity counts.

### 3. Recent Earthquake Activity Score

This indicator uses recent earthquake activity and the magnitude of the strongest recorded event.

The score decreases as recorded activity and earthquake magnitude increase.

**Important:** This indicator represents recent activity only. It does not predict future earthquakes or measure long-term seismic hazard.

### 4. Preliminary Flood Screening Score

Flood screening uses:

- Recent 24-hour precipitation
- Location elevation

Rainfall and elevation contribute penalties to the preliminary screening score.

This is a simplified screening proxy, not an official flood-risk classification or flood prediction.

### Overall TerraScore

The overall score is calculated using a weighted average of the available indicators.

If an indicator is unavailable, its weight is excluded and the remaining available weights are normalized.

The dashboard also reports data completeness to show how much of the intended scoring information was available.

---

## 🌐 Data Sources and APIs

TerraScore integrates publicly available APIs and geographic data services.

| Data Source | Purpose |
|---|---|
| Open-Meteo Geocoding API | Location search and coordinates |
| Open-Meteo Air Quality API | Air quality and AQI information |
| Open-Meteo Forecast API | Recent precipitation information |
| Open-Meteo Elevation API | Location elevation |
| OpenStreetMap Overpass API | Nearby amenities and points of interest |
| USGS Earthquake API | Recent earthquake information |

These integrations allow TerraScore to retrieve location-specific information without requiring users to manually enter environmental data.

API availability may vary depending on the external service.

---

## 🛠️ Technology Stack

| Technology | Purpose |
|---|---|
| React | Frontend application |
| Vite | Development server and production build |
| JavaScript | Application logic and scoring algorithms |
| HTML5 | Application structure |
| CSS3 | Styling and responsive dashboard |
| Open-Meteo | Environmental data |
| OpenStreetMap | Geographic amenities data |
| USGS | Earthquake information |
| Git and GitHub | Version control and source-code hosting |
| Vercel | Application deployment and hosting |

---

## 📂 Project Structure

```text
real-estate-microclimate/
│
├── public/
│
├── src/
│   ├── lib/
│   │   ├── api.js
│   │   └── scoring.js
│   │
│   ├── App.jsx
│   ├── main.jsx
│   └── styles.css
│
├── index.html
├── package.json
├── package-lock.json
├── vite.config.js
└── README.md
```

---

## 🚀 Getting Started

Follow these instructions to run TerraScore locally.

### Prerequisites

Install the following:

- Node.js
- npm
- Git

### 1. Clone the Repository

```bash
git clone https://github.com/mahesh-678/Real-estate-microclimate.git
```

### 2. Navigate to the Project Directory

```bash
cd Real-estate-microclimate
```

If the application files are inside a nested project directory, navigate into that directory before continuing.

### 3. Install Dependencies

```bash
npm install
```

### 4. Start the Development Server

```bash
npm run dev
```

Open the local URL displayed in your terminal, usually:

```text
http://localhost:5173
```

### 5. Build for Production

```bash
npm run build
```

### 6. Preview the Production Build

```bash
npm run preview
```

---

## 🧪 Testing and Validation

TerraScore has been tested using multiple international locations.

Initial testing locations include:

| Location | Country |
|---|---|
| Coimbatore | India |
| Bengaluru | India |
| Chennai | India |
| Hiroshima | Japan |
| Singapore | Singapore |
| Tokyo | Japan |

Testing covers:

- Location search and geocoding
- Environmental data retrieval
- Nearby amenity retrieval
- Earthquake information retrieval
- Flood screening data
- Composite score calculation
- Data availability and coverage
- Production build verification

The production build was successfully generated using Vite.

---

## ⚠️ Limitations and Disclaimers

TerraScore is an exploratory location intelligence tool. Its scores are simplified indicators intended to support preliminary location research.

- Air quality values depend on the availability and coverage of the underlying environmental data.
- Amenity counts depend on OpenStreetMap data completeness and tagging.
- Amenity availability does not directly measure pedestrian accessibility, road safety or walking distance.
- Recent earthquake activity is not a measure of long-term seismic hazard.
- Flood screening uses rainfall and elevation proxies and does not replace official flood maps or hydrological assessments.
- The overall TerraScore is a heuristic composite index, not a scientifically certified property valuation or safety rating.

Users should consult authoritative local sources before making real-estate, financial or safety-related decisions.

---

## 🔮 Future Enhancements

Potential future improvements include:

- Integration of official flood hazard datasets.
- Historical environmental trend analysis.
- Improved pedestrian accessibility analysis using road networks.
- More detailed seismic hazard information.
- Location comparison and downloadable reports.
- Improved API reliability and caching.
- Additional environmental and infrastructure indicators.

---

## 👨‍💻 Author

**Mahesh Raj**

Computer Science and Engineering Student

### Project Repository

[TerraScore – GitHub](https://github.com/mahesh-678/Real-estate-microclimate)

---
## 🌐 Live Demo

**Try TerraScore here:** https://terrascore-orpin.vercel.app/