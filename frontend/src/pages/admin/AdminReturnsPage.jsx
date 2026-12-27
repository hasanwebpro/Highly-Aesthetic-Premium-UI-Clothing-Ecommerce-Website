import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { ordersApi } from '../../api/orders.api';
import {
  Button, Chip, Dialog, ListState, PageHeader, errorMessage, formatDate,
} from '../../components/admin/ui';

const STATUS_TONE = { requested: 'warning', approved: 'info', rejected: 'error', completed: 'success' };
const FILTERS = ['requested', 'approved', 'completed', 'rejected', ''];

// What staff can do next from each state.
const NEXT_ACTIONS = {
  requested: [{ status: 'approved', label: 'Approve' }, { status: 'rejected', label: 'Reject', variant: 'danger' }],
  approved: [{ status: 'completed', label: 'Mark completed' }],
};

export default function AdminReturnsPage() {
  const queryClient = useQueryClient();
  const [filter, setFilter] = useState('requested');
  const [pending, setPending] = useState(null); // { request, action }
  const [note, setNote] = useState('');

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['admin-returns'],
    queryFn: () => ordersApi.getReturns().then((r) => r.data?.results || r.data || []),
    staleTime: 30_000,
  });

  const resolve = useMutation({
    mutationFn: ({ id, ...payload }) => ordersApi.resolveReturn(id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-returns'] });
      queryClient.invalidateQueries({ queryKey: ['admin-orders'] });
      toast.success('Request updated');
      setPending(null);
    },
    onError: (err) => toast.error(errorMessage(err, 'Could not update the request')),
  });

  const requests = (data || []).filter((r) => !filter || r.status === filter);
  const open = (request, action) => { setNote(''); setPending({ request, action }); };

  return (
    <div className="space-y-5">
      <PageHeader title="Returns" subtitle="Return, refund and exchange requests from customers." />

      <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by status">
        {FILTERS.map((f) => (
          <button key={f || 'all'} type="button" className="md-filter capitalize" aria-pressed={filter === f}
            onClick={() => setFilter(f)}>
            {f || 'All'}
          </button>
        ))}
      </div>

      <ListState isLoading={isLoading} isError={isError} onRetry={refetch}
        isEmpty={requests.length === 0} emptyText="Nothing to handle here.">
        <div className="space-y-3">
          {requests.map((r) => (
            <article key={r.id} className="md-card p-4 flex flex-wrap items-start gap-4">
              <div className="flex-1 min-w-[240px]">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono md-link">{r.order_number}</span>
                  <Chip tone={STATUS_TONE[r.status]}>{r.status}</Chip>
                  <Chip>{r.kind_display}</Chip>
                </div>
                <p className="md-body mt-2">{r.customer_name} — {r.reason_display}</p>
                {r.customer_note && <p className="md-supporting mt-1">“{r.customer_note}”</p>}
                {r.admin_note && <p className="md-supporting mt-1">Your note: {r.admin_note}</p>}
                <p className="md-supporting mt-1">Requested {formatDate(r.created_at)}</p>
              </div>
              <div className="flex gap-2">
                {(NEXT_ACTIONS[r.status] || []).map((action) => (
                  <Button key={action.status} small variant={action.variant || 'tonal'} onClick={() => open(r, action)}>
                    {action.label}
                  </Button>
                ))}
              </div>
            </article>
          ))}
        </div>
      </ListState>

      {pending && (
        <Dialog
          title={`${pending.action.label}?`}
          supporting={pending.action.status === 'completed' && pending.request.kind !== 'exchange'
            ? `${pending.request.order_number} will be marked refunded. Send the money back to the customer yourself first.`
            : pending.request.order_number}
          onClose={() => setPending(null)}
          actions={(
            <>
              <Button variant="text" onClick={() => setPending(null)}>Cancel</Button>
              <Button disabled={resolve.isPending}
                onClick={() => resolve.mutate({ id: pending.request.id, status: pending.action.status, admin_note: note })}>
                {pending.action.label}
              </Button>
            </>
          )}
        >
          <label className="block">
            <span className="md-supporting">Note to the customer (optional)</span>
            <textarea rows={3} className="md-field w-full mt-1" value={note} onChange={(e) => setNote(e.target.value)} />
          </label>
        </Dialog>
      )}
    </div>
  );
}
