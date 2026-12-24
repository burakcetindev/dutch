export function Celebration({ burst = false }: { burst?: boolean }) {
  return (
    <span className={`celebration ${burst ? 'burst' : ''}`} aria-hidden="true">
      {Array.from({ length: 10 }, (_, i) => (
        <i key={i} style={{ '--i': i } as React.CSSProperties}>
          {i % 3 === 0 ? '✦' : '●'}
        </i>
      ))}
    </span>
  );
}
