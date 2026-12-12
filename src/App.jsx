import { useMemo, useState } from 'react';

import {
  geocodeAddress,
  getAirQuality,
  getAmenities,
  getEarthquakeRisk,
  getFloodSignals
} from './lib/api.js';

import {
  scoreLocation,
  scoreLabel
} from './lib/scoring.js';

// -----------------------------------------
// CONFIGURATION
// -----------------------------------------

const initialAddress = 'Vellore, Tamil Nadu';

const readSaved = () => {
  try {
    return JSON.parse(
      localStorage.getItem('terrascore-saved') || '[]'
    );
  } catch {
    return [];
  }
};

const fmt = (value, digits = 0) => {
  if (
    value == null ||
    !Number.isFinite(Number(value))
  ) {
    return '—';
  }

  return Number(value).toFixed(digits);
};

// -----------------------------------------
// AQI CLASSIFICATION
// -----------------------------------------

function getAQIClassification(aqi) {
  if (aqi == null || !Number.isFinite(Number(aqi))) {
    return {
      label: 'Unavailable',
      description: 'Air quality data unavailable'
    };
  }

  const value = Number(aqi);

  if (value <= 50) {
    return {
      label: 'Good',
      description: 'Air quality is satisfactory'
    };
  }

  if (value <= 100) {
    return {
      label: 'Moderate',
      description: 'Acceptable air quality'
    };
  }

  if (value <= 150) {
    return {
      label: 'Unhealthy for sensitive groups',
      description: 'Sensitive individuals may experience effects'
    };
  }

  if (value <= 200) {
    return {
      label: 'Unhealthy',
      description: 'Everyone may experience health effects'
    };
  }

  if (value <= 300) {
    return {
      label: 'Very unhealthy',
      description: 'Health alert: increased health risk'
    };
  }

  return {
    label: 'Hazardous',
    description: 'Serious health warning'
  };
}

// -----------------------------------------
// MAIN APPLICATION
// -----------------------------------------

