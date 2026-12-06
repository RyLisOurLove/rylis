"use client";

import { useState } from "react";

type Props = Omit<React.InputHTMLAttributes<HTMLInputElement>, "type"> & {
  label: string;
  inputClassName?: string;
};

export default function PasswordInput({ label, inputClassName = "input", ...props }: Props) {
  const [visible, setVisible] = useState(false);
  return (
    <label className="label block">
      {label}
      <span className="relative mt-1 block">
        <input {...props} type={visible ? "text" : "password"} className={`${inputClassName} pr-16`} />
        <button
          type="button"
          aria-label={visible ? "Hide password" : "Show password"}
          aria-pressed={visible}
          onClick={() => setVisible((value) => !value)}
          className="absolute inset-y-0 right-2 my-auto h-8 rounded px-2 text-xs font-medium text-slate-500 hover:bg-slate-100 hover:text-slate-800"
        >
          {visible ? "Hide" : "Show"}
        </button>
      </span>
    </label>
  );
}
