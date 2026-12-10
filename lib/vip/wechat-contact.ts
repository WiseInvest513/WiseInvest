const officialWechatIds = new Set(["wiseinvest520"]);
const invalidCharacters = /[\u0000-\u001f\u007f]/;

export const invalidWechatMessage = "请填写自己的个人微信号，不要填写 WiseInvest520 或 wxid_ 开头的原始微信号。";
export const invalidWechatCityMessage = "请输入不超过 32 个字符的有效城市。";

export function normalizeWechatId(value: unknown) {
  if (value == null) return null;
  if (typeof value !== "string") return undefined;
  const id = value.trim();
  if (!id) return null;
  const normalized = id.toLowerCase();
  if (id.length > 64 || invalidCharacters.test(id) || officialWechatIds.has(normalized) || normalized.startsWith("wxid_")) return undefined;
  return id;
}

export function normalizeWechatCity(value: unknown) {
  if (value == null) return null;
  if (typeof value !== "string") return undefined;
  const city = value.trim();
  if (!city) return null;
  if (city.length > 32 || invalidCharacters.test(city)) return undefined;
  return city;
}
