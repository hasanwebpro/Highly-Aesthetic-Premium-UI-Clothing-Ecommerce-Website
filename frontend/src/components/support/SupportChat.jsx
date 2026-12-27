/**
 * SupportChat — a floating "Chat with Support Agent" widget.
 *
 * The agent is simulated client-side: replies are chosen by keyword matching
 * with a realistic typing delay. No backend round-trip — but it reads and feels
 * like a real live-chat so it satisfies the "Chat with Support Agent" use case
 * for demos. For real chat, swap `botReply()` for a websocket/API call.
 */
import { useState, useRef, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useSiteSettings } from '../../hooks/useSiteSettings';

const AGENT = { name: 'Maya', title: 'Bukhari’s Support' };

const QUICK_REPLIES = [
  'Where is my order?',
  'How do I return an item?',
  'What payment methods do you accept?',
  'Track my delivery',
];

// Keyword → canned reply. First match wins; falls back to a generic reply.
const RULES = [
  { kw: ['where', 'track', 'delivery', 'order status', 'shipped', 'arrive'],
    reply: "You can track any order in real time under Account → My Orders → tap the order. You'll see the live status, your rider, and the estimated delivery date. 📦" },
  { kw: ['return', 'refund', 'exchange', 'send back'],
    reply: "Easy! Open the delivered order under Account → My Orders and tap 'Request Return / Refund / Exchange'. We accept returns within 30 days. ↩️" },
  { kw: ['payment', 'pay', 'card', 'easypaisa', 'cod', 'cash'],
    reply: "We accept Cash on Delivery, Easypaisa, and Credit/Debit cards. All card payments are secured with 256-bit SSL. 🔒" },
  { kw: ['cancel'],
    reply: "You can cancel an order any time before it ships — just open the order and tap 'Cancel Order'. Once it's shipped, you'd use a return instead." },
  { kw: ['coupon', 'discount', 'promo', 'code', 'sale'],
    reply: "Apply your coupon code at checkout in the 'Discount Code' box. New here? Use WELCOME15 for 15% off your first order! 🎉" },
  { kw: ['size', 'fit', 'measurement'],
    reply: "Each product page lists available sizes. If it doesn't fit, you can exchange it free within 30 days of delivery." },
  { kw: ['delivery charge', 'shipping cost', 'free delivery', 'shipping fee'],
    reply: "Delivery is FREE on orders over PKR 2,000. Most orders arrive within 3–5 business days across Pakistan. 🚚" },
  { kw: ['hello', 'hi', 'hey', 'salam', 'assalam'],
    reply: "Hello! 👋 How can I help you today? You can ask about orders, returns, payments, or delivery." },
  { kw: ['thank', 'thanks', 'shukria'],
    reply: "You're most welcome! 💖 Is there anything else I can help you with?" },
  { kw: ['human', 'agent', 'person', 'real', 'call'],
    reply: "Of course — our team is on +92 42 111 86483 (Mon–Sat, 9am–9pm), or email support@bukharis.pk. You can also use our Contact page for a detailed request." },
];

function botReply(text) {
  const t = text.toLowerCase();
  for (const rule of RULES) {
    if (rule.kw.some((k) => t.includes(k))) return rule.reply;
  }
  return "Thanks for reaching out! I've noted that down. For anything detailed, our team replies fast via the Contact page, or call +92 42 111 86483. Is there anything else I can help with? 😊";
}

let idSeq = 0;
const mkMsg = (from, text) => ({ id: ++idSeq, from, text, at: new Date() });

