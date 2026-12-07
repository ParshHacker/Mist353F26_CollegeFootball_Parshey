// Small inline icons (16px, drawn with currentColor)
const base = {
  width: 16,
  height: 16,
  viewBox: '0 0 16 16',
  'aria-hidden': true,
  focusable: false,
  style: { display: 'block', flexShrink: 0 },
};

export const ChevronLeftIcon = (props) => (
  <svg {...base} fill="none" stroke="currentColor" strokeWidth="1.6" {...props}>
    <path d="M10 3.5 5.5 8l4.5 4.5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const ChevronRightIcon = (props) => (
  <svg {...base} fill="none" stroke="currentColor" strokeWidth="1.6" {...props}>
    <path d="M6 3.5 10.5 8 6 12.5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const ChevronDownIcon = (props) => (
  <svg {...base} fill="none" stroke="currentColor" strokeWidth="1.6" {...props}>
    <path d="M3.5 6 8 10.5 12.5 6" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const CheckIcon = (props) => (
  <svg {...base} fill="none" stroke="currentColor" strokeWidth="1.8" {...props}>
    <path d="m3 8.5 3.2 3.2L13 4.8" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const XIcon = (props) => (
  <svg {...base} fill="none" stroke="currentColor" strokeWidth="1.8" {...props}>
    <path d="m4.5 4.5 7 7m0-7-7 7" strokeLinecap="round" />
  </svg>
);

export const LockIcon = (props) => (
  <svg {...base} fill="none" stroke="currentColor" strokeWidth="1.5" {...props}>
    <rect x="3.5" y="7" width="9" height="6.5" rx="1.5" />
    <path d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2" />
  </svg>
);

export const StarIcon = ({ filled, ...props }) => (
  <svg {...base} fill={filled ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.4" {...props}>
    <path
      d="M8 1.9 9.8 5.6l4.1.6-3 2.9.7 4.1L8 11.3l-3.6 1.9.7-4.1-3-2.9 4.1-.6L8 1.9Z"
      strokeLinejoin="round"
    />
  </svg>
);

export const ArrowLeftIcon = (props) => (
  <svg {...base} fill="none" stroke="currentColor" strokeWidth="1.6" {...props}>
    <path d="M13 8H3.5M7.5 3.5 3 8l4.5 4.5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const PlusIcon = (props) => (
  <svg {...base} fill="none" stroke="currentColor" strokeWidth="1.7" {...props}>
    <path d="M8 3v10M3 8h10" strokeLinecap="round" />
  </svg>
);

export const MinusIcon = (props) => (
  <svg {...base} fill="none" stroke="currentColor" strokeWidth="1.7" {...props}>
    <path d="M3 8h10" strokeLinecap="round" />
  </svg>
);

export const FootballIcon = (props) => (
  <svg {...base} viewBox="0 0 20 20" width={20} height={20} fill="none" stroke="currentColor" {...props}>
    <ellipse cx="10" cy="10" rx="7.6" ry="4.6" transform="rotate(-35 10 10)" strokeWidth="1.6" />
    <path d="m7.6 12.4 4.8-4.8M8.7 9.6l1.7 1.7M9.9 8.4l1.7 1.7" strokeWidth="1.3" strokeLinecap="round" />
  </svg>
);
