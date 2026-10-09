export function SprocketMark({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      <circle cx="16" cy="16" r="13" fill="none" stroke="currentColor" strokeWidth="3" />
      <circle cx="16" cy="16" r="4" fill="currentColor" />
      {Array.from({ length: 8 }).map((_, index) => {
        const angle = (index * Math.PI) / 4;
        const x1 = 16 + Math.cos(angle) * 13;
        const y1 = 16 + Math.sin(angle) * 13;
        const x2 = 16 + Math.cos(angle) * 17;
        const y2 = 16 + Math.sin(angle) * 17;
        return <line key={index} x1={x1} y1={y1} x2={x2} y2={y2} stroke="currentColor" strokeWidth="3" strokeLinecap="round" />;
      })}
    </svg>
  );
}

const ICONS: Record<string, string> = {
  'merge-pdf': 'M6 4h8l4 4v12H6z M14 4v4h4',
  'split-pdf': 'M12 3v18 M5 7l-2 5 2 5 M19 7l2 5-2 5',
  'rotate-pdf': 'M4 12a8 8 0 1 1 2.3 5.6 M4 20v-4h4',
};

export function ToolIcon({ id, size = 22 }: { id: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={ICONS[id] ?? 'M6 4h12v16H6z'} />
    </svg>
  );
}
