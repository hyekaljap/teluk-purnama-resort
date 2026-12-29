import { useEffect, useMemo, useRef, useState } from 'react'
import Sea from './Sea.jsx'
import Moon from './Moon.jsx'
import { today, addDays, nightsBetween, key, fromKey, phaseOf, litOf, nameOf, nextNight } from './moon.js'

const ROOMS = [
  { id: 'beach', name: 'Beach villa', view: 'Sand at the door, waves a few steps away', price: 780, max: 4 },
  { id: 'hill', name: 'Hill villa', view: 'High above the trees, with the whole bay below', price: 640, max: 2 },
  { id: 'pier', name: 'Pier villa', view: 'Over the water, with your own wooden pier', price: 920, max: 3 },
]
const PHASES = [
  { p: 0, name: 'New moon', text: 'No moonlight at all. The darkest sky and the most stars.' },
  { p: 0.25, name: 'First quarter', text: 'The moon is up at sunset and gone around midnight.' },
  { p: 0.5, name: 'Full moon', text: 'It rises around sunset and lights the beach until morning.' },
  { p: 0.75, name: 'Last quarter', text: 'Dark evenings. The moon comes up around midnight.' },
]
const INFO = [['Check in', 'from 3pm'], ['Check out', 'by 12 noon'], ['Breakfast', 'included every morning'], ['Change of plans', 'free to cancel up to 7 days before']]

const rm = (n) => `RM ${n.toLocaleString('en-MY')}`
const short = (d) => d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })
const long = (d) => d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })

function Calendar({ from, to, onPick }) {
  const [month, setMonth] = useState(() => new Date(from.getFullYear(), from.getMonth(), 1, 12))
  useEffect(() => { setMonth(new Date(from.getFullYear(), from.getMonth(), 1, 12)) }, [key(from)])
  const now = today()
  const days = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate()
  const lead = (month.getDay() + 6) % 7
  const go = (n) => setMonth(new Date(month.getFullYear(), month.getMonth() + n, 1, 12))
  const first = month <= now
  return (
    <div className="cal">
      <div className="calhead">
        <h3>{month.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })}</h3>
        <button onClick={() => go(-1)} disabled={first} aria-label="Previous month">←</button>
        <button onClick={() => go(1)} aria-label="Next month">→</button>
      </div>
      <div className="grid">
        {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => <span key={d} className="dow">{d}</span>)}
        {Array.from({ length: days }, (_, i) => {
          const d = addDays(month, i), p = phaseOf(d), n = nameOf(d), k = key(d)
          const cls = k === key(from) ? (to ? 'start' : 'start solo') : to && k === key(to) ? 'end' : to && d > from && d < to ? 'mid' : ''
          return (
            <button key={k} className={cls} style={i ? null : { gridColumnStart: lead + 1 }} disabled={d < now && k !== key(now)} onClick={() => onPick(d)}
              aria-pressed={!!cls} aria-label={`${long(d)}, ${n.toLowerCase()}`}>
              <b>{i + 1}</b><Moon phase={p} />
            </button>
          )
        })}
      </div>
    </div>
  )
}

