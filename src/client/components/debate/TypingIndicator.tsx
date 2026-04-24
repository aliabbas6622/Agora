interface Props {
  agent: string
  role: string
}

export default function TypingIndicator({ agent, role }: Props) {
  return (
    <div className="typing-indicator">
      <div className="typing-dots">
        <div className="typing-dot" />
        <div className="typing-dot" />
        <div className="typing-dot" />
      </div>
      <span>{agent} · {role} is responding…</span>
    </div>
  )
}
