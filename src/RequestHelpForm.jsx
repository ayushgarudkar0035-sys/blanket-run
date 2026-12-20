
import { useState } from 'react'
import './RequestHelpForm.css'
import apiRequest from './services/api'

const initialForm = {
  name: '',
  phone: '',
  location: '',
  blankets: '1',
  message: ''
}

function RequestHelpForm() {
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

  async function handleSubmit(event) {
    event.preventDefault()
    setLoading(true)
    setError('')

    try {
      await apiRequest('/help-requests', {
        method: 'POST',
        body: JSON.stringify(form)
      })

      setSubmitted(true)
    } catch (err) {
      setError(err.message || 'Request submission failed.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <section className="request-section">
      <div className="request-container">

        <div className="request-heading">
          <span>💜 REQUEST SUPPORT</span>
          <h2>We're here to help.</h2>
          <p>
            Tell us what you need. Our volunteers will work
            to connect you with available blankets.
          </p>
        </div>

        {submitted ? (
          <div className="request-success">
            <h2>💜 Request Submitted!</h2>

            <p>
              Thank you, {form.name}. Your request has
              been successfully saved to BlanketRun.
            </p>

            <button
              type="button"
              onClick={() => {
                setSubmitted(false)
                setForm(initialForm)
                setError('')
              }}
            >
              Submit Another Request
            </button>
          </div>
        ) : (
          <form className="request-form" onSubmit={handleSubmit}>

            <label htmlFor="request-name">Full Name</label>
            <input
              id="request-name"
              name="name"
              value={form.name}
              onChange={handleChange}
              placeholder="Enter your name"
              maxLength={80}
              required
            />

            <label htmlFor="request-phone">Contact Number</label>
            <input
              id="request-phone"
              name="phone"
              type="tel"
              value={form.phone}
              onChange={handleChange}
              placeholder="Enter your phone number"
              pattern="[0-9]{10}"
              title="Enter a 10-digit mobile number"
              required
            />

            <label htmlFor="request-location">Preferred Location</label>
            <input
              id="request-location"
              name="location"
              value={form.location}
              onChange={handleChange}
              placeholder="City or area"
              maxLength={150}
              required
            />

            <label htmlFor="request-blankets">
              Number of Blankets Required
            </label>
            <select
              id="request-blankets"
              name="blankets"
              value={form.blankets}
              onChange={handleChange}
            >
              <option value="1">1 blanket</option>
              <option value="2">2 blankets</option>
              <option value="3">3 blankets</option>
              <option value="4">4 blankets</option>
              <option value="5+">5 or more blankets</option>
            </select>

            <label htmlFor="request-message">
              Additional Information
            </label>
            <textarea
              id="request-message"
              name="message"
              value={form.message}
              onChange={handleChange}
              placeholder="Tell us anything else we should know"
              rows="4"
              maxLength={500}
            />

            {error && (
              <p role="alert" style={{ color: '#c62828' }}>
                {error}
              </p>
            )}

            <button type="submit" disabled={loading}>
              {loading ? 'Submitting...' : 'Submit Request →'}
            </button>

            <p className="request-note">
              Your request is submitted to the BlanketRun
              demonstration backend.
            </p>
          </form>
        )}
      </div>
    </section>
  )
}

export default RequestHelpForm
