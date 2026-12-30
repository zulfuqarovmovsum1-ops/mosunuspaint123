interface StudioLogoProps {
  size?: number;
  showWordmark?: boolean;
  className?: string;
}

export function StudioLogo({ size = 30, showWordmark = true, className = '' }: StudioLogoProps) {
  return (
    <span className={`inline-flex items-center gap-2.5 select-none whitespace-nowrap shrink-0 ${className}`}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <defs>
          <linearGradient id="mosunusRibbonL" x1="6" y1="8" x2="21" y2="33" gradientUnits="userSpaceOnUse">
            <stop stopColor="#A855F7" />
            <stop offset="0.55" stopColor="#7C3AED" />
            <stop offset="1" stopColor="#4F46E5" />
          </linearGradient>
          <linearGradient id="mosunusRibbonR" x1="19" y1="8" x2="34" y2="33" gradientUnits="userSpaceOnUse">
            <stop stopColor="#8B5CF6" />
            <stop offset="0.5" stopColor="#6366F1" />
            <stop offset="1" stopColor="#38BDF8" />
          </linearGradient>
        </defs>
        {/* Cosmic Violet-Blue Ribbon M emblem matching studio mockup */}
        <path
          d="M6.5 31.5V11.2C6.5 8.1 10.2 6.5 12.5 8.6L20 15.8L15.4 20.4L12.1 17.2V31.5C12.1 33.1 10.8 34.3 9.3 34.3C7.7 34.3 6.5 33.1 6.5 31.5Z"
          fill="url(#mosunusRibbonL)"
        />
        <path
          d="M33.5 31.5V11.2C33.5 8.1 29.8 6.5 27.5 8.6L20 15.8L15.4 20.4L18.1 23C19.2 24.1 20.8 24.1 21.9 23L27.9 17.2V31.5C27.9 33.1 29.2 34.3 30.7 34.3C32.3 34.3 33.5 33.1 33.5 31.5Z"
          fill="url(#mosunusRibbonR)"
        />
      </svg>
      {showWordmark && (
        <span className="font-display font-bold tracking-tight text-[15px] text-[#F4F5FF]">
          MOSUNUS PAINT
        </span>
      )}
    </span>
  );
}
