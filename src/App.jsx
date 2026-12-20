
import { useState } from 'react'
import './App.css'
import './ExperiencePage.css'

import DonationForm from './DonationForm'
import RequestHelpForm from './RequestHelpForm'
import VolunteerForm from './VolunteerForm'
import ShelterSection from './ShelterSection'
import HostShelterForm from './HostShelterForm'

const stories = [
  {
    id: 'donate-story',
    image: 'https://images.unsplash.com/photo-1737061336164-e0bf05a0539b?auto=format&fit=crop&w=1000&q=85',
    alt: 'Warm blankets ready for donation',
    icon: '💜',
    title: 'Donate Blankets',
    description: 'Have extra blankets? Share them with someone who needs warmth.',
    link: 'Donate Now',
    action: 'donate'
  },
  {
    id: 'request',
    image: 'https://images.unsplash.com/photo-1469571486292-0ba58a3f068b?auto=format&fit=crop&w=800&q=85',
    alt: 'People helping their community',
    icon: '🤝',
    title: 'Request Help',
    description: 'Need blankets? Submit a request and let our volunteers help you.',
    link: 'Request Now',
    action: 'request'
  },
  {
    id: 'volunteer',
    image: 'https://images.unsplash.com/photo-1559027615-cd4628902d4a?auto=format&fit=crop&w=800&q=85',
    alt: 'Volunteer helping people',
    icon: '🙌',
    title: 'Become a Volunteer',
    description: 'Help collect and deliver blankets to people who need them.',
    link: 'Explore Tasks',
    action: 'volunteer'
  },
  {
    id: 'seek-shelter',
    image: 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=800&q=85',
    alt: 'Buildings representing shelter locations',
    icon: '🏠',
    title: 'Seek Shelter',
    description: 'Looking for a safe place to stay? Find shelter locations in your area.',
    link: 'Find Shelter',
    action: 'shelter'
  }
]

const statistics = [
  { icon: '🧣', number: '120+', label: 'Blankets Donated' },
  { icon: '👥', number: '45', label: 'Requests Received' },
  { icon: '✓', number: '32', label: 'Tasks Completed' },
  { icon: '💜', number: '18', label: 'Active Volunteers' }
]

const experienceDetails = {
  donate: {
    eyebrow: 'GIVE THE GIFT OF WARMTH',
    title: 'A little kindness can make a big difference.',
    description: 'Your extra blanket could mean a warmer, safer night for someone who needs it.',
    icon: '🧣',
    note: 'Every blanket shared carries a little hope.'
  },
  request: {
    eyebrow: 'SUPPORT WHEN IT MATTERS',
    title: 'You do not have to face the cold alone.',
    description: 'Tell us what you need and where you are. We will work to connect you with support.',
    icon: '💜',
    note: 'Asking for help is always okay.'
  },
  volunteer: {
    eyebrow: 'BE THE REASON SOMEONE SMILES',
    title: 'Your time can bring warmth to a life.',
    description: 'Join our community and help collect, organise and deliver blankets to people in need.',
    icon: '🤝',
    note: 'Small actions. Real impact.'
  },
  host: {
    eyebrow: 'OPEN YOUR DOORS',
    title: 'Help someone find a safe place to stay.',
    description: 'Register your shelter so people can discover the facilities and support you offer.',
    icon: '🏠',
    note: 'A safe place can change everything.'
  }
}

const sampleShelters = [
  {
    id: 1,
    name: 'Community Care Shelter',
    location: 'Pimpri, Pune',
    address: 'Demo Address, Pimpri, Pune',
    capacity: 50,
    available: 12,
    facilities: ['Blankets', 'Food', 'Drinking Water'],
    contact: 'Demo Contact',
    availability: 'Available'
  },
  {
    id: 2,
    name: 'Hope Winter Shelter',
    location: 'Chinchwad, Pune',
    address: 'Demo Address, Chinchwad, Pune',
    capacity: 35,
    available: 8,
    facilities: ['Blankets', 'Medical Assistance'],
    contact: 'Demo Contact',
    availability: 'Limited Availability'
  },
  {
    id: 3,
    name: 'Warm Hearts Centre',
    location: 'Pune, Maharashtra',
    address: 'Demo Address, Pune',
    capacity: 60,
    available: 20,
    facilities: ['Blankets', 'Food', 'Water', 'First Aid'],
    contact: 'Demo Contact',
    availability: 'Available'
  }
]

