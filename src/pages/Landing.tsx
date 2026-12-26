import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/lib/supabase';
import heroImg from '@/assets/landing-hero.jpg';
import './landing.css';

// The public front page at "/". Signed-out visitors see this; the Login links
// route to the existing /login screen. Markup is kept as HTML to preserve the
// original landing page's inline SVGs exactly; styles are scoped under #dl-landing.
export function Landing() {
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [contactOpen, setContactOpen] = useState(false);

  const onClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const t = e.target as HTMLElement;
    if (t.closest('[data-menu-toggle]')) { e.preventDefault(); setMenuOpen((o) => !o); return; }
    if (t.closest('[data-contact]')) { e.preventDefault(); setContactOpen(true); setMenuOpen(false); return; }
    const navEl = t.closest('a[data-nav]');
    if (navEl) { e.preventDefault(); setMenuOpen(false); navigate(navEl.getAttribute('data-nav') || '/login'); return; }
    if (t.closest('a[href^="#"]')) { setMenuOpen(false); } // let the anchor scroll, just close the menu
  };

  const html = `
<header>
  <div class="wrap nav">
    <span class="brand"><span class="logo">DL</span> People &amp; Compliance</span>
    <span class="spacer"></span>
    <nav class="nav-links">
      <a class="ghost" href="#platform">Platform</a>
      <a class="ghost" href="#compliance">Compliance</a>
      <a class="ghost" href="#pricing">Pricing</a>
      <a class="btn ghost sm" data-contact href="#contact">Get in touch</a>
      <a class="btn primary" data-nav="/login" href="/login">Login</a>
    </nav>
    <button class="menu-btn" data-menu-toggle aria-label="Open menu"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M4 7h16M4 12h16M4 17h16"/></svg></button>
  </div>
</header>

<section class="hero">
  <div class="wrap hero-grid">
    <div>
      <p class="eyebrow">HR &amp; Sponsor Licence Compliance</p>
      <h1>Run your team. Keep your licence. From one login.</h1>
      <p class="lede">One platform that runs your HR and watches your sponsor duties, so a missed visa date or a late report never puts your licence at risk. Built for sponsors who would rather be inspection-ready than hopeful.</p>
      <div class="cta-row">
        <a class="btn primary lg" data-nav="/login" href="/login">Login</a>
        <a class="btn ghost lg" href="#platform">See the platform</a>
      </div>
      <p class="note">UK-hosted. Your data, your accounts. Replaces your HR subscription and your compliance service.</p>
    </div>
    <div class="shot">
      <img src="${heroImg}" alt="Two colleagues reviewing the platform on a laptop">
      <div class="score-badge">
        <div class="ring-wrap">
          <svg class="ring" viewBox="0 0 48 48" aria-hidden="true">
            <circle cx="24" cy="24" r="19" fill="none" stroke="var(--line)" stroke-width="6"></circle>
            <circle cx="24" cy="24" r="19" fill="none" stroke="var(--good)" stroke-width="6" stroke-linecap="round" stroke-dasharray="119.4" stroke-dashoffset="12" transform="rotate(-90 24 24)"></circle>
          </svg>
          <span class="ring-num">90</span>
        </div>
        <span class="s-lab"><b>Readiness score</b><span>Inspection-ready</span></span>
      </div>
    </div>
  </div>
</section>

<div class="trust">
  <div class="wrap trust-row">
    <span class="trust-item"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M12 2 4 6v6c0 5 3.4 8.3 8 10 4.6-1.7 8-5 8-10V6z"/></svg> UK data residency</span>
    <span class="trust-item"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><rect x="3" y="11" width="18" height="10" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg> Row-level security</span>
    <span class="trust-item"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M12 8v4l3 2"/><circle cx="12" cy="12" r="9"/></svg> Append-only audit trail</span>
    <span class="trust-item"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M21 12a9 9 0 1 1-9-9"/><path d="M21 3v6h-6"/></svg> Nightly off-site backup</span>
  </div>
</div>

<section class="band">
  <div class="wrap">
    <div class="head">
      <p class="eyebrow">Why this matters</p>
      <h2>The cost of getting it wrong has never been higher.</h2>
      <p>Enforcement has shifted from occasional site visits to data-led checks run from a desk, and the numbers have climbed fast.</p>
    </div>
    <div class="stats">
      <div class="stat"><p class="big">1,948</p><p>Sponsor licences revoked in the year to June 2025, more than double the 937 the year before.</p><p class="src">Source: Home Office, 2025</p></div>
      <div class="stat"><p class="big">+102%</p><p>Rise in Skilled Worker sponsor licence suspensions, from 1,693 in 2024 to 3,416 in 2025.</p><p class="src">Source: Home Office, 2025</p></div>
      <div class="stat"><p class="big">1,516</p><p>Licences revoked in a single quarter, Q4 2025, the highest number on record.</p><p class="src">Source: Home Office, Q4 2025</p></div>
      <div class="stat"><p class="big">&pound;60,000</p><p>Maximum civil penalty per illegal worker, on top of losing the licence itself.</p><p class="src">Source: Home Office</p></div>
    </div>
  </div>
</section>

<section class="band" id="platform">
  <div class="wrap">
    <div class="head">
      <p class="eyebrow">Two apps, one login</p>
      <h2>Everything your people need. Everything the Home Office expects.</h2>
      <p>Clean separation between the two, so your team never sees the compliance side and you see all of it.</p>
    </div>
    <div class="apps">
      <div class="app-card">
        <p class="tag">DL People</p>
        <h3>Human Resources</h3>
        <ul>
          <li><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M20 6 9 17l-5-5"/></svg> Employees, leave and holiday with approvals and a team calendar</li>
          <li><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M20 6 9 17l-5-5"/></svg> Absence, recruitment and onboarding</li>
          <li><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M20 6 9 17l-5-5"/></svg> Documents, a versioned policy library and company news</li>
          <li><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M20 6 9 17l-5-5"/></svg> A self-service portal for staff, with role-based access</li>
        </ul>
      </div>
      <div class="app-card" id="compliance">
        <p class="tag">DL Compliance</p>
        <h3>Sponsor Duties</h3>
        <ul>
          <li><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M20 6 9 17l-5-5"/></svg> Right to work, visa and eVisa tracking with follow-ups scheduled</li>
          <li><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M20 6 9 17l-5-5"/></svg> Appendix D record keeping and change reporting on 10 and 20 day deadlines</li>
          <li><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M20 6 9 17l-5-5"/></svg> A nightly readiness score across the five UKVI areas</li>
          <li><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M20 6 9 17l-5-5"/></svg> A one-click, inspection-ready audit pack</li>
        </ul>
      </div>
    </div>
  </div>
</section>

<section class="band alt">
  <div class="wrap">
    <div class="head">
      <p class="eyebrow">What it does for you</p>
      <h2>The worrying, handled.</h2>
      <p>The hard parts of sponsor compliance, turned into a few clicks and a nightly routine.</p>
    </div>
    <div class="caps">
      <div class="cap">
        <div class="ic"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 12a9 9 0 1 0 9-9"/><path d="M12 7v5l3 2"/></svg></div>
        <h3>It watches the calendar</h3>
        <p>Every visa expiry, follow-up and reporting deadline tracked. Alerts before a date bites, and a morning digest in your inbox.</p>
      </div>
      <div class="cap">
        <div class="ic"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m12 3 2.1 4.3 4.7.7-3.4 3.3.8 4.7L12 13.9 7.8 16l.8-4.7L5.2 8l4.7-.7z"/></svg></div>
        <h3>Guided right to work</h3>
        <p>A wizard routes anyone to the correct check and the exact documents, then sets the statutory excuse and follow-up date for you.</p>
      </div>
      <div class="cap">
        <div class="ic"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 4h12l4 4v12H4z"/><path d="M8 12h8M8 16h5"/></svg></div>
        <h3>Guided reporting</h3>
        <p>Tell it what happened. It works out the 10 or 20 day deadline, drafts the report and chases it until it is sent.</p>
      </div>
      <div class="cap">
        <div class="ic"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg></div>
        <h3>Search everything</h3>
        <p>One box across people, policies, documents, checks and reports. Start typing, jump straight to the record.</p>
      </div>
      <div class="cap">
        <div class="ic"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 4h16v12H4z"/><path d="M4 20h16"/></svg></div>
        <h3>Readiness, nightly</h3>
        <p>A score recalculated every night across the five UKVI areas, so you always know whether you are ready, not whether you hope you are.</p>
      </div>
      <div class="cap">
        <div class="ic"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 3v12m0 0 4-4m-4 4-4-4"/><path d="M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2"/></svg></div>
        <h3>Export anything</h3>
        <p>A full worker dossier, CSV for your spreadsheets, and the complete audit pack as PDF. Your records, in your hands.</p>
      </div>
      <div class="cap">
        <div class="ic"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 10h18"/><path d="M7 15h4"/></svg></div>
        <h3>Connected to your payroll</h3>
        <p>Payslips sync directly from your payroll system into each employee's portal, with gross pay, tax and NI automatically captured. Every pay period checked against the Home Office going rate. Salary compliance proven, not assumed.</p>
      </div>
    </div>
  </div>
</section>

<section class="band">
  <div class="wrap feature">
    <div>
      <p class="eyebrow">When the Home Office knocks</p>
      <h2>Hit one button. Hand over a PDF.</h2>
      <ul>
        <li><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M20 6 9 17l-5-5"/></svg> <span><b>An inspection-readiness verdict</b> up front, with the five UKVI areas scored.</span></li>
        <li><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M20 6 9 17l-5-5"/></svg> <span><b>A page per worker</b>, right to work history, the Appendix D grid and salary compliance.</span></li>
        <li><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M20 6 9 17l-5-5"/></svg> <span><b>An open-issues tracker</b> that names every gap and the fix, built live from your data.</span></li>
      </ul>
    </div>
    <div class="areas">
      <div class="verdict"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M20 6 9 17l-5-5"/></svg> Inspection readiness: READY</div>
      <div class="area-rings">
        <div class="area"><svg width="54" height="54" viewBox="0 0 54 54"><circle cx="27" cy="27" r="21" fill="none" stroke="var(--line)" stroke-width="6"/><circle cx="27" cy="27" r="21" fill="none" stroke="var(--good)" stroke-width="6" stroke-linecap="round" stroke-dasharray="131.9" stroke-dashoffset="9" transform="rotate(-90 27 27)"/><text x="27" y="31" text-anchor="middle" font-size="14" font-weight="800" fill="var(--ink)" font-family="Plus Jakarta Sans, sans-serif">93</text></svg><p class="lab">Illegal working</p></div>
        <div class="area"><svg width="54" height="54" viewBox="0 0 54 54"><circle cx="27" cy="27" r="21" fill="none" stroke="var(--line)" stroke-width="6"/><circle cx="27" cy="27" r="21" fill="none" stroke="var(--good)" stroke-width="6" stroke-linecap="round" stroke-dasharray="131.9" stroke-dashoffset="5" transform="rotate(-90 27 27)"/><text x="27" y="31" text-anchor="middle" font-size="14" font-weight="800" fill="var(--ink)" font-family="Plus Jakarta Sans, sans-serif">96</text></svg><p class="lab">Record keeping</p></div>
        <div class="area"><svg width="54" height="54" viewBox="0 0 54 54"><circle cx="27" cy="27" r="21" fill="none" stroke="var(--line)" stroke-width="6"/><circle cx="27" cy="27" r="21" fill="none" stroke="var(--good)" stroke-width="6" stroke-linecap="round" stroke-dasharray="131.9" stroke-dashoffset="13" transform="rotate(-90 27 27)"/><text x="27" y="31" text-anchor="middle" font-size="14" font-weight="800" fill="var(--ink)" font-family="Plus Jakarta Sans, sans-serif">90</text></svg><p class="lab">Contact details</p></div>
        <div class="area"><svg width="54" height="54" viewBox="0 0 54 54"><circle cx="27" cy="27" r="21" fill="none" stroke="var(--line)" stroke-width="6"/><circle cx="27" cy="27" r="21" fill="none" stroke="var(--good)" stroke-width="6" stroke-linecap="round" stroke-dasharray="131.9" stroke-dashoffset="3" transform="rotate(-90 27 27)"/><text x="27" y="31" text-anchor="middle" font-size="14" font-weight="800" fill="var(--ink)" font-family="Plus Jakarta Sans, sans-serif">98</text></svg><p class="lab">Monitoring</p></div>
        <div class="area"><svg width="54" height="54" viewBox="0 0 54 54"><circle cx="27" cy="27" r="21" fill="none" stroke="var(--line)" stroke-width="6"/><circle cx="27" cy="27" r="21" fill="none" stroke="var(--good)" stroke-width="6" stroke-linecap="round" stroke-dasharray="131.9" stroke-dashoffset="16" transform="rotate(-90 27 27)"/><text x="27" y="31" text-anchor="middle" font-size="14" font-weight="800" fill="var(--ink)" font-family="Plus Jakarta Sans, sans-serif">88</text></svg><p class="lab">Sponsor duties</p></div>
      </div>
    </div>
  </div>
</section>

<section class="band alt">
  <div class="wrap">
    <div class="head">
      <p class="eyebrow">The maths</p>
      <h2>You already own it. Why pay two suppliers?</h2>
      <p>It replaces the HR subscription and the external compliance service, and runs on infrastructure that costs next to nothing at your size.</p>
    </div>
    <div class="cost">
      <div class="cost-card"><p class="big">2 <span>&rarr;</span> 1</p><p>Two suppliers folded into one platform you control.</p></div>
      <div class="cost-card"><p class="big">5 <span>areas</span></p><p>Scored against the exact framework an inspector assesses.</p></div>
      <div class="cost-card"><p class="big">24/7</p><p>Deadlines watched and data backed up, every night, unattended.</p></div>
    </div>
  </div>
</section>

<section class="band" id="pricing">
  <div class="wrap">
    <div class="head">
      <p class="eyebrow">Pricing</p>
      <h2>One platform. One bill. Less than you pay now.</h2>
      <p>It replaces a separate HR subscription and an external compliance service. Priced per organisation, by the size of your team.</p>
    </div>
    <div class="price-grid">
      <div class="price-card">
        <p class="pname">Essentials</p>
        <p class="amt">&pound;49<span>/mo</span></p>
        <p class="who">Up to 10 employees and 3 sponsored workers.</p>
        <ul>
          <li><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6"><path d="M20 6 9 17l-5-5"/></svg> HR: people, leave, absence and documents</li>
          <li><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6"><path d="M20 6 9 17l-5-5"/></svg> Right to work and visa tracking with alerts</li>
          <li><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6"><path d="M20 6 9 17l-5-5"/></svg> Nightly readiness score</li>
          <li><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6"><path d="M20 6 9 17l-5-5"/></svg> Employee self-service portal</li>
        </ul>
        <div class="spacer-fill"></div>
        <a class="btn ghost" data-nav="/login" href="/login">Get started</a>
      </div>
      <div class="price-card feat">
        <span class="pill">Most popular</span>
        <p class="pname">Professional</p>
        <p class="amt">&pound;149<span>/mo</span></p>
        <p class="who">Up to 50 employees and 15 sponsored workers.</p>
        <ul>
          <li><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6"><path d="M20 6 9 17l-5-5"/></svg> Everything in Essentials</li>
          <li><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6"><path d="M20 6 9 17l-5-5"/></svg> Guided change reporting on 10 and 20 day deadlines</li>
          <li><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6"><path d="M20 6 9 17l-5-5"/></svg> One-click, inspection-ready audit pack</li>
          <li><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6"><path d="M20 6 9 17l-5-5"/></svg> Payroll integration with going-rate checks</li>
          <li><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6"><path d="M20 6 9 17l-5-5"/></svg> Priority support</li>
        </ul>
        <div class="spacer-fill"></div>
        <a class="btn primary" data-nav="/login" href="/login">Get started</a>
      </div>
      <div class="price-card">
        <p class="pname">Scale</p>
        <p class="amt">&pound;299<span>/mo</span></p>
        <p class="who">Up to 150 employees, unlimited sponsored workers.</p>
        <ul>
          <li><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6"><path d="M20 6 9 17l-5-5"/></svg> Everything in Professional</li>
          <li><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6"><path d="M20 6 9 17l-5-5"/></svg> Advanced exports and worker dossiers</li>
          <li><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6"><path d="M20 6 9 17l-5-5"/></svg> Guided onboarding and data migration</li>
          <li><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6"><path d="M20 6 9 17l-5-5"/></svg> Named account contact</li>
        </ul>
        <div class="spacer-fill"></div>
        <a class="btn ghost" data-nav="/login" href="/login">Talk to us</a>
      </div>
    </div>
    <p class="price-foot">All plans are UK-hosted with nightly backups. One-off onboarding from &pound;299, covering data migration and a right to work backfill. Save two months on annual billing.</p>
  </div>
</section>

<section class="band alt" id="start">
  <div class="wrap">
    <div class="cta-band">
      <h2>Inspection-ready, today.</h2>
      <p>One login. Your team and your sponsor duties, in one place.</p>
      <div class="cta-row" style="justify-content:center">
        <a class="btn primary lg" data-contact href="#contact">Get in touch</a>
        <a class="btn ghost lg" data-nav="/login" href="/login" style="background:rgba(255,255,255,.16);color:#fff;border-color:rgba(255,255,255,.45)">Login</a>
      </div>
    </div>
  </div>
</section>

<footer>
  <div class="wrap foot">
    <span class="brand"><span class="logo">DL</span> People &amp; Compliance</span>
    <span class="spacer"></span>
    <span>DL Business Systems Ltd. Internal record-keeping system. Not a substitute for legal advice.</span>
  </div>
</footer>
`;

  return (
    <>
      <div
        id="dl-landing"
        className={menuOpen ? 'menu-open' : undefined}
        onClick={onClick}
        dangerouslySetInnerHTML={{ __html: html }}
      />
      {contactOpen && <ContactModal onClose={() => setContactOpen(false)} />}
    </>
  );
}

