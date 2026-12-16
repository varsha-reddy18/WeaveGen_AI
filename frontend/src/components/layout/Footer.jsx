import { Link } from 'react-router-dom'
import Logo from '../common/Logo'

export default function Footer() {
  return (
    <footer id="contact" className="bg-burgundy-dark text-cream/90">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-3">
        <div>
          <Logo light />
          <p className="mt-3 max-w-xs text-sm text-cream/70">
            Generative intelligence for handloom design innovation: preserving tradition, enabling innovation.
          </p>
        </div>
        <div className="text-sm">
          <h3 className="font-display text-lg text-gold">Project</h3>
          <p className="mt-2 text-cream/80">B.Tech Artificial Intelligence and Data Science, major project</p>
          <p className="mt-1 text-cream/80">G. Ananya, D. Srinidhi, B. Varsha</p>
          <p className="mt-1 text-cream/80">Guide: Mr. V. Praveen Kumar, Sr. Assistant Professor</p>
        </div>
        <div className="text-sm">
          <h3 className="font-display text-lg text-gold">Contact</h3>
          <p className="mt-2 text-cream/80">Department of CSE (Data Science)</p>
          <p className="text-cream/80">CVR College of Engineering</p>
          <p className="text-cream/80">Vastunagar, Mangalpalli, Ibrahimpatnam, Rangareddy, Telangana 501510</p>
          <ul className="mt-3 flex gap-4">
            <li><Link className="hover:text-gold" to="/login">Login</Link></li>
            <li><Link className="hover:text-gold" to="/signup">Sign Up</Link></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-cream/10 py-4 text-center text-xs text-cream/60">
        © 2026 WeaveGen AI. Dataset: Neural-Loom (Assam Engineering College).
      </div>
    </footer>
  )
}
