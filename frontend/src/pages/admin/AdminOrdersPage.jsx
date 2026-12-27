import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { ordersApi } from '../../api/orders.api';
import { paymentsApi } from '../../api/payments.api';
import {
  Button, Chip, Dialog, ListState, ORDER_STATUS_TONE, PAYMENT_STATUS_TONE, PageHeader,
  ProductThumb, SearchField, errorMessage, formatDate, formatPKR,
} from '../../components/admin/ui';
import OrderItemList from '../../components/admin/OrderItemList';

const STATUS_OPTIONS = ['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled', 'refunded'];
const UPDATABLE_STATUSES = STATUS_OPTIONS.filter((s) => s !== 'pending');

const AUTO_NOTES = {
  confirmed: 'Your order has been confirmed and is being prepared.',
  processing: 'Your items are being packed and quality-checked at our warehouse.',
  shipped: 'Your package has left our warehouse and is on its way to you.',
  delivered: 'Your package has been delivered. Thank you for shopping with us!',
  cancelled: 'Your order has been cancelled.',
  refunded: 'Your refund has been processed.',
};

function UpdateDialog({ order, onClose, onSave, isSaving }) {
  const [status, setStatus] = useState(order.status === 'pending' ? 'confirmed' : order.status);
  const [note, setNote] = useState('');
  const [riderName, setRiderName] = useState(order.rider_name || '');
  const [trackingNote, setTrackingNote] = useState('');

  const save = () => onSave({
    id: order.id,
    status,
    note: note || AUTO_NOTES[status] || '',
    rider_name: riderName,
    tracking_note: trackingNote || AUTO_NOTES[status] || '',
  });

  return (
    <Dialog
      title="Update order"
      supporting={order.order_number}
      onClose={onClose}
      actions={(
        <>
          <Button variant="text" onClick={onClose}>Cancel</Button>
          <Button disabled={isSaving} onClick={save}>{isSaving ? 'Saving…' : 'Save changes'}</Button>
        </>
      )}
    >
      <div className="space-y-4">
        <div role="group" aria-label="New status" className="flex flex-wrap gap-2">
          {UPDATABLE_STATUSES.map((s) => (
            <button key={s} type="button" className="md-filter capitalize" aria-pressed={status === s}
              onClick={() => setStatus(s)}>
              {s}
            </button>
          ))}
        </div>
        {status === 'shipped' && (
          <label className="block">
            <span className="md-supporting">Rider name (auto-assigned if empty)</span>
            <input className="md-field w-full mt-1" value={riderName} onChange={(e) => setRiderName(e.target.value)} />
          </label>
        )}
        <label className="block">
          <span className="md-supporting">Note to customer (optional)</span>
          <textarea rows={2} className="md-field w-full mt-1" value={note}
            placeholder={AUTO_NOTES[status]} onChange={(e) => setNote(e.target.value)} />
        </label>
        <label className="block">
          <span className="md-supporting">Tracking update shown on the order page</span>
          <textarea rows={2} className="md-field w-full mt-1" value={trackingNote}
            placeholder={AUTO_NOTES[status]} onChange={(e) => setTrackingNote(e.target.value)} />
        </label>
      </div>
    </Dialog>
  );
}

