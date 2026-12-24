import { useEffect, useMemo, useState } from 'react';
import { TrendingUp, TrendingDown, Download, Wallet } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { useAuth } from '@/contexts/AuthContext';
import { fetchMyWorker } from '@/lib/me';
import { supabase } from '@/lib/supabase';
import { PageHeader, Card } from '@/components/ui';
import { downloadPayslipPdf, type Ytd } from '@/lib/payslipPdf';
import { DL_LOGO } from '@/lib/dlLogo';
import type { Worker } from '@/types/database';

interface Payslip {
  id: string; period_year: number; period: number; dated_on: string | null; frequency: string | null;
  gross_pay: number | null; net_pay: number | null; income_tax: number | null; employee_ni: number | null; pension: number | null;
  ytd_gross: number | null; ytd_tax: number | null; ytd_ni: number | null;
  raw: Record<string, unknown> | null;
}
interface Org { legal_name: string | null; registered_address: string | null; paye_reference: string | null; }

const gbp = (v: number | null | undefined) => '£' + (v ?? 0).toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const gbp0 = (v: number) => '£' + Math.round(v).toLocaleString('en-GB');
const taxYearLabel = (yearEnd: number) => `${yearEnd - 1}/${yearEnd}`;
const monthLabel = (iso: string | null) => iso ? new Date(iso).toLocaleDateString('en-GB', { month: 'short', year: '2-digit' }) : '';
const monthLong = (iso: string | null) => iso ? new Date(iso).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' }) : '';
const dayDate = (iso: string | null) => iso ? new Date(iso).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '—';
const n = (v: unknown) => { const x = Number(v); return isNaN(x) ? 0 : x; };

type Tab = 'Overview' | 'Get Payslip' | 'Pay History';

