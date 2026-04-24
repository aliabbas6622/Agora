import { useEffect, useRef } from 'react'
import { useDebate } from '../../hooks/useDebate'
import AgentMessage from './AgentMessage'
import TypingIndicator from './TypingIndicator'
import VerdictCard from './VerdictCard'
import RoundHeader from './RoundHeader'
import { Message } from '../../../../shared/types'

export default function DebateArena() {
  const { getActiveDebate, typing } = useDebate()
  const debate = getActiveDebate()
  const bodyRef = useRef<HTMLDivElement>(null)

  // Auto-scroll on new messages
  useEffect(() => {
    if (bodyRef.current) {
      bodyRef.current.scrollTop = bodyRef.current.scrollHeight
    }
  }, [debate?.messages.length, typing])

  // Group messages by round
  const rounds: Record<number, Message[]> = {}
  debate?.messages.forEach(m => {
    if (!rounds[m.round]) rounds[m.round] = []
    rounds[m.round].push(m)
  })

  const statusText = () => {
    if (!debate) return 'Ready to begin'
    if (debate.status === 'running') {
      const done = debate.messages.filter(m => m.agent === 'AI-3').length
      return `Running · Round ${done + 1} of ${debate.rounds}`
    }
    if (debate.status === 'done') return 'Completed · All rounds finished'
    if (debate.status === 'error') return 'Error — please try again'
    return 'Ready to begin'
  }

  return (
    <main className="debate-arena">
      <div className="arena-header">
        <div className="arena-title">Debate Session</div>
        <div className="arena-idea">
          {debate?.idea ? `"${debate.idea}"` : 'Enter an idea and press Start Debate'}
        </div>
        <div className="arena-meta">{statusText()}</div>
      </div>

      <div className="arena-body" ref={bodyRef}>
        {!debate || debate.messages.length === 0 && !typing ? (
          <div className="empty-state">
            <div className="empty-icon">◎</div>
            <div className="empty-title">No debate running</div>
            <p className="empty-sub">Enter your idea in the left panel<br />and press <strong>Start Debate</strong></p>
          </div>
        ) : (
          <>
            {Object.entries(rounds).map(([round, msgs]) => (
              <div className="round-block" key={round}>
                <RoundHeader round={Number(round)} />
                {msgs.map((msg, i) => (
                  <AgentMessage key={msg.id} message={msg} index={i} />
                ))}
              </div>
            ))}

            {typing && (
              <TypingIndicator agent={typing.agent} role={typing.role} />
            )}

            {debate?.verdict && (
              <VerdictCard verdict={debate.verdict} />
            )}
          </>
        )}
      </div>
    </main>
  )
}