// Enquiry capture. Submits to the public `enquiries` table (anon insert is
// permitted; reads are staff-only via RLS).
function ContactModal({ onClose }: { onClose: () => void }) {
  const [form, setForm] = useState({ name: '', email: '', phone: '', company: '', sponsored_workers: '', message: '' });
  const [status, setStatus] = useState<'idle' | 'saving' | 'done' | 'error'>('idle');
  const [hp, setHp] = useState(''); // honeypot: real users never fill this
  const [openedAt] = useState(() => Date.now());
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.name.trim() || !form.email.trim()) return;
    // Spam guard: a filled honeypot, or a submission within 1.5s of opening, is a bot.
    // Silently show success and drop it, so bots get no signal.
    if (hp || Date.now() - openedAt < 1500) { setStatus('done'); return; }
    setStatus('saving');
    const { error } = await supabase.from('enquiries').insert({ ...form, source: 'landing' });
    setStatus(error ? 'error' : 'done');
  }

  const field = 'w-full rounded-xl border border-line bg-white px-3.5 py-2.5 text-sm text-ink focus:border-brand-400 focus:outline-none';
  return (
    <div onClick={onClose} className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4" style={{ backdropFilter: 'blur(2px)', fontFamily: 'Inter, system-ui, sans-serif' }}>
      <div onClick={(e) => e.stopPropagation()} className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
        {status === 'done' ? (
          <div className="py-6 text-center">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-rag-greenbg text-xl text-rag-green">✓</div>
            <h3 className="text-lg font-bold text-ink">Thanks, we'll be in touch</h3>
            <p className="mx-auto mt-1 max-w-xs text-sm text-ink-muted">We've received your details and will get back to you shortly.</p>
            <button onClick={onClose} className="mt-5 rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white">Close</button>
          </div>
        ) : (
          <form onSubmit={submit}>
            <div className="mb-4 flex items-start justify-between gap-4">
              <div>
                <h3 className="text-lg font-extrabold text-ink">Get in touch</h3>
                <p className="text-sm text-ink-muted">Tell us about your team and we'll be in touch.</p>
              </div>
              <button type="button" onClick={onClose} aria-label="Close" className="text-lg text-ink-faint hover:text-ink">✕</button>
            </div>
            <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true"
              value={hp} onChange={(e) => setHp(e.target.value)}
              style={{ position: 'absolute', left: '-9999px', width: 1, height: 1, opacity: 0 }} />
            <div className="space-y-3">
              <input className={field} placeholder="Full name *" value={form.name} onChange={set('name')} required />
              <input className={field} type="email" placeholder="Work email *" value={form.email} onChange={set('email')} required />
              <input className={field} placeholder="Phone number" value={form.phone} onChange={set('phone')} />
              <input className={field} placeholder="Company name" value={form.company} onChange={set('company')} />
              <select className={field} value={form.sponsored_workers} onChange={set('sponsored_workers')}>
                <option value="">Number of sponsored workers…</option>
                <option>None yet</option>
                <option>1–5</option>
                <option>6–15</option>
                <option>16–50</option>
                <option>50+</option>
              </select>
              <textarea className={field} rows={3} placeholder="How can we help?" value={form.message} onChange={set('message')} />
            </div>
            {status === 'error' && <p className="mt-3 text-sm text-rag-red">Something went wrong. Please try again, or email info@dlbusinesssystems.com.</p>}
            <button type="submit" disabled={status === 'saving'} className="mt-4 w-full rounded-xl bg-brand-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-brand-700 disabled:opacity-60">
              {status === 'saving' ? 'Sending…' : 'Send enquiry'}
            </button>
            <p className="mt-3 text-center text-[11px] text-ink-faint">We'll only use your details to respond to your enquiry.</p>
          </form>
        )}
      </div>
    </div>
  );
}
