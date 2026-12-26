import { useEffect, useState } from 'react';
import { Mail, Phone, Check } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { PageHeader, Card } from '@/components/ui';
import { formatDate } from '@/lib/compliance';

interface Enquiry {
  id: string; name: string; email: string; phone: string | null; company: string | null;
  sponsored_workers: string | null; message: string | null; source: string | null;
  handled: boolean; created_at: string;
}

export function Enquiries() {
  const [rows, setRows] = useState<Enquiry[]>([]);
  const [loading, setLoading] = useState(true);
  const [showHandled, setShowHandled] = useState(false);

  async function load() {
    const { data } = await supabase.from('enquiries').select('*').order('created_at', { ascending: false });
    setRows((data as Enquiry[]) ?? []);
    setLoading(false);
  }
  useEffect(() => { load(); }, []);

  async function toggle(e: Enquiry) {
    await supabase.from('enquiries').update({ handled: !e.handled }).eq('id', e.id);
    load();
  }

  const visible = rows.filter((r) => showHandled || !r.handled);
  const openCount = rows.filter((r) => !r.handled).length;

  if (loading) return <p className="text-sm text-ink-muted">Loading…</p>;

  return (
    <div>
      <PageHeader title="Enquiries" subtitle="Enquiries submitted through the website contact form." />
      <div className="mb-4 flex items-center gap-3 text-sm">
        <span className="rounded-full bg-brand-50 px-3 py-1 font-semibold text-brand-700">{openCount} open</span>
        <label className="flex items-center gap-2 text-ink-muted"><input type="checkbox" checked={showHandled} onChange={(e) => setShowHandled(e.target.checked)} /> Show handled</label>
      </div>

      {visible.length === 0 ? (
        <Card className="px-5 py-10 text-center text-sm text-ink-muted">No enquiries{showHandled ? '' : ' to action'} right now.</Card>
      ) : (
        <div className="space-y-3">
          {visible.map((e) => (
            <Card key={e.id} className={`p-5 ${e.handled ? 'opacity-70' : ''}`}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-bold text-ink">{e.name}{e.company && <span className="font-normal text-ink-muted"> · {e.company}</span>}</p>
                  <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-muted">
                    <a href={`mailto:${e.email}`} className="inline-flex items-center gap-1 hover:text-brand-600"><Mail size={13} /> {e.email}</a>
                    {e.phone && <a href={`tel:${e.phone}`} className="inline-flex items-center gap-1 hover:text-brand-600"><Phone size={13} /> {e.phone}</a>}
                    {e.sponsored_workers && <span>Sponsored workers: {e.sponsored_workers}</span>}
                  </div>
                </div>
                <div className="flex items-center gap-3 text-right">
                  <span className="text-xs text-ink-faint">{formatDate(e.created_at)}</span>
                  <button onClick={() => toggle(e)}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold ${e.handled ? 'border border-line text-ink-muted hover:text-ink' : 'bg-rag-greenbg text-rag-green'}`}>
                    <Check size={13} /> {e.handled ? 'Handled' : 'Mark handled'}
                  </button>
                </div>
              </div>
              {e.message && <p className="mt-3 border-t border-line pt-3 text-sm text-ink-muted">{e.message}</p>}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
