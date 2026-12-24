import { jsPDF } from 'jspdf';
import { DL_LOGO, DL_LOGO_RATIO } from './dlLogo';

// Shapes are intentionally loose: the payslip carries a raw FreeAgent object.
export interface PayslipLike {
  period_year: number; period: number; dated_on: string | null; frequency: string | null;
  gross_pay: number | null; net_pay: number | null; raw?: Record<string, unknown> | null;
}
export interface WorkerLike {
  first_name?: string | null; last_name?: string | null; payroll_name?: string | null;
  national_insurance?: string | null; home_address?: string | null;
}
export interface OrgLike { legal_name?: string | null; registered_address?: string | null; paye_reference?: string | null; }
export interface Ytd { gross: number; tax: number; ni: number; }

const num = (v: unknown) => { const x = Number(v); return isNaN(x) ? 0 : x; };
const amt = (v: number) => (v < 0 ? `(${Math.abs(v).toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 })})` : v.toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 }));
const gbp = (v: number) => '£' + v.toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const monthLong = (iso: string | null) => iso ? new Date(iso).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' }) : '';
const payDate = (iso: string | null) => iso ? new Date(iso).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: '2-digit' }) : '—';

const INK = [31, 27, 58] as const;
const MUTE = [100, 98, 120] as const;
const FAINT = [150, 148, 168] as const;
const LINE = 225;

