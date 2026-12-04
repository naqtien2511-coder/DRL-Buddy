import BannerScene, { BANNER_THEMES } from './BannerScene.jsx';

/** Overview-only hero; explicit variants give each section a visual identity. */
export default function PageHeader({ title, subtitle, icon: Icon, variant = 'warehouse' }) {
  const kind = BANNER_THEMES[variant] ? variant : 'warehouse';
  const theme = BANNER_THEMES[kind];
  const style = {
    '--banner-light': theme.light, '--banner-dark': theme.dark,
    '--banner-ink': theme.ink, '--banner-bright': theme.bright,
    '--banner-soft-light': theme.soft, '--banner-border-light': theme.border,
  };
  return <header className={`page-header product-page-header ui-page-hero section-banner banner-${kind}`} data-banner={kind} style={style}>
    <div className="ui-hero-copy">
      {kind !== 'criteria' && Icon && <span className="page-icon ui-hero-icon"><Icon size={24} aria-hidden="true" /></span>}
      <div className="min-w-0 banner-text">
        <span className="banner-eyebrow">{theme.label}</span>
        {kind === 'criteria' ? <div className="banner-title-row">
          {Icon && <span className="page-icon ui-hero-icon"><Icon size={24} aria-hidden="true" /></span>}
          <h1>{title}</h1>
        </div> : <h1>{title}</h1>}
        {subtitle && <p className="page-subtitle" title={subtitle}>{subtitle}</p>}
      </div>
    </div>
    <div className="ui-hero-whale"><BannerScene kind={kind} /></div>
  </header>;
}
