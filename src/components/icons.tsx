const base = {
  width: 24, height: 24, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor",
  strokeWidth: 1.75, strokeLinecap: "butt", strokeLinejoin: "miter", "aria-hidden": true,
} as const;

export const ChatIcon = () => <svg {...base}><path d="M3.5 20.5l1.2-4.3A8.7 8.7 0 1 1 8 19.400z" /><path d="M8.8 8.300c-.3 3.7 3.2 7.2 6.9 6.900v-2.300l-2.3-.7-1 1c-1-.5-1.9-1.4-2.3-2.300l1-1-.7-1.600z" /></svg>;
export const StarIcon = ({ filled }: { filled?: boolean }) => (
  <svg {...base} fill={filled ? "currentColor" : "none"}>
    <path d="M12 3.500l2.6 5.4 5.9.8-4.3 4.1 1 5.9-5.2-2.8-5.2 2.8 1-5.900L3.5 9.700l5.9-.8z" />
  </svg>
);
export const VideoIcon = () => <svg {...base}><path d="M3 6.500h12v11H3zM15 11l6-3.500v9L15 13" /></svg>;
export const PlusIcon = () => <svg {...base}><path d="M12 4v16M4 12h16" /></svg>;
export const CloseIcon = () => <svg {...base}><path d="M5.5 5.500l13 13M18.5 5.500l-13 13" /></svg>;
export const HomeIcon = () => <svg {...base}><path d="M4 11l8-7 8 7M6 9.500V20h12V9.500M10 20v-5.500h4V20" /></svg>;
export const WatchIcon = () => <svg {...base}><circle cx="12" cy="12" r="5.5" /><path d="M12 9.500V12l1.7 1.200M9 7.300L9.7 3h4.600l.7 4.300M9 16.700l.7 4.300h4.600l.7-4.3" /></svg>;
export const InboxIcon = () => <svg {...base}><path d="M4 13.500L6.5 5h11L20 13.500V19H4zM4 13.500h4.500L10 16h4l1.5-2.500H20" /></svg>;
export const MoreIcon = () => <svg {...base}><path d="M4 7h16M4 12h16M4 17h16" /></svg>;
export const SaleIcon = () => <svg {...base}><path d="M7 5h10M7 9h10M7 5h3.500a4 4 0 0 1 0 8H7l7 6.5" /></svg>;
export const TagIcon = () => <svg {...base}><path d="M4 4h7.500L20 12.5 12.5 20 4 11.500z" /><path strokeLinecap="round" d="M8 8h.01" /></svg>;
export const StackIcon = () => <svg {...base}><path d="M12 4l8.5 4.500L12 13 3.5 8.500zM3.5 13l8.5 4.5 8.5-4.5" /></svg>;
export const ChartIcon = () => <svg {...base}><path d="M4 20h16M7 16.500V11M12 16.500V5M17 16.500V8.5" /></svg>;
export const ShopIcon = () => <svg {...base}><path d="M4.5 11v9.500h15V11M3 10l2-6h14l2 6zM10 20.500V15h4v5.5" /></svg>;
export const SearchIcon = () => <svg {...base}><circle cx="10.5" cy="10.5" r="6.5" /><path d="M15.2 15.200L21 21" /></svg>;
export const ReceiptIcon = () => <svg {...base}><path d="M5.5 3h13v18l-3.2-2-3.3 2-3.3-2-3.2 2zM9 8.500h6M9 13h6" /></svg>;
export const ShieldIcon = () => <svg {...base}><path d="M12 3l7.5 2.800V12c0 4.5-3 7.5-7.5 9-4.5-1.5-7.5-4.5-7.5-9V5.800zM8.5 12l2.5 2.5 4.5-4.5" /></svg>;
/** Always solid, on a photo. */
export const PlayIcon = () => <svg className="play" viewBox="0 0 48 48" aria-hidden="true"><path fill="#fff" d="M0 0h48v48H0z" /><path fill="#1b2a72" d="M18 13l18 11-18 11z" /></svg>;
export const ExpandIcon = () => <svg {...base}><path d="M9.5 4H4v5.500M14.5 4H20v5.500M9.5 20H4v-5.500M14.5 20H20v-5.5" /></svg>;
export const LeftIcon = () => <svg {...base}><path d="M15 5l-7 7 7 7" /></svg>;
export const RightIcon = () => <svg {...base}><path d="M9 5l7 7-7 7" /></svg>;
export const DotsIcon = () => <svg {...base} fill="currentColor" stroke="none"><path d="M4 10.5h3v3H4zM10.5 10.5h3v3h-3zM17 10.5h3v3h-3z" /></svg>;
export const CartIcon = () => <svg {...base}><path d="M4 8h16v12.500H4zM8.5 8V3.500h7V8" /></svg>;
export const ShareIcon = () => <svg {...base}><path d="M12 15.500V3.500M7.5 8L12 3.5 16.5 8M5 12v8.500h14V12" /></svg>;
export const PinIcon = () => <svg {...base}><path d="M12 21.500S5 15.5 5 10a7 7 0 0 1 14 0c0 5.5-7 11.5-7 11.500z" /><path d="M12 7v3h2.5" /></svg>;
export const PhoneIcon = () => <svg {...base}><path d="M5 3.500h4l1.5 5-2.3 1.700a13 13 0 0 0 5.6 5.600l1.7-2.3 5 1.500v4c-9 1.5-17-6.5-15.5-15.500z" /></svg>;
export const CheckIcon = () => <svg {...base}><path d="M4.5 12.500l5 5 10-11" /></svg>;
