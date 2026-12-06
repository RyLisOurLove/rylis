"use client";

import { useState } from "react";
import Icon from "@/components/Icon";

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
        <input {...props} type={visible ? "text" : "password"} className={`${inputClassName} pr-11`} />
        <button
          type="button"
          aria-label={visible ? "Hide password" : "Show password"}
          aria-pressed={visible}
          onClick={() => setVisible((value) => !value)}
          title={visible ? "Hide password" : "Show password"}
          className="absolute inset-y-0 right-1.5 my-auto flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
        >
          <Icon name={visible ? "eyeOff" : "eye"} size={18} />
        </button>
      </span>
    </label>
  );
}
