export type RegistrationCallout = {
  title: string;
  href?: string;
  code?: string;
  codeLabel: "邀请码" | "优惠码";
  benefitText?: string;
  benefitPolicyId?: string;
  syncChannel?: boolean;
};

// Some guides have a standalone account + code + benefit line without the
// quote marker. Keep ordinary inline registration links as prose.
export function parseRegistrationCallout(line: string): RegistrationCallout | undefined {
  const raw = line.trim();
  const quoted = raw.startsWith("> ");
  if (!quoted && !raw.startsWith("[注册 ")) return undefined;
  const match = (quoted ? raw.slice(2) : raw).match(/^(.+) · (?:(邀请码|优惠码)：\*\*([A-Za-z0-9_-]+)\*\*|邀请链接)(?: · 福利：(.+))?$/);
  if (!match) return undefined;
  const link = match[1].match(/^\[([^\]]+)\]\((https:\/\/[^\s)]+)\)$/);
  const title = link?.[1] ?? match[1];
  if (!quoted && (!link || !/^注册 .+ 账户$/.test(title) || match[2] !== "邀请码" || !match[4])) return undefined;
  if (!/^(注册|开通|申请|领取|使用)\s/.test(title)) return undefined;
  if (!link && (!match[3] || /[\[\]()]/.test(title))) return undefined;
  const policy = match[4]?.match(/^政策 ([a-z0-9-]+)$/);
  return {
    title,
    href: link?.[2],
    code: match[3],
    codeLabel: match[2] === "优惠码" ? "优惠码" : "邀请码",
    benefitText: match[4] === "同步最新政策" || policy ? undefined : match[4],
    benefitPolicyId: policy?.[1],
    syncChannel: match[4] === "同步最新政策",
  };
}

export function hasRegistrationCallout(content: string): boolean {
  return content.split("\n").some(line => Boolean(parseRegistrationCallout(line)));
}
