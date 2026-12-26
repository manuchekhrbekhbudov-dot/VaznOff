/** Як маҷмӯаи иконкаҳо: хати 1.8px, гӯшаҳои мудаввар */
import type { ReactNode, SVGProps } from "react";

export type IconProps = SVGProps<SVGSVGElement> & { size?: number };
const base = (size = 22): SVGProps<SVGSVGElement> => ({
  width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor",
  strokeWidth: 1.8, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true,
});

export const IconHome = ({ size, ...p }: IconProps) => (
  <svg {...base(size)} {...p}><path className="ic-roof" d="M3.5 10.5 12 3.5l8.5 7" /><path d="M5.5 9v10.5h13V9" /><path className="ic-door" d="M10 19.5v-5h4v5" /></svg>
);
export const IconDumbbell = ({ size, ...p }: IconProps) => (
  <svg {...base(size)} {...p}><path className="ic-lift" d="M6.5 6.5v11M3.5 9v6M17.5 6.5v11M20.5 9v6M6.5 12h11" /></svg>
);
export const IconBook = ({ size, ...p }: IconProps) => (
  <svg {...base(size)} {...p}><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z" /><path d="M4 20.5A2.5 2.5 0 0 1 6.5 18H20v3H6.5A2.5 2.5 0 0 1 4 20.5Z" /></svg>
);
export const IconUser = ({ size, ...p }: IconProps) => (
  <svg {...base(size)} {...p}><circle className="ic-head" cx="12" cy="8" r="4" /><path d="M4 20.5c1.5-3.6 4.4-5.5 8-5.5s6.5 1.9 8 5.5" /></svg>
);
export const IconUsers = ({ size, ...p }: IconProps) => (
  <svg {...base(size)} {...p}><circle className="ic-head" cx="9" cy="8" r="3.5" /><path d="M2.5 20c1.2-3.2 3.6-5 6.5-5s5.3 1.8 6.5 5" /><path d="M15.5 4.8a3.5 3.5 0 0 1 0 6.4M18 15.3c1.6.8 2.8 2.4 3.5 4.7" /></svg>
);
export const IconShield = ({ size, ...p }: IconProps) => (
  <svg {...base(size)} {...p}><path d="M12 3 4.5 6v5.5c0 4.6 3.1 8.2 7.5 9.5 4.4-1.3 7.5-4.9 7.5-9.5V6z" /><path className="ic-line" pathLength={1} d="m9 12 2 2 4-4" /></svg>
);
export const IconCheck = ({ size, ...p }: IconProps) => (
  <svg {...base(size)} {...p}><path className="ic-check" pathLength="1" d="M5 12.5 10 17.5 19 7" /></svg>
);
export const IconArrowRight = ({ size, ...p }: IconProps) => (
  <svg {...base(size)} {...p}><path d="M5 12h14M13 6l6 6-6 6" /></svg>
);
export const IconChart = ({ size, ...p }: IconProps) => (
  <svg {...base(size)} {...p}><path d="M3.5 20.5h17" /><path className="ic-line" pathLength={1} d="m4.5 15 4.5-5 4 3.5 6.5-7.5" /><path className="ic-tip" d="M15.5 6h4v4" /></svg>
);
export const IconFood = ({ size, ...p }: IconProps) => (
  <svg {...base(size)} {...p}><path className="ic-fork" d="M8.5 3.5v5a2.75 2.75 0 0 1-5.5 0v-5M5.75 3.5v17" /><path className="ic-knife" d="M19 20.5v-17c-2.6 1.2-4 4-4 7.5v2.5h4" /></svg>
);

// ---------------------------------------------------------------- иконкаҳои мазмун (ба ҷои эмоҷӣ)
const icon = (body: ReactNode) => function Icon({ size, ...p }: IconProps) { return <svg {...base(size)} {...p}>{body}</svg>; };