function DetailDialog({ orderNumber, onClose }) {
  const { data: order, isLoading, isError, refetch } = useQuery({
    queryKey: ['admin-order', orderNumber],
    queryFn: () => ordersApi.getOrder(orderNumber).then((r) => r.data),
    staleTime: 0,
  });

  return (
    <Dialog wide title={orderNumber} onClose={onClose}
      supporting={order && `Placed ${formatDate(order.created_at)}`}
      actions={<Button variant="text" onClick={onClose}>Close</Button>}>
      <ListState isLoading={isLoading} isError={isError} onRetry={refetch}>
        {order && (
          <div className="space-y-4">
            <div className="grid sm:grid-cols-2 gap-3">
              <div className="md-card p-4">
                <p className="md-overline">Customer</p>
                <Link to={`/admin/users/${order.customer.id}`} className="md-link">{order.customer.name}</Link>
                <p className="md-supporting">{order.customer.email}</p>
              </div>
              <div className="md-card p-4">
                <p className="md-overline">Deliver to</p>
                <p className="md-body">
                  {order.shipping_address
                    ? [order.shipping_address.street, order.shipping_address.city, order.shipping_address.province]
                      .filter(Boolean).join(', ')
                    : '—'}
                </p>
              </div>
            </div>
            <OrderItemList order={order} />
            {order.notes && <p className="md-body">Customer note: {order.notes}</p>}
            <div>
              <p className="md-overline">History</p>
              <ul className="mt-1 space-y-1">
                {order.status_history.map((h) => (
                  <li key={h.changed_at + h.new_status} className="md-supporting">
                    {formatDate(h.changed_at)} — {h.new_status}{h.note && `: ${h.note}`}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </ListState>
    </Dialog>
  );
}

export default function AdminOrdersPage() {
  const queryClient = useQueryClient();
  const [filterStatus, setFilterStatus] = useState('');
  const [filterPayment, setFilterPayment] = useState('');
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState(null);
  const [viewing, setViewing] = useState(null);
  const [confirming, setConfirming] = useState(null);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['admin-orders'],
    queryFn: () => ordersApi.getOrders().then((r) => r.data?.results || r.data || []),
    staleTime: 30_000,
  });

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ['admin-orders'] });
    queryClient.invalidateQueries({ queryKey: ['admin-customer'] });
  };

  const update = useMutation({
    mutationFn: ({ id, ...payload }) => ordersApi.updateStatus(id, payload),
    onSuccess: () => { refresh(); toast.success('Order updated'); setEditing(null); },
    onError: (err) => toast.error(errorMessage(err, 'Could not update the order')),
  });

  const confirmPayment = useMutation({
    mutationFn: (orderId) => paymentsApi.confirmPayment(orderId),
    onSuccess: () => { refresh(); toast.success('Payment confirmed'); setConfirming(null); },
    onError: (err) => toast.error(errorMessage(err, 'Could not confirm the payment')),
  });

  const all = data || [];
  const q = search.trim().toLowerCase();
  const orders = all.filter((o) => {
    if (filterStatus && o.status !== filterStatus) return false;
    if (filterPayment && o.payment_status !== filterPayment) return false;
    if (!q) return true;
    return [o.order_number, o.customer.name, o.customer.email, ...o.items.map((i) => i.product_name)]
      .some((text) => text.toLowerCase().includes(q));
  });
  const awaitingEasypaisa = all.filter((o) => o.payment_method === 'easypaisa' && o.payment_status === 'pending');

  return (
    <div className="space-y-5">
      <PageHeader title="Orders" subtitle="Every order, who placed it and what they bought." />

      {awaitingEasypaisa.length > 0 && (
        <div className="md-card p-4" role="status" style={{ borderColor: 'var(--md-warning)' }}>
          <p className="md-title-md">
            {awaitingEasypaisa.length} Easypaisa payment{awaitingEasypaisa.length > 1 ? 's' : ''} awaiting verification
          </p>
          <p className="md-supporting">Check your Easypaisa app, then confirm the payment on the order.</p>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <SearchField value={search} onChange={setSearch} placeholder="Order, customer or product" />
        <select className="md-field" aria-label="Order status" value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}>
          <option value="">All statuses</option>
          {STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <select className="md-field" aria-label="Payment status" value={filterPayment}
          onChange={(e) => setFilterPayment(e.target.value)}>
          <option value="">All payments</option>
          <option value="paid">Paid</option>
          <option value="pending">Pending</option>
          <option value="failed">Failed</option>
        </select>
        {!isLoading && !isError && (
          <span className="md-supporting">{orders.length} order{orders.length === 1 ? '' : 's'}</span>
        )}
      </div>

      <ListState isLoading={isLoading} isError={isError} onRetry={refetch}
        isEmpty={orders.length === 0} emptyText="No orders match.">
        <div className="md-card md-table-wrap">
          <table className="md-table">
            <thead>
              <tr>
                <th>Order</th><th>Customer</th><th className="hidden lg:table-cell">Bought</th>
                <th>Status · payment</th><th>Total</th><th><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody>
              {orders.map((order) => {
                const [first, ...rest] = order.items;
                return (
                  <tr key={order.id}>
                    <td className="whitespace-nowrap">
                      <button type="button" className="md-link font-mono text-xs cursor-pointer"
                        onClick={() => setViewing(order.order_number)}>
                        {order.order_number}
                      </button>
                      <p className="md-supporting tabular-nums">{formatDate(order.created_at)}</p>
                    </td>
                    <td className="max-w-[170px]">
                      <Link to={`/admin/users/${order.customer.id}`} className="md-link block truncate">
                        {order.customer.name}
                      </Link>
                      <p className="md-supporting truncate" title={order.customer.email}>{order.customer.email}</p>
                    </td>
                    <td className="hidden lg:table-cell">
                      {first && (
                        <div className="flex items-center gap-2">
                          <ProductThumb src={first.image_url} size={32} />
                          <div className="min-w-0">
                            <p className="md-body truncate max-w-[150px]">{first.quantity} × {first.product_name}</p>
                            {rest.length > 0 && <p className="md-supporting">+{rest.length} more</p>}
                          </div>
                        </div>
                      )}
                    </td>
                    <td>
                      <div className="flex flex-col items-start gap-1">
                        <Chip tone={ORDER_STATUS_TONE[order.status]}>{order.status}</Chip>
                        <Chip tone={PAYMENT_STATUS_TONE[order.payment_status]}>{order.payment_status}</Chip>
                      </div>
                    </td>
                    <td className="tabular-nums font-medium whitespace-nowrap">{formatPKR(order.total_amount)}</td>
                    <td>
                      <div className="flex flex-col items-stretch gap-1">
                        <Button variant="outlined" small onClick={() => setEditing(order)}>Update</Button>
                        {order.payment_status === 'pending' && order.payment_method !== 'cod' && (
                          <Button variant="tonal" small onClick={() => setConfirming(order)}>Confirm paid</Button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </ListState>

      {viewing && <DetailDialog orderNumber={viewing} onClose={() => setViewing(null)} />}
      {editing && (
        <UpdateDialog order={editing} onClose={() => setEditing(null)}
          onSave={update.mutate} isSaving={update.isPending} />
      )}
      {confirming && (
        <Dialog
          title="Confirm payment?"
          supporting={`Only confirm ${confirming.order_number} after you have seen ${formatPKR(confirming.total_amount)} in your payment app.`}
          onClose={() => setConfirming(null)}
          actions={(
            <>
              <Button variant="text" onClick={() => setConfirming(null)}>Cancel</Button>
              <Button disabled={confirmPayment.isPending} onClick={() => confirmPayment.mutate(confirming.id)}>
                Confirm payment
              </Button>
            </>
          )}
        />
      )}
    </div>
  );
}
