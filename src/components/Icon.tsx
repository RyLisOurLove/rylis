import type { SVGProps } from "react";

export type IconName =
  | "home" | "calendar" | "book" | "brain" | "dumbbell" | "wallet"
  | "waves" | "sparkles" | "chart" | "link" | "lock" | "dice"
  | "settings" | "cake" | "anniversary" | "eye" | "eyeOff"
  | "chevronLeft" | "chevronRight" | "menu";

type Props = SVGProps<SVGSVGElement> & { name: IconName; size?: number };

export default function Icon({ name, size = 20, ...props }: Props) {
  const common = {
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.7,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
  };

  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" {...common} {...props}>
      {name === "home" && <><path d="m3 10 9-7 9 7"/><path d="M5 9v11h14V9M9 20v-7h6v7"/></>}
      {name === "calendar" && <><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18M8 14h2m4 0h2m-8 3h2"/></>}
      {name === "book" && <><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v17H6.5A2.5 2.5 0 0 0 4 22z"/><path d="M4 5.5v14A2.5 2.5 0 0 1 6.5 17H20M8 7h8m-8 3h8"/></>}
      {name === "brain" && <><path d="M12 5a3.5 3.5 0 0 0-6.6-1.5A3.5 3.5 0 0 0 4 10a3.5 3.5 0 0 0 1.4 6.2A3.5 3.5 0 0 0 12 18z"/><path d="M12 5a3.5 3.5 0 0 1 6.6-1.5A3.5 3.5 0 0 1 20 10a3.5 3.5 0 0 1-1.4 6.2A3.5 3.5 0 0 1 12 18M12 5v15m-5-13 2 2m8-2-2 2m-8 8 2-2m8 2-2-2"/></>}
      {name === "dumbbell" && <><path d="M6 9v6m12-6v6M3 10v4m18-4v4M6 12h12"/><path d="M3 9v6m18-6v6"/></>}
      {name === "wallet" && <><path d="M4 6.5A2.5 2.5 0 0 1 6.5 4H20v16H6.5A2.5 2.5 0 0 1 4 17.5z"/><path d="M4 7h16m-4 6h4m-4 0a1 1 0 1 0 0 .01"/></>}
      {name === "waves" && <><path d="M3 8c2.3 0 2.3-2 4.7-2s2.3 2 4.6 2S14.6 6 17 6s2.3 2 4 2M3 13c2.3 0 2.3-2 4.7-2s2.3 2 4.6 2 2.3-2 4.7-2 2.3 2 4 2M3 18c2.3 0 2.3-2 4.7-2s2.3 2 4.6 2 2.3-2 4.7-2 2.3 2 4 2"/></>}
      {name === "sparkles" && <><path d="m12 3 1.5 5.5L19 10l-5.5 1.5L12 17l-1.5-5.5L5 10l5.5-1.5zM19 16l.7 2.3L22 19l-2.3.7L19 22l-.7-2.3L16 19l2.3-.7zM5 3l.6 1.8L7.5 5.5l-1.9.7L5 8l-.6-1.8-1.9-.7 1.9-.7z"/></>}
      {name === "chart" && <><path d="M4 20V5m0 15h17"/><path d="m7 15 4-4 3 2 6-7"/><path d="M16 6h4v4"/></>}
      {name === "link" && <><path d="M10 13.5 8.5 15a3.5 3.5 0 0 1-5-5l4-4a3.5 3.5 0 0 1 5 0M14 10.5l1.5-1.5a3.5 3.5 0 0 1 5 5l-4 4a3.5 3.5 0 0 1-5 0M8 12h8"/></>}
      {name === "lock" && <><rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 4v3"/></>}
      {name === "dice" && <><rect x="3" y="3" width="18" height="18" rx="4"/><path d="M8 8h.01M16 8h.01M12 12h.01M8 16h.01M16 16h.01" strokeWidth="3"/></>}
      {name === "settings" && <><circle cx="12" cy="12" r="3"/><path d="m19.4 15 .1.1 1.1 1.8-1.5 2.6-2.1-.4a8 8 0 0 1-1.7 1l-.7 2h-3l-.7-2a8 8 0 0 1-1.7-1l-2.1.4-1.5-2.6 1.1-1.8a8 8 0 0 1 0-2.1l-1.1-1.8 1.5-2.6 2.1.4a8 8 0 0 1 1.7-1l.7-2h3l.7 2a8 8 0 0 1 1.7 1l2.1-.4 1.5 2.6-1.1 1.8a8 8 0 0 1 0 2.1z" transform="translate(-1 -1) scale(.98)"/></>}
      {name === "cake" && <><path d="M4 12h16v8H4zM3 20h18M7 12V9a2 2 0 0 1 4 0v3m2 0V9a2 2 0 0 1 4 0v3M8 5v1m4-3v1m4 1v1"/></>}
      {name === "anniversary" && <><circle cx="12" cy="14" r="7"/><circle cx="12" cy="14" r="4"/><path d="m9 7 3-4 3 4M8 20l-2 2m10-2 2 2"/></>}
      {name === "eye" && <><path d="M2.5 12s3.2-6 9.5-6 9.5 6 9.5 6-3.2 6-9.5 6-9.5-6-9.5-6z"/><circle cx="12" cy="12" r="2.5"/></>}
      {name === "eyeOff" && <><path d="m3 3 18 18M10.6 6.2A10.8 10.8 0 0 1 12 6c6.3 0 9.5 6 9.5 6a16 16 0 0 1-3 3.6M6.2 6.2C3.8 7.7 2.5 12 2.5 12s3.2 6 9.5 6c.9 0 1.7-.1 2.4-.4"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/></>}
      {name === "chevronLeft" && <path d="m15 18-6-6 6-6"/>}
      {name === "chevronRight" && <path d="m9 18 6-6-6-6"/>}
      {name === "menu" && <path d="M3 6h18M3 12h18M3 18h18"/>}
    </svg>
  );
}
