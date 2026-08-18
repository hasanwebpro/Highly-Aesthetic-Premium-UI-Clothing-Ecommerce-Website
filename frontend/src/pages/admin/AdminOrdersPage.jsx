import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ordersApi } from '../../api/orders.api';
import { paymentsApi } from '../../api/payments.api';
import toast from 'react-hot-toast';
import { useAdminTheme } from '../../components/layout/AdminLayout';

const STATUS_OPTIONS = ['pending','confirmed','processing','shipped','delivered','cancelled','refunded'];

const STATUS_STYLE = {
  pending:    { color: '#f59e0b', bg: 'rgba(245,158,11,0.12)',  border: 'rgba(245,158,11,0.25)'  },
  confirmed:  { color: '#3b82f6', bg: 'rgba(59,130,246,0.12)', border: 'rgba(59,130,246,0.25)'  },
  processing: { color: '#8b5cf6', bg: 'rgba(139,92,246,0.12)', border: 'rgba(139,92,246,0.25)'  },
  shipped:    { color: '#06b6d4', bg: 'rgba(6,182,212,0.12)',  border: 'rgba(6,182,212,0.25)'   },
  delivered:  { color: '#10b981', bg: 'rgba(16,185,129,0.12)', border: 'rgba(16,185,129,0.25)'  },
  cancelled:  { color: '#ef4444', bg: 'rgba(239,68,68,0.12)',  border: 'rgba(239,68,68,0.25)'   },
  refunded:   { color: '#8b9098', bg: 'rgba(139,144,152,0.1)', border: 'rgba(139,144,152,0.2)'  },
};

const PAY_STYLE = {
  paid:    { color: '#10b981', bg: 'rgba(16,185,129,0.1)',  label: 'Paid'    },
  pending: { color: '#f59e0b', bg: 'rgba(245,158,11,0.1)', label: 'Pending' },
  failed:  { color: '#ef4444', bg: 'rgba(239,68,68,0.1)',  label: 'Failed'  },
};

const AUTO_NOTES = {
  confirmed:  'Your order has been confirmed and is being prepared.',
  processing: 'Your items are being packed and quality-checked at our warehouse.',
  shipped:    'Your package has left our warehouse and is on its way to you.',
  delivered:  'Your package has been delivered. Thank you for shopping with us!',
  cancelled:  'Your order has been cancelled.',
  refunded:   'Your refund has been processed.',
};

