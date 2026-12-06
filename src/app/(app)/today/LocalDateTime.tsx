"use client";
import { useEffect, useState } from "react";

export default function LocalDateTime() {
  const [label, setLabel] = useState("");
  useEffect(() => {
    const update = () => {
      const now = new Date();
      const date = new Intl.DateTimeFormat(undefined, { weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(now);
      const time = new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit", hour12: true }).format(now);
      setLabel(`${date} · ${time}`);
    };
    update();
    const timer = window.setInterval(update, 60_000);
    return () => window.clearInterval(timer);
  }, []);
  if (!label) return <p className="text-xs uppercase tracking-wider text-slate-500">Local time</p>;
  const [date, time] = label.split(" · ");
  return <p className="text-xs uppercase tracking-wider text-slate-500"><span className="font-semibold text-slate-700">{date}</span><span className="font-normal"> · {time}</span></p>;
}
