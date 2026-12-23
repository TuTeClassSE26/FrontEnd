interface SessionDetailUnavailableProps {
  message?: string;
  compact?: boolean;
}

export function SessionDetailUnavailable({
  message = 'Chưa khả dụng',
  compact = false,
}: SessionDetailUnavailableProps) {
  return (
    <div className={`sd-unavailable${compact ? ' sd-unavailable--compact' : ''}`}>
      <span>{message}</span>
    </div>
  );
}