function ExperiencePage({ page, onBack, children }) {
  const details = experienceDetails[page]

  return (
    <div className="experience-page">

      {/* EXPERIENCE HEADER */}
      <header className="experience-header">
        <button
          type="button"
          className="experience-back"
          onClick={onBack}
        >
          <span>←</span>
          Back to BlanketRun
        </button>

        <a
          href="#home"
          className="experience-logo"
          onClick={(event) => {
            event.preventDefault()
            onBack()
          }}
        >
          <span className="experience-logo-icon">♥</span>
          Blanket<span>Run</span>
        </a>

        <span className="experience-header-label">
          SPREAD WARMTH. SHARE HOPE.
        </span>
      </header>

      {/* EXPERIENCE CONTENT */}
      <main className="experience-main">

        <section className="experience-banner">
          <div className="experience-banner-copy">
            <span className="experience-eyebrow">
              {details.eyebrow}
            </span>

            <h1>{details.title}</h1>

            <p>{details.description}</p>

            <div className="experience-promise">
              <span>♡</span>
              {details.note}
            </div>
          </div>

          <div className="experience-banner-art" aria-hidden="true">
            <div className="experience-art-circle">
              {details.icon}
            </div>
            <span className="experience-art-spark spark-one">✦</span>
            <span className="experience-art-spark spark-two">✧</span>
            <span className="experience-art-spark spark-three">✦</span>
          </div>
        </section>

        <section className="experience-form-wrap">
          {children}
        </section>

        <div className="experience-bottom">
          <span>💜</span>
          Thank you for being part of a warmer community.
        </div>

      </main>

      <footer className="experience-footer">
        © 2026 BlanketRun · Small acts of kindness create a warmer world.
      </footer>

    </div>
  )
}

