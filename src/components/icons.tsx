const base = {
  width: 20, height: 20, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor",
  strokeWidth: 1.6, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true,
} as const;

export const ChatIcon = () => (
  <svg {...base}>
    <path d="M3.5 20.5l1.3-4.2A8.5 8.5 0 1 1 8 19.3z" />
    <path d="M9 8.6c-.5 3.3 2.9 6.6 6.3 6.300l.5-1.7-2.1-1-.9.8c-1-.5-1.7-1.2-2.1-2.200l.8-.8-.9-2z" />
  </svg>
);
export const StarIcon = ({ filled }: { filled?: boolean }) => (
  <svg {...base} fill={filled ? "currentColor" : "none"}>
    <path d="M12 3.500l2.6 5.4 5.9.8-4.3 4.1 1 5.9-5.2-2.8-5.2 2.8 1-5.900L3.5 9.700l5.9-.8z" />
  </svg>
);
export const VideoIcon = () => (
  <svg {...base}><path d="M4.500 6.500h8.500a1.500 1.500 0 0 1 1.500 1.500v8a1.500 1.500 0 0 1-1.500 1.500H4.500A1.500 1.500 0 0 1 3 16V8a1.500 1.500 0 0 1 1.500-1.500z" /><path d="M14.500 10.800l6-3.300v9l-6-3.300" /></svg>
);
export const PlusIcon = () => <svg {...base}><path d="M12 5v14M5 12h14" /></svg>;
export const CloseIcon = () => <svg {...base}><path d="M6 6l12 12M18 6L6 18" /></svg>;
