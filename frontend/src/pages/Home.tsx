import {ArrowRight, Boxes, FileDown, ShieldCheck, Sparkles} from "lucide-react";
import {Link} from "react-router-dom";

const highlights = [
  {icon: Boxes, title: "Inventory clarity", text: "Track products, stock movements, and low-stock signals in one focused workspace."},
  {icon: FileDown, title: "Invoice-ready workflows", text: "Create sales challans, confirm stock changes, and print polished invoice PDFs."},
  {icon: ShieldCheck, title: "Controlled access", text: "Role-based access and administrator approval keep every operation accountable."},
];

export default function Home() {
  return (
    <main className="home-shell">
      <div className="home-orbit home-orbit-one" aria-hidden="true" />
      <div className="home-orbit home-orbit-two" aria-hidden="true" />
      <nav className="home-nav">
        <Link to="/" className="brand-lockup"><span className="brand-mark">F</span><span>Fundsroom <em>ERP</em></span></Link>
        <div className="home-nav-actions">
          <Link to="/login" className="home-link">Sign in</Link>
          <Link to="/login?mode=signup" className="home-cta">Create account <ArrowRight size={16}/></Link>
        </div>
      </nav>
      <section className="home-hero">
        <div className="hero-copy">
          <div className="eyebrow"><Sparkles size={15}/> Operations, made visible</div>
          <h1>Run the day with <span>fewer blind spots.</span></h1>
          <p>Fundsroom brings customer follow-ups, inventory, challans, approvals, and reporting into one calm operations portal.</p>
          <div className="hero-actions">
            <Link to="/login" className="hero-primary">Enter the portal <ArrowRight size={18}/></Link>
            <Link to="/login?mode=signup" className="hero-secondary">Request access</Link>
          </div>
          <div className="hero-note"><span className="status-dot"/> Built for teams that need a clear next move.</div>
        </div>
        <div className="hero-panel" aria-label="Operations dashboard preview">
          <div className="panel-topline"><span>Today at a glance</span><span className="panel-live">LIVE</span></div>
          <div className="panel-number">84<span>%</span></div>
          <div className="panel-label">workflow readiness</div>
          <div className="panel-bars"><span/><span/><span/><span/><span/><span/><span/></div>
          <div className="panel-foot"><span>Stock health</span><strong>On track</strong></div>
        </div>
      </section>
      <section className="home-highlights">
        {highlights.map(({icon: Icon, title, text}) => <article key={title} className="highlight"><div className="highlight-icon"><Icon size={19}/></div><h2>{title}</h2><p>{text}</p></article>)}
      </section>
      <div className="floating-logo" aria-hidden="true"><span className="brand-mark">F</span><span>FUNDSROOM</span></div>
    </main>
  );
}
