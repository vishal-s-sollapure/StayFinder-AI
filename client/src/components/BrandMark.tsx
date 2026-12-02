export function BrandMark({ className = 'h-8 w-8' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <rect width="36" height="36" rx="10" fill="#292722" />
      <path
        d="M11 26V17.5C11 13.3579 14.134 10 18 10C21.866 10 25 13.3579 25 17.5V26"
        stroke="#F8F5EF"
        strokeWidth="2.1"
        strokeLinecap="round"
      />
      <path
        d="M18 14L20.2 18.6L18 23.2L15.8 18.6L18 14Z"
        fill="#A65F45"
      />
      <circle cx="18" cy="18.6" r="1.3" fill="#F8F5EF" />
    </svg>
  );
}
