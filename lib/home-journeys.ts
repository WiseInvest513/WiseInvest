const ticksOrigin = process.env.NODE_ENV === "development"
  ? "http://127.0.0.1:5555"
  : "https://www.wise-etf.com";

export function getTicksHref(path: string) {
  return new URL(path, ticksOrigin).href;
}

export const homeCompanies = [
  { name: "美光", symbol: "MU", articleId: "micron-business-earnings", icon: "micron.png" },
  { name: "英伟达", symbol: "NVDA", articleId: "nvidia-business-earnings", icon: "nvidia.ico" },
  { name: "微软", symbol: "MSFT", articleId: "microsoft-ai-earnings", icon: "microsoft.ico" },
] as const;
