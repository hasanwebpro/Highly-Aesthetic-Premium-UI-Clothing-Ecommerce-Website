import { ProductThumb, formatPKR } from './ui';

/** The bought lines of one order plus its money breakdown. */
export default function OrderItemList({ order }) {
  const money = [
    ['Subtotal', order.subtotal],
    ...(Number(order.discount_amount) > 0 ? [['Discount', -order.discount_amount]] : []),
    ['Delivery', order.shipping_cost],
  ];

  return (
    <div>
      <ul className="space-y-2">
        {order.items.map((item) => (
          <li key={item.id} className="flex items-center gap-3">
            <ProductThumb src={item.image_url} />
            <div className="flex-1 min-w-0">
              <p className="md-body font-medium truncate">{item.product_name}</p>
              <p className="md-supporting">{[item.variant_label, item.sku].filter(Boolean).join(' · ')}</p>
            </div>
            <div className="text-right">
              <p className="md-body tabular-nums">{formatPKR(item.total_price)}</p>
              <p className="md-supporting tabular-nums">{item.quantity} × {formatPKR(item.unit_price)}</p>
            </div>
          </li>
        ))}
      </ul>
      <dl className="mt-3 ml-auto max-w-xs space-y-1">
        {money.map(([label, value]) => (
          <div key={label} className="flex justify-between md-supporting">
            <dt>{label}</dt><dd className="tabular-nums">{formatPKR(value)}</dd>
          </div>
        ))}
        <div className="flex justify-between md-body font-medium">
          <dt>Total</dt><dd className="tabular-nums">{formatPKR(order.total_amount)}</dd>
        </div>
      </dl>
    </div>
  );
}
