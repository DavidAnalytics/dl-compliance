import { X, FileDown, Check } from 'lucide-react';
import { Button } from '@/components/ui';
import { formatDate } from '@/lib/compliance';
import type { Policy } from '@/types/database';

const PRINT_CSS = `
  @page { size: A4; margin: 22mm 18mm; }
  * { box-sizing: border-box; }
  body { font-family: Georgia, 'Times New Roman', serif; color: #1f1b3a; line-height: 1.5; font-size: 12pt; }
  .hd { border-bottom: 2px solid #514ad6; padding-bottom: 10px; margin-bottom: 18px; }
  .hd .co { font-family: Arial, sans-serif; font-weight: 800; color: #514ad6; font-size: 11pt; letter-spacing: .02em; }
  .hd h1 { font-family: Arial, sans-serif; font-size: 20pt; margin: 6px 0 4px; }
  .hd .meta { font-family: Arial, sans-serif; font-size: 9pt; color: #5c5676; }
  h2 { font-family: Arial, sans-serif; font-size: 13pt; color: #3a33a8; margin: 18px 0 6px; }
  h3 { font-family: Arial, sans-serif; font-size: 11pt; margin: 12px 0 4px; }
  p, li { font-size: 11pt; }
  ul, ol { margin: 6px 0 6px 18px; }
  li { margin: 3px 0; }
  table { width: 100%; border-collapse: collapse; margin: 8px 0; font-size: 10pt; }
  th, td { border: 1px solid #ccc; padding: 6px 8px; text-align: left; vertical-align: top; }
  .ft { margin-top: 24px; border-top: 1px solid #ccc; padding-top: 8px; font-family: Arial, sans-serif; font-size: 8.5pt; color: #8b86a3; }
`;

export function PolicyReader({ policy, onClose, onAcknowledge, ackState }: {
  policy: Policy;
  onClose: () => void;
  onAcknowledge?: () => void;
  ackState?: 'current' | 'outdated' | 'none';
}) {
  function downloadPdf() {
    const w = window.open('', '_blank');
    if (!w) return;
    const header = `<div class="hd"><div class="co">DL Business Systems Ltd</div><h1>${policy.title}</h1>`
      + `<div class="meta">Version ${policy.version} &nbsp;·&nbsp; Effective ${formatDate(policy.effective_date)} &nbsp;·&nbsp; Next review ${formatDate(policy.review_date)}</div></div>`;
    const footer = `<div class="ft">DL Business Systems Ltd (company number 17211065). Internal policy document. `
      + `This is an internal record-keeping aid and not a substitute for legal advice.</div>`;
    w.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>${policy.title}</title><style>${PRINT_CSS}</style></head><body>${header}${policy.body ?? ''}${footer}</body></html>`);
    w.document.close();
    w.focus();
    setTimeout(() => w.print(), 250);
  }

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-ink/50 p-4" onClick={onClose}>
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col rounded-2xl bg-surface shadow-pop" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between gap-4 border-b border-line px-6 py-4">
          <div>
            <h2 className="text-lg font-bold text-ink">{policy.title}</h2>
            <p className="mt-0.5 text-xs text-ink-faint">v{policy.version} · Effective {formatDate(policy.effective_date)} · Review {formatDate(policy.review_date)}</p>
          </div>
          <button onClick={onClose} aria-label="Close" className="text-ink-faint hover:text-ink"><X size={20} /></button>
        </div>

        <div className="overflow-y-auto px-6 py-5">
          {policy.body
            ? <div className="policy-prose" dangerouslySetInnerHTML={{ __html: policy.body }} />
            : <p className="text-sm text-ink-muted">This policy has no readable content yet.</p>}
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-line px-6 py-3">
          <button onClick={downloadPdf} className="inline-flex items-center gap-1.5 rounded-xl border border-line px-3.5 py-2 text-sm font-semibold text-ink-muted transition hover:border-brand-300 hover:text-brand-600">
            <FileDown size={16} /> Download PDF
          </button>
          {onAcknowledge && (
            ackState === 'current'
              ? <span className="inline-flex items-center gap-1.5 rounded-full bg-rag-greenbg px-3 py-1.5 text-xs font-semibold text-rag-green"><Check size={14} /> Acknowledged</span>
              : <Button size="sm" onClick={onAcknowledge}>{ackState === 'outdated' ? 'Re-acknowledge' : 'I have read and understood'}</Button>
          )}
        </div>
      </div>
    </div>
  );
}
