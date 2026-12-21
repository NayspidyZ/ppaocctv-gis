interface BrandLogoProps {
  className?: string;
}

export default function BrandLogo({ className = "w-9 h-9" }: BrandLogoProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 64 64"
      fill="none"
      className={className}
      aria-label="โลโก้ระบบสารสนเทศภูมิศาสตร์ กล้องโทรทัศน์วงจรปิด CCTV"
    >
      <defs>
        <linearGradient
          id="brandBgGrad"
          x1="6"
          y1="4"
          x2="58"
          y2="60"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#0284c7" />
          <stop offset="100%" stopColor="#0f172a" />
        </linearGradient>
        <linearGradient
          id="brandPinGrad"
          x1="20"
          y1="8"
          x2="46"
          y2="54"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#a3e635" />
          <stop offset="100%" stopColor="#65a30d" />
        </linearGradient>
      </defs>

      {/* Rounded App Icon Base */}
      <rect x="2" y="2" width="60" height="60" rx="16" fill="url(#brandBgGrad)" />

      {/* Folded Map Surface */}
      <path
        d="M12 45L24 41L40 46L52 42V52L40 56L24 51L12 55V45Z"
        fill="#38bdf8"
        fillOpacity="0.22"
        stroke="#7dd3fc"
        strokeOpacity="0.45"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path
        d="M24 41V51M40 46V56"
        stroke="#7dd3fc"
        strokeOpacity="0.4"
        strokeWidth="1.2"
      />

      {/* Map Pin */}
      <path
        d="M32 9C22.6 9 15 16.6 15 26C15 37.2 32 51 32 51C32 51 49 37.2 49 26C49 16.6 41.4 9 32 9Z"
        fill="url(#brandPinGrad)"
        stroke="#ffffff"
        strokeWidth="2.2"
      />

      {/* Inner Circle */}
      <circle cx="32" cy="25.5" r="11.5" fill="#ffffff" />

      {/* CCTV Camera */}
      <g fill="#0f172a">
        <rect x="22.5" y="21" width="13.5" height="9" rx="2" />
        <path d="M36 23.2L41.5 20.5V30.5L36 27.8V23.2Z" />
        <circle cx="26" cy="24.2" r="1.4" fill="#84cc16" />
      </g>
    </svg>
  );
}
