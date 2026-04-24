import { motion } from 'framer-motion'
import { Verdict } from '../../../../shared/types'

interface Props { verdict: Verdict }

export default function VerdictCard({ verdict }: Props) {
  return (
    <motion.div
      className="verdict-card"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: 'easeOut' }}
    >
      <div className="verdict-header">
        <span className="verdict-icon">✦</span>
        <div>
          <div className="verdict-title-label">Final Verdict</div>
          <div className="verdict-main">{verdict.decision}</div>
        </div>
      </div>
      <div className="verdict-body">
        <div className="verdict-section">
          <div className="verdict-section-title">Strengths</div>
          <ul className="verdict-points strength">
            {verdict.strengths.map((s, i) => <li key={i}>{s}</li>)}
          </ul>
        </div>
        <div className="verdict-section">
          <div className="verdict-section-title">Weaknesses</div>
          <ul className="verdict-points weakness">
            {verdict.weaknesses.map((w, i) => <li key={i}>{w}</li>)}
          </ul>
        </div>
        <div className="verdict-section">
          <div className="verdict-section-title">Recommendations</div>
          <ul className="verdict-points rec">
            {verdict.recommendations.map((r, i) => <li key={i}>{r}</li>)}
          </ul>
        </div>
      </div>
    </motion.div>
  )
}
