interface Props {
  round: number
}

export default function RoundHeader({ round }: Props) {
  return (
    <div className="round-header">
      <span className="round-label">Round {round}</span>
      <div className="round-line" />
    </div>
  )
}
