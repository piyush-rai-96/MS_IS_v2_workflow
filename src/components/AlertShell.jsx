import { motion } from 'framer-motion';
import { EASE, Icon, P } from './ui.jsx';

/* One alert-card design for every Home alert: the card is information only, the single button is the entry point. */
export default function AlertShell({ num, tag, tagIcon = P.trend, status, statusCls = 'ok', title, sub, lead, hero, heroLabel, metrics = [], viz, callout, footer, cta, onCta, extra, links, delay = 0.55, cls = '' }) {
  return (
    <motion.div className={`as-card ${cls}`} layout initial={{ opacity: 0, y: 28, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.7, ease: EASE, delay }}>
      <div className="as-top">
        <span className="as-num">{num}</span>
        <span className="as-tag"><Icon d={tagIcon} size={14} sw={2} />{tag}</span>
        <span className={`as-status ${statusCls}`}><i />{status}</span>
      </div>
      <div>
        <h3 className="as-title">{title}</h3>
        <p className="as-sub">{sub}</p>
      </div>
      <p className="as-lead" dangerouslySetInnerHTML={{ __html: lead }} />
      {hero && <div className="as-hero-row"><div className="as-hero">{hero}</div><span className="as-hero-l">{heroLabel}</span></div>}
      <div className="as-metrics">{metrics.map(([l, v, t]) => (<div key={l} className={`as-chip ${t || ''}`}><span>{l}</span><b>{v}</b></div>))}</div>
      {viz}
      {callout && <div className="as-callout"><Icon d={P.check} size={15} sw={3} /><span dangerouslySetInnerHTML={{ __html: callout }} /></div>}
      <div className="as-foot">
        <div className="as-meta">{footer && <small>{footer}</small>}{links}</div>
        <button className="as-cta" onClick={(e) => { e.stopPropagation(); onCta(); }}><i className="as-sheen" /><span>{cta}</span><span className="as-arrow"><Icon d={P.arrow} size={16} sw={2.4} /></span></button>
        {extra}
      </div>
    </motion.div>
  );
}