export function downloadPayslipPdf(slip: PayslipLike, worker: WorkerLike, org: OrgLike, ytd: Ytd) {
  const r = slip.raw ?? {};
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const W = doc.internal.pageSize.getWidth();
  const M = 48;
  const RIGHT = W - M;

  const hr = (y: number) => { doc.setDrawColor(LINE, LINE, LINE); doc.line(M, y, RIGHT, y); };
  const label = (t: string, x: number, y: number) => { doc.setFont('helvetica', 'bold'); doc.setFontSize(9); doc.setTextColor(...INK); doc.text(t, x, y); };
  const val = (t: string, x: number, y: number) => { doc.setFont('helvetica', 'normal'); doc.setFontSize(9); doc.setTextColor(...MUTE); doc.text(t, x, y); };

  // Confidential banner
  doc.setFont('helvetica', 'bold'); doc.setFontSize(8); doc.setTextColor(...FAINT);
  doc.text('PRIVATE AND CONFIDENTIAL', M, 46);
  hr(54);

  // Title + employee (left)
  doc.setFont('helvetica', 'bold'); doc.setFontSize(22); doc.setTextColor(...INK);
  doc.text('Payslip', M, 84);
  let ly = 104;
  doc.setFont('helvetica', 'bold'); doc.setFontSize(11); doc.setTextColor(...INK);
  doc.text(worker.payroll_name || `${worker.first_name ?? ''} ${worker.last_name ?? ''}`.replace(/\s+/g, ' ').trim(), M, ly);
  ly += 14; doc.setFont('helvetica', 'normal'); doc.setFontSize(9); doc.setTextColor(...MUTE);
  for (const l of (worker.home_address ?? '').split('\n').map((x) => x.trim()).filter(Boolean)) { doc.text(l, M, ly); ly += 12; }

  // Employer (right), with the logo above the details
  const RX = 330;
  const topLogoW = 118, topLogoH = topLogoW / DL_LOGO_RATIO;
  try { doc.addImage(DL_LOGO, 'PNG', RIGHT - topLogoW, 60, topLogoW, topLogoH); } catch { /* logo optional */ }
  let ry = 60 + topLogoH + 14;
  doc.setFont('helvetica', 'bold'); doc.setFontSize(10); doc.setTextColor(...INK);
  doc.text(org.legal_name || 'DL Business Systems Ltd', RX, ry); ry += 13;
  doc.setFont('helvetica', 'normal'); doc.setFontSize(9); doc.setTextColor(...MUTE);
  for (const l of (org.registered_address ?? '').split(/\n|,/).map((x) => x.trim()).filter(Boolean)) { doc.text(l, RX, ry); ry += 12; }
  ry += 4; doc.setFont('helvetica', 'bold'); doc.setTextColor(...INK);
  doc.text(`PAYE reference: ${org.paye_reference || '—'}`, RX, ry); ry += 12;

  // Meta grid
  let y = Math.max(ly, ry) + 10;
  hr(y); y += 18;
  const c1 = M, c2 = M + 150, c3 = RX, c4 = RX + 120;
  label('Payroll Date', c1, y); label('NI Number', c2, y); label('Payment Period', c3, y); label('Tax Code', c4, y);
  y += 13;
  val(payDate(slip.dated_on), c1, y); val(worker.national_insurance || '—', c2, y); val(slip.frequency || 'Monthly', c3, y);
  val(String(r.tax_code ?? '—'), c4, y);
  if (r.week_1_month_1_basis === true) { doc.setFontSize(8); doc.setTextColor(...FAINT); doc.text('Calculated on a W1/M1 basis', c4, y + 11); }
  y += 20; hr(y); y += 20;

  // Three columns: Payments | Deductions | Year to Date
  const colW = (RIGHT - M) / 3;
  const colX = [M, M + colW, M + 2 * colW];
  const headY = y;
  doc.setFillColor(244, 244, 251); doc.rect(M, headY - 13, RIGHT - M, 22, 'F');
  ['Payments', 'Deductions', 'Year to Date'].forEach((t, i) => { doc.setFont('helvetica', 'bold'); doc.setFontSize(9.5); doc.setTextColor(...INK); doc.text(t, colX[i] + 6, headY + 2); });
  y = headY + 26;

  const payments = ([['Basic Pay', num(r.basic_pay)], ['Bonus', num(r.bonus)], ['Overtime', num(r.overtime)], ['Commission', num(r.commission)], ['Allowance', num(r.allowance)], ['Other Payments', num(r.other_payments)]] as [string, number][]).filter(([, v], i) => i === 0 || v !== 0);
  const deductions = ([['Tax Deducted', num(r.tax_deducted), true], ['NI', num(r.employee_ni), false], ['Pension', num(r.employee_pension), true], ['Student Loan', num(r.student_loan_deduction), false]] as [string, number, boolean][]).filter(([, v, always]) => always || v !== 0).map(([l, v]) => [l, v] as [string, number]);
  const ytdRows: [string, number][] = [['Gross Pay', ytd.gross], ['Tax Paid', ytd.tax], ['NI', ytd.ni]];

  const drawCol = (rows: [string, number][], i: number) => {
    let cy = y;
    const left = colX[i] + 6, right = colX[i] + colW - 10;
    for (const [l, v] of rows) {
      doc.setFont('helvetica', 'normal'); doc.setFontSize(9); doc.setTextColor(...MUTE); doc.text(l, left, cy);
      doc.setTextColor(...INK); doc.text(amt(v), right, cy, { align: 'right' });
      cy += 15;
    }
    return cy;
  };
  const end = Math.max(drawCol(payments, 0), drawCol(deductions, 1), drawCol(ytdRows, 2));
  y = end + 8;

  // Totals row (three boxes)
  const gross = num(slip.gross_pay), net = num(slip.net_pay), totalDed = Math.round((gross - net) * 100) / 100;
  const boxW = (RIGHT - M - 16) / 3, boxH = 30;
  const totals: [string, number, boolean][] = [['Total payments', gross, false], ['Total deductions', totalDed, false], ['Net pay', net, true]];
  totals.forEach(([t, v, strong], i) => {
    const x = M + i * (boxW + 8);
    if (strong) { doc.setFillColor(238, 237, 253); doc.setDrawColor(187, 182, 247); } else { doc.setFillColor(255, 255, 255); doc.setDrawColor(LINE, LINE, LINE); }
    doc.roundedRect(x, y, boxW, boxH, 4, 4, strong ? 'FD' : 'D');
    doc.setFont('helvetica', 'normal'); doc.setFontSize(8.5); doc.setTextColor(...MUTE); doc.text(t, x + 8, y + 18);
    doc.setFont('helvetica', 'bold'); doc.setFontSize(11); doc.setTextColor(...INK); doc.text(gbp(v), x + boxW - 8, y + 19, { align: 'right' });
  });
  y += boxH + 18;

  // Employer pension placeholder
  doc.setFont('helvetica', 'normal'); doc.setFontSize(8.5); doc.setTextColor(...FAINT);
  doc.text('Employer pension (employer contribution, not deducted from pay)', M, y);
  doc.text(gbp(num(r.employer_pension)), RIGHT, y, { align: 'right' });

  // Footer block pinned to the bottom of the page: logo, then the source note.
  const pageH = doc.internal.pageSize.getHeight();
  const line2 = pageH - 36;
  const line1 = line2 - 11;
  const logoH = 40, logoW = logoH * DL_LOGO_RATIO;
  const logoY = line1 - 14 - logoH;
  hr(logoY - 14);
  try { doc.addImage(DL_LOGO, 'PNG', M, logoY, logoW, logoH); } catch { /* logo optional */ }
  doc.setFont('helvetica', 'normal'); doc.setFontSize(8); doc.setTextColor(...FAINT);
  doc.text('Generated from payroll records held in DL People & Compliance. Payroll is prepared by Dolan Accountancy Limited', M, line1);
  doc.text('and figures are sourced from FreeAgent payroll.', M, line2);

  const fname = `Payslip_${(monthLong(slip.dated_on) || `${slip.period_year}_${slip.period}`).replace(/\s+/g, '_')}.pdf`;
  doc.save(fname);
}