// `mobile` shifts everything up to clear MobileShell's fixed bottom tab bar
// (~4.5rem tall including its own safe-area padding) instead of sitting at
// the screen edge like the desktop version does.
export default function SupportChat({ mobile = false }) {
  const { support_whatsapp_link } = useSiteSettings();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([
    mkMsg('agent', `Hi! I'm ${AGENT.name} from ${AGENT.title}. 👋 How can I help you today?`),
  ]);
  const [input, setInput] = useState('');
  const [typing, setTyping] = useState(false);
  const scrollRef = useRef(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages, typing, open]);

  function send(text) {
    const trimmed = (text ?? input).trim();
    if (!trimmed) return;
    setMessages((m) => [...m, mkMsg('user', trimmed)]);
    setInput('');
    setTyping(true);
    const delay = 700 + Math.min(1600, trimmed.length * 30);
    setTimeout(() => {
      setTyping(false);
      setMessages((m) => [...m, mkMsg('agent', botReply(trimmed))]);
    }, delay);
  }

  return (
    <>
      {/* WhatsApp — bottom-left corner, fully separate from the chat
          launcher's cluster on the right, so nothing about the chat panel
          opening/closing affects it. */}
      {support_whatsapp_link && (
        <a
          href={support_whatsapp_link}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Chat on WhatsApp"
          className={`fixed z-40 w-14 h-14 rounded-full flex items-center justify-center shadow-xl transition-transform hover:scale-105 ${
            mobile ? 'bottom-[calc(4.5rem+env(safe-area-inset-bottom))] left-4' : 'bottom-5 left-5'
          }`}
          style={{ background: '#25D366', boxShadow: '0 8px 30px rgba(37,211,102,0.5)' }}
        >
          <svg className="w-7 h-7 text-white" viewBox="0 0 24 24" fill="currentColor">
            <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.472-.148-.67.15-.198.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.372-.025-.521-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z" />
            <path d="M12.02 2.003c-5.514 0-9.997 4.483-9.997 9.997 0 1.763.463 3.486 1.343 5.003L2 22l5.144-1.35a9.96 9.96 0 004.874 1.243h.004c5.514 0 9.997-4.483 9.997-9.997 0-2.671-1.04-5.182-2.929-7.071a9.935 9.935 0 00-7.07-2.822zm0 18.29a8.28 8.28 0 01-4.223-1.157l-.303-.18-3.053.801.815-2.977-.198-.306a8.263 8.263 0 01-1.267-4.421c0-4.577 3.726-8.303 8.306-8.303a8.245 8.245 0 015.87 2.433 8.245 8.245 0 012.432 5.871c0 4.579-3.726 8.305-8.303 8.305z" />
          </svg>
          <span className="absolute -top-0.5 -right-0.5 flex h-3.5 w-3.5">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-300 opacity-75" />
            <span className="relative inline-flex h-3.5 w-3.5 rounded-full bg-emerald-400 border-2 border-white" />
          </span>
        </a>
      )}

      {/* Launcher */}
      <button
        onClick={() => setOpen((o) => !o)}
        aria-label="Chat with support"
        className={`fixed z-40 w-14 h-14 rounded-full flex items-center justify-center shadow-xl transition-transform hover:scale-105 ${
          mobile ? 'bottom-[calc(4.5rem+env(safe-area-inset-bottom))] right-4' : 'bottom-5 right-5'
        } ${open ? '' : 'animate-glow'}`}
        style={{ background: 'linear-gradient(135deg,#EC6EAD,#7b5ea7)', boxShadow: '0 8px 30px rgba(236,110,173,0.5)', '--glow-color': 'rgba(236,110,173,0.7)' }}
      >
        {open ? (
          <svg className="w-6 h-6 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
          </svg>
        ) : (
          <svg className="w-6 h-6 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.86 9.86 0 01-4-.8L3 20l1.3-3.9A7.96 7.96 0 013 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
          </svg>
        )}
      </button>

      {/* Panel */}
      {open && (
        <div className={`fixed z-40 w-[360px] max-w-[calc(100vw-2.5rem)] rounded-2xl overflow-hidden shadow-2xl flex flex-col ${
            mobile ? 'bottom-[calc(8.75rem+env(safe-area-inset-bottom))] right-4' : 'bottom-24 right-5'
          }`}
          style={{ height: mobile ? 'min(480px, 60vh)' : 480, background: '#fff', border: '1px solid #eee' }}>
          {/* Header */}
          <div className="px-4 py-3 flex items-center gap-3 text-white"
            style={{ background: 'linear-gradient(135deg,#EC6EAD,#7b5ea7)' }}>
            <div className="relative">
              <div className="w-9 h-9 rounded-full bg-white/25 flex items-center justify-center font-bold">{AGENT.name[0]}</div>
              <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-emerald-400 border-2 border-white" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-semibold text-sm leading-tight">{AGENT.name}</p>
              <p className="text-[11px] text-white/80">{AGENT.title} · Online</p>
            </div>
          </div>

          {/* Messages */}
          <div ref={scrollRef} className="flex-1 overflow-y-auto p-3 space-y-2.5" style={{ background: '#faf9fb' }}>
            {messages.map((m) => (
              <div key={m.id} className={`flex ${m.from === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[80%] px-3.5 py-2 rounded-2xl text-sm leading-snug ${
                  m.from === 'user'
                    ? 'text-white rounded-br-md'
                    : 'bg-white text-neutral-700 rounded-bl-md border border-neutral-100'
                }`}
                  style={m.from === 'user' ? { background: 'linear-gradient(135deg,#EC6EAD,#7b5ea7)' } : {}}>
                  {m.text}
                </div>
              </div>
            ))}
            {typing && (
              <div className="flex justify-start">
                <div className="bg-white border border-neutral-100 rounded-2xl rounded-bl-md px-4 py-3 flex gap-1">
                  {[0, 1, 2].map((i) => (
                    <span key={i} className="w-1.5 h-1.5 rounded-full bg-neutral-300 animate-bounce" style={{ animationDelay: `${i * 0.15}s` }} />
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Quick replies */}
          {messages.length <= 2 && !typing && (
            <div className="px-3 pb-2 flex flex-wrap gap-1.5" style={{ background: '#faf9fb' }}>
              {QUICK_REPLIES.map((q) => (
                <button key={q} onClick={() => send(q)}
                  className="text-[11px] px-2.5 py-1.5 rounded-full border border-brand-200 text-brand-600 bg-white hover:bg-brand-50 transition-colors">
                  {q}
                </button>
              ))}
            </div>
          )}

          {/* Input */}
          <form onSubmit={(e) => { e.preventDefault(); send(); }}
            className="p-2.5 border-t border-neutral-100 flex items-center gap-2 bg-white">
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Type a message…"
              className="flex-1 px-3 py-2 rounded-full text-sm bg-neutral-100 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-200 transition"
            />
            <button type="submit" aria-label="Send"
              className="w-9 h-9 rounded-full flex items-center justify-center text-white flex-shrink-0 disabled:opacity-40"
              style={{ background: 'linear-gradient(135deg,#EC6EAD,#7b5ea7)' }} disabled={!input.trim()}>
              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 12h14M12 5l7 7-7 7" />
              </svg>
            </button>
          </form>

          <Link to="/contact" onClick={() => setOpen(false)}
            className="text-center text-[11px] text-neutral-400 hover:text-brand-600 py-1.5 bg-white border-t border-neutral-50">
            Need detailed help? Open the Contact page →
          </Link>
        </div>
      )}
    </>
  );
}
