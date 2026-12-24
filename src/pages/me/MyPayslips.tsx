import { useEffect, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { fetchMyWorker } from '@/lib/me';
import { PageHeader } from '@/components/ui';
import { PayslipsPanel } from '@/components/PayslipsPanel';
import type { Worker } from '@/types/database';

export function MyPayslips() {
  const { session } = useAuth();
  const [worker, setWorker] = useState<Worker | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      if (!session) return;
      setWorker(await fetchMyWorker(session.user.id));
      setLoading(false);
    })();
  }, [session]);

  if (loading) return <p className="text-sm text-ink-muted">Loading…</p>;
  if (!worker) return <p className="text-sm text-ink-muted">No employee record is linked to your account yet. Contact HR.</p>;

  return (
    <div>
      <PageHeader title="My Payslips" subtitle="Your payslips, synced from payroll." />
      <PayslipsPanel workerId={worker.id} />
    </div>
  );
}
