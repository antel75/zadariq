export function ZadarIQLogo({ size = 'default' }: { size?: 'default' | 'large' }) {
  const edge = size === 'large' ? 38 : 28;
  return (
    <span className="iq-logotype">
      <svg viewBox="0 0 42 42" width={edge} height={edge} fill="none" aria-hidden>
        <circle cx="21" cy="21" r="20" fill="#ffce34" />
        <path d="M32.1 9.9 24.7 25l-15 7.3 7.5-15.1Z" fill="#172322" />
        <circle cx="21" cy="21" r="2.85" fill="#ffce34" />
      </svg>
      <span>Zadar<span>IQ</span></span>
    </span>
  );
}
