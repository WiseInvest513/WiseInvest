"use client";

/**
 * Asset Command Center - Top Header Component
 * 资产命令中心：顶部总览区域
 */

import { TrendingUp, TrendingDown } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";
import type { PortfolioStats } from "../types";

interface AssetCommandCenterProps {
  stats: PortfolioStats;
  onAddAsset: () => void;
}

export function AssetCommandCenter({ stats, onAddAsset }: AssetCommandCenterProps) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
      {/* 资产总额卡片 */}
      <Card className="bg-[var(--sample-paper)] rounded-[13px] border-[var(--sample-line)] shadow-[var(--sample-shadow)] col-span-1 md:col-span-2">
        <CardContent className="p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-sm text-[var(--sample-muted)] mb-2">资产总额</div>
              <div className="text-3xl tracking-tight sm:text-4xl font-bold text-[var(--sample-ink)] mb-2">
                ${stats.totalValue.toLocaleString(undefined, { maximumFractionDigits: 2 })}
              </div>
              <div className="flex items-center gap-2">
                {stats.profit >= 0 ? (
                  <TrendingUp className="w-4 h-4 text-[var(--sample-green-ink)]" />
                ) : (
                  <TrendingDown className="w-4 h-4 text-[var(--sample-red-ink)]" />
                )}
                <span className={`text-sm font-mono ${stats.profit >= 0 ? 'text-[var(--sample-green-ink)]' : 'text-[var(--sample-red-ink)]'}`}>
                  {stats.profit >= 0 ? '+' : ''}${stats.profit.toLocaleString(undefined, { maximumFractionDigits: 2 })} ({stats.profitPercent >= 0 ? '+' : ''}{stats.profitPercent.toFixed(2)}%)
                </span>
              </div>
            </div>
            <Button
              onClick={onAddAsset}
              className="bg-[var(--site-action)] hover:bg-[var(--site-action-hover)] text-white font-semibold"
            >
              <Plus className="w-4 h-4 mr-2" />
              添加资产
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* 24h 盈亏卡片 */}
      <Card className="bg-[var(--sample-paper)] rounded-[13px] border-[var(--sample-line)] shadow-[var(--sample-shadow)]">
        <CardContent className="p-6">
          <div className="text-sm text-[var(--sample-muted)] mb-2">24h 盈亏</div>
          <div className="flex items-center gap-2 mb-2">
            {stats.change24h >= 0 ? (
              <TrendingUp className="w-5 h-5 text-[var(--sample-green-ink)]" />
            ) : (
              <TrendingDown className="w-5 h-5 text-[var(--sample-red-ink)]" />
            )}
            <span className={`text-2xl font-mono font-bold ${stats.change24h >= 0 ? 'text-[var(--sample-green-ink)]' : 'text-[var(--sample-red-ink)]'}`}>
              {stats.change24h >= 0 ? '+' : ''}{stats.change24hPercent.toFixed(2)}%
            </span>
          </div>
          <div className="text-sm text-[var(--sample-muted)] font-mono">
            {stats.change24h >= 0 ? '+' : ''}${stats.change24h.toLocaleString(undefined, { maximumFractionDigits: 2 })}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

