import { useParams } from 'wouter';
import { ConsultFlow } from '@/components/consult/consult-flow';
import { BarberHeader, ClientHeader, ErrorNote } from '@/components/studio-ui';
import { useAppointments } from '@/hooks/use-local-data';

export function ClientPage() {
  return (
    <div className="min-h-[100dvh]">
      <ClientHeader />
      <ConsultFlow mode="client" />
    </div>
  );
}

export function ChairPage() {
  const { id } = useParams<{ id?: string }>();
  const appointments = useAppointments();
  const existing = appointments.data?.find((item) => item.id === id);
  return (
    <div className="min-h-[100dvh]">
      <div className="bg-ink text-ivory"><BarberHeader chair /></div>
      {!id ? (
        <ConsultFlow key="walk-in" mode="chair" />
      ) : existing ? (
        <ConsultFlow key={id} mode="chair" existing={existing} />
      ) : (
        <main className="mx-auto max-w-7xl px-5 py-12 md:px-10">
          {appointments.isPending ? <div role="status" aria-label="Loading appointment" className="breathe h-96 bg-secondary" />
            : <ErrorNote testId="status-chair-error" onRetry={() => void appointments.refetch()}>That appointment is not in this browser.</ErrorNote>}
        </main>
      )}
    </div>
  );
}
