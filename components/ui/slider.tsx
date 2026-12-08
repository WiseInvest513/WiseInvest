"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import styles from "./slider.module.css";

export interface SliderProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "type"> {
  value?: number;
  onValueChange?: (value: number) => void;
}

const Slider = React.forwardRef<HTMLInputElement, SliderProps>(
  ({ className, value, onValueChange, min = 0, max = 100, step = 1, ...props }, ref) => {
    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const newValue = parseFloat(e.target.value);
      onValueChange?.(newValue);
    };

    const progress = ((value || 0) - Number(min)) / (Number(max) - Number(min)) * 100;

    return (
      <input
        type="range"
        ref={ref}
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={handleChange}
        className={cn(
          "w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer slider",
          styles.thumb,
          className
        )}
        style={{
          background: `linear-gradient(to right, var(--site-action, #FACC15) 0% ${progress}%, var(--sample-line, #E2E8F0) ${progress}% 100%)`,
        }}
        {...props}
      />
    );
  }
);
Slider.displayName = "Slider";

export { Slider };

