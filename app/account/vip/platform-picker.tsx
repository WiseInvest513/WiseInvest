"use client";

import { useId, useRef, useState } from "react";
import { Command } from "cmdk";
import { ArrowLeftRight, Building2, Check, ChevronDown, Ellipsis, Search } from "lucide-react";
import { cn } from "@/lib/utils";
import { OTHER_BINDING_SLUG } from "@/lib/vip/binding-platforms";

const groups = [
  { type: "BROKERAGE", label: "券商", icon: Building2 },
  { type: "EXCHANGE", label: "交易所", icon: ArrowLeftRight },
  { type: "OTHER", label: "其他服务", icon: Ellipsis },
];

type Option = { slug: string; name: string; type: string };

export function PlatformPicker({ options, value, onChange, disabled }: {
  options: Option[];
  value: string;
  onChange: (slug: string) => void;
  disabled?: boolean;
}) {
  const [expanded, setExpanded] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const id = useId();
  const selected = options.find((option) => option.slug === value);
  const other = options.find((option) => option.slug === OTHER_BINDING_SLUG);
  const select = (slug: string) => {
    onChange(slug);
    setExpanded(false);
    trigger.current?.focus();
  };

  return (
    <div onBlur={(event) => {
      if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setExpanded(false);
    }} onKeyDown={(event) => {
      if (expanded && event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        setExpanded(false);
        trigger.current?.focus();
      }
    }}>
      <label id={`${id}-label`} htmlFor={`${id}-trigger`} className="block text-sm font-bold text-slate-700 dark:text-slate-200">
        选择平台 <span className="font-medium text-[var(--sample-blue-ink)]">（必选）</span>
      </label>
      <button
        id={`${id}-trigger`}
        ref={trigger}
        type="button"
        disabled={disabled}
        aria-labelledby={`${id}-label ${id}-value`}
        aria-expanded={expanded}
        aria-controls={expanded ? `${id}-picker` : undefined}
        onClick={() => setExpanded(!expanded)}
        onKeyDown={(event) => {
          if (event.key === "ArrowDown") { event.preventDefault(); setExpanded(true); }
        }}
        className={cn("mt-2 flex min-h-12 w-full items-center gap-3 rounded-xl border bg-[var(--sample-paper)] px-4 py-3 text-left text-sm outline-none transition focus-visible:ring-2 focus-visible:ring-[var(--sample-blue-signal)] disabled:opacity-50", expanded ? "border-[var(--sample-blue-line)]" : "border-[var(--sample-line)]")}
      >
        <span id={`${id}-value`} className={cn("flex-1", selected ? "font-bold text-slate-900 dark:text-white" : "text-slate-500 dark:text-slate-400")}>
          {selected?.name ?? "搜索或选择你的券商、交易所"}
        </span>
        {selected && <span className="text-xs text-slate-500 dark:text-slate-400">{groups.find((group) => group.type === selected.type)?.label}</span>}
        <ChevronDown className={cn("h-4 w-4 shrink-0 text-slate-400 transition-transform", expanded && "rotate-180")} />
      </button>
      {expanded && (
        <div id={`${id}-picker`} className="mt-2 overflow-hidden rounded-xl border border-[var(--sample-blue-line)] bg-[var(--sample-paper)] shadow-sm dark:border-slate-700">
          <Command label="搜索平台" className="text-slate-900 dark:text-slate-100">
            <div className="flex items-center gap-2 border-b border-slate-100 px-3 dark:border-slate-800">
              <Search aria-hidden="true" className="h-4 w-4 text-slate-400" />
              <Command.Input autoFocus placeholder="搜索名称，如币安、复星、BBAE" className="h-11 min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-slate-400" />
            </div>
            <Command.List className="max-h-60 overflow-y-auto overscroll-contain p-1.5">
              <Command.Empty className="px-3 py-6 text-center text-sm text-slate-500 dark:text-slate-400">没有找到该平台，可在下方选择“其他”。</Command.Empty>
              {groups.map(({ type, label, icon: Icon }) => {
                const items = options.filter((option) => option.type === type && option.slug !== OTHER_BINDING_SLUG);
                return items.length ? (
                  <Command.Group key={type} heading={label} className="[&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:py-2 [&_[cmdk-group-heading]]:text-xs [&_[cmdk-group-heading]]:font-semibold [&_[cmdk-group-heading]]:text-slate-500">
                    {items.map((option) => (
                      <Command.Item key={option.slug} value={option.slug} keywords={[option.name, label]} onSelect={() => select(option.slug)} className="flex min-h-11 cursor-pointer items-center gap-3 rounded-lg px-3 py-2 text-sm outline-none data-[selected=true]:bg-[var(--sample-blue-tint)] data-[selected=true]:text-[var(--sample-blue-ink)] dark:data-[selected=true]:bg-[var(--sample-blue-tint)] dark:data-[selected=true]:text-[var(--sample-blue-ink)]">
                        <Icon aria-hidden="true" className="h-4 w-4 shrink-0 text-[var(--sample-blue-ink)]" />
                        <span className="flex-1 font-medium">{option.name}</span>
                        {value === option.slug && <Check aria-label="已选中" className="h-4 w-4 text-[var(--sample-blue-ink)]" />}
                      </Command.Item>
                    ))}
                  </Command.Group>
                ) : null;
              })}
            </Command.List>
          </Command>
          {other && <button type="button" onClick={() => select(other.slug)} className="flex w-full items-center gap-3 border-t border-slate-100 bg-[var(--sample-canvas)] px-4 py-3 text-left text-sm outline-none hover:bg-[var(--sample-blue-tint)] focus-visible:bg-[var(--sample-blue-tint)] dark:border-slate-800">
            <Ellipsis className="h-4 w-4 shrink-0 text-[var(--sample-blue-ink)]" />
            <span className="flex-1"><span className="block font-bold text-slate-800 dark:text-slate-100">其他</span><span className="text-xs text-slate-500 dark:text-slate-400">未列出的平台 / 产品，填写名称与补充说明</span></span>
            {value === other.slug && <Check className="h-4 w-4 text-[var(--sample-blue-ink)]" />}
          </button>}
        </div>
      )}

    </div>
  );
}
