import { jsPDF } from 'jspdf';

// Shapes are intentionally loose: the payslip carries a raw FreeAgent object.
export interface PayslipLike {
  period_year: number; period: number; dated_on: string | null; frequency: string | null;
  gross_pay: number | null; net_pay: number | null; raw?: Record<string, unknown> | null;
}
export interface WorkerLike { first_name: string; last_name: string; employee_number?: string | null; national_insurance?: string | null; }
export interface OrgLike { legal_name?: string | null; registered_address?: string | null; paye_reference?: string | null; }
export interface Ytd { gross: number; tax: number; ni: number; employerPension: number; }

const n = (v: unknown) => { const x = Number(v); return isNaN(x) ? 0 : x; };
const gbp = (v: number) => '£' + v.toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const monthYear = (iso: string | null) => iso ? new Date(iso).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' }) : '';
const dayDate = (iso: string | null) => iso ? new Date(iso).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '—';

const INK = [31, 27, 58] as const;
const BRAND = [81, 74, 214] as const;
const MUTE = [120, 116, 140] as const;

export function downloadPayslipPdf(slip: PayslipLike, worker: WorkerLike, org: OrgLike, ytd: Ytd) {
  const r = slip.raw ?? {};
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const W = doc.internal.pageSize.getWidth();
  const M = 48;
  let y = 54;

  // Employer header
  doc.setFont('helvetica', 'bold'); doc.setTextColor(...BRAND); doc.setFontSize(16);
  doc.text(org.legal_name || 'DL Business Systems Ltd', M, y);
  doc.setFont('helvetica', 'normal'); doc.setTextColor(...MUTE); doc.setFontSize(9);
  let hy = y + 15;
  if (org.registered_address) { doc.text(doc.splitTextToSize(org.registered_address, 260), M, hy); hy += 11 * Math.min(3, doc.splitTextToSize(org.registered_address, 260).length); }
  doc.text(`PAYE reference: ${org.paye_reference || '—'}`, M, hy + 2);

  // Title block (right)
  doc.setFont('helvetica', 'bold'); doc.setTextColor(...INK); doc.setFontSize(20);
  doc.text('PAYSLIP', W - M, y, { align: 'right' });
  doc.setFont('helvetica', 'normal'); doc.setTextColor(...MUTE); doc.setFontSize(9);
  doc.text(`Pay date: ${dayDate(slip.dated_on)}`, W - M, y + 16, { align: 'right' });
  doc.text(`Period: ${monthYear(slip.dated_on)}`, W - M, y + 28, { align: 'right' });
  doc.text(`Frequency: ${slip.frequency || '—'}`, W - M, y + 40, { align: 'right' });

  y = hy + 24;
  doc.setDrawColor(230, 230, 240); doc.line(M, y, W - M, y); y += 20;

  // Employee details
  doc.setFont('helvetica', 'bold'); doc.setTextColor(...INK); doc.setFontSize(11);
  doc.text(`${worker.first_name} ${worker.last_name}`.replace(/\s+/g, ' ').trim(), M, y);
  doc.setFont('helvetica', 'normal'); doc.setTextColor(...MUTE); doc.setFontSize(9);
  const emp = [
    `Payroll number: ${worker.employee_number || '—'}`,
    `NI number: ${worker.national_insurance || '—'}`,
    `Tax code: ${r.tax_code ?? '—'}`,
  ];
  doc.text(emp.join('     '), M, y + 15);
  y += 38;

  // Earnings & deductions, two columns
  const colW = (W - 2 * M - 16) / 2;
  const leftX = M, rightX = M + colW + 16;
  const earnings: [string, number][] = [
    ['Basic salary', n(r.basic_pay)], ['Overtime', n(r.overtime)], ['Bonus', n(r.bonus)],
    ['Commission', n(r.commission)], ['Allowance', n(r.allowance)], ['Other earnings', n(r.other_payments)],
  ].filter(([, v], i) => i === 0 || v !== 0) as [string, number][];
  const deductions: [string, number][] = [
    ['PAYE income tax', n(r.tax_deducted)], ['National Insurance', n(r.employee_ni)],
    ['Pension', n(r.employee_pension)], ['Student loan', n(r.student_loan_deduction)],
    ['Other deductions', n(r.other_deductions) + n(r.other_deductions_from_net_pay)],
  ].filter(([, v], i) => i < 2 || v !== 0) as [string, number][];

  function column(x: number, title: string, rows: [string, number][]) {
    let cy = y;
    doc.setFillColor(244, 244, 251); doc.rect(x, cy, colW, 22, 'F');
    doc.setFont('helvetica', 'bold'); doc.setTextColor(...INK); doc.setFontSize(10);
    doc.text(title, x + 10, cy + 15); cy += 34;
    doc.setFontSize(9);
    for (const [label, val] of rows) {
      doc.setFont('helvetica', 'normal'); doc.setTextColor(...MUTE); doc.text(label, x + 10, cy);
      doc.setTextColor(...INK); doc.text(gbp(val), x + colW - 10, cy, { align: 'right' });
      cy += 16;
    }
    return cy;
  }
  const leftEnd = column(leftX, 'Earnings', earnings);
  const rightEnd = column(rightX, 'Deductions', deductions);
  y = Math.max(leftEnd, rightEnd) + 10;

  // Summary bar
  const gross = n(slip.gross_pay); const net = n(slip.net_pay); const totalDed = Math.round((gross - net) * 100) / 100;
  doc.setDrawColor(230, 230, 240); doc.line(M, y, W - M, y); y += 18;
  const sum: [string, number, boolean][] = [['Total gross pay', gross, false], ['Total deductions', totalDed, false], ['Net pay', net, true]];
  for (const [label, val, strong] of sum) {
    doc.setFont('helvetica', strong ? 'bold' : 'normal'); doc.setFontSize(strong ? 12 : 10);
    const lab = strong ? INK : MUTE; doc.setTextColor(lab[0], lab[1], lab[2]); doc.text(label, M, y);
    const amt = strong ? BRAND : INK; doc.setTextColor(amt[0], amt[1], amt[2]); doc.text(gbp(val), W - M, y, { align: 'right' });
    y += strong ? 20 : 16;
  }
  y += 8;

  // Employer contributions (room for employer pension once it is paid)
  doc.setDrawColor(230, 230, 240); doc.line(M, y, W - M, y); y += 18;
  doc.setFont('helvetica', 'bold'); doc.setTextColor(...INK); doc.setFontSize(10);
  doc.text('Employer contributions', M, y); y += 16;
  doc.setFont('helvetica', 'normal'); doc.setFontSize(9); doc.setTextColor(...MUTE);
  doc.text('Employer pension', M, y);
  doc.setTextColor(...INK); doc.text(gbp(n(r.employer_pension)), M + 220, y, { align: 'right' });
  y += 20;

  // Year to date
  doc.setDrawColor(230, 230, 240); doc.line(M, y, W - M, y); y += 18;
  doc.setFont('helvetica', 'bold'); doc.setTextColor(...INK); doc.setFontSize(10);
  doc.text('Year to date', M, y); y += 16;
  doc.setFont('helvetica', 'normal'); doc.setFontSize(9); doc.setTextColor(...MUTE);
  const ytdRows = [
    ['Gross earnings', ytd.gross], ['Income tax', ytd.tax], ['National Insurance', ytd.ni], ['Employer pension', ytd.employerPension],
  ] as [string, number][];
  for (const [label, val] of ytdRows) {
    doc.setTextColor(...MUTE); doc.text(label, M, y);
    doc.setTextColor(...INK); doc.text(gbp(val), M + 220, y, { align: 'right' });
    y += 15;
  }

  // Footer
  doc.setFontSize(8); doc.setTextColor(...MUTE);
  doc.text('Generated from payroll records held in DL People & Compliance. Figures are sourced from FreeAgent payroll.', M, doc.internal.pageSize.getHeight() - 32);

  const fname = `Payslip_${monthYear(slip.dated_on).replace(/\s+/g, '_') || `${slip.period_year}_${slip.period}`}.pdf`;
  doc.save(fname);
}
