export function ZadarIQLogo({ size = 'default' }: { size?: 'default' | 'large' }) {
  const edge = size === 'large' ? 38 : 28;
  return (
    <span className="iq-logotype">
      <svg viewBox="0 0 42 42" width={edge} height={edge} fill="none" aria-hidden>
        <circle cx="21" cy="21" r="20" fill="#ffce34" />
        <path d="M9.8 9.8 24.8 17.2 37.5463 37.5463 17.2 24.8Z" fill="#172322" />
        <circle cx="21" cy="21" r="2.85" fill="#ffce34" />
      </svg>
      <span>Zadar<span>IQ</span></span>
    </span>
  );
}
