import WorkspaceStickerIcon from './WorkspaceStickerIcon.jsx';
import BannerScene, { BANNER_THEMES } from './BannerScene.jsx';

/** Shared stationery hero; each workspace retains its own ocean vignette. */
export default function PageHeader({ title, subtitle, icon: Icon, variant = 'warehouse', art, children, introLabel = 'Giới thiệu mục này' }) {
  const kind = BANNER_THEMES[variant] ? variant : 'warehouse';
  const theme = BANNER_THEMES[kind];
  const style = {
    '--banner-light': theme.light, '--banner-dark': theme.dark,
    '--banner-ink': theme.ink, '--banner-bright': theme.bright,
    '--banner-soft-light': theme.soft, '--banner-border-light': theme.border,
  };
  return <header className={`page-header product-page-header ui-page-hero section-banner banner-${kind}${children ? " has-banner-content" : ""}`} data-banner={kind} data-workspace-design="stationery-v1" style={style}>
    <div className="ui-hero-copy">
      <div className="min-w-0 banner-text">
        <span className="banner-eyebrow">{children && kind==='account' ? 'Góc riêng của bạn' : theme.label}</span>
        <div className="banner-title-row">
          {Icon && <span className="page-icon ui-hero-icon"><WorkspaceStickerIcon kind={kind}/></span>}
          <h1>{title}</h1>
        </div>
        {subtitle && <>
          <p className="page-subtitle" title={subtitle}>{subtitle}</p>
          <details className="mobile-page-intro"><summary>{introLabel}</summary><p>{subtitle}</p></details>
        </>}
      </div>
    </div>
    <svg className="workspace-banner-tide" viewBox="0 0 1000 90" preserveAspectRatio="none" aria-hidden="true"><path d="M0 55C180 5 240 100 420 55S700 15 1000 60V90H0Z" fill="currentColor" opacity=".06"/><path d="M0 75C200 40 300 105 530 64S820 45 1000 73V90H0Z" fill="currentColor" opacity=".08"/></svg>
    <div className="ui-hero-whale">{art || <BannerScene kind={kind} />}</div>
    {children && <div className="banner-content">{children}</div>}
  </header>;
}
