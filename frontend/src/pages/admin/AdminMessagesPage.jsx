import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { supportApi } from '../../api/support.api';
import { Chip, ListState, PageHeader, errorMessage, formatDate } from '../../components/admin/ui';

const STATUS_TONE = { open: 'warning', in_progress: 'info', resolved: 'success' };
const FILTERS = [
  { value: 'open', label: 'Open' },
  { value: 'in_progress', label: 'In progress' },
  { value: 'resolved', label: 'Resolved' },
  { value: '', label: 'All' },
];

export default function AdminMessagesPage() {
  const queryClient = useQueryClient();
  const [filter, setFilter] = useState('open');

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['admin-messages'],
    queryFn: () => supportApi.getTickets().then((r) => r.data?.results || r.data || []),
    staleTime: 30_000,
  });

  const update = useMutation({
    mutationFn: ({ id, status }) => supportApi.resolveTicket(id, { status }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-messages'] });
      toast.success('Message updated');
    },
    onError: (err) => toast.error(errorMessage(err, 'Could not update the message')),
  });

  const messages = (data || []).filter((m) => !filter || m.status === filter);

  return (
    <div className="space-y-5">
      <PageHeader title="Messages" subtitle="Contact form and feedback submissions." />

      <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by status">
        {FILTERS.map((f) => (
          <button key={f.label} type="button" className="md-filter" aria-pressed={filter === f.value}
            onClick={() => setFilter(f.value)}>
            {f.label}
          </button>
        ))}
      </div>

      <ListState isLoading={isLoading} isError={isError} onRetry={refetch}
        isEmpty={messages.length === 0} emptyText="No messages here.">
        <div className="space-y-3">
          {messages.map((m) => (
            <article key={m.id} className="md-card p-4 space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="md-title-md">{m.subject || m.kind_display}</h2>
                <Chip tone={STATUS_TONE[m.status]}>{m.status_display}</Chip>
                {m.rating && <Chip>{m.rating} / 5</Chip>}
                <span className="md-supporting ml-auto">{formatDate(m.created_at)}</span>
              </div>
              <p className="md-supporting">
                {m.name} · <a className="md-link" href={`mailto:${m.email}?subject=${encodeURIComponent(`Re: ${m.subject || 'your message'}`)}`}>{m.email}</a>
              </p>
              <p className="md-body whitespace-pre-wrap break-words">{m.message}</p>
              <label className="flex items-center gap-2 md-supporting">
                Status
                <select className="md-field" value={m.status} disabled={update.isPending}
                  onChange={(e) => update.mutate({ id: m.id, status: e.target.value })}>
                  <option value="open">Open</option>
                  <option value="in_progress">In progress</option>
                  <option value="resolved">Resolved</option>
                </select>
              </label>
            </article>
          ))}
        </div>
      </ListState>
    </div>
  );
}
