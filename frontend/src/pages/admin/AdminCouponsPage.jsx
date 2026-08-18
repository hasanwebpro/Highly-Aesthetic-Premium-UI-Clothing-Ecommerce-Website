import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import apiClient from '../../api/client';
import toast from 'react-hot-toast';
import { useAdminTheme } from '../../components/layout/AdminLayout';

const couponsApi = {
  getCoupons:   ()         => apiClient.get('/pricing/coupons/'),
  createCoupon: (data)     => apiClient.post('/pricing/coupons/', data),
  updateCoupon: (id, data) => apiClient.patch(`/pricing/coupons/${id}/`, data),
  deleteCoupon: (id)       => apiClient.delete(`/pricing/coupons/${id}/`),
};

const EMPTY = {
  code: '', type: 'percentage', value: '', min_order_value: '', max_uses: '',
  valid_from: '', valid_until: '', is_active: true,
};

function Field({ label, required, children }) {
  return (
    <div>
      <label className="label-dark">{label}{required && <span className="text-red-400 ml-0.5">*</span>}</label>
      {children}
    </div>
  );
}

export default function AdminCouponsPage() {
  const HW = useAdminTheme();
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [form, setForm]         = useState(EMPTY);

  const { data, isLoading } = useQuery({
    queryKey: ['admin-coupons'],
    queryFn: () => couponsApi.getCoupons().then((r) => r.data?.results || r.data || []),
  });

  const createMutation = useMutation({
    mutationFn: (d) => couponsApi.createCoupon(d),
    onSuccess: () => {
      queryClient.invalidateQueries(['admin-coupons']);
      toast.success('Coupon created');
      setShowForm(false);
      setForm(EMPTY);
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Could not create coupon'),
  });

  const toggleMutation = useMutation({
    mutationFn: ({ id, is_active }) => couponsApi.updateCoupon(id, { is_active }),
    onSuccess: () => queryClient.invalidateQueries(['admin-coupons']),
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => couponsApi.deleteCoupon(id),
    onSuccess: () => { queryClient.invalidateQueries(['admin-coupons']); toast.success('Coupon deleted'); },
    onError: (err) => toast.error(err?.response?.data?.message || err?.response?.data?.detail || 'Could not delete coupon'),
  });

  const set = (key) => (e) => {
    const val = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    setForm({ ...form, [key]: val });
  };

  const handleCreate = (e) => {
    e.preventDefault();
    if (!form.code || !form.value || !form.valid_from || !form.valid_until) {
      toast.error('Please fill all required fields');
      return;
    }
    createMutation.mutate({
      ...form,
      value:           parseFloat(form.value),
      min_order_value: form.min_order_value ? parseFloat(form.min_order_value) : 0,
      max_uses:        form.max_uses ? parseInt(form.max_uses) : null,
    });
  };

  const isExpired = (v) => new Date(v) < new Date();

  return (
    <div className="space-y-5">

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl fire-text tracking-tight">Coupons</h1>
          <p className="text-sm mt-0.5" style={{ color: HW.muted }}>Create and manage discount codes</p>
        </div>
        <button
          onClick={() => setShowForm(!showForm)}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold cursor-pointer transition-colors"
          style={showForm
            ? { background: 'rgba(239,68,68,0.1)', color: '#ef4444', border: '1px solid rgba(239,68,68,0.25)' }
            : { background: HW.activeBorder, color: '#fff', border: '1px solid transparent' }}
          onMouseEnter={e => { if (!showForm) e.currentTarget.style.opacity = '0.82'; }}
          onMouseLeave={e => { if (!showForm) e.currentTarget.style.opacity = '1'; }}>
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            {showForm
              ? <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              : <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
            }
          </svg>
          {showForm ? 'Cancel' : 'New Coupon'}
        </button>
      </div>

      {/* Create form */}
      {showForm && (
        <div className="rounded-xl p-6 animate-fade-in-up" style={{ background: HW.card, border: `1px solid ${HW.border}` }}>
          <h2 className="font-semibold mb-1" style={{ color: HW.text }}>Create New Coupon</h2>
          <p className="text-xs mb-5" style={{ color: HW.muted }}>Fields marked * are required</p>

          <form onSubmit={handleCreate} className="grid grid-cols-2 md:grid-cols-3 gap-4">

            <Field label="Code" required>
              <input type="text" className="input-dark uppercase" placeholder="SUMMER20"
                value={form.code}
                onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
                required />
            </Field>

            <Field label="Type" required>
              <select className="input-dark cursor-pointer" value={form.type} onChange={set('type')}>
                <option value="percentage">Percentage (%)</option>
                <option value="fixed">Fixed Amount (PKR)</option>
              </select>
            </Field>

            <Field label="Value" required>
              <input type="number" className="input-dark"
                placeholder={form.type === 'percentage' ? '20' : '200'}
                min="0" step="0.01"
                value={form.value} onChange={set('value')} required />
            </Field>

            <Field label="Min Order (PKR)">
              <input type="number" className="input-dark" placeholder="1000" min="0"
                value={form.min_order_value} onChange={set('min_order_value')} />
            </Field>

            <Field label="Max Uses">
              <input type="number" className="input-dark" placeholder="Unlimited" min="1"
                value={form.max_uses} onChange={set('max_uses')} />
            </Field>

            {/* Toggle */}
            <div className="flex items-end">
              <button type="button"
                onClick={() => setForm({ ...form, is_active: !form.is_active })}
                className="w-full flex items-center justify-between px-4 py-2.5 rounded-lg cursor-pointer transition-colors"
                style={{ background: HW.hover, border: `1px solid ${HW.borderInner}` }}>
                <span className="text-sm font-medium" style={{ color: form.is_active ? '#10b981' : HW.muted }}>
                  {form.is_active ? 'Active' : 'Inactive'}
                </span>
                <div className="relative w-9 h-5 rounded-full transition-colors flex-shrink-0"
                  style={{ background: form.is_active ? '#10b981' : HW.dimmed }}>
                  <span className="absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-all"
                    style={{ left: form.is_active ? '18px' : '2px' }} />
                </div>
              </button>
            </div>

            <Field label="Valid From" required>
              <input type="datetime-local" className="input-dark"
                value={form.valid_from} onChange={set('valid_from')} required />
            </Field>

            <Field label="Valid Until" required>
              <input type="datetime-local" className="input-dark"
                value={form.valid_until} onChange={set('valid_until')} required />
            </Field>

            <div className="flex items-end">
              <button type="submit" disabled={createMutation.isLoading}
                className="w-full py-2.5 rounded-lg text-sm font-semibold cursor-pointer transition-colors disabled:opacity-50"
                style={{ background: HW.activeBorder, color: '#fff' }}
                onMouseEnter={e => e.currentTarget.style.opacity = '0.82'}
                onMouseLeave={e => e.currentTarget.style.opacity = '1'}>
                {createMutation.isLoading ? 'Creating…' : 'Create Coupon'}
              </button>
            </div>

          </form>
        </div>
      )}

      {/* Loading */}
      {isLoading && (
        <div className="space-y-2">
          {[...Array(4)].map((_, i) => <div key={i} className="h-14 rounded-xl animate-pulse" style={{ background: HW.card }} />)}
        </div>
      )}

      {/* Empty */}
      {!isLoading && !data?.length && (
        <div className="text-center py-20 rounded-xl" style={{ background: HW.card, border: `1px dashed ${HW.border}` }}>
          <p className="font-semibold text-sm" style={{ color: HW.dimmed }}>No coupons yet</p>
          <p className="text-xs mt-1" style={{ color: HW.dimmed }}>Create your first discount code above</p>
        </div>
      )}

      {/* Table */}
      {!isLoading && data?.length > 0 && (
        <div className="rounded-xl overflow-hidden" style={{ background: HW.card, border: `1px solid ${HW.border}` }}>
          <table className="w-full text-sm">
            <thead style={{ background: HW.theadBg }}>
              <tr>
                {[
                  { label: 'Code',     cls: '' },
                  { label: 'Discount', cls: '' },
                  { label: 'Usage',    cls: 'hidden md:table-cell' },
                  { label: 'Expires',  cls: 'hidden md:table-cell' },
                  { label: 'Status',   cls: '' },
                  { label: '',         cls: '' },
                ].map((h, i) => (
                  <th key={i} className={`text-left px-5 py-3 text-[10px] font-semibold uppercase tracking-wider ${h.cls}`}
                    style={{ color: HW.muted, borderBottom: `1px solid ${HW.borderInner}` }}>
                    {h.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data.map((coupon) => {
                const expired = isExpired(coupon.valid_until);
                const active  = coupon.is_active && !expired;
                return (
                  <tr key={coupon.id} className="transition-colors"
                    style={{ borderTop: `1px solid ${HW.borderInner}`, opacity: expired ? 0.6 : 1 }}
                    onMouseEnter={e => e.currentTarget.style.background = HW.hover}
                    onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>

                    <td className="px-5 py-4">
                      <span className="font-mono font-bold text-xs px-2.5 py-1 rounded-lg"
                        style={{ background: 'rgba(220,38,38,0.12)', color: '#fb7185', border: '1px solid rgba(220,38,38,0.28)', letterSpacing: '0.1em' }}>
                        {coupon.code}
                      </span>
                    </td>

                    <td className="px-5 py-4">
                      <span className="font-semibold tabular-nums" style={{ color: HW.text }}>
                        {coupon.type === 'percentage' ? `${coupon.value}%` : `PKR ${Number(coupon.value).toLocaleString()}`}
                      </span>
                      {Number(coupon.min_order_value) > 0 && (
                        <span className="text-[10px] ml-1.5" style={{ color: HW.muted }}>
                          min PKR {Number(coupon.min_order_value).toLocaleString()}
                        </span>
                      )}
                    </td>

                    <td className="px-5 py-4 hidden md:table-cell">
                      <span className="text-sm tabular-nums" style={{ color: HW.text }}>
                        {coupon.used_count}
                        <span style={{ color: HW.dimmed }}> / {coupon.max_uses ?? '∞'}</span>
                      </span>
                    </td>

                    <td className="px-5 py-4 hidden md:table-cell text-sm tabular-nums"
                      style={{ color: expired ? '#ef4444' : HW.muted }}>
                      {new Date(coupon.valid_until).toLocaleDateString('en-PK', { day: '2-digit', month: 'short', year: 'numeric' })}
                      {expired && (
                        <span className="ml-2 px-1.5 py-0.5 rounded text-[9px] font-bold"
                          style={{ background: 'rgba(239,68,68,0.1)', color: '#ef4444' }}>
                          expired
                        </span>
                      )}
                    </td>

                    <td className="px-5 py-4">
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-semibold uppercase border"
                        style={active
                          ? { background: 'rgba(16,185,129,0.1)', color: '#10b981', borderColor: 'rgba(16,185,129,0.25)' }
                          : expired
                          ? { background: 'rgba(239,68,68,0.08)', color: '#ef4444', borderColor: 'rgba(239,68,68,0.2)' }
                          : { background: HW.hover, color: HW.muted, borderColor: HW.borderInner }}>
                        <span className="w-1.5 h-1.5 rounded-full"
                          style={{ background: active ? '#10b981' : expired ? '#ef4444' : HW.dimmed }} />
                        {active ? 'Active' : expired ? 'Expired' : 'Inactive'}
                      </span>
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => toggleMutation.mutate({ id: coupon.id, is_active: !coupon.is_active })}
                          className="px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors"
                          style={coupon.is_active
                            ? { background: HW.card, color: '#f59e0b', border: `1px solid ${HW.border}` }
                            : { background: HW.card, color: '#10b981', border: `1px solid ${HW.border}` }}
                          onMouseEnter={e => e.currentTarget.style.borderColor = 'rgba(200,130,20,0.4)'}
                          onMouseLeave={e => e.currentTarget.style.borderColor = HW.border}>
                          {coupon.is_active ? 'Disable' : 'Enable'}
                        </button>
                        <button
                          onClick={() => { if (window.confirm(`Delete "${coupon.code}"?`)) deleteMutation.mutate(coupon.id); }}
                          className="px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors"
                          style={{ background: HW.card, color: '#ef4444', border: `1px solid ${HW.border}` }}
                          onMouseEnter={e => e.currentTarget.style.borderColor = 'rgba(239,68,68,0.4)'}
                          onMouseLeave={e => e.currentTarget.style.borderColor = HW.border}>
                          Delete
                        </button>
                      </div>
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
