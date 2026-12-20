
import { useState } from 'react'
import './HostShelterForm.css'
import apiRequest from './services/api'

const initialForm = {
  shelterName: '',
  organizerName: '',
  phone: '',
  city: '',
  address: '',
  capacity: '',
  availableBeds: '',
  facilities: [],
  availability: 'Available'
}

function HostShelterForm({ onShelterSubmit }) {
  const [submitted, setSubmitted] = useState(false)
  const [form, setForm] = useState(initialForm)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  function handleChange(event) {
    setForm((previous) => ({
      ...previous,
      [event.target.name]: event.target.value
    }))
  }

  function handleFacilityChange(event) {
    const { value, checked } = event.target

    setForm((previous) => ({
      ...previous,
      facilities: checked
        ? [...previous.facilities, value]
        : previous.facilities.filter((item) => item !== value)
    }))
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')

    const capacity = Number(form.capacity)
    const availableBeds = Number(form.availableBeds)

    if (
      !Number.isInteger(capacity) ||
      capacity < 1 ||
      !Number.isInteger(availableBeds) ||
      availableBeds < 0
    ) {
      setError('Enter valid whole numbers for capacity and available beds.')
      return
    }

    if (availableBeds > capacity) {
      setError('Available beds cannot exceed total capacity.')
      return
    }

    setLoading(true)

    try {
      const result = await apiRequest('/shelters', {
        method: 'POST',
        body: JSON.stringify({
          name: form.shelterName,
          organizer: form.organizerName,
          phone: form.phone,
          location: form.city,
          address: form.address,
          capacity,
          availableBeds,
          facilities: form.facilities,
          availability: availableBeds === 0
            ? 'Currently Full'
            : form.availability
        })
      })

      const savedShelter = result.shelter

      // Update the existing frontend shelter listing.
      if (onShelterSubmit) {
        onShelterSubmit(savedShelter)
      }

      setSubmitted(true)
    } catch (err) {
      setError(err.message || 'Shelter registration failed.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <section className="host-shelter-section">
      <div className="host-shelter-container">

        <div className="host-shelter-heading">
          <span>💜 SHELTER ORGANIZERS</span>
          <h2>Register Your Shelter</h2>
          <p>
            Help people find a safe place by sharing
            information about your shelter.
          </p>
        </div>

        {submitted ? (
          <div className="host-shelter-success">
            <h2>🎉 Shelter Registered!</h2>

            <p>
              Thank you, {form.organizerName}.
              Your shelter, {form.shelterName}, has been
              saved to the BlanketRun database.
            </p>

            <p className="host-shelter-note">
              Your shelter is now stored in AWS DynamoDB.
              Its public listing does not expose organizer contact details.
            </p>

            <button
              type="button"
              onClick={() => {
                setSubmitted(false)
                setForm(initialForm)
                setError('')
              }}
            >
              Register Another Shelter
            </button>
          </div>
        ) : (
          <form
            className="host-shelter-form"
            onSubmit={handleSubmit}
          >
            <label htmlFor="shelter-name">Shelter Name</label>
            <input
              id="shelter-name"
              name="shelterName"
              value={form.shelterName}
              onChange={handleChange}
              placeholder="Enter shelter name"
              maxLength={150}
              required
            />

            <label htmlFor="organizer-name">Organizer Name</label>
            <input
              id="organizer-name"
              name="organizerName"
              value={form.organizerName}
              onChange={handleChange}
              placeholder="Enter your name"
              maxLength={100}
              required
            />

            <label htmlFor="shelter-phone">Contact Number</label>
            <input
              id="shelter-phone"
              name="phone"
              type="tel"
              value={form.phone}
              onChange={handleChange}
              placeholder="Enter contact number"
              pattern="[0-9]{10}"
              title="Enter a 10-digit mobile number"
              required
            />

            <label htmlFor="shelter-city">City / Area</label>
            <input
              id="shelter-city"
              name="city"
              value={form.city}
              onChange={handleChange}
              placeholder="Enter city or area"
              maxLength={150}
              required
            />

            <label htmlFor="shelter-address">
              Complete Shelter Address
            </label>
            <textarea
              id="shelter-address"
              name="address"
              value={form.address}
              onChange={handleChange}
              placeholder="Enter complete address"
              rows="3"
              maxLength={300}
              required
            />

            <label htmlFor="shelter-capacity">
              Total Shelter Capacity
            </label>
            <input
              id="shelter-capacity"
              name="capacity"
              type="number"
              min="1"
              step="1"
              value={form.capacity}
              onChange={handleChange}
              placeholder="Total number of people"
              required
            />

            <label htmlFor="shelter-available-beds">
              Currently Available Beds
            </label>
            <input
              id="shelter-available-beds"
              name="availableBeds"
              type="number"
              min="0"
              step="1"
              value={form.availableBeds}
              onChange={handleChange}
              placeholder="Number of available beds"
              required
            />

            <label>Available Facilities</label>

            <div className="host-facility-options">
              {[
                'Blankets',
                'Food',
                'Drinking Water',
                'Medical Assistance',
                'Washrooms',
                'First Aid'
              ].map((facility) => (
                <label
                  key={facility}
                  className="host-facility-option"
                >
                  <input
                    type="checkbox"
                    value={facility}
                    checked={form.facilities.includes(facility)}
                    onChange={handleFacilityChange}
                  />
                  {facility}
                </label>
              ))}
            </div>

            <label htmlFor="shelter-availability">
              Current Availability Status
            </label>

            <select
              id="shelter-availability"
              name="availability"
              value={form.availability}
              onChange={handleChange}
            >
              <option>Available</option>
              <option>Limited Availability</option>
              <option>Currently Full</option>
              <option>Temporarily Closed</option>
            </select>

            {error && (
              <p role="alert" style={{ color: '#c62828' }}>
                {error}
              </p>
            )}

            <button type="submit" disabled={loading}>
              {loading ? 'Registering...' : 'Register Shelter →'}
            </button>

            <p className="host-shelter-note">
              Registration is submitted to the BlanketRun
              demonstration backend.
            </p>
          </form>
        )}
      </div>
    </section>
  )
}

export default HostShelterForm
