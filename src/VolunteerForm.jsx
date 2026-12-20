
import { useState } from 'react'
import './VolunteerForm.css'
import './VolunteerTasks.css'
import apiRequest from './services/api'

const initialForm = {
  name: '',
  phone: '',
  location: '',
  task: 'Blanket Collection',
  availability: 'Weekends'
}

function VolunteerForm() {
  const [form, setForm] = useState(initialForm)
  const [volunteerId, setVolunteerId] = useState('')
  const [registered, setRegistered] = useState(false)

  const [registering, setRegistering] = useState(false)
  const [tasks, setTasks] = useState([])
  const [tasksLoading, setTasksLoading] = useState(false)
  const [actionLoading, setActionLoading] = useState('')
  const [myTaskIds, setMyTaskIds] = useState([])

  const [error, setError] = useState('')
  const [taskError, setTaskError] = useState('')
  const [success, setSuccess] = useState('')

  function handleChange(event) {
    setForm((previous) => ({
      ...previous,
      [event.target.name]: event.target.value
    }))
  }

  // =====================================
  // LOAD DELIVERY TASKS FROM AWS
  // =====================================

  async function loadTasks() {
    setTasksLoading(true)
    setTaskError('')

    try {
      const result = await apiRequest('/deliveries')

      setTasks(
        Array.isArray(result.deliveries)
          ? result.deliveries
          : []
      )
    } catch (err) {
      setTaskError(err.message || 'Unable to load delivery tasks.')
    } finally {
      setTasksLoading(false)
    }
  }

  // =====================================
  // REGISTER VOLUNTEER
  // =====================================

  async function handleSubmit(event) {
    event.preventDefault()
    setRegistering(true)
    setError('')

    try {
      const result = await apiRequest('/volunteers', {
        method: 'POST',
        body: JSON.stringify(form)
      })

      if (!result.record?.id) {
        throw new Error('Volunteer registration succeeded without an ID.')
      }

      setVolunteerId(result.record.id)
      setRegistered(true)

      await loadTasks()
    } catch (err) {
      setError(err.message || 'Registration failed.')
    } finally {
      setRegistering(false)
    }
  }

  // =====================================
  // CLAIM A DELIVERY
  // =====================================

  async function handleClaim(taskId) {
    if (!volunteerId) {
      setTaskError('Register as a volunteer first.')
      return
    }

    setActionLoading(taskId)
    setTaskError('')
    setSuccess('')

    try {
      const result = await apiRequest(
        `/deliveries/${encodeURIComponent(taskId)}/claim`,
        {
          method: 'PATCH',
          body: JSON.stringify({
            volunteerId
          })
        }
      )

      setTasks((previous) =>
        previous.map((task) =>
          task.id === taskId ? result.delivery : task
        )
      )

      setMyTaskIds((previous) =>
        previous.includes(taskId)
          ? previous
          : [...previous, taskId]
      )

      setSuccess('Delivery successfully claimed!')
    } catch (err) {
      setTaskError(err.message || 'Could not claim this delivery.')
      await loadTasks()
    } finally {
      setActionLoading('')
    }
  }

  // =====================================
  // UPDATE DELIVERY STATUS
  // =====================================

  async function handleStatusUpdate(taskId, status) {
    setActionLoading(taskId)
    setTaskError('')
    setSuccess('')

    try {
      const result = await apiRequest(
        `/deliveries/${encodeURIComponent(taskId)}/status`,
        {
          method: 'PATCH',
          body: JSON.stringify({
            volunteerId,
            status
          })
        }
      )

      setTasks((previous) =>
        previous.map((task) =>
          task.id === taskId ? result.delivery : task
        )
      )

      setSuccess(
        status === 'Delivered'
          ? 'Amazing! Delivery completed successfully.'
          : 'Delivery marked as picked up.'
      )
    } catch (err) {
      setTaskError(err.message || 'Could not update delivery status.')
    } finally {
      setActionLoading('')
    }
  }

  // =====================================
  // REGISTERED VOLUNTEER DASHBOARD
  // =====================================

  if (registered) {
    const availableTasks = tasks.filter(
      (task) => task.status === 'Available'
    )

    const myTasks = tasks.filter(
      (task) => myTaskIds.includes(task.id)
    )

    return (
      <section className="volunteer-section">
        <div className="volunteer-container volunteer-dashboard">

          <div className="volunteer-heading">
            <span>💜 VOLUNTEER DASHBOARD</span>
            <h2>Welcome, {form.name}!</h2>
            <p>
              Thank you for joining BlanketRun.
              Find a delivery task and help someone stay warm.
            </p>
          </div>

          <div className="volunteer-dashboard-stats">

            <div className="volunteer-stat">
              <span>📦</span>
              <strong>{availableTasks.length}</strong>
              <small>Available Tasks</small>
            </div>

            <div className="volunteer-stat">
              <span>🤝</span>
              <strong>{myTasks.length}</strong>
              <small>My Claimed Tasks</small>
            </div>

            <div className="volunteer-stat">
              <span>💜</span>
              <strong>
                {myTasks.filter(
                  (task) => task.status === 'Delivered'
                ).length}
              </strong>
              <small>Completed by Me</small>
            </div>

          </div>

          <div className="volunteer-task-header">
            <div>
              <h3>Delivery Tasks</h3>
              <p>Tasks loaded from AWS DynamoDB.</p>
            </div>

            <button
              type="button"
              className="volunteer-refresh"
              onClick={loadTasks}
              disabled={tasksLoading}
            >
              {tasksLoading ? 'Loading...' : '↻ Refresh'}
            </button>
          </div>

          {success && (
            <p className="volunteer-task-success" role="status">
              ✓ {success}
            </p>
          )}

          {taskError && (
            <p className="volunteer-task-error" role="alert">
              {taskError}
            </p>
          )}

          {tasksLoading ? (
            <p className="volunteer-empty">
              Loading delivery tasks...
            </p>
          ) : tasks.length === 0 ? (
            <div className="volunteer-empty">
              <span>📦</span>
              <h3>No delivery tasks yet</h3>
              <p>
                New delivery tasks will appear here when
                donations are assigned for collection.
              </p>
            </div>
          ) : (
            <div className="volunteer-task-list">

              {tasks.map((task) => {
                const isMine = myTaskIds.includes(task.id)
                const busy = actionLoading === task.id

                return (
                  <article
                    className="volunteer-task-card"
                    key={task.id}
                  >
                    <div className="volunteer-task-top">
                      <div>
                        <span className="volunteer-task-label">
                          DELIVERY TASK
                        </span>
                        <h4>Blanket Donation Delivery</h4>
                      </div>

                      <span
                        className={`volunteer-task-status status-${task.status
                          .toLowerCase()
                          .replace(/\s+/g, '-')}`}
                      >
                        {task.status}
                      </span>
                    </div>

                    <p className="volunteer-task-id">
                      Task ID: {task.id}
                    </p>

                    <p className="volunteer-task-id">
                      Donation ID: {task.donationId}
                    </p>

                    <div className="volunteer-task-actions">

                      {task.status === 'Available' && (
                        <button
                          type="button"
                          onClick={() => handleClaim(task.id)}
                          disabled={Boolean(actionLoading)}
                        >
                          {busy ? 'Claiming...' : 'Claim Delivery →'}
                        </button>
                      )}

                      {isMine && task.status === 'Claimed' && (
                        <button
                          type="button"
                          onClick={() =>
                            handleStatusUpdate(task.id, 'Picked Up')
                          }
                          disabled={Boolean(actionLoading)}
                        >
                          {busy ? 'Updating...' : 'Mark as Picked Up →'}
                        </button>
                      )}

                      {isMine && task.status === 'Picked Up' && (
                        <button
                          type="button"
                          onClick={() =>
                            handleStatusUpdate(task.id, 'Delivered')
                          }
                          disabled={Boolean(actionLoading)}
                        >
                          {busy ? 'Updating...' : 'Mark as Delivered ✓'}
                        </button>
                      )}

                      {task.status === 'Delivered' && (
                        <span className="volunteer-completed">
                          ✓ Delivery completed
                        </span>
                      )}

                      {!isMine &&
                        ['Claimed', 'Picked Up'].includes(task.status) && (
                          <span className="volunteer-completed">
                            Currently in progress
                          </span>
                        )}

                    </div>
                  </article>
                )
              })}

            </div>
          )}

          <button
            type="button"
            className="volunteer-register-another"
            onClick={() => {
              setRegistered(false)
              setVolunteerId('')
              setMyTaskIds([])
              setForm(initialForm)
              setSuccess('')
              setTaskError('')
            }}
          >
            Register Another Volunteer
          </button>

          <p className="volunteer-note">
            Demo dashboard: volunteer identities are not yet
            authenticated by AWS.
          </p>

        </div>
      </section>
    )
  }

  // =====================================
  // VOLUNTEER REGISTRATION FORM
  // =====================================

  return (
    <section className="volunteer-section">
      <div className="volunteer-container">

        <div className="volunteer-heading">
          <span>💜 JOIN OUR COMMUNITY</span>
          <h2>Become a Volunteer</h2>
          <p>
            Your time and kindness can help someone stay warm.
          </p>
        </div>

        <form className="volunteer-form" onSubmit={handleSubmit}>

          <label htmlFor="volunteer-name">Full Name</label>
          <input
            id="volunteer-name"
            name="name"
            value={form.name}
            onChange={handleChange}
            placeholder="Enter your name"
            maxLength={80}
            required
          />

          <label htmlFor="volunteer-phone">Contact Number</label>
          <input
            id="volunteer-phone"
            name="phone"
            type="tel"
            value={form.phone}
            onChange={handleChange}
            placeholder="Enter your phone number"
            pattern="[0-9]{10}"
            title="Enter a 10-digit mobile number"
            required
          />

          <label htmlFor="volunteer-location">Preferred Location</label>
          <input
            id="volunteer-location"
            name="location"
            value={form.location}
            onChange={handleChange}
            placeholder="City or area"
            maxLength={150}
            required
          />

          <label htmlFor="volunteer-task">
            Choose Your Volunteer Task
          </label>
          <select
            id="volunteer-task"
            name="task"
            value={form.task}
            onChange={handleChange}
          >
            <option>Blanket Collection</option>
            <option>Blanket Sorting and Packing</option>
            <option>Blanket Distribution</option>
            <option>Shelter Assistance</option>
            <option>General Support</option>
          </select>

          <label htmlFor="volunteer-availability">
            Your Availability
          </label>
          <select
            id="volunteer-availability"
            name="availability"
            value={form.availability}
            onChange={handleChange}
          >
            <option>Weekdays</option>
            <option>Weekends</option>
            <option>Both Weekdays and Weekends</option>
            <option>Flexible</option>
          </select>

          {error && (
            <p role="alert" className="volunteer-task-error">
              {error}
            </p>
          )}

          <button type="submit" disabled={registering}>
            {registering
              ? 'Registering...'
              : 'Join as Volunteer →'}
          </button>

          <p className="volunteer-note">
            Registration is saved to the BlanketRun AWS database.
          </p>

        </form>
      </div>
    </section>
  )
}

export default VolunteerForm
