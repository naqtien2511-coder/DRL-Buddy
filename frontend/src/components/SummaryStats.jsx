const COLORS = {
  sky: ['56,189,248', '#0369a1', '#7dd3fc'],
  violet: ['168,85,247', '#7e22ce', '#d8b4fe'],
  mint: ['52,211,153', '#047857', '#6ee7b7'],
  rose: ['244,114,182', '#be185d', '#f9a8d4'],
  amber: ['245,158,11', '#b45309', '#fcd34d'],
};

/** Shared summary: individual bordered cards, icon left, label above value. */
export default function SummaryStats({ items, label }) {
  return <section className={`ui-summary-row ${items.length === 4 ? "ui-summary-results" : ""}`} aria-label={label}>
    {items.map(({ title, value, Icon, tone = 'sky' }) => {
      const [rgb, ink, bright] = COLORS[tone] || COLORS.sky;
      return <div className="card ui-stat" key={title} style={{ '--stat-rgb': rgb, '--stat-ink': ink, '--stat-bright': bright }}>
        <span className="ui-stat-icon" aria-hidden="true"><Icon size={21} /></span>
        <div className="ui-stat-copy"><span className="ui-stat-label">{title}</span><strong className="ui-stat-value">{value ?? '…'}</strong></div>
      </div>;
    })}
  </section>;
}
