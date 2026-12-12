// ============================================
// TERRASCORE - API INTEGRATION
// ============================================

const OPEN_METEO = 'https://api.open-meteo.com';

const GEOCODING_API =
  'https://geocoding-api.open-meteo.com';

const AIR_QUALITY_API =
  'https://air-quality-api.open-meteo.com';

const OVERPASS_ENDPOINTS = [
  'https://ovp.dresel.systems/api-as/interpreter',
  'https://overpass.private.coffee/api/interpreter',
  'https://overpass-api.de/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter'
];

const REQUEST_TIMEOUT = 20000;
const MAX_RETRIES = 2;


// ============================================
// GENERIC API REQUEST WITH RETRIES
// ============================================

async function fetchJson(url, options = {}) {
  let lastError;

  for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
    const controller = new AbortController();

    const timeout = setTimeout(
      () => controller.abort(),
      REQUEST_TIMEOUT
    );

    try {
      const response = await fetch(url, {
        ...options,
        signal: controller.signal
      });

      if (!response.ok) {
        throw new Error(
          `Data provider returned HTTP ${response.status}`
        );
      }

      const contentType =
        response.headers.get('content-type') || '';

      if (
        !contentType.includes('application/json') &&
        !contentType.includes('geo+json')
      ) {
        throw new Error(
          'Provider returned an unexpected response format.'
        );
      }

      return await response.json();

    } catch (error) {
      lastError = error;

      if (attempt < MAX_RETRIES) {
        await new Promise(resolve =>
          setTimeout(resolve, 1000 * (attempt + 1))
        );
      }

    } finally {
      clearTimeout(timeout);
    }
  }

  if (lastError?.name === 'AbortError') {
    throw new Error('Request timed out. Please try again.');
  }

  throw lastError || new Error('Unable to fetch data.');
}


// ============================================
// 1. GEOCODING
// ============================================

export async function geocodeAddress(address) {

  const url = new URL(
    `${GEOCODING_API}/v1/search`
  );

  url.search = new URLSearchParams({
    name: address,
    count: '5',
    language: 'en',
    format: 'json'
  });

  const data = await fetchJson(url.toString());

  if (!data.results?.length) {
    throw new Error(
      'No matching location found. Try a nearby city, postcode, or a more specific address.'
    );
  }

  const place = data.results[0];

  return {
    latitude: place.latitude,
    longitude: place.longitude,

    name: [
      place.name,
      place.admin1,
      place.country
    ].filter(Boolean).join(', '),

    country: place.country,

    timezone: place.timezone || 'auto'
  };
}


// ============================================
// 2. AIR QUALITY
// ============================================

export async function getAirQuality({
  latitude,
  longitude
}) {

  const url = new URL(
    `${AIR_QUALITY_API}/v1/air-quality`
  );

  url.search = new URLSearchParams({
    latitude,
    longitude,
    hourly: 'us_aqi,pm2_5',
    forecast_days: '1',
    timezone: 'auto'
  });

  const data = await fetchJson(url.toString());

  const times = data.hourly?.time || [];
  const aqiValues = data.hourly?.us_aqi || [];
  const pmValues = data.hourly?.pm2_5 || [];

  if (!times.length) {
    throw new Error(
      'Air quality information is unavailable.'
    );
  }

  const now = new Date();

  let index = times.findIndex(
    time => new Date(time) >= now
  );

  if (index < 0) {
    index = Math.max(0, times.length - 1);
  }

  return {
    aqi: aqiValues[index] ?? null,
    pm25: pmValues[index] ?? null,
    time: times[index] ?? null
  };
}


// ============================================
// 3. NEARBY AMENITIES
// ============================================

// ============================================
// 3. NEARBY AMENITIES - IMPROVED VERSION
// ============================================

export async function getAmenities({
  latitude,
  longitude
}) {

  const query = `
    [out:json][timeout:25];

    (
      node(around:1000,${latitude},${longitude})
        [amenity~"^(restaurant|cafe|school|hospital|pharmacy|bank|library|marketplace|bus_station|clinic)$"];

      way(around:1000,${latitude},${longitude})
        [amenity~"^(restaurant|cafe|school|hospital|pharmacy|bank|library|marketplace|bus_station|clinic)$"];

      relation(around:1000,${latitude},${longitude})
        [amenity~"^(restaurant|cafe|school|hospital|pharmacy|bank|library|marketplace|bus_station|clinic)$"];
    );

    out center tags;
  `;

  const counts = {
    food: 0,
    education: 0,
    healthcare: 0,
    transit: 0,
    dailyNeeds: 0
  };

  let lastError = null;

  // Try every available Overpass server
  for (const endpoint of OVERPASS_ENDPOINTS) {

    for (let attempt = 1; attempt <= 2; attempt++) {

      const controller = new AbortController();

      const timeout = setTimeout(
        () => controller.abort(),
        30000
      );

      try {

        console.log(
          `Trying Overpass: ${endpoint} | Attempt ${attempt}`
        );

        const response = await fetch(endpoint, {
          method: 'POST',

          headers: {
            'Content-Type':
              'application/x-www-form-urlencoded;charset=UTF-8',

            'Accept': 'application/json'
          },

          body: new URLSearchParams({
            data: query
          }),

          signal: controller.signal
        });

        if (!response.ok) {
          throw new Error(
            `HTTP ${response.status}: ${response.statusText}`
          );
        }

        const responseText = await response.text();

        // Detect XML or HTML responses
        const trimmedResponse = responseText.trim();

        if (
          trimmedResponse.startsWith('<?xml') ||
          trimmedResponse.startsWith('<') ||
          trimmedResponse.startsWith('<!DOCTYPE')
        ) {
          throw new Error(
            'Server returned XML or HTML instead of JSON.'
          );
        }

        let data;

        try {
          data = JSON.parse(responseText);
        } catch {
          throw new Error(
            'Invalid JSON response from Overpass.'
          );
        }

        if (!Array.isArray(data.elements)) {
          throw new Error(
            'Invalid amenities response.'
          );
        }

        // Count amenities without duplicates
        const seen = new Set();

        for (const item of data.elements) {

          const uniqueId = `${item.type}-${item.id}`;

          if (seen.has(uniqueId)) continue;

          seen.add(uniqueId);

          const amenity = item.tags?.amenity;

          if (
            ['restaurant', 'cafe'].includes(amenity)
          ) {
            counts.food++;
          }

          else if (amenity === 'school') {
            counts.education++;
          }

          else if (
            ['hospital', 'pharmacy', 'clinic'].includes(amenity)
          ) {
            counts.healthcare++;
          }

          else if (amenity === 'bus_station') {
            counts.transit++;
          }

          else if (
            ['bank', 'library', 'marketplace'].includes(amenity)
          ) {
            counts.dailyNeeds++;
          }
        }

        const total = Object.values(counts).reduce(
          (sum, value) => sum + value,
          0
        );

        console.log(
          `Amenities successfully loaded: ${total}`
        );

        return {
          counts,
          total
        };

      } catch (error) {

        lastError = error;

        console.warn(
          `Overpass attempt failed: ${error.message}`
        );

        if (attempt < 2) {
          await new Promise(resolve =>
            setTimeout(resolve, 1500)
          );
        }

      } finally {

        clearTimeout(timeout);

      }
    }
  }

  // All servers failed
  throw new Error(
    `Nearby amenities unavailable: ${
      lastError?.message || 'All Overpass servers failed.'
    }`
  );
}