export default function App({ saved }) {
  const start = useMemo(() => nextNight(addDays(today(), 1), 'Full moon'), [])
  const [from, setFrom] = useState(() => (saved.from ? fromKey(saved.from) : start))
  const [to, setTo] = useState(() => (saved.from ? saved.to && fromKey(saved.to) : addDays(start, 3)))
  const [roomId, setRoom] = useState(saved.room || 'beach')
  const [guests, setGuests] = useState(saved.guests || 2)
  const [name, setName] = useState(saved.name || '')
  const [email, setEmail] = useState(saved.email || '')
  const [done, setDone] = useState(false)

  const state = useRef(); state.current = { from: key(from), to: to && key(to), room: roomId, guests, name, email }
  useEffect(() => { window.claude?.hot?.snapshot?.(() => state.current) }, [])

  const room = ROOMS.find((r) => r.id === roomId)
  const nights = to ? nightsBetween(from, to) : 0
  const phase = phaseOf(from), moon = nameOf(from)
  const month30 = useMemo(() => Array.from({ length: 30 }, (_, i) => addDays(today(), i)), [])
  const strip = useRef()

  const startAt = (d) => { setFrom(d); setTo(addDays(d, nights || 2)); setDone(false) }
  const pick = (d) => {
    setDone(false)
    if (!to && d > from) setTo(d)
    else { setFrom(d); setTo(null) }
  }
  const choose = (r) => { setRoom(r.id); setGuests((g) => Math.min(g, r.max)); setDone(false) }

  useEffect(() => {
    const el = strip.current, on = el?.querySelector('.on')
    if (on) el.scrollLeft = on.offsetLeft - el.clientWidth / 2 + on.clientWidth / 2
  }, [])

  const text = to && `Hi Teluk Purnama! I'd like to book:\n${room.name}, ${guests} ${guests > 1 ? 'guests' : 'guest'}\n${short(from)} to ${short(to)} (${nights} ${nights > 1 ? 'nights' : 'night'})\nTotal: ${rm(nights * room.price)}\nName: ${name}`

  return (
    <>
      <header className="hero" id="top">
        <Sea phase={phase} view="hero" label={`The bay at night under a ${moon.toLowerCase()}`} />
        <nav><a className="brand" href="#top">Teluk Purnama</a><a href="#dates">Dates</a><a href="#villas">Villas</a><a href="#moon">The moon</a><a className="btn small" href="#book">Book</a></nav>
        <div className="pitch">
          <h1>Pick your moon</h1>
          <p>A small resort on a quiet bay in Langkawi. Choose the night, and see the sky you’ll sleep under.</p>
          <a className="btn" href="#dates">Choose your dates</a>
        </div>
        <div className="mark">Halaman Digital</div>
        <div className="tonight" aria-live="polite"><b>{short(from)}</b><span>{moon}, {Math.round(litOf(phase) * 100)}% lit</span></div>
        <div className="strip" ref={strip} role="group" aria-label="The next 30 nights">
          {month30.map((d) => (
            <button key={key(d)} className={key(d) === key(from) ? 'on' : ''} onClick={() => startAt(d)} aria-pressed={key(d) === key(from)} aria-label={`${long(d)}, ${nameOf(d).toLowerCase()}`}>
              <Moon phase={phaseOf(d)} /><span>{d.getDate()}</span>
            </button>
          ))}
        </div>
      </header>

      <main>
        <section className="dates" id="dates">
          <div className="side">
            <h2>When are you coming?</h2>
            <p>Tap the night you arrive, then the day you leave.</p>
            <div className="quick">
              {['Full moon', 'New moon'].map((n) => {
                const d = nextNight(addDays(today(), 1), n)
                return <button key={n} onClick={() => startAt(d)}><Moon phase={phaseOf(d)} /><span><b>Next {n.toLowerCase()}</b>{short(d)}</span></button>
              })}
            </div>
            <p className="stay" aria-live="polite">{to ? <><b>{nights} {nights > 1 ? 'nights' : 'night'}</b>{short(from)} to {short(to)}</> : <><b>Arriving {short(from)}</b>Now tap the day you leave</>}</p>
          </div>
          <Calendar from={from} to={to} onPick={pick} />
        </section>

        <section className="villas" id="villas">
          <Sea phase={phase} view={roomId} label={`View from the ${room.name.toLowerCase()} on your first night`} />
          <div className="over">
            <h2>Choose your view</h2>
            <fieldset>
              <legend className="sr">Villa</legend>
              {ROOMS.map((r) => (
                <label key={r.id}>
                  <input type="radio" name="room" checked={r.id === roomId} onChange={() => choose(r)} />
                  <span className="rname">{r.name}</span><span className="rprice">{rm(r.price)} <small>a night</small></span>
                  <span className="rview">{r.view}. Up to {r.max} guests.</span>
                </label>
              ))}
            </fieldset>
          </div>
        </section>

        <section className="book" id="book">
          <h2>Your stay</h2>
          <form onSubmit={(e) => { e.preventDefault(); if (to) setDone(true) }}>
            <dl>
              <div><dt>Arrive</dt><dd>{short(from)}</dd></div>
              <div><dt>Leave</dt><dd>{to ? short(to) : <a href="#dates">Choose a day</a>}</dd></div>
              <div><dt>Villa</dt><dd>{room.name}</dd></div>
              <div><dt>First night</dt><dd className="withmoon"><Moon phase={phase} />{moon}</dd></div>
            </dl>
            <div className="fields">
              <div className="guests">
                <span id="gl">Guests</span>
                <div><button type="button" onClick={() => setGuests(guests - 1)} disabled={guests <= 1} aria-label="One guest fewer">−</button><output aria-labelledby="gl">{guests}</output><button type="button" onClick={() => setGuests(guests + 1)} disabled={guests >= room.max} aria-label="One guest more">+</button></div>
              </div>
              <label>Your name<input id="name" autoComplete="name" required value={name} onChange={(e) => setName(e.target.value)} /></label>
              <label>Email<input id="email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></label>
            </div>
            <div className="pay">
              <p>{to ? `${nights} ${nights > 1 ? 'nights' : 'night'} at ${rm(room.price)}` : 'Choose the day you leave to see the total'}</p>
              <strong>{to ? rm(nights * room.price) : 'RM –'}</strong>
              {done
                ? <div className="done" role="status"><b>That’s the whole booking, {name.split(' ')[0]}.</b> This is a sample site, so nothing was sent or charged.<a className="btn" target="_blank" rel="noreferrer" href={`https://wa.me/?text=${encodeURIComponent(text)}`}>See it as a WhatsApp message</a></div>
                : <button className="btn" disabled={!to}>Request to book</button>}
            </div>
          </form>
        </section>

        <section className="phases" id="moon">
          <h2>What each moon gives you</h2>
          <ul>{PHASES.map((x) => {
            const d = nextNight(addDays(today(), 1), x.name)
            return <li key={x.name}><Moon phase={x.p} /><h3>{x.name}</h3><p>{x.text}</p><a href="#dates" onClick={() => startAt(d)}>Stay on {short(d)}</a></li>
          })}</ul>
        </section>

        <section className="info">
          <dl>{INFO.map(([a, b]) => <div key={a}><dt>{a}</dt><dd>{b}</dd></div>)}</dl>
        </section>
      </main>
      <footer>
        <div>
          <p>Concept website. Teluk Purnama is not a real resort, and the prices and policies are samples. Moon phases are worked out for 9pm in Malaysia.</p>
          <p className="credits">
            Moon: <a href="https://svs.gsfc.nasa.gov/4720" target="_blank" rel="noreferrer">NASA’s Scientific Visualization Studio</a>. Palm trees: <a href="https://sketchfab.com/3d-models/date-palm-11acf710e6c149daa8d6fb8cdc5d087f" target="_blank" rel="noreferrer">Date Palm</a> by evolveduk and <a href="https://sketchfab.com/3d-models/coconut-palm-trees-free-low-poly-0e84a55ab79a44ecaa693675408aa252" target="_blank" rel="noreferrer">Coconut Palm Trees</a> by Lady Lion Studios, both adapted under <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">CC BY 4.0</a>.
          </p>
        </div>
        <b>Website by Halaman Digital</b>
      </footer>
    </>
  )
}
