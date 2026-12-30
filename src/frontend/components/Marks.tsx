export function Arrow({
  direction = 'right',
}: {
  direction?: 'left' | 'right' | 'up' | 'down' | 'diagonal';
}) {
  return (
    <svg
      className={'arrow ' + direction}
      aria-hidden="true"
      width="32"
      height="22"
      viewBox="0 0 32 22"
      fill="none"
    >
      <path d="M1 11h29m-8-8 8 8-8 8" stroke="currentColor" strokeWidth="1.3" />
    </svg>
  );
}

export function Wordmark() {
  return (
    <span className="wordmark">
      <svg
        width="40"
        height="40"
        viewBox="0 0 44 44"
        fill="none"
        stroke="currentColor"
        aria-hidden="true"
      >
        {Array.from({ length: 32 }, (_, i) => (
          <path
            key={i}
            d={i % 4 === 0 ? 'M22 1v14' : i % 2 === 0 ? 'M22 4v9' : 'M22 6v6'}
            transform={'rotate(' + i * 11.25 + ' 22 22)'}
          />
        ))}
      </svg>
      LUMI
    </span>
  );
}
