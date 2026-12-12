const clamp = (n, min = 0, max = 100) =>
  Math.max(min, Math.min(max, n));

function interpolate(value, points) {
  if (value <= points[0][0]) return points[0][1];

  for (let i = 1; i < points.length; i++) {
    const [x1, y1] = points[i - 1];
    const [x2, y2] = points[i];

    if (value <= x2) {
      return y1 + ((value - x1) / (x2 - x1)) * (y2 - y1);
    }
  }

  return points[points.length - 1][1];
}

// Air quality score based on US AQI bands.
function calculateAirScore(aqi) {
  if (aqi == null || !Number.isFinite(Number(aqi))) return null;

  const points = [
    [0, 100],
    [50, 100],
    [100, 80],
    [150, 60],
    [200, 40],
    [300, 20],
    [500, 0]
  ];

  return Math.round(clamp(interpolate(Number(aqi), points)));
}

// Walkability considers both amenity density and diversity.
function calculateWalkabilityScore(amenities) {
  if (!amenities || !amenities.counts) return null;

  const counts = amenities.counts;

  const categories = [
    counts.food || 0,
    counts.education || 0,
    counts.healthcare || 0,
    counts.transit || 0,
    counts.dailyNeeds || 0
  ];

  const diversity = categories.filter(count => count > 0).length;

  const diversityScore = (diversity / 5) * 50;

  const densityScore =
    (Math.min(amenities.total || 0, 35) / 35) * 50;

  return Math.round(
    clamp(diversityScore + densityScore)
  );
}

// Recent earthquake activity indicator.
// This is NOT a long-term seismic hazard prediction.
function calculateEarthquakeScore(earthquakes) {
  if (!earthquakes || !Number.isFinite(earthquakes.count)) {
    return null;
  }

  const count = earthquakes.count;
  const magnitude = earthquakes.strongest?.magnitude || 0;

  const activityPenalty = count * 4;

  const magnitudePenalty =
    Math.max(0, magnitude - 3) * 8;

  // No recent earthquakes does not imply zero seismic hazard.
  return Math.round(
    clamp(85 - activityPenalty - magnitudePenalty, 20, 85)
  );
}

// Preliminary rainfall/elevation screening proxy.
// Not an official flood-zone assessment.
function calculateFloodScore(flood) {
  if (
    !flood ||
    flood.precipitation24h == null ||
    !Number.isFinite(Number(flood.precipitation24h))
  ) {
    return null;
  }

  const rain = Number(flood.precipitation24h);

  const elevation =
    flood.elevation == null ? null : Number(flood.elevation);

  if (elevation !== null && !Number.isFinite(elevation)) {
    return null;
  }

  const rainfallPenalty = Math.min(60, rain * 2);

  let elevationPenalty = 0;

  if (elevation !== null) {
    if (elevation < 10) {
      elevationPenalty = 20;
    } else if (elevation < 30) {
      elevationPenalty = 10;
    }
  }

  // Maximum score is capped to avoid implying guaranteed safety.
  return Math.round(
    clamp(95 - rainfallPenalty - elevationPenalty, 0, 95)
  );
}

export function scoreLocation({
  air,
  amenities,
  earthquakes,
  flood
}) {
  const airScore = calculateAirScore(air?.aqi);

  const amenityScore =
    calculateWalkabilityScore(amenities);

  const quakeScore =
    calculateEarthquakeScore(earthquakes);

  const floodScore =
    calculateFloodScore(flood);

  const parts = [
    {
      key: 'air',
      label: 'Air quality',
      value: airScore,
      weight: 35
    },
    {
      key: 'walkability',
      label: 'Walkability',
      value: amenityScore,
      weight: 30
    },
    {
      key: 'earthquake',
      label: 'Recent earthquake activity',
      value: quakeScore,
      weight: 15
    },
    {
      key: 'flood',
      label: 'Flood screening proxy',
      value: floodScore,
      weight: 20
    }
  ];

  const available = parts.filter(
    part => part.value !== null
  );

  const totalWeight = available.reduce(
    (sum, part) => sum + part.weight,
    0
  );

  const overall = totalWeight
    ? Math.round(
        available.reduce(
          (sum, part) =>
            sum + part.value * part.weight,
          0
        ) / totalWeight
      )
    : null;

  return {
    overall,
    parts,
    completeness: totalWeight
  };
}

export function scoreLabel(score) {
  if (score == null) return 'Not available';

  if (score >= 80) return 'Excellent';

  if (score >= 65) return 'Good';

  if (score >= 45) return 'Moderate';

  if (score >= 25) return 'Needs attention';

  return 'High concern';
}