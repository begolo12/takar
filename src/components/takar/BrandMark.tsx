type BrandMarkProps = {
  className?: string
}

/** Tally mark: empat goresan vertikal dan satu coretan diagonal, tanda "menakar". */
export function TallyMark({ className }: BrandMarkProps) {
  return (
    <svg
      viewBox="0 0 28 28"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
      focusable="false"
    >
      <path
        d="M5.2 7.6v12.8M10.1 7.6v12.8M15 7.6v12.8M19.9 7.6v12.8"
        stroke="currentColor"
        strokeWidth="2.1"
        strokeLinecap="round"
      />
      <path
        d="M3.4 19.1 24.3 9.2"
        stroke="var(--tally-slash, var(--brand))"
        strokeWidth="2.1"
        strokeLinecap="round"
      />
    </svg>
  )
}
