
import { useState } from 'react'
import './DonationForm.css'
import apiRequest from './services/api'

const initialForm = {
  name: '',
  quantity: '',
  condition: '',
  location: '',
  phone: '',
  message: ''
}

function DonationForm() {
  const [formData, setFormData] = useState(initialForm)
  const [submitted, setSubmitted] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  function handleChange(event) {
    const { name, value } = event.target

    setFormData((previousData) => ({
      ...previousData,
      [name]: value
    }))
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setLoading(true)
    setError('')

    try {
      await apiRequest('/donations', {
        method: 'POST',
        body: JSON.stringify({
          ...formData,
          quantity: Number(formData.quantity)
        })
      })

      setSubmitted(true)
    } catch (err) {
      setError(err.message || 'Donation submission failed.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <section className="donation-section" id="donate">
      <div className="donation-container">

        <div className="donation-heading">
          <span className="donation-tag">
            💜 SPREAD KINDNESS
          </span>

          <h2>Donate a Blanket</h2>

          <p>
            Your little contribution can make someone's
            winter a little warmer.
          </p>
        </div>

        {submitted ? (
          <div className="donation-success">
            <div className="success-icon">✓</div>

            <h2>Thank you for your kindness!</h2>

            <p>
              Your donation has been successfully saved
              to the BlanketRun database.
            </p>

            <div className="success-details">
              <p><strong>Donor:</strong> {formData.name}</p>
              <p><strong>Blankets:</strong> {formData.quantity}</p>
              <p><strong>Location:</strong> {formData.location}</p>
            </div>

            <button
              type="button"
              onClick={() => {
                setFormData(initialForm)
                setSubmitted(false)
                setError('')
              }}
              className="donation-submit"
            >
              Submit Another Donation
            </button>
          </div>
        ) : (
          <form
            className="donation-form"
            onSubmit={handleSubmit}
          >
            <div className="form-row">
              <div className="form-group">
                <label htmlFor="donor-name">
                  Your Name *
                </label>

                <input
                  id="donor-name"
                  type="text"
                  name="name"
                  placeholder="Enter your full name"
                  value={formData.name}
                  onChange={handleChange}
                  required
                  maxLength={80}
                />
              </div>

              <div className="form-group">
                <label htmlFor="donor-phone">
                  Contact Number *
                </label>

                <input
                  id="donor-phone"
                  type="tel"
                  name="phone"
                  placeholder="Enter your phone number"
                  value={formData.phone}
                  onChange={handleChange}
                  pattern="[0-9]{10}"
                  title="Enter a 10-digit mobile number"
                  required
                />
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label htmlFor="blanket-quantity">
                  Number of Blankets *
                </label>

                <input
                  id="blanket-quantity"
                  type="number"
                  name="quantity"
                  placeholder="Example: 5"
                  min="1"
                  max="1000"
                  value={formData.quantity}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="blanket-condition">
                  Blanket Condition *
                </label>

                <select
                  id="blanket-condition"
                  name="condition"
                  value={formData.condition}
                  onChange={handleChange}
                  required
                >
                  <option value="">Select condition</option>
                  <option value="New">New</option>
                  <option value="Gently Used">Gently Used</option>
                  <option value="Good Condition">Good Condition</option>
                </select>
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="pickup-location">
                Pickup Location *
              </label>

              <input
                id="pickup-location"
                type="text"
                name="location"
                placeholder="Enter your area or locality"
                value={formData.location}
                onChange={handleChange}
                required
                maxLength={150}
              />
            </div>

            <div className="form-group">
              <label htmlFor="donation-message">
                Additional Information (Optional)
              </label>

              <textarea
                id="donation-message"
                name="message"
                placeholder="Tell us anything else about your donation..."
                value={formData.message}
                onChange={handleChange}
                rows="4"
                maxLength={500}
              />
            </div>

            <div className="form-note">
              🔒 Your information is submitted to the
              BlanketRun demonstration backend.
            </div>

            {error && (
              <p role="alert" style={{ color: '#c62828' }}>
                {error}
              </p>
            )}

            <button
              type="submit"
              className="donation-submit"
              disabled={loading}
            >
              {loading ? 'Submitting...' : 'Submit Donation →'}
            </button>
          </form>
        )}
      </div>
    </section>
  )
}

export default DonationForm
