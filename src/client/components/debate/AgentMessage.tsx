import { motion } from 'framer-motion'
import { Message } from '../../../../shared/types'

interface Props {
  message: Message
  index: number
}

export default function AgentMessage({ message, index }: Props) {
  return (
    <motion.div
      className="msg-card left"
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: 'easeOut', delay: index * 0.05 }}
    >
      <div className={`msg-inner ${message.color}`}>
        <div className="msg-agent">
          <span className={`agent-dot ${message.color}`} />
          <span className={`agent-name ${message.color}`}>{message.agent}</span>
          <span className="agent-role">· {message.role}</span>
        </div>
        <div className="msg-text">{message.content}</div>
      </div>
    </motion.div>
  )
}