// ── Update modal ──────────────────────────────────────────────────────────────
function UpdateModal({ order, onClose, onSave, isLoading }) {
  const HW = useAdminTheme();
  const [status, setStatus] = useState(order.status);
  const [note, setNote] = useState('');
  const [riderName, setRiderName] = useState(order.rider_name || '');
  const [trackingNote, setTrackingNote] = useState('');

  const st = STATUS_STYLE[status] || STATUS_STYLE.pending;

  function handleSubmit(e) {
    e.preventDefault();
    onSave({
      id: order.id,
      status,
      note: note || AUTO_NOTES[status] || '',
      rider_name: riderName,
      tracking_note: trackingNote || AUTO_NOTES[status] || '',
    });
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)' }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="w-full max-w-md rounded-2xl shadow-2xl overflow-hidden"
        style={{ background: HW.modalBg, border: `1px solid ${HW.border}` }}>

        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4" style={{ borderBottom: `1px solid ${HW.borderInner}` }}>
          <div>
            <h3 className="font-semibold text-sm" style={{ color: HW.text }}>Update Order</h3>
            <p className="text-xs mt-0.5 font-mono" style={{ color: HW.accent }}>{order.order_number}</p>
          </div>
          <button onClick={onClose} className="w-7 h-7 rounded-lg flex items-center justify-center transition-colors hover:bg-white/10"
            style={{ color: HW.muted }}>
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">

          {/* Status */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider mb-2" style={{ color: HW.muted }}>
              New Status
            </label>
            <div className="grid grid-cols-2 gap-1.5">
              {STATUS_OPTIONS.map(s => {
                const ss = STATUS_STYLE[s] || STATUS_STYLE.pending;
                const active = status === s;
                return (
                  <button type="button" key={s} onClick={() => setStatus(s)}
                    className="px-3 py-2 rounded-lg text-xs font-semibold capitalize text-left transition-all border"
                    style={{
                      background: active ? ss.bg : 'transparent',
                      color: active ? ss.color : HW.muted,
                      borderColor: active ? ss.border : HW.borderInner,
                    }}>
                    {s}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Rider name — only for shipped */}
          {status === 'shipped' && (
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider mb-2" style={{ color: HW.muted }}>
                Rider Name <span style={{ color: HW.dimmed }}>(auto-assigned if empty)</span>
              </label>
              <input
                type="text"
                value={riderName}
                onChange={e => setRiderName(e.target.value)}
                placeholder="e.g. Ali Hassan"
                className="input-dark w-full rounded-lg text-sm py-2.5 px-3"
              />
            </div>
          )}

          {/* Note */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider mb-2" style={{ color: HW.muted }}>
              Customer Note <span style={{ color: HW.dimmed }}>(optional — auto-filled if empty)</span>
            </label>
            <textarea
              value={note}
              onChange={e => setNote(e.target.value)}
              rows={2}
              placeholder={AUTO_NOTES[status] || 'Add a note for the customer…'}
              className="input-dark w-full rounded-lg text-sm py-2.5 px-3 resize-none"
            />
          </div>

          {/* Custom tracking note */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider mb-2" style={{ color: HW.muted }}>
              Tracking Update <span style={{ color: HW.dimmed }}>(shown on order page)</span>
            </label>
            <textarea
              value={trackingNote}
              onChange={e => setTrackingNote(e.target.value)}
              rows={2}
              placeholder={AUTO_NOTES[status] || 'e.g. Your package is in Lahore hub…'}
              className="input-dark w-full rounded-lg text-sm py-2.5 px-3 resize-none"
            />
          </div>

          {/* Actions */}
          <div className="flex gap-2 pt-1">
            <button type="button" onClick={onClose}
              className="flex-1 py-2.5 rounded-xl text-sm font-semibold transition-colors"
              style={{ background: HW.card, color: HW.muted, border: `1px solid ${HW.border}` }}>
              Cancel
            </button>
            <button type="submit" disabled={isLoading}
              className="flex-1 py-2.5 rounded-xl text-sm font-bold text-white transition-all"
              style={{
                background: isLoading ? HW.hover : `linear-gradient(135deg, ${st.color}, ${st.color}cc)`,
                opacity: isLoading ? 0.6 : 1,
              }}>
              {isLoading ? 'Saving…' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ── Main page ─────────────────────────────────────────────────────────────────
export default function AdminOrdersPage() {
  const HW = useAdminTheme();
  const queryClient = useQueryClient();
  const [filterStatus, setFilterStatus] = useState('');
  const [filterPayment, setFilterPayment] = useState('');
  const [search, setSearch] = useState('');
  const [modalOrder, setModalOrder] = useState(null);

  const { data, isLoading } = useQuery({
    queryKey: ['admin-orders'],
    queryFn: () => ordersApi.getOrders().then(r => r.data?.results || r.data || []),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, ...payload }) => ordersApi.updateStatus(id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries(['admin-orders']);
      toast.success('Order updated');
      setModalOrder(null);
    },
    onError: (err) => toast.error(err?.response?.data?.message || err?.response?.data?.detail || 'Could not update order'),
  });

  const confirmPaymentMutation = useMutation({
    mutationFn: (orderId) => paymentsApi.confirmPayment(orderId),
    onSuccess: () => {
      queryClient.invalidateQueries(['admin-orders']);
      toast.success('Payment confirmed');
    },
    onError: (err) => toast.error(err?.response?.data?.message || 'Could not confirm payment'),
  });

  const orders = (data || []).filter(o => {
    if (filterStatus && o.status !== filterStatus) return false;
    if (filterPayment && o.payment_status !== filterPayment) return false;
    if (search) {
      const q = search.toLowerCase();
      if (!o.order_number?.toLowerCase().includes(q) && !o.customer_name?.toLowerCase().includes(q)) return false;
    }
    return true;
  });

  const easypaisaPending = (data || []).filter(o => o.payment_method === 'easypaisa' && o.payment_status === 'pending');

  return (
    <div className="space-y-5">

      {/* Modal */}
      {modalOrder && (
        <UpdateModal
          order={modalOrder}
          onClose={() => setModalOrder(null)}
          onSave={updateMutation.mutate}
          isLoading={updateMutation.isLoading}
        />
      )}

      {/* Header */}
      <div>
        <h1 className="text-3xl fire-text tracking-tight">Orders</h1>
        <p className="text-sm mt-1" style={{ color: HW.muted }}>Manage fulfilment and payments</p>
      </div>

      {/* Easypaisa alert */}
      {easypaisaPending.length > 0 && (
        <div className="rounded-xl p-4 flex items-start gap-3"
          style={{ background: 'rgba(16,185,129,0.08)', border: '1px solid rgba(16,185,129,0.2)' }}>
          <svg className="w-5 h-5 text-emerald-400 flex-shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
          </svg>
          <div>
            <p className="text-sm font-semibold text-emerald-400">
              {easypaisaPending.length} Easypaisa payment{easypaisaPending.length > 1 ? 's' : ''} awaiting verification
            </p>
            <p className="text-xs mt-0.5" style={{ color: HW.muted }}>
              Verify in your Easypaisa app, then set order status to Confirmed.
            </p>
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative">
          <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4" style={{ color: HW.dimmed }}
            fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <input type="text" placeholder="Order # or customer…" value={search}
            onChange={e => setSearch(e.target.value)}
            className="input-dark pl-9 pr-3 py-2 rounded-lg text-sm w-52" />
        </div>
        <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)}
          className="input-dark py-2 rounded-lg text-sm" style={{ width: 160 }}>
          <option value="">All statuses</option>
          {STATUS_OPTIONS.map(s => <option key={s} value={s} className="capitalize">{s}</option>)}
        </select>
        <select value={filterPayment} onChange={e => setFilterPayment(e.target.value)}
          className="input-dark py-2 rounded-lg text-sm" style={{ width: 150 }}>
          <option value="">All payments</option>
          <option value="paid">Paid</option>
          <option value="pending">Pending</option>
          <option value="failed">Failed</option>
        </select>
        {!isLoading && (
          <span className="text-xs font-medium px-2.5 py-1.5 rounded-lg" style={{ background: HW.card, color: HW.muted, border: `1px solid ${HW.border}` }}>
            {orders.length} result{orders.length !== 1 ? 's' : ''}
          </span>
        )}
      </div>

      {/* Loading */}
      {isLoading && (
        <div className="space-y-2">
          {[...Array(6)].map((_, i) => <div key={i} className="h-14 rounded-xl animate-pulse" style={{ background: HW.card }} />)}
        </div>
      )}

      {/* Empty */}
      {!isLoading && orders.length === 0 && (
        <div className="text-center py-20 rounded-xl" style={{ background: HW.card, border: `1px dashed ${HW.border}` }}>
          <p className="text-sm font-medium" style={{ color: HW.dimmed }}>No orders found</p>
        </div>
      )}

      {/* Table */}
      {!isLoading && orders.length > 0 && (
        <div className="rounded-xl overflow-hidden" style={{ background: HW.card, border: `1px solid ${HW.border}` }}>
          <table className="w-full text-sm">
            <thead style={{ background: HW.theadBg }}>
              <tr>
                {['Order','Customer','Date','Est. Delivery','Status','Payment','Total',''].map((h, i) => (
                  <th key={i} className={`text-left px-5 py-4 text-xs font-bold uppercase tracking-widest ${['Customer','Date','Est. Delivery'].includes(h) ? 'hidden lg:table-cell' : ''}`}
                    style={{ color: HW.text, borderBottom: `1px solid ${HW.borderInner}` }}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {orders.map((order) => {
                const st = STATUS_STYLE[order.status] || STATUS_STYLE.pending;
                const pt = PAY_STYLE[order.payment_status] || PAY_STYLE.pending;
                return (
                  <tr key={order.id} className="transition-colors" style={{ borderTop: `1px solid ${HW.borderInner}` }}
                    onMouseEnter={e => e.currentTarget.style.background = HW.hover}
                    onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>

                    <td className="px-5 py-4">
                      <span className="font-mono text-sm font-bold" style={{ color: HW.accent }}>
                        {order.order_number}
                      </span>
                    </td>

                    <td className="px-5 py-4 hidden lg:table-cell">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 text-white"
                          style={{ background: HW.activeBorder }}>
                          {(order.customer_name || order.user?.first_name || '?')[0].toUpperCase()}
                        </div>
                        <span className="text-sm font-medium" style={{ color: HW.text }}>
                          {order.customer_name || order.user?.first_name || '—'}
                        </span>
                      </div>
                    </td>

                    <td className="px-5 py-4 hidden lg:table-cell text-sm tabular-nums font-medium" style={{ color: HW.muted }}>
                      {new Date(order.created_at).toLocaleDateString('en-PK', { day: '2-digit', month: 'short', year: 'numeric' })}
                    </td>

                    <td className="px-5 py-4 hidden lg:table-cell text-sm tabular-nums font-medium" style={{ color: order.estimated_delivery ? '#34d399' : '#6b7280' }}>
                      {order.estimated_delivery
                        ? new Date(order.estimated_delivery + 'T00:00:00').toLocaleDateString('en-PK', { day: '2-digit', month: 'short' })
                        : '—'}
                    </td>

                    <td className="px-5 py-4">
                      <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold uppercase tracking-wide border"
                        style={{ background: st.bg, color: st.color, borderColor: st.border }}>
                        {order.status}
                      </span>
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex items-center gap-2">
                        <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold"
                          style={{ background: pt.bg, color: pt.color }}>
                          {pt.label}
                        </span>
                        {order.payment_status === 'pending' && order.payment_method !== 'cod' && (
                          <button
                            onClick={() => { if (window.confirm(`Confirm you've verified payment for ${order.order_number} in your Easypaisa app?`)) confirmPaymentMutation.mutate(order.id); }}
                            disabled={confirmPaymentMutation.isLoading}
                            className="px-2 py-1 rounded-md text-[10px] font-bold uppercase cursor-pointer transition-colors disabled:opacity-50"
                            style={{ background: 'rgba(16,185,129,0.1)', color: '#10b981', border: '1px solid rgba(16,185,129,0.25)' }}>
                            Confirm
                          </button>
                        )}
                      </div>
                    </td>

                    <td className="px-5 py-4 tabular-nums">
                      <span className="text-base font-bold" style={{ color: HW.text }}>PKR {Number(order.total_amount).toLocaleString()}</span>
                    </td>

                    <td className="px-5 py-4">
                      <button onClick={() => setModalOrder(order)}
                        className="px-4 py-2 rounded-lg text-xs font-bold cursor-pointer transition-all"
                        style={{ background: HW.accentBg, color: HW.accent, border: `1px solid ${HW.accentBorder}` }}
                        onMouseEnter={e => { e.currentTarget.style.opacity = '0.8'; }}
                        onMouseLeave={e => { e.currentTarget.style.opacity = '1'; }}>
                        Update
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