/** Вақти хӯрок */
export const IconBreakfast = icon(<><path d="M4 9.5h12v5.5a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4z" /><path d="M16 11h1.5a2.5 2.5 0 0 1 0 5H16" /><path d="M7.5 6.5c0-1.2 1-1.2 1-2.4M11.5 6.5c0-1.2 1-1.2 1-2.4" /></>);
export const IconLunch = icon(<><path d="M3.5 12h17a8.5 7.5 0 0 1-17 0Z" /><path d="M9 19.5h6" /><path d="M8.5 9c0-1.4 1.2-1.4 1.2-2.8M12.5 9c0-1.4 1.2-1.4 1.2-2.8" /></>);
export const IconDinner = icon(<path d="M19.5 14.2A8 8 0 1 1 9.8 4.5a6.5 6.5 0 0 0 9.7 9.7Z" />);
export const IconSnack = icon(<><path d="M12 8c-1.6-1.3-3.3-1.6-4.9-.8C4.6 8.4 4 11.3 4.9 14.3 5.9 17.7 8 20.5 10 20.5c.8 0 1.3-.4 2-.4s1.2.4 2 .4c2 0 4.1-2.8 5.1-6.2.9-3 .3-5.9-2.2-7.1-1.6-.8-3.3-.5-4.9.8Z" /><path d="M12 8c0-2 .8-3.5 2.5-4.5" /></>);

