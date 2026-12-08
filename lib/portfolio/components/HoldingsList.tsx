"use client";

/**
 * Holdings List - Asset Table Component
 * 持仓列表：资产详情表格
 */

import { ExternalLink, X } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import type { Asset } from "../types";
import type { PriceData } from "../types";
import { getSafeExternalUrl } from "@/lib/security/external-links";

interface HoldingsListProps {
  assets: Asset[];
  prices: Map<string, PriceData>;
  isLoading: boolean;
  onDelete: (id: string) => void;
}

export function HoldingsList({ assets, prices, isLoading, onDelete }: HoldingsListProps) {
  if (assets.length === 0) {
    return (
      <Card className="bg-[var(--sample-paper)] rounded-[13px] border-[var(--sample-line)] shadow-[var(--sample-shadow)]">
        <CardContent className="p-6">
          <div className="text-center py-12">
            <div className="text-[var(--sample-muted)] mb-2">还没有添加任何资产</div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="bg-[var(--sample-paper)] rounded-[13px] border-[var(--sample-line)] shadow-[var(--sample-shadow)]">
      <CardContent className="p-6">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-xl tracking-tight font-semibold text-[var(--sample-ink)]">持仓详情</h3>
          <div className="text-sm text-[var(--sample-muted)]">{assets.length} 个资产</div>
        </div>

        <div className="space-y-3">
          {assets.map((asset) => {
            const priceData = prices.get(asset.symbol);
            const currentPrice = priceData?.price || 0;
            const value = asset.amount * currentPrice;
            const cost = asset.amount * asset.avgPrice;
            const profit = value - cost;
            const profitPercent = cost > 0 ? (profit / cost) * 100 : 0;
            const change24h = priceData?.change24hPercent || 0;

            return (
              <div
                key={asset.id}
                className="grid grid-cols-2 gap-3 p-3 sm:grid-cols-12 sm:gap-4 sm:p-4 bg-[var(--sample-canvas)] rounded-lg hover:bg-[var(--sample-soft)] transition-all items-center backdrop-blur-sm"
              >
                {/* 资产名称 */}
                <div className="col-span-2 sm:col-span-3 flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-[var(--sample-blue-tint)] flex items-center justify-center text-xs font-mono font-bold text-[var(--sample-blue-ink)]">
                    {asset.symbol}
                  </div>
                  <div>
                    <div className="text-[var(--sample-ink)] font-medium">{asset.name}</div>
                    <div className="text-xs text-[var(--sample-muted)] font-mono">{asset.amount} {asset.symbol}</div>
                  </div>
                </div>

                {/* 实时价格 */}
                <div className="min-w-0 sm:col-span-2">
                  <div className="text-xs text-[var(--sample-muted)] mb-1">实时价格</div>
                  <div className="text-[var(--sample-ink)] font-mono">
                    {isLoading ? '...' : currentPrice > 0 ? `$${currentPrice.toLocaleString(undefined, { maximumFractionDigits: 2 })}` : 'N/A'}
                  </div>
                  {change24h !== 0 && (
                    <div className={`text-xs font-mono ${change24h >= 0 ? 'text-[var(--sample-green-ink)]' : 'text-[var(--sample-red-ink)]'}`}>
                      {change24h >= 0 ? '+' : ''}{change24h.toFixed(2)}%
                    </div>
                  )}
                </div>

                {/* 持仓价值 */}
                <div className="min-w-0 sm:col-span-2">
                  <div className="text-xs text-[var(--sample-muted)] mb-1">持仓价值</div>
                  <div className="text-[var(--sample-ink)] font-mono">${value.toLocaleString(undefined, { maximumFractionDigits: 2 })}</div>
                </div>

                {/* 浮动盈亏 */}
                <div className="min-w-0 sm:col-span-2">
                  <div className="text-xs text-[var(--sample-muted)] mb-1">浮动盈亏</div>
                  <div className={`font-mono ${profit >= 0 ? 'text-[var(--sample-green-ink)]' : 'text-[var(--sample-red-ink)]'}`}>
                    {profit >= 0 ? '+' : ''}${profit.toLocaleString(undefined, { maximumFractionDigits: 2 })}
                  </div>
                  <div className={`text-xs font-mono ${profitPercent >= 0 ? 'text-[var(--sample-green-ink)]' : 'text-[var(--sample-red-ink)]'}`}>
                    {profitPercent >= 0 ? '+' : ''}{profitPercent.toFixed(2)}%
                  </div>
                </div>

                {/* 平均成本 */}
                <div className="min-w-0 sm:col-span-2">
                  <div className="text-xs text-[var(--sample-muted)] mb-1">平均成本</div>
                  <div className="text-[var(--sample-ink)] font-mono">${asset.avgPrice.toLocaleString(undefined, { maximumFractionDigits: 2 })}</div>
                </div>

                {/* 操作按钮 */}
                <div className="col-span-2 sm:col-span-1 flex justify-end gap-2">
                  {asset.practiceLink && (
                    <a
                      href={getSafeExternalUrl(asset.practiceLink)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-2 hover:bg-[var(--sample-soft)] rounded-lg transition-colors group"
                      title="查看实践链接"
                    >
                      <ExternalLink className="w-4 h-4 text-[var(--sample-muted)] group-hover:text-[var(--sample-blue-ink)] transition-colors" />
                    </a>
                  )}
                  <button
                    onClick={() => onDelete(asset.id)}
                    className="p-2 hover:bg-red-500/20 rounded-lg transition-colors text-[var(--sample-muted)] hover:text-[var(--sample-red-ink)]"
                    title="删除资产"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}

