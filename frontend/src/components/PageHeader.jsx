import InteractiveWhale from './InteractiveWhale.jsx';

/** Overview-only hero. Detail views should render their back button instead. */
export default function PageHeader({ title, subtitle, icon: Icon }) {
  return <header className="page-header product-page-header ui-page-hero">
    <div className="ui-hero-copy">
      {Icon && <span className="page-icon ui-hero-icon"><Icon size={24} aria-hidden="true" /></span>}
      <div className="min-w-0">
        <h1>{title}</h1>
        {subtitle && <p className="page-subtitle" title={subtitle}>{subtitle}</p>}
      </div>
    </div>
    <div className="ui-hero-whale"><InteractiveWhale compact mini /></div>
  </header>;
}