export const IconDrop = icon(<path d="M12 3.5c3.5 4 6 7 6 10.2A6 6 0 0 1 6 13.7C6 10.5 8.5 7.5 12 3.5Z" />);
export const IconFlame = icon(<><path d="M12.5 3c.6 3.3-4.9 5.6-4.9 10.5A4.9 4.9 0 0 0 12.4 19a5.2 5.2 0 0 0 5-5.3c0-2.2-1-3.8-2.2-5.1-.3 1.3-.9 2-1.8 2.4.3-3-.1-5.8-.9-8Z" /></>);
export const IconBolt = icon(<path d="M13 3 5.5 13.5H11L10.5 21 18.5 10H13z" />);
export const IconPlus = icon(<path d="M12 5v14M5 12h14" />);
export const IconClose = icon(<path d="M6 6l12 12M18 6 6 18" />);
export const IconMinus = icon(<path d="M5 12h14" />);
export const IconCamera = icon(<><path d="M4 8h3.5L9 5.5h6L16.5 8H20v11H4z" /><circle cx="12" cy="13" r="3.5" /></>);
export const IconChat = icon(<><path d="M4 5h16v11.5h-8.5L7 20v-3.5H4z" /><path d="M8 9.5h8M8 12.5h5" /></>);
export const IconSwap = icon(<><path d="M4 8.5h14M14.5 5l3.5 3.5L14.5 12" /><path d="M20 15.5H6M9.5 12 6 15.5 9.5 19" /></>);
export const IconUndo = icon(<><path d="M8.5 5 4.5 9l4 4" /><path d="M4.5 9H14a5 5 0 0 1 0 10h-3" /></>);
export const IconClock = icon(<><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12l3 2" /></>);
export const IconScale = icon(<><rect x="4" y="4" width="16" height="16" rx="4" /><path d="M8 10.5a4.5 4.5 0 0 1 8 0z" /><path d="m12 10.3 1.2-2.3" /></>);
export const IconRuler = icon(<><path d="m3.5 15.5 12-12 5 5-12 12z" /><path d="m7 12 2 2M10 9l2.5 2.5M13 6l2 2" /></>);
export const IconMoon = IconDinner;
export const IconSteps = icon(<><path d="M8.5 4.5c1.7 0 2.5 1.7 2.5 4 0 1.7-.6 3-2.5 3S6 10.2 6 8.5c0-2.3.8-4 2.5-4Z" /><path d="M6.7 14h3.6c0 1.5-.5 2.5-1.8 2.5S6.7 15.5 6.7 14Z" /><path d="M15.5 7.5c1.7 0 2.5 1.7 2.5 4 0 1.7-.6 3-2.5 3S13 13.2 13 11.5c0-2.3.8-4 2.5-4Z" /><path d="M13.7 17h3.6c0 1.5-.5 2.5-1.8 2.5s-1.8-1-1.8-2.5Z" /></>);
export const IconTrophy = icon(<><path d="M7.5 4h9v5.5a4.5 4.5 0 0 1-9 0z" /><path d="M7.5 5.5H4.5c0 3 1 4.5 3.3 5M16.5 5.5h3c0 3-1 4.5-3.3 5M12 14v3.5M8.5 20h7M9.5 20c0-1.5 1-2.5 2.5-2.5s2.5 1 2.5 2.5" /></>);
export const IconMedal = icon(<><circle cx="12" cy="14.5" r="5.5" /><path d="M8.5 10.2 5.5 3.5h4l2.5 5M15.5 10.2l3-6.7h-4L12 8.5" /></>);
export const IconLock = icon(<><rect x="5" y="10.5" width="14" height="9.5" rx="2.5" /><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" /></>);
export const IconPhone = icon(<path d="M6 3.5h3.2l1.6 4.3-2.1 1.6a12 12 0 0 0 5.9 5.9l1.6-2.1 4.3 1.6V18a2.5 2.5 0 0 1-2.7 2.5C10.5 20 4 13.5 3.5 6.2A2.5 2.5 0 0 1 6 3.5Z" />);
export const IconBell = icon(<><path d="M6 10a6 6 0 0 1 12 0c0 5 2 6.5 2 6.5H4S6 15 6 10Z" /><path d="M10 19.5a2.2 2.2 0 0 0 4 0" /></>);
export const IconNoNet = icon(<><path d="M4 4l16 16M12 20h.01M8.5 16.4a5 5 0 0 1 7 0M5 12.9a10 10 0 0 1 5.2-2.7M1.8 9.2a15 15 0 0 1 4.8-2.9M10.7 5.1a15 15 0 0 1 11.5 4.1M15 10.8a10 10 0 0 1 4 2.1" /></>);
export const IconInfo = icon(<><circle cx="12" cy="12" r="9" /><path d="M12 11v5M12 7.5h.01" /></>);
export const IconAlert = icon(<><path d="M12 3.5 21.5 20h-19z" /><path d="M12 10v4.5M12 17.2h.01" /></>);
export const IconHeart = icon(<path d="M12 20S4 15.3 4 9.3A4.3 4.3 0 0 1 12 7a4.3 4.3 0 0 1 8 2.3C20 15.3 12 20 12 20Z" />);
export const IconDoctor = icon(<><path d="M6 3.5v5a4.5 4.5 0 0 0 9 0v-5" /><path d="M4.5 3.5h3M13.5 3.5h3M10.5 13v2.5a4.5 4.5 0 0 0 9 0V13" /><circle cx="19.5" cy="11" r="2" /></>);
export const IconPlay = icon(<path d="M7 4.5v15l12-7.5z" />);
const SPEAKER = <path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5H4Z" />;
export const IconSound = icon(<>{SPEAKER}<path d="M15.5 9a4.2 4.2 0 0 1 0 6M18.2 6.5a8 8 0 0 1 0 11" /></>);
export const IconMute = icon(<>{SPEAKER}<path d="m16 9.5 5 5m0-5-5 5" /></>);
export const IconPause = icon(<path d="M8 5v14M16 5v14" />);
export const IconRepeat = icon(<><path d="M19.5 12a7.5 7.5 0 1 1-2.3-5.4" /><path d="M19.5 3.5v4h-4" /></>);
export const IconSlow = icon(<><path d="M4 17a8.5 8.5 0 1 1 16 0" /><path d="M12 14.5 8 11" /><circle cx="12" cy="15" r="1.2" /></>);
export const IconExpand = icon(<path d="M14 4h6v6M20 4l-7 7M10 20H4v-6M4 20l7-7" />);
export const IconList = icon(<path d="M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01" />);
export const IconTelegram = icon(<><path d="M20.5 4 3.5 11l5.5 2 2 6 3-3.5 4 3z" /><path d="m9 13 7.5-5.5L11.5 14" /></>);
export const IconKey = icon(<><circle cx="8" cy="15.5" r="4" /><path d="m11 12.5 8.5-8.5M16 7.5l2.5 2.5M13.5 10l2 2" /></>);
export const IconCalendar = icon(<><rect x="4" y="5.5" width="16" height="15" rx="3" /><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4" /></>);
export const IconTarget = icon(<><circle cx="12" cy="12" r="8.5" /><circle cx="12" cy="12" r="4.5" /><circle cx="12" cy="12" r=".6" fill="currentColor" /></>);
export const IconWalk = icon(<><circle cx="12.5" cy="4.5" r="1.8" /><path d="M12 8.5 10.5 14l3 2.5 1 4.5M10.5 14l-3 6.5M12 8.5l-3.5 2-.5 3M12.5 9l2.5 2.5 2.5.5" /></>);
export const IconBike = icon(<><circle cx="6" cy="16" r="3.8" /><circle cx="18" cy="16" r="3.8" /><path d="M6 16l3.5-7h5.5l3 7M9.5 9l3.5 7h-7M13 16l2-7M14 6h2.5M8 7h3" /></>);
export const IconStop = icon(<><path d="M8.3 3.5h7.4l4.8 4.8v7.4l-4.8 4.8H8.3l-4.8-4.8V8.3z" /><path d="M12 8v5M12 16h.01" /></>);
export const IconSend = icon(<path d="M20.5 3.5 10 14M20.5 3.5 14 20.5 10 14 3.5 10z" />);
export const IconShare = icon(<><circle cx="6.5" cy="12" r="2.5" /><circle cx="17" cy="6" r="2.5" /><circle cx="17" cy="18" r="2.5" /><path d="m8.8 10.8 6-3.4M8.8 13.2l6 3.4" /></>);
export const IconSearch = icon(<><circle cx="10.5" cy="10.5" r="6.5" /><path d="m15.5 15.5 5 5" /></>);
export const IconTrash = icon(<><path d="M5 7h14M9.5 7V4.5h5V7M7 7l1 13h8l1-13" /><path d="M10.5 11v5M13.5 11v5" /></>);
export const IconEdit = icon(<><path d="m4 20 1-4.5L16 4.5 19.5 8 8.5 19z" /><path d="M13.5 7 17 10.5" /></>);
export const IconChef = icon(<><path d="M7.5 13.5A3.8 3.8 0 0 1 8 6a4.3 4.3 0 0 1 8 0 3.8 3.8 0 0 1 .5 7.5V20h-9z" /><path d="M7.5 16.5h9" /></>);
export const IconBowl = icon(<><path d="M3.5 11h17a8.5 8 0 0 1-17 0Z" /><path d="M9 19.5h6" /></>);
export const IconGroup = IconUsers;
export const IconLogout = icon(<><path d="M10 4H5v16h5" /><path d="M10 12h10M16.5 8.5 20 12l-3.5 3.5" /></>);
export const IconChevron = icon(<path d="m9 5 7 7-7 7" />);
export const IconStar = icon(<path d="m12 3.5 2.6 5.4 5.9.8-4.3 4.1 1 5.9L12 16.9l-5.2 2.8 1-5.9L3.5 9.7l5.9-.8z" />);
export const IconSmileEasy = icon(<><circle cx="12" cy="12" r="8.5" /><path d="M8.5 13.5c.8 1.7 2 2.5 3.5 2.5s2.7-.8 3.5-2.5M9 9.5h.01M15 9.5h.01" /></>);
export const IconSmileOk = icon(<><circle cx="12" cy="12" r="8.5" /><path d="M8.5 14.5h7M9 9.5h.01M15 9.5h.01" /></>);
export const IconSmileHard = icon(<><circle cx="12" cy="12" r="8.5" /><path d="M8.5 16c.8-1.5 2-2 3.5-2s2.7.5 3.5 2M9 10h.01M15 10h.01" /><path d="M18.8 3.2c.9 1.2 1.4 1.9 1.4 2.6a1.4 1.4 0 0 1-2.8 0c0-.7.5-1.4 1.4-2.6Z" /></>);
