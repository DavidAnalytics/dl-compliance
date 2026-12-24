import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { Card, SectionLabel } from '@/components/ui';
import { formatMoney, formatDate } from '@/lib/compliance';

interface Payslip {
  id: string; period_year: number; period: number; dated_on: string | null; frequency: string | null;
  gross_pay: number | null; net_pay: number | null; income_tax: number | null; employee_ni: number | null; pension: number | null;
}

// Pay-period to annual multiplier.
const MULT: Record<string, number> = { Monthly: 12, 'Four Weekly': 13, Fortnightly: 26, 'Two Weekly': 26, Weekly: 52, Quarterly: 4, Annually: 1 };

export function PayslipsPanel({ workerId, socCode, showCheck }: { workerId: string; socCode?: string | null; showCheck?: boolean }) {
  const [slips, setSlips] = useState<Payslip[]>([]);
  const [goingRate, setGoingRate] = useState<number | null>(null);
  const [payeRef, setPayeRef] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    (async () => {
      const [{ data }, { data: org }] = await Promise.all([
        supabase.from('payslips').select('*').eq('worker_id', workerId).order('period_year', { ascending: false }).order('period', { ascending: false }),
        supabase.from('organisation').select('paye_reference').limit(1).maybeSingle(),
      ]);
      setSlips((data as Payslip[]) ?? []);
      setPayeRef((org as { paye_reference: string | null } | null)?.paye_reference ?? null);
      if (showCheck && socCode) {
        const { data: r } = await supabase.from('soc_going_rates').select('going_rate_annual').eq('soc_code', socCode).maybeSingle();
        setGoingRate((r as { going_rate_annual: number } | null)?.going_rate_annual ?? null);
      }
      setLoaded(true);
    })();
  }, [workerId, socCode, showCheck]);

  if (!loaded) return null;

  const latest = slips[0];
  const mult = latest?.frequency ? (MULT[latest.frequency] ?? 12) : 12;
  const annualised = latest?.gross_pay != null ? latest.gross_pay * mult : null;
  const compliant = goingRate != null && annualised != null ? annualised >= goingRate : null;

  return (
    <Card className="p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <SectionLabel>Payslips</SectionLabel>
        {payeRef && <span className="text-xs text-ink-faint">PAYE reference <span className="font-semibold text-ink-muted">{payeRef}</span></span>}
      </div>
      {slips.length === 0 ? (
        <p className="mt-2 text-sm text-ink-muted">No payslips synced yet.{showCheck ? ' Connect and sync FreeAgent from Settings.' : ''}</p>
      ) : (
        <>
          {showCheck && annualised != null && (
            <div className="mt-2 rounded-xl bg-canvas px-4 py-3 text-sm text-ink-muted">
              Latest period: <b className="text-ink">{formatMoney(latest.gross_pay!)}</b> per {(latest.frequency ?? 'period').toLowerCase()}, about <b className="text-ink">{formatMoney(annualised)}</b> a year.
              {goingRate != null ? (
                <> Going rate <b className="text-ink">{formatMoney(goingRate)}</b>. {compliant
                  ? <span className="font-semibold text-rag-green">Meets the going rate.</span>
                  : <span className="font-semibold text-rag-red">Below the going rate.</span>}</>
              ) : <span className="text-ink-faint"> No going rate set for this SOC code.</span>}
            </div>
          )}
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-sm" style={{ fontVariantNumeric: 'tabular-nums' }}>
              <thead className="border-b border-line text-left text-xs font-semibold text-ink-faint">
                <tr><th className="py-2 pr-3">Period</th><th className="py-2 px-3">Gross</th><th className="py-2 px-3">Tax</th><th className="py-2 px-3">NI</th><th className="py-2 px-3">Pension</th><th className="py-2 pl-3">Net</th></tr>
              </thead>
              <tbody className="divide-y divide-line">
                {slips.map((s) => (
                  <tr key={s.id} className="text-ink-muted">
                    <td className="py-2 pr-3 font-semibold text-ink">{s.dated_on ? formatDate(s.dated_on) : `${s.period_year}/${s.period}`}</td>
                    <td className="py-2 px-3">{s.gross_pay != null ? formatMoney(s.gross_pay) : '—'}</td>
                    <td className="py-2 px-3">{s.income_tax != null ? formatMoney(s.income_tax) : '—'}</td>
                    <td className="py-2 px-3">{s.employee_ni != null ? formatMoney(s.employee_ni) : '—'}</td>
                    <td className="py-2 px-3">{s.pension != null ? formatMoney(s.pension) : '—'}</td>
                    <td className="py-2 pl-3 font-semibold text-ink">{s.net_pay != null ? formatMoney(s.net_pay) : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </Card>
  );
}
