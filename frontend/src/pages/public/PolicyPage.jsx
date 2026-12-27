import { Link } from 'react-router-dom';
import { useSiteSettings } from '../../hooks/useSiteSettings';
import { useSEO } from '../../hooks/useSEO';

/**
 * Privacy, terms, shipping/returns and size-guide pages. Numbers and contact details come
 * from the admin settings so the text cannot drift from how the store behaves.
 */
function policies(s) {
  return {
    privacy: {
      title: 'Privacy Policy',
      sections: [
        ['What we collect', 'Your name, email, phone number, delivery addresses, order history and anything you send us through the contact form.'],
        ['Why we collect it', 'To create your account, deliver your orders, handle returns, answer your questions and, if you subscribe, send our newsletter.'],
        ['Payments', 'We do not store card numbers. Easypaisa payments are made in your own Easypaisa app.'],
        ['Cookies', 'A sign-in cookie keeps you logged in. If analytics are enabled, they use cookies to measure visits.'],
        ['Sharing', 'We share delivery details with the courier carrying your parcel. We do not sell your information.'],
        ['Your choices', `Email ${s.support_email} to see, correct or delete your information.`],
      ],
    },
    terms: {
      title: 'Terms of Service',
      sections: [
        ['Orders', 'An order is accepted once we confirm it. We may cancel orders for items that are out of stock or priced in error, and refund anything you paid.'],
        ['Prices', 'All prices are in Pakistani Rupees (PKR). The delivery charge is shown before you place your order.'],
        ['Your account', 'Keep your password private. You are responsible for orders placed from your account.'],
        ['Cancellations', 'You can cancel an order from your account at any time before it ships.'],
        ['Contact', `Questions about these terms: ${s.support_email}.`],
      ],
    },
    sizes: {
      title: 'Size Guide',
      sections: [
        ['Chest or bust', 'Measure around the fullest part, keeping the tape level under your arms.'],
        ['Waist', 'Measure around your natural waistline, where you normally wear your trousers.'],
        ['Hips', 'Stand with your feet together and measure around the fullest part.'],
        ['Length', 'Compare with a garment you already own that fits well, laid flat from shoulder to hem.'],
        ['Not sure?', `Send us your measurements at ${s.support_email} and we will suggest a size. Exchanges are free to request within ${s.return_window_days} days.`],
      ],
    },
    shipping: {
      title: 'Shipping & Returns',
      sections: [
        ['Delivery charge', `PKR ${Number(s.delivery_fee).toLocaleString()} per order. Free on orders of PKR ${Number(s.free_delivery_threshold).toLocaleString()} or more.`],
        ['Tracking', 'Follow every order under Account → My Orders.'],
        ['Returns and exchanges', `Request a return, refund or exchange within ${s.return_window_days} days of delivery from the order's page in your account.`],
        ['Condition', 'Items should be unworn, unwashed and with their tags.'],
        ['Refunds', 'Approved refunds are sent once we receive and check the item.'],
      ],
    },
  };
}

export default function PolicyPage({ policy }) {
  const settings = useSiteSettings();
  const { title, sections } = policies(settings)[policy];
  useSEO({ title });

  return (
    <article className="max-w-3xl mx-auto px-4 sm:px-6 py-12">
      <h1 className="font-display text-4xl font-bold text-ink-900">{title}</h1>
      <p className="text-sm text-neutral-500 mt-2">{settings.store_name}</p>
      <div className="mt-8 space-y-6">
        {sections.map(([heading, body]) => (
          <section key={heading}>
            <h2 className="font-display text-xl font-semibold text-ink-900">{heading}</h2>
            <p className="text-neutral-600 mt-1.5 leading-relaxed">{body}</p>
          </section>
        ))}
      </div>
      <p className="mt-10 text-sm text-neutral-500">
        Need help? <Link to="/contact" className="text-brand-600 font-medium hover:underline">Contact us</Link>.
      </p>
    </article>
  );
}