export function MyPay() {
  const { session } = useAuth();
  const [worker, setWorker] = useState<Worker | null>(null);
  const [org, setOrg] = useState<Org | null>(null);
  const [slips, setSlips] = useState<Payslip[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<Tab>('Overview');

  useEffect(() => {
    (async () => {
      if (!session) return;
      const w = await fetchMyWorker(session.user.id);
      setWorker(w);
      if (!w) { setLoading(false); return; }
      const [{ data: ps }, { data: o }] = await Promise.all([
        supabase.from('payslips').select('*').eq('worker_id', w.id).order('dated_on', { ascending: true }),
        supabase.from('organisation').select('legal_name,registered_address,paye_reference').limit(1).maybeSingle(),
      ]);
      setSlips((ps as Payslip[]) ?? []);
      setOrg((o as Org) ?? null);
      setLoading(false);
    })();
  }, [session]);

  // Year-to-date figures come straight from FreeAgent (previous employment + cumulative).
  function ytdFor(slip: Payslip): Ytd {
    return { gross: n(slip.ytd_gross), tax: n(slip.ytd_tax), ni: n(slip.ytd_ni) };
  }
  function download(slip: Payslip) {
    if (!worker) return;
    downloadPayslipPdf(slip, worker, org ?? {}, ytdFor(slip));
  }

  if (loading) return <p className="text-sm text-ink-muted">Loading…</p>;
  if (!worker) return <p className="text-sm text-ink-muted">No employee record is linked to your account yet. Contact HR.</p>;

  const firstName = (worker.first_name ?? '').trim().split(' ')[0] || 'there';

  return (
    <div>
      <PageHeader title="My Pay" subtitle="An overview of your earnings and payment history." />
      <p className="-mt-2 mb-5 text-sm text-ink-muted">Welcome back, {firstName}.</p>

      <div className="mb-6 flex gap-1 overflow-x-auto border-b border-line">
        {(['Overview', 'Get Payslip', 'Pay History'] as Tab[]).map((t) => (
          <button key={t} onClick={() => setTab(t)}
            className={`relative whitespace-nowrap px-4 py-2.5 text-sm font-semibold transition ${tab === t ? 'text-brand-600' : 'text-ink-faint hover:text-ink'}`}>
            {t}
            {tab === t && <span className="absolute inset-x-2 -bottom-px h-0.5 rounded-full bg-brand-500" />}
          </button>
        ))}
      </div>

      {slips.length === 0 ? (
        <Card className="px-6 py-14 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-50 text-brand-500"><Wallet size={22} /></div>
          <p className="text-sm font-semibold text-ink">No payslips yet</p>
          <p className="mx-auto mt-1 max-w-sm text-sm text-ink-muted">Your payslips appear here once payroll has run and synced. Nothing to show for now.</p>
        </Card>
      ) : tab === 'Overview' ? <Overview slips={slips} />
        : tab === 'Get Payslip' ? <GetPayslip slips={slips} worker={worker} org={org} ytdFor={ytdFor} onDownload={download} />
        : <PayHistory slips={slips} onDownload={download} />}
    </div>
  );
}

/* ---------- Pay Overview ---------- */
function Overview({ slips }: { slips: Payslip[] }) {
  const [series, setSeries] = useState<'gross' | 'net'>('gross');
  const [range, setRange] = useState<6 | 12>(6);
  const latest = slips[slips.length - 1];
  const prev = slips[slips.length - 2];

  const grossChange = prev && n(prev.gross_pay) !== 0 ? ((n(latest.gross_pay) - n(prev.gross_pay)) / n(prev.gross_pay)) * 100 : null;

  const chartData = slips.slice(-range).map((s) => ({ label: monthLabel(s.dated_on), gross: Math.round(n(s.gross_pay) * 100) / 100, net: Math.round(n(s.net_pay) * 100) / 100 }));

  // Data-supported notes about the latest period.
  const notes: string[] = [];
  if (n(latest.raw?.bonus) > 0) notes.push('Includes a bonus payment');
  if (n(latest.raw?.overtime) > 0) notes.push('Includes overtime');
  if (n(latest.raw?.allowance) > 0) notes.push('Includes an allowance');
  if (prev && n(latest.raw?.basic_pay) !== n(prev.raw?.basic_pay)) notes.push(`Basic salary ${n(latest.raw?.basic_pay) > n(prev.raw?.basic_pay) ? 'increased' : 'changed'}`);
  if (n(latest.pension) > 0 && (!prev || n(prev.pension) === 0)) notes.push('Pension contribution started');

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Card className="p-5">
          <p className="text-sm font-semibold text-ink-muted">Latest gross pay</p>
          <div className="mt-1 flex items-end gap-3">
            <p className="text-3xl font-extrabold text-ink">{gbp(latest.gross_pay)}</p>
            {grossChange !== null && (
              <span className={`mb-1 inline-flex items-center gap-1 text-sm font-semibold ${grossChange >= 0 ? 'text-rag-green' : 'text-rag-red'}`}>
                {grossChange >= 0 ? <TrendingUp size={15} /> : <TrendingDown size={15} />}{Math.abs(grossChange).toFixed(1)}%
              </span>
            )}
          </div>
          <p className="mt-1 text-xs text-ink-faint">{monthLong(latest.dated_on)}{prev ? ' vs previous period' : ''}</p>
        </Card>
        <Card className="p-5">
          <p className="text-sm font-semibold text-ink-muted">Latest net pay <span className="font-normal text-ink-faint">(take-home)</span></p>
          <p className="mt-1 text-3xl font-extrabold text-ink">{gbp(latest.net_pay)}</p>
          <p className="mt-1 text-xs text-ink-faint">Paid {dayDate(latest.dated_on)}</p>
        </Card>
      </div>

      <Card className="p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm font-bold text-ink">{series === 'gross' ? 'Gross pay' : 'Net pay'} over time</p>
            <p className="text-xs text-ink-faint">Monthly, in GBP</p>
          </div>
          <div className="flex items-center gap-2">
            <Seg options={[['gross', 'Gross'], ['net', 'Net']]} value={series} onChange={(v) => setSeries(v as 'gross' | 'net')} />
            <Seg options={[[6, '6M'], [12, '12M']]} value={range} onChange={(v) => setRange(v as 6 | 12)} />
          </div>
        </div>
        <div style={{ width: '100%', height: 260 }}>
          <ResponsiveContainer>
            <LineChart data={chartData} margin={{ top: 8, right: 12, left: 4, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(130,130,150,0.18)" vertical={false} />
              <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#8b86a3' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 12, fill: '#8b86a3' }} axisLine={false} tickLine={false} width={54} tickFormatter={(v) => gbp0(v as number)} />
              <Tooltip formatter={(v) => [gbp(v as number), series === 'gross' ? 'Gross' : 'Net']} labelStyle={{ color: '#1f1b3a', fontWeight: 600 }} contentStyle={{ borderRadius: 12, border: '1px solid #e7e6f1', fontSize: 13 }} />
              <Line type="monotone" dataKey={series} stroke="#514ad6" strokeWidth={2.5} dot={{ r: 3, fill: '#514ad6' }} activeDot={{ r: 5 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </Card>

      {notes.length > 0 && (
        <Card className="p-5">
          <p className="mb-2 text-sm font-bold text-ink">About your latest pay</p>
          <div className="flex flex-wrap gap-2">
            {notes.map((nte) => <span key={nte} className="rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700">{nte}</span>)}
          </div>
        </Card>
      )}
    </div>
  );
}

/* ---------- Get Payslip ---------- */
function GetPayslip({ slips, worker, org, ytdFor, onDownload }: {
  slips: Payslip[]; worker: Worker; org: Org | null; ytdFor: (s: Payslip) => Ytd; onDownload: (s: Payslip) => void;
}) {
  const years = useMemo(() => Array.from(new Set(slips.map((s) => s.period_year))).sort((a, b) => b - a), [slips]);
  // Nothing is shown until the employee has chosen both a tax year and a pay period.
  const [year, setYear] = useState<number | ''>('');
  const [slipId, setSlipId] = useState('');
  const periods = useMemo(() => year === '' ? [] : slips.filter((s) => s.period_year === year).sort((a, b) => (b.dated_on ?? '').localeCompare(a.dated_on ?? '')), [slips, year]);
  const selected = slipId ? periods.find((p) => p.id === slipId) ?? null : null;

  const sel = 'w-full rounded-xl border border-line bg-white px-3.5 py-2.5 text-sm focus:border-brand-300 focus:outline-none';
  return (
    <div className="space-y-5">
      <Card className="max-w-2xl p-5">
        <p className="mb-3 text-sm font-bold text-ink">Select a payslip</p>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div><label className="mb-1 block text-xs font-semibold text-ink-muted">Tax year</label>
            <select className={sel} value={year} onChange={(e) => { setYear(e.target.value === '' ? '' : Number(e.target.value)); setSlipId(''); }}>
              <option value="">Select tax year…</option>
              {years.map((y) => <option key={y} value={y}>{taxYearLabel(y)}</option>)}
            </select>
          </div>
          <div><label className="mb-1 block text-xs font-semibold text-ink-muted">Pay period</label>
            <select className={sel} value={slipId} onChange={(e) => setSlipId(e.target.value)} disabled={year === ''}>
              <option value="">{year === '' ? 'Select a tax year first' : 'Select pay period…'}</option>
              {periods.map((p) => <option key={p.id} value={p.id}>{monthLong(p.dated_on)}</option>)}
            </select>
          </div>
        </div>
      </Card>

      {year !== '' && slipId !== '' && !selected && (
        <Card className="max-w-2xl px-5 py-6 text-center text-sm text-ink-muted">No payslip is available for the selected period.</Card>
      )}
      {selected && <PayslipView slip={selected} worker={worker} org={org} ytd={ytdFor(selected)} onDownload={() => onDownload(selected)} />}
    </div>
  );
}

/* ---------- On-screen payslip (mirrors the downloadable PDF, matching the FreeAgent layout) ---------- */
const amt = (v: number) => v.toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const payDate = (iso: string | null) => iso ? new Date(iso).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: '2-digit' }) : '—';

function PayLine({ label, value, bold }: { label: string; value: number; bold?: boolean }) {
  return (
    <div className="flex items-baseline justify-between gap-4 py-1 text-sm">
      <span className={bold ? 'font-semibold text-ink' : 'text-ink-muted'}>{label}</span>
      <span style={{ fontVariantNumeric: 'tabular-nums' }} className={bold ? 'font-bold text-ink' : 'text-ink'}>{value < 0 ? `(${amt(Math.abs(value))})` : amt(value)}</span>
    </div>
  );
}
function PayslipView({ slip, worker, org, ytd, onDownload }: { slip: Payslip; worker: Worker; org: Org | null; ytd: Ytd; onDownload: () => void }) {
  const r = slip.raw ?? {};
  const name = worker.payroll_name || `${worker.first_name ?? ''} ${worker.last_name ?? ''}`.replace(/\s+/g, ' ').trim();
  const addressLines = (worker.home_address ?? '').split('\n').map((l) => l.trim()).filter(Boolean);
  const orgLines = (org?.registered_address ?? '').split(/\n|,/).map((l) => l.trim()).filter(Boolean);

  const payments = ([['Basic Pay', n(r.basic_pay)], ['Bonus', n(r.bonus)], ['Overtime', n(r.overtime)], ['Commission', n(r.commission)], ['Allowance', n(r.allowance)], ['Other Payments', n(r.other_payments)]] as [string, number][]).filter(([, v], i) => i === 0 || v !== 0);
  // Tax Deducted and Pension always show (Pension is the placeholder for when contributions start); NI and others only when non-zero.
  const deductions = ([['Tax Deducted', n(r.tax_deducted), true], ['NI', n(r.employee_ni), false], ['Pension', n(r.employee_pension), true], ['Student Loan', n(r.student_loan_deduction), false]] as [string, number, boolean][]).filter(([, v, always]) => always || v !== 0).map(([l, v]) => [l, v] as [string, number]);
  const gross = n(slip.gross_pay), net = n(slip.net_pay), totalDed = Math.round((gross - net) * 100) / 100;
  const employerPension = n(r.employer_pension);
  const w1m1 = r.week_1_month_1_basis === true;

  return (
    <Card className="max-w-2xl overflow-hidden">
      {/* confidential banner + download */}
      <div className="flex items-center justify-between border-b border-line px-6 pt-5 pb-2">
        <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-ink-faint">Private and Confidential</p>
        <button onClick={onDownload} title="Download payslip (PDF)" aria-label="Download payslip"
          className="flex h-8 w-8 items-center justify-center rounded-lg border border-line text-ink-muted transition hover:border-brand-300 hover:text-brand-600">
          <Download size={16} />
        </button>
      </div>

      {/* title / employee / employer */}
      <div className="flex flex-wrap justify-between gap-6 px-6 pt-4">
        <div>
          <p className="text-2xl font-extrabold tracking-tight text-ink">Payslip</p>
          <p className="mt-3 text-sm font-bold text-ink">{name}</p>
          {addressLines.map((l) => <p key={l} className="text-xs text-ink-muted">{l}</p>)}
        </div>
        <div className="text-xs text-ink-muted sm:text-right">
          <img src={DL_LOGO} alt="DL Business Systems" className="mb-2 h-8 w-auto sm:ml-auto" />
          <p className="text-sm font-bold text-ink">{org?.legal_name || 'DL Business Systems Ltd'}</p>
          {orgLines.map((l) => <p key={l}>{l}</p>)}
          <p className="mt-2 font-semibold text-ink">PAYE reference: {org?.paye_reference || '—'}</p>
        </div>
      </div>

      {/* meta grid */}
      <div className="mt-4 grid grid-cols-2 gap-x-8 gap-y-3 border-y border-line px-6 py-4 sm:grid-cols-2">
        <div className="grid grid-cols-2 gap-x-4">
          <div><p className="text-xs font-bold text-ink">Payroll Date</p><p className="text-xs text-ink-muted">{payDate(slip.dated_on)}</p></div>
          <div><p className="text-xs font-bold text-ink">NI Number</p><p className="text-xs text-ink-muted">{worker.national_insurance || '—'}</p></div>
        </div>
        <div className="grid grid-cols-2 gap-x-4">
          <div><p className="text-xs font-bold text-ink">Payment Period</p><p className="text-xs text-ink-muted">{slip.frequency || 'Monthly'}</p></div>
          <div><p className="text-xs font-bold text-ink">Tax Code</p><p className="text-xs text-ink-muted">{String(r.tax_code ?? '—')}</p>{w1m1 && <p className="text-[11px] text-ink-faint">Calculated on a W1/M1 basis</p>}</div>
        </div>
      </div>

      {/* three columns */}
      <div className="grid grid-cols-1 gap-x-8 px-6 py-4 sm:grid-cols-3">
        <div>
          <p className="mb-1 text-xs font-bold text-ink">Payments</p>
          {payments.map(([l, v]) => <PayLine key={l} label={l} value={v} />)}
        </div>
        <div>
          <p className="mb-1 text-xs font-bold text-ink">Deductions</p>
          {deductions.map(([l, v]) => <PayLine key={l} label={l} value={v} />)}
        </div>
        <div>
          <p className="mb-1 text-xs font-bold text-ink">Year to Date</p>
          <PayLine label="Gross Pay" value={ytd.gross} />
          <PayLine label="Tax Paid" value={ytd.tax} />
          <PayLine label="NI" value={ytd.ni} />
        </div>
      </div>

      {/* totals */}
      <div className="grid grid-cols-1 gap-4 px-6 pb-2 sm:grid-cols-3">
        <div className="flex items-baseline justify-between rounded-lg border border-line px-3 py-2">
          <span className="text-xs text-ink-muted">Total payments</span><span style={{ fontVariantNumeric: 'tabular-nums' }} className="text-sm font-bold text-ink">{gbp(gross)}</span>
        </div>
        <div className="flex items-baseline justify-between rounded-lg border border-line px-3 py-2">
          <span className="text-xs text-ink-muted">Total deductions</span><span style={{ fontVariantNumeric: 'tabular-nums' }} className="text-sm font-bold text-ink">{gbp(totalDed)}</span>
        </div>
        <div className="flex items-baseline justify-between rounded-lg border border-brand-200 bg-brand-50 px-3 py-2">
          <span className="text-xs text-ink-muted">Net pay</span><span style={{ fontVariantNumeric: 'tabular-nums' }} className="text-sm font-extrabold text-brand-700">{gbp(net)}</span>
        </div>
      </div>

      {/* employer pension placeholder */}
      <div className="px-6 pb-3 pt-1">
        <div className="flex items-baseline justify-between text-xs text-ink-faint">
          <span>Employer pension (employer contribution, not deducted from pay)</span>
          <span style={{ fontVariantNumeric: 'tabular-nums' }}>{gbp(employerPension)}</span>
        </div>
      </div>

      {/* footer */}
      <div className="border-t border-line px-6 py-4">
        <img src={DL_LOGO} alt="DL Business Systems" className="mb-2 h-9 w-auto" />
        <p className="text-[11px] leading-relaxed text-ink-faint">Generated from payroll records held in DL People &amp; Compliance. Payroll is prepared by Dolan Accountancy Limited and figures are sourced from FreeAgent payroll.</p>
      </div>
    </Card>
  );
}

/* ---------- Pay History ---------- */
function PayHistory({ slips, onDownload }: { slips: Payslip[]; onDownload: (s: Payslip) => void }) {
  const years = useMemo(() => Array.from(new Set(slips.map((s) => s.period_year))).sort((a, b) => b - a), [slips]);
  const [year, setYear] = useState<number | 'all'>('all');
  const [desc, setDesc] = useState(true);
  const rows = useMemo(() => {
    const f = slips.filter((s) => year === 'all' || s.period_year === year);
    return [...f].sort((a, b) => (desc ? -1 : 1) * (a.dated_on ?? '').localeCompare(b.dated_on ?? ''));
  }, [slips, year, desc]);
  const today = new Date().toISOString().slice(0, 10);
  const sel = 'rounded-xl border border-line bg-white px-3 py-2 text-sm focus:border-brand-300 focus:outline-none';

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <select className={sel} value={String(year)} onChange={(e) => setYear(e.target.value === 'all' ? 'all' : Number(e.target.value))}>
          <option value="all">All tax years</option>
          {years.map((y) => <option key={y} value={y}>{taxYearLabel(y)}</option>)}
        </select>
        <button onClick={() => setDesc((d) => !d)} className="rounded-xl border border-line px-3 py-2 text-sm font-semibold text-ink-muted hover:text-ink">
          Period {desc ? '↓ newest' : '↑ oldest'}
        </button>
      </div>
      <Card className="overflow-x-auto">
        <table className="w-full text-sm" style={{ fontVariantNumeric: 'tabular-nums' }}>
          <thead className="border-b border-line bg-canvas/50 text-left text-xs font-semibold text-ink-faint">
            <tr><th className="px-5 py-3">Pay period</th><th className="px-5 py-3">Payment date</th><th className="px-5 py-3">Gross</th><th className="px-5 py-3">Deductions</th><th className="px-5 py-3">Net</th><th className="px-5 py-3">Status</th><th className="px-5 py-3"></th></tr>
          </thead>
          <tbody className="divide-y divide-line">
            {rows.map((s) => {
              const paid = (s.dated_on ?? '') <= today;
              return (
                <tr key={s.id} className="text-ink-muted">
                  <td className="px-5 py-3 font-semibold text-ink">{monthLong(s.dated_on)}</td>
                  <td className="px-5 py-3">{dayDate(s.dated_on)}</td>
                  <td className="px-5 py-3">{gbp(s.gross_pay)}</td>
                  <td className="px-5 py-3">{gbp(n(s.gross_pay) - n(s.net_pay))}</td>
                  <td className="px-5 py-3 font-semibold text-ink">{gbp(s.net_pay)}</td>
                  <td className="px-5 py-3"><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${paid ? 'bg-rag-greenbg text-rag-green' : 'bg-rag-amberbg text-rag-amber'}`}>{paid ? 'Paid' : 'Scheduled'}</span></td>
                  <td className="px-5 py-3 text-right"><button onClick={() => onDownload(s)} className="inline-flex items-center gap-1 text-xs font-semibold text-brand-600 hover:text-brand-700"><Download size={13} /> PDF</button></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </Card>
    </div>
  );
}

/* ---------- small segmented control ---------- */
function Seg<T extends string | number>({ options, value, onChange }: { options: [T, string][]; value: T; onChange: (v: T) => void }) {
  return (
    <div className="inline-flex rounded-lg border border-line bg-canvas p-0.5">
      {options.map(([v, label]) => (
        <button key={String(v)} onClick={() => onChange(v)}
          className={`rounded-md px-2.5 py-1 text-xs font-semibold transition ${value === v ? 'bg-white text-brand-600 shadow-sm' : 'text-ink-faint hover:text-ink'}`}>
          {label}
        </button>
      ))}
    </div>
  );
}
