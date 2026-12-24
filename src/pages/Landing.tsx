import { useNavigate } from 'react-router-dom';
import heroImg from '@/assets/landing-hero.jpg';
import './landing.css';

// The public front page at "/". Signed-out visitors see this; the Login links
// route to the existing /login screen. Markup is kept as HTML to preserve the
// original landing page's inline SVGs exactly; styles are scoped under #dl-landing.
export function Landing() {
  const navigate = useNavigate();

  const onClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const a = (e.target as HTMLElement).closest('a[data-nav]');
    if (a) { e.preventDefault(); navigate(a.getAttribute('data-nav') || '/login'); }
  };

  const html = `
<header>
  <div class="wrap nav">
    <span class="brand"><span class="logo">DL</span> People &amp; Compliance</span>
    <span class="spacer"></span>
    <a class="ghost" href="#platform">Platform</a>
    <a class="ghost" href="#compliance">Compliance</a>
    <a class="btn primary" data-nav="/login" href="/login">Login</a>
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
        <svg class="ring" viewBox="0 0 48 48" aria-hidden="true">
          <circle cx="24" cy="24" r="19" fill="none" stroke="var(--line)" stroke-width="6"></circle>
          <circle cx="24" cy="24" r="19" fill="none" stroke="var(--good)" stroke-width="6" stroke-linecap="round" stroke-dasharray="119.4" stroke-dashoffset="12" transform="rotate(-90 24 24)"></circle>
          <text x="24" y="28" text-anchor="middle" font-size="13" font-weight="800" fill="var(--ink)" font-family="Plus Jakarta Sans, sans-serif">90</text>
        </svg>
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

<section class="band" id="start">
  <div class="wrap">
    <div class="cta-band">
      <h2>Inspection-ready, today.</h2>
      <p>One login. Your team and your sponsor duties, in one place.</p>
      <a class="btn primary lg" data-nav="/login" href="/login">Login</a>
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

  return <div id="dl-landing" onClick={onClick} dangerouslySetInnerHTML={{ __html: html }} />;
}
