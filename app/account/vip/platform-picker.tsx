"use client";

import { useId, useRef, useState } from "react";
import Image from "next/image";
import { Command } from "cmdk";
import { ArrowLeftRight, Building2, Check, ChevronDown, Ellipsis, Search } from "lucide-react";
import { cn } from "@/lib/utils";
import { OTHER_BINDING_SLUG } from "@/lib/vip/binding-platforms";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import styles from "./platform-picker.module.css";

const groups = [
  { type: "BROKERAGE", label: "券商", icon: Building2 },
  { type: "EXCHANGE", label: "交易所", icon: ArrowLeftRight },
  { type: "OTHER", label: "其他服务", icon: Ellipsis },
];

type Option = { slug: string; name: string; type: string; iconSrc?: string };

export function PlatformPicker({ options, value, onChange, disabled }: {
  options: Option[];
  value: string;
  onChange: (slug: string) => void;
  disabled?: boolean;
}) {
  const [expanded, setExpanded] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const search = useRef<HTMLInputElement>(null);
  const id = useId();
  const selected = options.find((option) => option.slug === value);
  const other = options.find((option) => option.slug === OTHER_BINDING_SLUG);
  const select = (slug: string) => {
    if (slug !== value) onChange(slug);
    setExpanded(false);
  };

  return (
    <Dialog open={expanded} onOpenChange={setExpanded}>
      <label id={`${id}-label`} htmlFor={`${id}-trigger`} className="block text-sm font-bold text-slate-700 dark:text-slate-200">
        选择平台 <span className="font-medium text-[var(--sample-blue-ink)]">（必选）</span>
      </label>
      <DialogTrigger asChild><button
        id={`${id}-trigger`}
        ref={trigger}
        type="button"
        disabled={disabled}
        aria-labelledby={`${id}-label ${id}-value`}
        onKeyDown={(event) => {
          if (event.key === "ArrowDown") { event.preventDefault(); setExpanded(true); }
        }}
        className={cn("mt-2 flex min-h-12 w-full items-center gap-3 rounded-xl border bg-[var(--sample-paper)] px-4 py-3 text-left text-sm outline-none transition focus-visible:ring-2 focus-visible:ring-[var(--sample-blue-signal)] disabled:opacity-50", expanded ? "border-[var(--sample-blue-line)]" : "border-[var(--sample-line)]")}
      >
        {selected?.iconSrc && <Image src={selected.iconSrc} alt="" width={28} height={28} className="h-7 w-7 shrink-0 rounded-md object-contain" />}
        <span id={`${id}-value`} className={cn("flex-1", selected ? "font-bold text-slate-900 dark:text-white" : "text-slate-500 dark:text-slate-400")}>
          {selected?.name ?? "搜索或选择你的券商、交易所"}
        </span>
        {selected && <span className="text-xs text-slate-500 dark:text-slate-400">{groups.find((group) => group.type === selected.type)?.label}</span>}
        <ChevronDown className={cn("h-4 w-4 shrink-0 text-slate-400 transition-transform", expanded && "rotate-180")} />
      </button></DialogTrigger>
      <DialogContent className={styles.dialog} overlayClassName={styles.overlay} closeLabel="关闭平台选择"
        onOpenAutoFocus={event => { event.preventDefault(); search.current?.focus(); }}
        onCloseAutoFocus={event => { event.preventDefault(); trigger.current?.focus({ preventScroll: true }); }}>
          <header className={styles.heading}>
            <DialogTitle className={styles.title}>选择申请平台</DialogTitle>
            <DialogDescription className={styles.description}>选择用于申请的券商或交易所账户。</DialogDescription>
          </header>
          <Command label="搜索平台" defaultValue={value} className={styles.command}>
            <div className={styles.search}>
              <Search aria-hidden="true" size={17} />
              <Command.Input ref={search} placeholder="搜索名称，如币安、复星、BBAE" className={styles.searchInput} />
            </div>
            <Command.List className={styles.list}>
              <Command.Empty className={styles.empty}>没有找到该平台，可以选择下方“其他平台”。</Command.Empty>
              {groups.map(({ type, label, icon: Icon }) => {
                const items = options.filter((option) => option.type === type && option.slug !== OTHER_BINDING_SLUG);
                return items.length ? (
                  <Command.Group key={type} heading={label} className={styles.group}>
                    {items.map((option) => (
                      <Command.Item key={option.slug} value={option.slug} keywords={[option.name, label]} onSelect={() => select(option.slug)} className={styles.option} data-current={value === option.slug}>
                        {option.iconSrc ? <Image src={option.iconSrc} alt="" width={26} height={26} className={styles.logo} /> : <Icon aria-hidden="true" size={24} className={styles.logo} />}
                        <span className={styles.name}>{option.name}</span>
                        {value === option.slug && <span className={styles.selected}><Check aria-hidden="true" size={14} />已选</span>}
                      </Command.Item>
                    ))}
                  </Command.Group>
                ) : null;
              })}
            </Command.List>
          </Command>
          {other && <button type="button" onClick={() => select(other.slug)} className={styles.other}>
            <Ellipsis size={21} aria-hidden="true" />
            <span><strong>其他平台</strong><small>填写平台名称与补充说明</small></span>
            {value === other.slug && <Check size={16} aria-label="已选中" />}
          </button>}
      </DialogContent>
    </Dialog>
  );
}