function App() {
  const [activePage, setActivePage] = useState(null)
  const [registeredShelters, setRegisteredShelters] = useState([])

  function openExperience(page) {
    setActivePage(page)
    window.scrollTo({
      top: 0,
      behavior: 'smooth'
    })
  }

  function goHome() {
    setActivePage(null)
    window.scrollTo({
      top: 0,
      behavior: 'smooth'
    })
  }

  function goToShelters() {
    if (activePage) {
      setActivePage(null)

      setTimeout(() => {
        document.getElementById('shelters')?.scrollIntoView({
          behavior: 'smooth'
        })
      }, 100)
    } else {
      document.getElementById('shelters')?.scrollIntoView({
        behavior: 'smooth'
      })
    }
  }

  function handleStoryClick(action) {
    if (action === 'shelter') {
      goToShelters()
    } else {
      openExperience(action)
    }
  }

  function handleStoryKeyDown(event, action) {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      handleStoryClick(action)
    }
  }

  function handleGetStarted() {
    document.getElementById('action-cards')?.scrollIntoView({
      behavior: 'smooth'
    })
  }

  function handleShelterSubmit(newShelter) {
    setRegisteredShelters((previous) => [
      ...previous,
      newShelter
    ])

    setActivePage(null)

    setTimeout(() => {
      document.getElementById('shelters')?.scrollIntoView({
        behavior: 'smooth'
      })
    }, 200)
  }

  // Render a dedicated full-page experience.
  if (activePage) {
    return (
      <ExperiencePage
        key={activePage}
        page={activePage}
        onBack={goHome}
      >
        {activePage === 'donate' && <DonationForm />}

        {activePage === 'request' && <RequestHelpForm />}

        {activePage === 'volunteer' && <VolunteerForm />}

        {activePage === 'host' && (
          <HostShelterForm
            onShelterSubmit={handleShelterSubmit}
          />
        )}
      </ExperiencePage>
    )
  }

  // Main BlanketRun homepage.
  return (
    <div className="app">

      {/* NAVIGATION */}
      <header className="navbar">
        <a href="#home" className="logo">
          <span className="logo-icon">♥</span>
          <span>
            Blanket<span className="logo-purple">Run</span>
          </span>
        </a>

        <nav className="nav-links">
          <a href="#home">Home</a>

          <a
            href="#donate"
            onClick={(event) => {
              event.preventDefault()
              openExperience('donate')
            }}
          >
            Donate
          </a>

          <a
            href="#request"
            onClick={(event) => {
              event.preventDefault()
              openExperience('request')
            }}
          >
            Request Help
          </a>

          <a
            href="#shelters"
            onClick={(event) => {
              event.preventDefault()
              goToShelters()
            }}
          >
            Find Shelter
          </a>

          <a
            href="#host-shelter"
            onClick={(event) => {
              event.preventDefault()
              openExperience('host')
            }}
          >
            Host a Shelter
          </a>

          <a
            href="#volunteer"
            onClick={(event) => {
              event.preventDefault()
              openExperience('volunteer')
            }}
          >
            Volunteer
          </a>
        </nav>

        <button
          type="button"
          className="nav-button"
          onClick={handleGetStarted}
        >
          Get Started →
        </button>
      </header>

      <main>

        {/* HERO */}
        <section className="hero" id="home">
          <div className="hero-content">
            <div className="tagline">
              ❤️ SPREAD WARMTH. SHARE HOPE.
            </div>

            <h1>
              A little warmth can
              <span> change a life.</span>
            </h1>

            <p className="hero-description">
              Connect blanket donors, people in need and volunteers.
              Together, we can make sure nobody is left out in the cold.
            </p>

            <div className="hero-buttons">
              <button
                type="button"
                className="primary-button"
                onClick={() => openExperience('donate')}
              >
                ♡ Donate Blankets →
              </button>

              <button
                type="button"
                className="secondary-button"
                onClick={() => openExperience('request')}
              >
                Request Help
              </button>
            </div>

            <div className="hero-note">
              Every blanket shared is a little more hope delivered.
            </div>
          </div>

          <div className="hero-visual">
            <img
              src="https://images.unsplash.com/photo-1488521787991-ed7bbaae773c?auto=format&fit=crop&w=1200&q=90"
              alt="Children smiling together"
            />

            <div className="image-message">
              <span>💜</span>
              <p>Warmth begins with kindness.</p>
            </div>
          </div>
        </section>

        {/* STATISTICS */}
        <section className="stats">
          {statistics.map((stat) => (
            <div className="stat-card" key={stat.label}>
              <span className="stat-icon">{stat.icon}</span>
              <div>
                <h2>{stat.number}</h2>
                <p>{stat.label}</p>
              </div>
            </div>
          ))}
        </section>

        {/* FOUR ACTION CARDS */}
        <section className="stories" id="action-cards">
          <div className="section-heading">
            <p>MAKE A DIFFERENCE</p>
            <h2>How would you like to help?</h2>
            <span>
              One small action can bring warmth to someone's life.
            </span>
          </div>

          <div className="story-grid">
            {stories.map((story) => (
              <article
                className="story-card story-card-clickable"
                id={story.id}
                key={story.id}
                role="button"
                tabIndex={0}
                aria-label={`${story.title}. ${story.description}`}
                onClick={() => handleStoryClick(story.action)}
                onKeyDown={(event) =>
                  handleStoryKeyDown(event, story.action)
                }
              >
                <div className="story-image">
                  <img
                    src={story.image}
                    alt={story.alt}
                    loading="lazy"
                  />
                </div>

                <div className="story-content">
                  <div className="story-title">
                    <span>{story.icon}</span>
                    <h3>{story.title}</h3>
                  </div>

                  <p>{story.description}</p>

                  <span className="story-action">
                    {story.link} →
                  </span>
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* FIND SHELTER */}
        <ShelterSection
          shelters={[
            ...sampleShelters,
            ...registeredShelters
          ]}
        />

        {/* HOST A SHELTER */}
        <section className="closing-section" id="host-shelter">
          <div className="closing-content">
            <p className="closing-eyebrow">
              ARE YOU A SHELTER ORGANIZER?
            </p>

            <h2>
              Open your doors. Share warmth. Make a difference.
            </h2>

            <p className="closing-description">
              Register your shelter and help people find a safe place
              during difficult times.
            </p>

            <button
              type="button"
              className="closing-donate-button"
              onClick={() => openExperience('host')}
            >
              Register Your Shelter →
            </button>
          </div>
        </section>

      </main>

      {/* FOOTER */}
      <footer className="site-footer">
        <div className="footer-brand">♥ BlanketRun</div>
        <p>Small acts of kindness create a warmer world.</p>
        <p className="copyright">
          © 2026 Blanket Run | Hackathon Demo
        </p>
      </footer>

    </div>
  )
}

export default App
