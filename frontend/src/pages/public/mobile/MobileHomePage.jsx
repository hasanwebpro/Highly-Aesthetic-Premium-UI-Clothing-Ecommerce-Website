/**
 * MobileHomePage — the storefront's mobile-native homepage.
 *
 * Same admin-driven section visibility/order as desktop (useHomepageSections
 * is fully shared — the admin's Homepage Sections panel controls both), but
 * a different registry maps each section key to a component: product
 * sections become horizontal-scroll carousels, everything else reuses the
 * same section component desktop uses (see mobileHomepageSectionRegistry.jsx
 * for why — those already work fine at mobile widths).
 *
 * useSEO is NOT called here — the parent HomePage.jsx owns that call
 * unconditionally before branching to this component, so it isn't fired
 * twice.
 */
import { useHomepageSections } from '../../../hooks/useHomepageSections';
import HeroSection from '../../../components/sections/HeroSection';
import { MOBILE_SECTION_COMPONENTS } from '../../../components/sections/mobile/mobileHomepageSectionRegistry';

export default function MobileHomePage() {
  const sectionKeys = useHomepageSections();

  return (
    <div>
      <HeroSection />
      {sectionKeys.map((key) => {
        const section = MOBILE_SECTION_COMPONENTS[key];
        return section ? <div key={key}>{section}</div> : null;
      })}
    </div>
  );
}
