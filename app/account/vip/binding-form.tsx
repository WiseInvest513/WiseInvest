"use client";

import { type ReactNode, useId, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { BookOpen, CheckCircle2, Loader2, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { vipApplyPath } from "@/lib/article-vip-invitation";
import { Input } from "@/components/ui/input";
import { PlatformPicker } from "./platform-picker";
import { getBindingNoteError, OTHER_BINDING_SLUG } from "@/lib/vip/binding-platforms";
import { cn } from "@/lib/utils";
import { partnerTypeLabels } from "@/lib/vip/status";
import { getExchangeUidRule, getPartnerIdentifierError, normalizePartnerIdentifier } from "@/lib/vip/partner-identifier";
import { invalidWechatCityMessage, invalidWechatMessage, normalizeWechatCity, normalizeWechatId } from "@/lib/vip/wechat-contact";

type PartnerOption = {
  slug: string;
  name: string;
  type: keyof typeof partnerTypeLabels;
  referralCode: string | null;
  identifierLabel: string;
  identifierPlaceholder: string;
  tutorialHref: string | null;
  iconSrc?: string;
};

type BindingFormProps = {
  partners: PartnerOption[];
  signedIn: boolean;
  initialPartnerSlug?: string;
  initialWechatId?: string | null;
  initialWechatCity?: string | null;
  preview?: boolean;
  application?: { intro: ReactNode; submitted: ReactNode };
};

export function BindingForm({ partners, signedIn, initialPartnerSlug = "", initialWechatId, initialWechatCity, preview = false, application }: BindingFormProps) {
  const router = useRouter();
  const identifierHintId = useId();
  const [partnerSlug, setPartnerSlug] = useState(() => partners.some(partner => partner.slug === initialPartnerSlug) ? initialPartnerSlug : "");
  const [externalIdentifier, setExternalIdentifier] = useState("");
  const [identifierInputMessage, setIdentifierInputMessage] = useState("");
  const [platformName, setPlatformName] = useState("");
  const [userNote, setUserNote] = useState("");
  const [wechatId, setWechatId] = useState(initialWechatId ?? "");
  const [wechatCity, setWechatCity] = useState(initialWechatCity ?? "");
  const [message, setMessage] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [resubmitted, setResubmitted] = useState(false);
  const [isPending, startTransition] = useTransition();
  const selectedPartner = partners.find((partner) => partner.slug === partnerSlug);
  const submitSlug = selectedPartner?.slug ?? "";
  const isOther = submitSlug === OTHER_BINDING_SLUG;
  const uidRule = getExchangeUidRule(submitSlug);
  const identifierError = identifierInputMessage || getPartnerIdentifierError(submitSlug, externalIdentifier);
  const showIdentifierError = Boolean(selectedPartner) && Boolean(identifierInputMessage || externalIdentifier.length > 0 && identifierError);
  const contactId = normalizeWechatId(wechatId);
  const contactCity = normalizeWechatCity(wechatCity);
  const contactError = contactId === undefined ? invalidWechatMessage : contactCity === undefined ? invalidWechatCityMessage : "";
  const ready = Boolean(submitSlug && !identifierError && !getBindingNoteError(submitSlug, userNote, platformName) && contactId && contactCity);

  const submit = () => {
    if (preview || !signedIn || !selectedPartner || !ready || isPending) return;

    setMessage("");
    startTransition(async () => {
      try {
        const response = await fetch("/api/account/partner-accounts", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            partnerSlug: selectedPartner.slug,
            externalIdentifier: normalizePartnerIdentifier(selectedPartner.slug, externalIdentifier),
            userNote: userNote.trim(),
            platformName: isOther ? platformName.trim() : undefined,
            wechatId: contactId,
            wechatCity: contactCity,
          }),
        });
        const result = (await response.json()) as { ok: boolean; message?: string; resubmitted?: boolean };

        if (!response.ok || !result.ok) {
          setMessage(result.message ?? "提交失败，请稍后再试。");
          return;
        }

        setExternalIdentifier("");
        setUserNote("");
        setPlatformName("");
        setResubmitted(Boolean(result.resubmitted));
        setSubmitted(true);
        setMessage("");
        router.refresh();
      } catch {
        setMessage("提交失败，请检查网络后重试，已填写的资料会保留。");
      }
    });
  };

  if (partners.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 bg-[var(--sample-paper)] p-5 text-sm leading-7 text-slate-500 dark:border-slate-700 dark:text-slate-400">
        暂时没有开放核验的平台，请稍后再试或联系 Wise。
      </div>
    );
  }

  return (
    <form onSubmit={(event) => { event.preventDefault(); submit(); }}>
        {submitted ? application?.submitted : application?.intro}
        {submitted ? (
          <div role="status" className="overflow-y-auto px-6 py-8">
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5 text-emerald-900 dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-100">
              <CheckCircle2 className="mb-4 h-7 w-7" />
              <h3 className="text-xl font-black">{resubmitted ? "已重新提交审核" : "已提交审核"}</h3>
              <p className="mt-3 text-sm leading-7">
                {resubmitted
                  ? "我们已收到你的补充信息，会重新核验这条 Wise Partner Account。审核完成后，账户状态和会员等级会自动更新。"
                  : "我们正在核验你的 Wise Partner Account 资格。审核完成后，账户状态和会员等级会自动更新。"}
              </p>
            </div>
            <Button
              type="button"
              onClick={() => router.push("/account/vip")}
              className="mt-5 h-11 w-full rounded-xl bg-[var(--site-action)] text-white hover:bg-[var(--site-action-hover)]"
            >
              查看申请进度
            </Button>
          </div>
        ) : (
        <div className="min-h-0 space-y-5 overflow-y-auto overscroll-contain px-5 py-5 sm:px-6">
          {!application && <PlatformPicker options={partners} value={partnerSlug} disabled={isPending} onChange={(slug) => {
            setPartnerSlug(slug);
            setExternalIdentifier("");
            setIdentifierInputMessage("");
            setUserNote("");
            setPlatformName("");
            setMessage("");
          }} />}

          {!signedIn && <p className="text-sm text-slate-600 dark:text-slate-300">登录后即可填写资料，已选平台会保留。</p>}
          <fieldset disabled={!signedIn || isPending} className="min-w-0 space-y-5">
            {isOther && <label className="block text-sm font-bold text-slate-700 dark:text-slate-200">
              平台 / 产品名称 <span className="font-medium text-[var(--sample-blue-ink)]">（必填）</span>
              <Input required maxLength={60} disabled={isPending} value={platformName} onChange={(event) => setPlatformName(event.target.value)} placeholder="填写完整名称，便于人工核验" className="mt-2 h-12 rounded-xl border-[var(--sample-line)] dark:bg-slate-900" />
            </label>}

            {selectedPartner && !application && <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs leading-6 text-slate-600 dark:text-slate-300">
              {selectedPartner.referralCode && <span>Wise 邀请码 <strong>{selectedPartner.referralCode}</strong></span>}
              {selectedPartner.tutorialHref && <a href={selectedPartner.tutorialHref} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 font-semibold text-[var(--sample-blue-ink)]">
                <BookOpen size={14} />查看{selectedPartner.type === "BROKERAGE" ? "开户" : "注册"}教程
              </a>}
            </div>}

            <div>
              <label className="block text-sm font-bold text-slate-700 dark:text-slate-200">
                {selectedPartner?.identifierLabel ?? "账户标识"}
                <Input
                  required
                  disabled={isPending || !selectedPartner}
                  minLength={uidRule?.digits ?? 3}
                  maxLength={uidRule?.digits ?? 80}
                  type="text"
                  inputMode={uidRule ? "numeric" : "text"}
                  pattern={uidRule ? `[0-9]{${uidRule.digits}}` : undefined}
                  aria-invalid={showIdentifierError}
                  aria-describedby={selectedPartner ? identifierHintId : undefined}
                  value={externalIdentifier}
                  onChange={(event) => { setIdentifierInputMessage(""); setExternalIdentifier(event.target.value); }}
                  onPaste={(event) => {
                    const input = event.currentTarget;
                    const nextLength = externalIdentifier.length - ((input.selectionEnd ?? externalIdentifier.length) - (input.selectionStart ?? externalIdentifier.length)) + event.clipboardData.getData("text").length;
                    if (nextLength > (uidRule?.digits ?? 80)) {
                      event.preventDefault();
                      setIdentifierInputMessage(`粘贴内容超过 ${uidRule?.digits ?? 80} 个字符，未填入。请核对并复制完整账户标识。`);
                    }
                  }}
                  placeholder={uidRule ? `请输入 ${uidRule.digits} 位数字 UID` : selectedPartner?.identifierPlaceholder ?? "请先选择申请平台"}
                  className={cn(
                    "mt-2 h-12 rounded-xl border-[var(--sample-line)] bg-[var(--sample-paper)]",
                    showIdentifierError && "border-rose-400 focus-visible:ring-rose-400 dark:border-rose-500"
                  )}
                />
              </label>
              {selectedPartner && <div className="mt-2 flex items-start justify-between gap-3 text-xs leading-5">
                <p id={identifierHintId} aria-live="polite" className={cn(showIdentifierError ? "text-rose-600 dark:text-rose-400" : "text-[var(--sample-muted)]")}>
                  {showIdentifierError ? identifierError : uidRule ? `仅支持 ${uidRule.digits} 位数字，请勿填写字母、符号或空格。` : "填写平台显示的完整账户标识，支持 3–80 个字符。"}
                </p>
                <span className="shrink-0 tabular-nums text-[var(--sample-muted)]" aria-label={`已输入 ${externalIdentifier.length} 个字符，最多 ${uidRule?.digits ?? 80} 个字符`}>{externalIdentifier.length} / {uidRule?.digits ?? 80}</span>
              </div>}
            </div>

            <label className="block text-sm font-bold text-slate-700 dark:text-slate-200">
              注册时间与渠道
              <textarea
                required
                disabled={isPending}
                maxLength={2000}

                value={userNote}
                onChange={(event) => setUserNote(event.target.value)}
                placeholder={isOther
                  ? "请说明注册 / 开户时间、使用的邀请或合作渠道，以及需要核验的情况。"
                  : selectedPartner?.type === "BROKERAGE"
                  ? "请填写开户时间、券商名称和开户渠道。例如：2026 年 9 月开户，通过 Wise 渠道。"
                  : "请填写账户注册时间和使用的 Wise 邀请码。例如：2026 年 9 月注册，通过 Wise 邀请码注册。"}
                rows={2}
                className="mt-2 w-full resize-none rounded-xl border border-[var(--sample-line)] bg-[var(--sample-paper)] px-3 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-[var(--sample-blue-line)] dark:text-white"
              />

            </label>

            <div className="space-y-3 border-t border-[var(--sample-line)] pt-4">
              <h3 className="text-sm font-bold">审核联系信息</h3>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="block min-w-0 text-sm font-semibold">
                  个人微信号
                  <Input required value={wechatId} maxLength={64} autoComplete="off"
                    aria-invalid={contactId === undefined} onChange={event => setWechatId(event.target.value)}
                    placeholder="可添加的个人微信号" className="mt-1.5 h-11 rounded-xl" />
                </label>
                <label className="block min-w-0 text-sm font-semibold">
                  所在城市
                  <Input required value={wechatCity} maxLength={32} autoComplete="address-level2"
                    aria-invalid={contactCity === undefined} onChange={event => setWechatCity(event.target.value)}
                    placeholder="例如上海" className="mt-1.5 h-11 rounded-xl" />
                </label>
              </div>
              <p className="text-xs leading-5 text-[var(--sample-muted)]">仅用于审核联系和后续会员服务。填写城市即可。</p>
              {contactError && <p role="alert" className="text-xs text-[var(--sample-red-ink)]">{contactError}</p>}
            </div>
          </fieldset>
          <p className="border-t border-slate-100 pt-4 text-xs leading-5 text-slate-500 dark:border-slate-800 dark:text-slate-400">
            请勿填写密码、验证码或私钥。
          </p>
        </div>
        )}

        {!submitted && (
        <div className="flex shrink-0 items-center justify-end gap-3 border-t border-[var(--sample-line)] bg-[var(--sample-paper)] px-5 py-4 sm:px-6">
          {signedIn ? (
          <Button
            type="submit"
            disabled={preview || !ready || isPending}
            className="h-11 rounded-xl bg-[var(--site-action)] text-white px-5 hover:bg-[var(--site-action-hover)]"
          >
            {isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Send className="mr-2 h-4 w-4" />}
            {preview ? "提交审核（演示）" : "提交审核"}
          </Button>
          ) : <Link className="inline-flex min-h-11 items-center rounded-xl bg-[var(--site-action)] text-white px-5 text-sm font-bold"
            href={`/login?callbackUrl=${encodeURIComponent(vipApplyPath(partnerSlug))}`}>登录 Wise ID，继续申请</Link>}
        </div>
        )}

        {message && <p role="alert" className="shrink-0 px-6 pb-4 text-sm text-rose-600 dark:text-rose-400">{message}</p>}
    </form>
  );
}
