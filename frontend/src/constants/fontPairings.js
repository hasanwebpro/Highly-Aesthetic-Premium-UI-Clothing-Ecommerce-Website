// Curated heading+body font combinations. The backend only stores the KEY
// (SiteSettings.font_pairing) — these are the actual font-family stacks,
// same split as HomepageSection storing keys while the frontend owns labels.
//
// `heading`/`body` are applied as CSS custom properties (--font-heading /
// --font-body), which tailwind.config.js's fontFamily.display/sans and
// index.css's base h1-h4/body rules read via var(--font-x, <these exact
// current values>). That fallback IS 'classic_luxe' — so before any
// customization, or if this ever fails to load, the site looks byte-for-byte
// identical to before this feature existed.
export const FONT_PAIRINGS = {
  classic_luxe: {
    label: 'Classic Luxe',
    description: 'The original — serif elegance, clean sans body',
    heading: `'Cormorant', 'Playfair Display', Georgia, serif`,
    body: `'Montserrat', system-ui, sans-serif`,
  },
  modern_editorial: {
    label: 'Modern Editorial',
    description: 'Fashion-magazine serif headlines, crisp modern body',
    heading: `'Playfair Display', Georgia, serif`,
    body: `'Inter', system-ui, sans-serif`,
  },
  bold_statement: {
    label: 'Bold Statement',
    description: 'Tall condensed caps, confident geometric body',
    heading: `'Bebas Neue', sans-serif`,
    body: `'Work Sans', system-ui, sans-serif`,
  },
  soft_romance: {
    label: 'Soft Romance',
    description: 'Same romantic serif, warm rounded body',
    heading: `'Cormorant', 'Playfair Display', Georgia, serif`,
    body: `'Poppins', system-ui, sans-serif`,
  },
};

export const DEFAULT_FONT_PAIRING = 'classic_luxe';

export function getFontPairing(key) {
  return FONT_PAIRINGS[key] || FONT_PAIRINGS[DEFAULT_FONT_PAIRING];
}