// ============================================
// 4. EARTHQUAKE ACTIVITY
// ============================================

export async function getEarthquakeRisk({
  latitude,
  longitude
}) {

  const endDate = new Date();

  const startDate = new Date(
    Date.now() - 30 * 24 * 60 * 60 * 1000
  );

  const url =
    'https://earthquake.usgs.gov/fdsnws/event/1/query?' +

    new URLSearchParams({
      format: 'geojson',

      starttime: startDate.toISOString().slice(0, 10),

      endtime: endDate.toISOString().slice(0, 10),

      minmagnitude: '2.5',

      latitude,

      longitude,

      maxradiuskm: '100',

      orderby: 'time-asc',

      limit: '200'
    });

  const data = await fetchJson(url);

  const events = (data.features || []).map(feature => {

    const coordinates =
      feature.geometry.coordinates;

    return {
      id: feature.id,

      magnitude: feature.properties.mag,

      place: feature.properties.place,

      time: feature.properties.time,

      distance: haversine(
        latitude,
        longitude,
        coordinates[1],
        coordinates[0]
      )
    };

  });

  const strongest = [...events].sort(
    (a, b) => b.magnitude - a.magnitude
  )[0] || null;

  return {
    count: events.length,

    strongest,

    events: events.slice(-5).reverse()
  };
}


// ============================================
// 5. FLOOD SCREENING
// ============================================

export async function getFloodSignals({
  latitude,
  longitude
}) {

  const forecastUrl =
    `${OPEN_METEO}/v1/forecast?` +

    new URLSearchParams({
      latitude,
      longitude,

      hourly: 'precipitation',

      forecast_days: '1',

      timezone: 'auto'
    });

  const elevationUrl =
    `${OPEN_METEO}/v1/elevation?` +

    new URLSearchParams({
      latitude,
      longitude
    });


  // Fetch both independently.
  // One failure should not destroy the other result.

  const [forecastResult, elevationResult] =
    await Promise.allSettled([

      fetchJson(forecastUrl),

      fetchJson(elevationUrl)

    ]);


  let precipitation24h = null;
  let elevation = null;

  const errors = [];


  // Process rainfall

  if (forecastResult.status === 'fulfilled') {

    const precipitation =
      forecastResult.value.hourly?.precipitation;

    if (Array.isArray(precipitation)) {

      precipitation24h = precipitation
        .slice(0, 24)
        .reduce(
          (sum, value) => sum + (Number(value) || 0),
          0
        );

    } else {

      errors.push('Rainfall data unavailable.');

    }

  } else {

    errors.push(
      `Rainfall: ${forecastResult.reason?.message}`
    );

  }


  // Process elevation

  if (elevationResult.status === 'fulfilled') {

    elevation =
      elevationResult.value.elevation?.[0] ?? null;

  } else {

    errors.push(
      `Elevation: ${elevationResult.reason?.message}`
    );

  }


  // Fail only when both providers fail.

  if (
    precipitation24h === null &&
    elevation === null
  ) {

    throw new Error(
      'Flood screening unavailable: ' +
      errors.join(' ')
    );

  }


  return {
    precipitation24h,

    elevation,

    errors,

    partial: errors.length > 0
  };
}


// ============================================
// 6. DISTANCE CALCULATION
// ============================================

function haversine(
  lat1,
  lon1,
  lat2,
  lon2
) {

  const rad = n => n * Math.PI / 180;

  const dLat = rad(lat2 - lat1);

  const dLon = rad(lon2 - lon1);

  const a =

    Math.sin(dLat / 2) ** 2 +

    Math.cos(rad(lat1)) *

    Math.cos(rad(lat2)) *

    Math.sin(dLon / 2) ** 2;

  return (
    6371 *
    2 *
    Math.atan2(
      Math.sqrt(a),
      Math.sqrt(1 - a)
    )
  );
}