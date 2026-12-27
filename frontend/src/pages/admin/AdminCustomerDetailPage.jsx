import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { authApi } from '../../api/auth.api';
import { useAuth } from '../../context/AuthContext';
import {
  Avatar, Button, Chip, Dialog, ListState, ORDER_STATUS_TONE, PAYMENT_STATUS_TONE,
  ProductThumb, errorMessage, formatDate, formatPKR,
} from '../../components/admin/ui';
import OrderItemList from '../../components/admin/OrderItemList';

const PAYMENT_LABEL = { cod: 'Cash on delivery', easypaisa: 'Easypaisa', card: 'Card' };

export default function AdminCustomerDetailPage() {
  const { id } = useParams();
  const { user: me } = useAuth();
  const queryClient = useQueryClient();
  const [confirmToggle, setConfirmToggle] = useState(false);
  const [openOrder, setOpenOrder] = useState(null);

  const { data: customer, isLoading, isError, refetch } = useQuery({
    queryKey: ['admin-customer', id],
    queryFn: () => authApi.getUser(id).then((r) => r.data),
    staleTime: 30_000,
  });

  const update = useMutation({
    mutationFn: (changes) => authApi.updateUser(id, changes),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-customer', id] });
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
      setConfirmToggle(false);
      toast.success('Account updated');
    },
    onError: (err) => toast.error(errorMessage(err, 'Could not update the account')),
  });

  const back = <Link to="/admin/users" className="md-link md-body">← All customers</Link>;

  if (isLoading || isError || !customer) {
    return (
      <div className="space-y-4">
        {back}
        <ListState isLoading={isLoading} isError={!isLoading} onRetry={refetch} />
      </div>
    );
  }

  const name = `${customer.first_name} ${customer.last_name}`.trim() || customer.email;
  const isSelf = me?.id === customer.id;
  const stats = [
    { label: 'Orders', value: customer.stats.order_count },
    { label: 'Items bought', value: customer.stats.items_bought },
    { label: 'Total spent', value: formatPKR(customer.stats.total_spent) },
    { label: 'Member since', value: formatDate(customer.date_joined) },
  ];

  return (
    <div className="space-y-5">
      {back}

      <div className="md-card p-5 flex flex-wrap items-center gap-4">
        <Avatar name={name} src={customer.avatar_url} size={64} />
        <div className="flex-1 min-w-[220px]">
          <h1 className="fire-text">{name}</h1>
          <p className="md-body">
            <a className="md-link" href={`mailto:${customer.email}`}>{customer.email}</a>
            {customer.phone && <> · <a className="md-link" href={`tel:${customer.phone}`}>{customer.phone}</a></>}
          </p>
          <div className="flex gap-2 mt-2">
            <Chip tone={customer.is_active ? 'success' : 'error'}>{customer.is_active ? 'Active' : 'Inactive'}</Chip>
            <Chip>{customer.role}</Chip>
          </div>
        </div>
        {!isSelf && (
          <div className="flex flex-wrap items-center gap-2">
            <select className="md-field" aria-label="Account role" value={customer.role}
              disabled={update.isPending}
              onChange={(e) => update.mutate({ role: e.target.value })}>
              <option value="customer">Customer</option>
              <option value="seller">Seller</option>
              <option value="admin">Admin</option>
            </select>
            <Button variant={customer.is_active ? 'danger' : 'tonal'} onClick={() => setConfirmToggle(true)}>
              {customer.is_active ? 'Deactivate' : 'Activate'}
            </Button>
          </div>
        )}
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {stats.map((s) => (
          <div key={s.label} className="md-card p-4">
            <p className="md-supporting">{s.label}</p>
            <p className="mt-1 tabular-nums" style={{ fontSize: 22, lineHeight: '28px' }}>{s.value}</p>
          </div>
        ))}
      </div>

      <section className="space-y-3" aria-labelledby="bought-heading">
        <h2 id="bought-heading" className="md-title-md">Products bought</h2>
        {customer.purchased_products.length === 0 ? (
          <div className="md-card py-10 text-center md-supporting">No confirmed purchases yet.</div>
        ) : (
          <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-3">
            {customer.purchased_products.map((p) => (
              <Link key={p.variant} to={`/products/${p.product_slug}`}
                className="md-card md-card--interactive p-3 flex gap-3">
                <ProductThumb src={p.image_url} size={56} />
                <div className="min-w-0">
                  <p className="md-body font-medium truncate">{p.name}</p>
                  <p className="md-supporting">{p.variant_label || p.sku}</p>
                  <p className="md-supporting mt-1 tabular-nums">
                    {p.quantity} × bought · {formatPKR(p.total_spent)}
                  </p>
                  <p className="md-supporting">Last ordered {formatDate(p.last_ordered_at)}</p>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      <section className="space-y-3" aria-labelledby="orders-heading">
        <h2 id="orders-heading" className="md-title-md">Order history</h2>
        {customer.orders.length === 0 && (
          <div className="md-card py-10 text-center md-supporting">This account has not ordered anything.</div>
        )}
        {customer.orders.map((order) => {
          const open = openOrder === order.id;
          return (
            <div key={order.id} className="md-card">
              <button type="button" aria-expanded={open} onClick={() => setOpenOrder(open ? null : order.id)}
                className="w-full flex flex-wrap items-center gap-3 p-4 text-left cursor-pointer">
                <span className="font-mono md-link">{order.order_number}</span>
                <span className="md-supporting">{formatDate(order.created_at)}</span>
                <Chip tone={ORDER_STATUS_TONE[order.status]}>{order.status}</Chip>
                <Chip tone={PAYMENT_STATUS_TONE[order.payment_status]}>
                  {PAYMENT_LABEL[order.payment_method]} · {order.payment_status}
                </Chip>
                <span className="ml-auto font-medium tabular-nums">{formatPKR(order.total_amount)}</span>
              </button>
              {open && (
                <div className="px-4 pb-4 space-y-3">
                  <OrderItemList order={order} />
                  {order.shipping_address && (
                    <p className="md-supporting">
                      Shipped to {order.shipping_address.street}, {order.shipping_address.city}
                    </p>
                  )}
                  {order.returns.map((r) => (
                    <p key={r.id} className="md-supporting">
                      {r.kind_display} request — {r.reason_display} ({r.status_display})
                    </p>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </section>

      <section className="space-y-3" aria-labelledby="addresses-heading">
        <h2 id="addresses-heading" className="md-title-md">Saved addresses</h2>
        {customer.addresses.length === 0 && (
          <div className="md-card py-10 text-center md-supporting">No saved addresses.</div>
        )}
        <div className="grid sm:grid-cols-2 gap-3">
          {customer.addresses.map((a) => (
            <div key={a.id} className="md-card p-4">
              <p className="md-body font-medium">{a.label || 'Address'} {a.is_default && <Chip tone="info">Default</Chip>}</p>
              <p className="md-supporting mt-1">
                {[a.street, a.city, a.province, a.postal_code, a.country].filter(Boolean).join(', ')}
              </p>
            </div>
          ))}
        </div>
      </section>

      {confirmToggle && (
        <Dialog
          title={customer.is_active ? 'Deactivate account?' : 'Activate account?'}
          supporting={customer.is_active
            ? `${name} will no longer be able to sign in. Order history is kept.`
            : `${name} will be able to sign in again.`}
          onClose={() => setConfirmToggle(false)}
          actions={(
            <>
              <Button variant="text" onClick={() => setConfirmToggle(false)}>Cancel</Button>
              <Button disabled={update.isPending} onClick={() => update.mutate({ is_active: !customer.is_active })}>
                {customer.is_active ? 'Deactivate' : 'Activate'}
              </Button>
            </>
          )}
        />
      )}
    </div>
  );
}
