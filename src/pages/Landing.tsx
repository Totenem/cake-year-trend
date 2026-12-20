import { Link } from 'react-router-dom'
import { AppBar } from '../components/AppBar'
import { CakeScene, SceneFrame } from '../components/CakeScene'
import { IconImage, IconShare, IconUsers } from '../components/Icons'
import { DEFAULT_DESIGN } from '../shapes/shapes'
import type { Design, Topper } from '../types'

// Generated sample "photos" so the collage background can be previewed without any real images.
const art = (a: string, b: string, shape: string) =>
  `data:image/svg+xml;utf8,${encodeURIComponent(
    `<svg xmlns='http://www.w3.org/2000/svg' width='240' height='240'><defs><linearGradient id='g' x1='0' y1='0' x2='1' y2='1'><stop offset='0' stop-color='${a}'/><stop offset='1' stop-color='${b}'/></linearGradient></defs><rect width='240' height='240' fill='url(#g)'/>${shape}</svg>`,
  )}`
const sun = "<circle cx='170' cy='70' r='34' fill='#fff6' /><path d='M0 200 Q60 120 120 190 T240 170 V240 H0Z' fill='#0002'/>"
const hills = "<path d='M0 190 L70 100 L120 160 L170 80 L240 190 V240 H0Z' fill='#0003'/><circle cx='60' cy='60' r='18' fill='#fff7'/>"
const dots = "<circle cx='70' cy='80' r='26' fill='#fff5'/><circle cx='150' cy='150' r='40' fill='#fff4'/><circle cx='190' cy='60' r='14' fill='#fff6'/>"
const waves = "<path d='M0 120 Q30 90 60 120 T120 120 T180 120 T240 120 V240 H0Z' fill='#fff4'/><path d='M0 170 Q30 140 60 170 T120 170 T180 170 T240 170 V240 H0Z' fill='#fff3'/>"
const photos = [
  art('#f6a6b8', '#f7d9a0', sun),
  art('#8ec5e8', '#c9e8d8', hills),
  art('#b9a4f0', '#f5b3d1', dots),
  art('#7fd1ae', '#bde0fe', waves),
]

const sample: Topper[] = [
  { id: 'a', shape: 'heart', color: '#ffd1dc', stick: '#f4a3b8', text: 'Travel goals achieved', image: photos[0], x: 0, y: 0 },
  { id: 'b', shape: 'star', color: '#ffe08a', stick: '#7fd1ae', text: 'First 10K', x: 0, y: 0 },
  { id: 'c', shape: 'cloud', color: '#ffffff', stick: '#b79cff', text: 'Moved into my own place', image: photos[1], x: 0, y: 0 },
  { id: 'd', shape: 'circle', color: '#e9d5ff', stick: '#ff7a7a', text: 'Learned to bake', image: photos[2], x: 0, y: 0 },
  { id: 'e', shape: 'square', color: '#bde0fe', stick: '#f7c948', text: 'Promoted', image: photos[3], x: 0, y: 0 },
]
const heroDesign: Design = { ...DEFAULT_DESIGN, title: 'My 2026', collage: true }

const steps = [
  { icon: <IconImage />, title: 'Design the cake', body: 'Pick a flavor, frosting, plate and background — or let your photos tile behind it like an Instagram grid.' },
  { icon: <IconShare />, title: 'Top it with your year', body: 'Each achievement is a topper: text, a photo, or both, in a heart, star, cloud or any of seven shapes.' },
  { icon: <IconUsers />, title: 'Share it or bake it together', body: 'Save a post or story image, or start a group cake and let friends add their own toppers by link.' },
]

export default function Landing() {
  return (
    <>
      <AppBar back={false}>
        <Link to="/group/new" className="btn text">Group cake</Link>
      </AppBar>
      <main>
        <section className="hero">
          <div className="hero-copy">
            <p className="eyebrow">Year-end achievement cakes</p>
            <h1>Bake your year, one win at a time.</h1>
            <p className="lead">
              Design a cake, top it with everything you achieved, and share it as an Instagram or Facebook post or story.
              No account, no download.
            </p>
            <div className="row cta">
              <Link className="btn primary big" to="/create">Create Cake</Link>
              <Link className="btn text" to="/group/new">or start a group cake</Link>
            </div>
          </div>
          <div className="hero-cake" aria-hidden>
            <div className="float">
              <SceneFrame>
                <CakeScene design={heroDesign} toppers={sample} />
              </SceneFrame>
            </div>
          </div>
        </section>

        <section className="how" aria-labelledby="how-h">
          <h2 id="how-h">How it works</h2>
          <ol className="zig">
            {steps.map((s, i) => (
              <li key={s.title} style={{ ['--i' as string]: i }}>
                <span className="zig-num">0{i + 1}</span>
                <div className="zig-body">
                  <span className="zig-icon">{s.icon}</span>
                  <h3>{s.title}</h3>
                  <p className="muted">{s.body}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <footer className="foot">
          <span className="muted">Year Cake — your photos stay on your device unless you start a group cake.</span>
        </footer>
      </main>
    </>
  )
}
