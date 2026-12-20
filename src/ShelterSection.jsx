
import { useEffect, useMemo, useState } from 'react'
import './ShelterSection.css'
import apiRequest from './services/api'

function ShelterSection({ shelters = [] }) {
  const [serverShelters, setServerShelters] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')

  const [location, setLocation] = useState('')
  const [searchLocation, setSearchLocation] = useState('')

  const [selectedShelterId, setSelectedShelterId] = useState(null)
  const [editingShelterId, setEditingShelterId] = useState(null)

  const [newAvailableBeds, setNewAvailableBeds] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  // =====================================
  // LOAD SHELTERS FROM AWS DYNAMODB
  // =====================================

  useEffect(() => {
    let cancelled = false

    async function loadShelters() {
      setLoading(true)
      setLoadError('')

      try {
        const result = await apiRequest('/shelters')

        if (!cancelled) {
          setServerShelters(
            Array.isArray(result.shelters)
              ? result.shelters
              : []
          )
        }
      } catch (err) {
        if (!cancelled) {
          setLoadError(err.message || 'Unable to load saved shelters.')
        }
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }

    loadShelters()

    return () => {
      cancelled = true
    }
  }, [])

  // =====================================
  // COMBINE DEMO AND AWS SHELTERS
  // =====================================

  const updatedShelters = useMemo(() => {
    const combined = new Map()

    // Existing demo shelters and newly registered shelters.
    const localShelters = Array.isArray(shelters)
      ? shelters
      : []

    localShelters.forEach((shelter) => {
      if (shelter?.id !== undefined && shelter?.id !== null) {
        combined.set(String(shelter.id), shelter)
      }
    })

    // Actual AWS records take priority.
    serverShelters.forEach((shelter) => {
      if (shelter?.id !== undefined && shelter?.id !== null) {
        combined.set(String(shelter.id), shelter)
      }
    })

    return Array.from(combined.values()).map((shelter) => ({
      ...shelter,
      capacity: Number(shelter.capacity || 0),
      available: Number(
        shelter.available ?? shelter.availableBeds ?? 0
      ),
      facilities: Array.isArray(shelter.facilities)
        ? shelter.facilities
        : []
    }))
  }, [shelters, serverShelters])

  const filteredShelters = updatedShelters.filter((shelter) =>
    [
      shelter.name,
      shelter.location,
      shelter.address
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase()
      .includes(searchLocation.toLowerCase())
  )

  const selectedShelter = updatedShelters.find(
    (shelter) => String(shelter.id) === String(selectedShelterId)
  )

  const editingShelter = updatedShelters.find(
    (shelter) => String(shelter.id) === String(editingShelterId)
  )

  // =====================================
  // SEARCH
  // =====================================

  function handleSearch(event) {
    event.preventDefault()

    setSearchLocation(location.trim())
    setSelectedShelterId(null)
    setLoadError('')
  }

  // =====================================
  // OPEN AVAILABILITY EDITOR
  // =====================================

  function openAvailabilityEditor(shelter) {
    // Numeric IDs belong to the original demo listings.
    // AWS-created shelter IDs are UUID strings.
    if (typeof shelter.id !== 'string') {
      setError(
        'This is a sample shelter. Register a real shelter to update its availability permanently.'
      )
      setEditingShelterId(null)
      return
    }

    setEditingShelterId(shelter.id)
    setNewAvailableBeds(String(shelter.available))
    setError('')
  }

  // =====================================
  // UPDATE AVAILABILITY IN AWS
  // =====================================

  async function handleAvailabilityUpdate(event) {
    event.preventDefault()

    const beds = Number(newAvailableBeds)

    if (
      newAvailableBeds.trim() === '' ||
      !Number.isInteger(beds) ||
      beds < 0
    ) {
      setError('Enter a valid non-negative whole number.')
      return
    }

    if (!editingShelter) {
      setError('Shelter not found. Please try again.')
      return
    }

    if (beds > editingShelter.capacity) {
      setError('Available beds cannot exceed total capacity.')
      return
    }

    setSaving(true)
    setError('')

    try {
      const result = await apiRequest(
        `/shelters/${encodeURIComponent(editingShelter.id)}/availability`,
        {
          method: 'PATCH',
          body: JSON.stringify({
            available: beds
          })
        }
      )

      if (!result.shelter) {
        throw new Error('AWS did not return the updated shelter.')
      }

      // Update local display with the record returned by AWS.
      setServerShelters((previous) => {
        const exists = previous.some(
          (item) => String(item.id) === String(result.shelter.id)
        )

        if (exists) {
          return previous.map((item) =>
            String(item.id) === String(result.shelter.id)
              ? result.shelter
              : item
          )
        }

        return [...previous, result.shelter]
      })

      setEditingShelterId(null)
      setNewAvailableBeds('')
      setError('')
    } catch (err) {
      setError(
        err.message || 'Could not update shelter availability.'
      )
    } finally {
      setSaving(false)
    }
  }

  // =====================================
  // RELOAD SHELTERS
  // =====================================

  async function refreshShelters() {
    setLoading(true)
    setLoadError('')

    try {
      const result = await apiRequest('/shelters')

      setServerShelters(
        Array.isArray(result.shelters)
          ? result.shelters
          : []
      )
    } catch (err) {
      setLoadError(err.message || 'Unable to refresh shelters.')
    } finally {
      setLoading(false)
    }
  }

  // =====================================
  // COMPONENT
  // =====================================

  return (
    <section className="shelter-section" id="shelters">

      {/* SECTION HEADING */}
      <div className="shelter-heading">
        <span>🏠 FIND SAFE SHELTER</span>

        <h2>Find a Place to Stay Warm.</h2>

        <p>
          Search for shelter locations and explore
          the facilities available.
        </p>
      </div>

      {/* SEARCH FORM */}
      <form className="shelter-search" onSubmit={handleSearch}>
        <input
          type="text"
          placeholder="Enter city or area..."
          value={location}
          onChange={(event) => setLocation(event.target.value)}
          required
        />

        <button type="submit">
          Search Shelters →
        </button>
      </form>

      {/* LOADING */}
      {loading && (
        <p className="shelter-demo-note">
          Loading shelter listings from AWS...
        </p>
      )}

      {/* AWS ERROR */}
      {loadError && (
        <div className="no-shelters" role="alert">
          <p>{loadError}</p>

          <button type="button" onClick={refreshShelters}>
            Try Again
          </button>
        </div>
      )}

      {/* SAMPLE / SEARCH NOTICE */}
      {!searchLocation && (
        <p className="shelter-demo-note">
          Enter a city or area to find available shelters.
          Listings marked as samples are for demonstration only.
        </p>
      )}

      {/* SEARCH RESULTS */}
      {searchLocation && (
        <div className="shelter-results">

          <div className="shelter-results-heading">
            <h3>Search Results for "{searchLocation}"</h3>

            <button
              type="button"
              onClick={refreshShelters}
              disabled={loading}
            >
              ↻ Refresh
            </button>
          </div>

          {filteredShelters.length > 0 ? (
            <div className="shelter-grid">

              {filteredShelters.map((shelter) => {
                const isSaved = typeof shelter.id === 'string'

                return (
                  <article
                    className="shelter-card"
                    key={shelter.id}
                  >

                    <div className="shelter-card-icon">
                      🏠
                    </div>

                    <h3>{shelter.name}</h3>

                    <p className="shelter-location">
                      📍 {shelter.location}
                    </p>

                    <p>
                      <strong>Address:</strong> {shelter.address}
                    </p>

                    <p>
                      <strong>Capacity:</strong>{' '}
                      {shelter.capacity} people
                    </p>

                    <p>
                      <strong>Available places:</strong>{' '}
                      <span>{shelter.available}</span>
                    </p>

                    <p>
                      <strong>Status:</strong>{' '}
                      {shelter.available === 0
                        ? 'Currently Full'
                        : shelter.availability || 'Available'}
                    </p>

                    <div className="shelter-facilities">
                      {shelter.facilities.map((facility) => (
                        <span key={facility}>{facility}</span>
                      ))}
                    </div>

                    {isSaved ? (
                      <p className="shelter-demo-note">
                        <span>✓ Saved in AWS</span>
                      </p>
                    ) : (
                      <p className="shelter-demo-note">
                        Sample listing
                      </p>
                    )}

                    <button
                      type="button"
                      onClick={() => setSelectedShelterId(shelter.id)}
                    >
                      View Details →
                    </button>

                    <button
                      type="button"
                      onClick={() => openAvailabilityEditor(shelter)}
                    >
                      Update Availability ✏️
                    </button>

                  </article>
                )
              })}

            </div>
          ) : (
            <div className="no-shelters">
              <h3>No shelters found.</h3>

              <p>
                Try another area or register a new shelter.
              </p>
            </div>
          )}

        </div>
      )}

      {/* SHELTER DETAILS */}
      {selectedShelter && (
        <div
          className="shelter-detail-overlay"
          onClick={() => setSelectedShelterId(null)}
        >
          <div
            className="shelter-detail"
            role="dialog"
            aria-modal="true"
            aria-label="Shelter details"
            onClick={(event) => event.stopPropagation()}
          >

            <button
              type="button"
              className="shelter-close"
              aria-label="Close shelter details"
              onClick={() => setSelectedShelterId(null)}
            >
              ×
            </button>

            <h2>{selectedShelter.name}</h2>

            <p>📍 {selectedShelter.address}</p>

            <p>
              Capacity: {selectedShelter.capacity} people
            </p>

            <p>
              Available places: {selectedShelter.available}
            </p>

            <p>
              Availability: {selectedShelter.available === 0
                ? 'Currently Full'
                : selectedShelter.availability || 'Available'}
            </p>

            <p>
              Contact details are not publicly shared through
              this demonstration API.
            </p>

            <h3>Facilities</h3>

            <ul>
              {selectedShelter.facilities.map((facility) => (
                <li key={facility}>{facility}</li>
              ))}
            </ul>

            <p className="shelter-demo-note">
              Please verify shelter availability before visiting.
            </p>

          </div>
        </div>
      )}

      {/* UPDATE AVAILABILITY */}
      {editingShelter && (
        <div
          className="shelter-detail-overlay"
          onClick={() => {
            if (!saving) {
              setEditingShelterId(null)
              setError('')
            }
          }}
        >
          <div
            className="shelter-detail"
            role="dialog"
            aria-modal="true"
            aria-label="Update shelter availability"
            onClick={(event) => event.stopPropagation()}
          >

            <button
              type="button"
              className="shelter-close"
              aria-label="Close availability editor"
              disabled={saving}
              onClick={() => {
                setEditingShelterId(null)
                setError('')
              }}
            >
              ×
            </button>

            <h2>Update Available Beds</h2>

            <p>{editingShelter.name}</p>

            <p>
              Total Capacity: {editingShelter.capacity}
            </p>

            <form onSubmit={handleAvailabilityUpdate}>

              <label htmlFor="available-beds">
                Currently Available Beds
              </label>

              <input
                id="available-beds"
                type="number"
                min="0"
                max={editingShelter.capacity}
                step="1"
                value={newAvailableBeds}
                onChange={(event) => {
                  setNewAvailableBeds(event.target.value)
                  setError('')
                }}
                required
              />

              {error && (
                <p role="alert" style={{ color: '#c62828' }}>
                  {error}
                </p>
              )}

              <button type="submit" disabled={saving}>
                {saving ? 'Saving to AWS...' : 'Save Changes →'}
              </button>

            </form>

            <p className="shelter-demo-note">
              Changes are saved permanently in DynamoDB.
            </p>

          </div>
        </div>
      )}

      {/* FOOTER NOTE */}
      <p className="shelter-demo-note">
        Sample listings are for demonstration. Real shelter
        availability should be verified before relying on it.
      </p>

    </section>
  )
}

export default ShelterSection