function App() {

  // Location
  const [address, setAddress] = useState(initialAddress);
  const [location, setLocation] = useState(null);

  // API data
  const [data, setData] = useState(null);

  // Application states
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState([]);
  const [notice, setNotice] = useState('');

  // Saved locations
  const [saved, setSaved] = useState(readSaved);

  // Navigation
  const [activeTab, setActiveTab] = useState('overview');

  // Local profile
  const [user, setUser] = useState(
    () => localStorage.getItem('terrascore-user') || ''
  );

  const [authOpen, setAuthOpen] = useState(false);
  const [authName, setAuthName] = useState('');

  // -----------------------------------------
  // SCORE CALCULATIONS
  // -----------------------------------------

  const scores = useMemo(() => {
    return data ? scoreLocation(data) : null;
  }, [data]);

  const getScore = (key) => {
    return scores?.parts.find(
      part => part.key === key
    )?.value ?? null;
  };

  const isSaved = location
    ? saved.some(item => item.name === location.name)
    : false;

  const aqiInfo = getAQIClassification(data?.air?.aqi);

  // -----------------------------------------
  // LOCATION ANALYSIS
  // -----------------------------------------

  async function analyze(target = address) {

    if (!target.trim()) {
      setNotice('Please enter an address or location.');
      return;
    }

    setLoading(true);
    setErrors([]);
    setNotice('');
    setData(null);

    try {

      // STEP 1: Geocoding

      const place = await geocodeAddress(target.trim());

      setLocation(place);

      // STEP 2: Fetch all API data simultaneously

      const jobs = await Promise.allSettled([

        getAirQuality(place),

        getAmenities(place),

        getEarthquakeRisk(place),

        getFloodSignals(place)

      ]);

      // STEP 3: Process API responses

      const keys = [
        'air',
        'amenities',
        'earthquakes',
        'flood'
      ];

      const result = {};
      const failed = [];

      jobs.forEach((job, index) => {

        const key = keys[index];

        if (job.status === 'fulfilled') {

          result[key] = job.value;

        } else {

          result[key] = null;

          failed.push(
            `${key}: ${
              job.reason?.message || 'Request failed'
            }`
          );

        }

      });

      // STEP 4: Store results

      setData(result);
      setErrors(failed);

      if (failed.length > 0) {

        setNotice(
          `${failed.length} data provider(s) could not be reached. Available results are displayed.`
        );

      } else {

        setNotice(
          'Location analysis completed successfully.'
        );

      }

    } catch (error) {

      setLocation(null);
      setData(null);

      setNotice(
        error.message || 'Unable to analyze this location.'
      );

    } finally {

      setLoading(false);

    }

  }

  // -----------------------------------------
  // SAVE / REMOVE LOCATION
  // -----------------------------------------

  function toggleSave() {

    if (!location) return;

    const next = isSaved

      ? saved.filter(
          item => item.name !== location.name
        )

      : [
          { ...location },
          ...saved
        ];

    setSaved(next);

    localStorage.setItem(
      'terrascore-saved',
      JSON.stringify(next)
    );

    setNotice(
      isSaved
        ? 'Location removed from saved places.'
        : 'Location saved successfully.'
    );

  }

  // -----------------------------------------
  // USER PROFILE
  // -----------------------------------------

  function signIn(event) {

    event.preventDefault();

    if (!authName.trim()) return;

    const name = authName.trim();

    setUser(name);

    localStorage.setItem(
      'terrascore-user',
      name
    );

    setAuthOpen(false);
    setAuthName('');

    setNotice(`Welcome, ${name}!`);

  }

  function signOut() {

    setUser('');

    localStorage.removeItem('terrascore-user');

    setNotice('You have signed out.');

  }

  // -----------------------------------------
  // REMOVE SAVED LOCATION
  // -----------------------------------------

  function removeSaved(name) {

    const next = saved.filter(
      item => item.name !== name
    );

    setSaved(next);

    localStorage.setItem(
      'terrascore-saved',
      JSON.stringify(next)
    );

  }

  // -----------------------------------------
  // ANALYZE SAVED LOCATION
  // -----------------------------------------

  function analyzeSaved(place) {

    setAddress(place.name);
    setActiveTab('overview');

    analyze(place.name);

  }

  // -----------------------------------------
  // DASHBOARD
  // -----------------------------------------

  return (

    <div className="app-shell">

      {/* SIDEBAR */}

      <aside className="sidebar">

        <a
          className="brand"
          href="#top"
          aria-label="TerraScore home"
        >

          <span className="brand-mark">
            T<span>·</span>
          </span>

          <span>
            terra<span className="brand-light">score</span>
          </span>

        </a>

        <div className="side-label">
          WORKSPACE
        </div>

        <button
          className={`nav-item ${
            activeTab === 'overview' ? 'active' : ''
          }`}
          onClick={() => setActiveTab('overview')}
        >

          <span>▦</span>
          Overview

        </button>

        <button
          className={`nav-item ${
            activeTab === 'saved' ? 'active' : ''
          }`}
          onClick={() => setActiveTab('saved')}
        >

          <span>♡</span>
          Saved locations

          <small>{saved.length}</small>

        </button>

        <div className="sidebar-bottom">

          <div className="help-card">

            <div className="help-icon">
              ✳
            </div>

            <b>Make smarter moves.</b>

            <p>
              Explore the environmental signals
              behind a place before you make
              a decision.
            </p>

          </div>

          <div className="profile-row">

            <div className="avatar">
              {user ? user[0].toUpperCase() : 'G'}
            </div>

            <div className="profile-text">

              <b>{user || 'Guest user'}</b>

              <span>
                {user
                  ? 'Local profile'
                  : 'Browsing locally'}
              </span>

            </div>

            {user && (

              <button
                className="icon-button"
                onClick={signOut}
                title="Sign out"
              >
                ↗
              </button>

            )}

          </div>

        </div>

      </aside>

      {/* MAIN CONTENT */}

      <main
        className="main-content"
        id="top"
      >

        {/* HEADER */}

        <header className="topbar">

          <div>

            <span className="eyebrow">
              LOCATION INTELLIGENCE
            </span>

            <h1>
              Find the feel of a place.
            </h1>

          </div>

          <div className="top-actions">

            <span className="live-pill">
              <i />
              LIVE DATA
            </span>

            <button
              className="user-button"
              onClick={() => setAuthOpen(true)}
            >

              {user || 'Sign in'}

              <span>↗</span>

            </button>

          </div>

        </header>

        {/* OVERVIEW PAGE */}

        {activeTab === 'overview' ? (

          <>

            {/* HERO SECTION */}

            <section className="hero-panel">

              <div className="hero-copy">

                <span className="section-kicker">
                  A BETTER WAY TO LOOK AT LOCATION
                </span>

                <h2>
                  Good places are more
                  <br />
                  than a pin on a map.
                </h2>

                <p>
                  Understand the environmental quality,
                  everyday convenience, and natural risk
                  signals around any address.
                </p>

              </div>

              <div className="hero-orbit orbit-one" />

              <div className="hero-orbit orbit-two" />

              <div className="hero-sun">
                ✳
              </div>

              <div className="hero-caption">
                PLACE
                <br />
                <b>MATTERS.</b>
              </div>

            </section>

            {/* SEARCH SECTION */}

            <section className="search-section">

              <div className="section-heading">

                <div>

                  <span className="eyebrow">
                    START EXPLORING
                  </span>

                  <h3>
                    Analyze a location
                  </h3>

                </div>

                <span className="subtle">
                  One address. Four useful signals.
                </span>

              </div>

              <form
                className="search-box"
                onSubmit={(event) => {
                  event.preventDefault();
                  analyze();
                }}
              >

                <span className="search-icon">
                  ⌖
                </span>

                <input
                  value={address}
                  onChange={(event) =>
                    setAddress(event.target.value)
                  }
                  placeholder="Enter an address, city, or postcode"
                  aria-label="Address or location"
                  disabled={loading}
                />

                <button
                  type="submit"
                  disabled={loading}
                >

                  {loading ? (

                    <>
                      <span className="spinner" />
                      Analyzing
                    </>

                  ) : (

                    <>
                      Analyze location
                      <span>→</span>
                    </>

                  )}

                </button>

              </form>

              {notice && (

                <div
                  className="notice"
                  role="status"
                >
                  {notice}
                </div>

              )}

            </section>

            {/* LOADING MESSAGE */}

            {loading && (

              <div className="empty-state">

                <span className="spinner" />

                <p>
                  Gathering environmental and location data...
                </p>

                <small>
                  Fetching information from multiple data providers.
                </small>

              </div>

            )}

            {/* RESULTS */}

            {data && location && scores && (

              <>

                {/* LOCATION REPORT HEADER */}

                <section className="result-heading">

                  <div>

                    <span className="eyebrow">
                      YOUR LOCATION REPORT
                    </span>

                    <h3>
                      {location.name}
                    </h3>

                    <p>

                      {fmt(Math.abs(location.latitude), 4)}°
                      {location.latitude >= 0 ? ' N' : ' S'},

                      {' '}

                      {fmt(Math.abs(location.longitude), 4)}°
                      {location.longitude >= 0 ? ' E' : ' W'}

                      <span className="dot-sep">
                        ·
                      </span>

                      Data refreshed just now

                    </p>

                  </div>

                  <button
                    className={`save-button ${
                      isSaved ? 'saved' : ''
                    }`}
                    onClick={toggleSave}
                  >

                    {isSaved
                      ? '♥ Saved'
                      : '♡ Save location'}

                  </button>

                </section>

                {/* OVERALL SCORE AND METRICS */}

                <section className="score-layout">

                  {/* OVERALL SCORE */}

                  <div className="overall-card">

                    <div className="card-top">

                      <span>
                        OVERALL LOCATION SCORE
                      </span>

                      <span
                        className="info-dot"
                        title="Weighted score calculated from available indicators"
                      >
                        i
                      </span>

                    </div>

                    <div
                      className="score-ring"
                      style={{
                        '--score': scores.overall ?? 0
                      }}
                    >

                      <div>

                        <strong>
                          {scores.overall ?? '—'}
                        </strong>

                        <span>
                          OUT OF 100
                        </span>

                      </div>

                    </div>

                    <h4>
                      {scoreLabel(scores.overall)}
                    </h4>

                    <p>
                      Based on{' '}
                      {
                        scores.parts.filter(
                          part => part.value != null
                        ).length
                      }{' '}
                      of 4 available indicators.
                    </p>

                    <div className="score-foot">

                      <span>
                        DATA COVERAGE
                      </span>

                      <b>
                        {scores.completeness}%
                      </b>

                    </div>

                    <div className="coverage-track">

                      <i
                        style={{
                          width: `${scores.completeness}%`
                        }}
                      />

                    </div>

                    <p className="small-note">
                      The overall score is a weighted
                      combination of available indicators.
                      It is an informational screening score,
                      not a property valuation or safety rating.
                    </p>

                  </div>

                  {/* INDIVIDUAL METRICS */}

                  <div className="metric-grid">

                    {/* AIR QUALITY */}

                    <MetricCard

                      icon="◉"
                      tone="blue"

                      title="Air quality"

                      score={getScore('air')}

                      subtitle="US AQI · PM2.5"

                      value={
                        data.air?.aqi == null
                          ? 'Unavailable'
                          : `AQI ${fmt(data.air.aqi)}`
                      }

                      detail={
                        data.air?.pm25 == null
                          ? 'PM2.5 unavailable'
                          : `PM2.5 ${fmt(data.air.pm25, 1)} μg/m³`
                      }

                      extra={aqiInfo.label}

                    />

                    {/* WALKABILITY */}

                    <MetricCard

                      icon="⌂"
                      tone="green"

                      title="Walkability"

                      score={getScore('walkability')}

                      subtitle="Amenities within 1 km"

                      value={
                        data.amenities
                          ? `${data.amenities.total} places found`
                          : 'Unavailable'
                      }

                      detail={
                        data.amenities
                          ? `${data.amenities.counts.food} food · ${data.amenities.counts.healthcare} healthcare`
                          : 'Nearby data unavailable'
                      }

                      extra={
                        data.amenities
                          ? `${Object.values(
                              data.amenities.counts
                            ).filter(count => count > 0).length} amenity categories`
                          : ''
                      }

                    />

                    {/* EARTHQUAKE */}

                    <MetricCard

                      icon="⌁"
                      tone="orange"

                      title="Recent earthquake activity"

                      score={getScore('earthquake')}

                      subtitle="USGS · Past 30 days · 100 km"

                      value={
                        data.earthquakes
                          ? `${data.earthquakes.count} events`
                          : 'Unavailable'
                      }

                      detail={
                        data.earthquakes?.strongest
                          ? `Strongest M${fmt(
                              data.earthquakes.strongest.magnitude,
                              1
                            )}`
                          : 'No qualifying events found'
                      }

                      extra="Recent activity indicator"

                    />

                    {/* FLOOD */}

                    <MetricCard

                      icon="≋"
                      tone="violet"

                      title="Flood screening"

                      score={getScore('flood')}

                      subtitle="Precipitation + elevation screening"

                      value={
                        data.flood
                          ? `${fmt(
                              data.flood.precipitation24h,
                              1
                            )} mm rain`
                          : 'Unavailable'
                      }

                      detail={
                        data.flood?.elevation == null
                          ? 'Elevation unavailable'
                          : `Elevation ${fmt(
                              data.flood.elevation
                            )} m`
                      }

                      extra="Preliminary screening proxy"

                    />

                  </div>

                </section>

                {/* DETAILED INFORMATION */}

                <section className="detail-grid">

                  {/* AMENITIES */}

                  <div className="detail-card">

                    <div className="detail-head">

                      <div>

                        <span className="eyebrow">
                          NEARBY AMENITIES
                        </span>

                        <h4>
                          Everyday convenience
                        </h4>

                      </div>

                      <span className="radius-tag">
                        1 KM RADIUS
                      </span>

                    </div>

                    {data.amenities ? (

                      <div className="amenity-list">

                        {[

                          [
                            'Food & cafés',
                            data.amenities.counts.food,
                            '☕'
                          ],

                          [
                            'Education',
                            data.amenities.counts.education,
                            '⌂'
                          ],

                          [
                            'Healthcare',
                            data.amenities.counts.healthcare,
                            '+'
                          ],

                          [
                            'Transit',
                            data.amenities.counts.transit,
                            '↗'
                          ],

                          [
                            'Daily needs',
                            data.amenities.counts.dailyNeeds,
                            '▤'
                          ]

                        ].map(([label, count, icon]) => (

                          <div
                            className="amenity-row"
                            key={label}
                          >

                            <span className="amenity-icon">
                              {icon}
                            </span>

                            <span>
                              {label}
                            </span>

                            <b>
                              {count}
                            </b>

                            <div className="mini-track">

                              <i
                                style={{
                                  width: `${
                                    Math.min(
                                      100,
                                      count /
                                        Math.max(
                                          1,
                                          data.amenities.total
                                        ) *
                                        100
                                    )
                                  }%`
                                }}
                              />

                            </div>

                          </div>

                        ))}

                      </div>

                    ) : (

                      <EmptyState
                        text="Amenity information could not be loaded."
                      />

                    )}

                  </div>

                  {/* NATURAL DISASTER INFORMATION */}

                  <div className="detail-card">

                    <div className="detail-head">

                      <div>

                        <span className="eyebrow">
                          NATURAL DISASTER INDICATORS
                        </span>

                        <h4>
                          Recent signals
                        </h4>

                      </div>

                      <span className="radius-tag">
                        CONTEXT
                      </span>

                    </div>

                    {data.earthquakes ? (

                      <>

                        <div className="signal-summary">

                          <div>

                            <span>
                              Recent earthquakes
                            </span>

                            <b>
                              {data.earthquakes.count}
                            </b>

                            <small>
                              Magnitude 2.5+ within 100 km
                            </small>

                          </div>

                          <div>

                            <span>
                              Strongest recorded
                            </span>

                            <b>
                              {data.earthquakes.strongest
                                ? `M${fmt(
                                    data.earthquakes.strongest.magnitude,
                                    1
                                  )}`
                                : 'None'}
                            </b>

                            <small>
                              {data.earthquakes.strongest?.place ||
                                'No matching event'}
                            </small>

                          </div>

                        </div>

                        {data.earthquakes.events.length > 0 && (

                          <div className="event-list">

                            {data.earthquakes.events
                              .slice(0, 3)
                              .map(event => (

                                <div key={event.id}>

                                  <span className="event-dot" />

                                  <span>
                                    {event.place ||
                                      'Earthquake event'}
                                  </span>

                                  <b>
                                    M{fmt(event.magnitude, 1)}
                                  </b>

                                </div>

                              ))}

                          </div>

                        )}

                      </>

                    ) : (

                      <EmptyState
                        text="Earthquake information could not be loaded."
                      />

                    )}

                    <p className="small-note">
                      Recent earthquake activity is not a
                      prediction of future seismic hazard.
                      Zero recent events does not establish
                      that a location is geologically safe.
                    </p>

                  </div>

                </section>

                {/* FLOOD EXPLANATION */}

                <section className="disclaimer">

                  <b>Important limitations:</b>

                  <p>
                    TerraScore is an informational location
                    screening tool. Its flood indicator uses
                    forecast rainfall and elevation as
                    preliminary proxies, not official flood
                    maps or flood probabilities. Its earthquake
                    indicator measures recent recorded events,
                    not long-term seismic hazard.
                  </p>

                  <p>
                    The overall score is a weighted comparison
                    of available indicators. It should not be
                    interpreted as a guarantee of property
                    safety, investment performance, or
                    environmental quality.
                  </p>

                </section>

                {/* API ERRORS */}

                {errors.length > 0 && (

                  <div className="error-panel">

                    <b>
                      Some information is missing
                    </b>

                    {errors.map(error => (

                      <span key={error}>
                        {error}
                      </span>

                    ))}

                  </div>

                )}

              </>

            )}

            {/* EMPTY DASHBOARD */}

            {!data && !loading && (

              <section className="empty-dashboard">

                <div className="empty-illustration">
                  ⌖
                </div>

                <h3>
                  Your next place starts here.
                </h3>

                <p>
                  Search for a location to see its air quality,
                  nearby amenities, recent earthquake activity,
                  and flood screening signals.
                </p>

                <div className="sample-chips">

                  <button
                    onClick={() => {
                      setAddress('Coimbatore, Tamil Nadu');
                      analyze('Coimbatore, Tamil Nadu');
                    }}
                  >
                    Coimbatore
                  </button>

                  <button
                    onClick={() => {
                      setAddress('Bengaluru, Karnataka');
                      analyze('Bengaluru, Karnataka');
                    }}
                  >
                    Bengaluru
                  </button>

                  <button
                    onClick={() => {
                      setAddress('Chennai, Tamil Nadu');
                      analyze('Chennai, Tamil Nadu');
                    }}
                  >
                    Chennai
                  </button>

                </div>

              </section>

            )}

          </>

        ) : (

          /* --------------------------------
             SAVED LOCATIONS PAGE
          -------------------------------- */

          <section className="saved-page">

            <span className="eyebrow">
              YOUR SHORTLIST
            </span>

            <h3>
              Saved locations
            </h3>

            <p className="subtle">
              Keep the places you want to compare
              close at hand.
            </p>

            {saved.length > 0 ? (

              <div className="saved-grid">

                {saved.map(place => (

                  <article
                    className="saved-card"
                    key={place.name}
                  >

                    <span className="saved-pin">
                      ⌖
                    </span>

                    <h4>
                      {place.name}
                    </h4>

                    <p>
                      {place.latitude.toFixed(3)},
                      {' '}
                      {place.longitude.toFixed(3)}
                    </p>

                    <button
                      onClick={() => analyzeSaved(place)}
                    >
                      Analyze again →
                    </button>

                    <button
                      className="remove-link"
                      onClick={() =>
                        removeSaved(place.name)
                      }
                    >
                      Remove
                    </button>

                  </article>

                ))}

              </div>

            ) : (

              <div className="empty-dashboard">

                <div className="empty-illustration">
                  ♡
                </div>

                <h3>
                  No saved locations yet.
                </h3>

                <p>
                  Analyze a place and select
                  "Save location" to add it to your shortlist.
                </p>

                <button
                  className="primary-small"
                  onClick={() => setActiveTab('overview')}
                >
                  Explore locations →
                </button>

              </div>

            )}

          </section>

        )}

        {/* FOOTER */}

        <footer className="footer">

          <span>
            © 2026 TERRASCORE
          </span>

          <span>
            Built for more informed place decisions
            <b>✳</b>
          </span>

        </footer>

      </main>

      {/* --------------------------------
          SIGN IN MODAL
      -------------------------------- */}

      {authOpen && (

        <div
          className="modal-backdrop"
          onClick={() => setAuthOpen(false)}
        >

          <form
            className="auth-modal"
            onSubmit={signIn}
            onClick={event => event.stopPropagation()}
          >

            <button
              type="button"
              className="modal-close"
              onClick={() => setAuthOpen(false)}
            >
              ×
            </button>

            <span className="eyebrow">
              LOCAL PROFILE
            </span>

            <h3>
              Welcome to TerraScore.
            </h3>

            <p>
              Enter a display name to keep a simple
              local profile on this device.
            </p>

            <label htmlFor="auth-name">
              Your name
            </label>

            <input
              id="auth-name"
              value={authName}
              onChange={event =>
                setAuthName(event.target.value)
              }
              placeholder="e.g. Alex"
              autoFocus
            />

            <button
              className="modal-submit"
              type="submit"
              disabled={!authName.trim()}
            >
              Continue →
            </button>

            <small>
              This demo profile is stored only in this
              browser. It is not secure account authentication.
            </small>

          </form>

        </div>

      )}

    </div>

  );

}

// -----------------------------------------
// REUSABLE METRIC CARD
// -----------------------------------------

function MetricCard({
  icon,
  tone,
  title,
  score,
  subtitle,
  value,
  detail,
  extra
}) {

  return (

    <article className="metric-card">

      <div className="metric-top">

        <span className={`metric-icon ${tone}`}>
          {icon}
        </span>

        <span className="metric-score">

          {score == null
            ? '—'
            : `${Math.round(score)}`}

          <small>
            /100
          </small>

        </span>

      </div>

      <h4>
        {title}
      </h4>

      <p>
        {subtitle}
      </p>

      <div className="metric-value">
        {value}
      </div>

      <div className="metric-detail">
        {detail}
      </div>

      {extra && (

        <div className="metric-extra">
          {extra}
        </div>

      )}

      <div className="metric-track">

        <i
          className={tone}
          style={{
            width: `${score ?? 0}%`
          }}
        />

      </div>

    </article>

  );

}

// -----------------------------------------
// EMPTY STATE COMPONENT
// -----------------------------------------

function EmptyState({ text }) {

  return (

    <div className="empty-state">
      {text}
    </div>

  );

}

// -----------------------------------------
// EXPORT
// -----------------------------------------

export default App;