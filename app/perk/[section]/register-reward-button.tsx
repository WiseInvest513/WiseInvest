"use client";

import { useState } from "react";
import { useEffect } from "react";
import { Banknote, ExternalLink, Gift, Ticket, TrendingUp, Users } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import styles from "./section-intro.module.css";

export function RegisterRewardButton({
  href,
  label = "去注册",
}: {
  href: string;
  label?: string;
}) {
  return (
    <a
      data-perk-action="register" href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={`flex-1 ${styles.primaryAction}`}
    >
      {label}
      <ExternalLink className="h-4 w-4" />
    </a>
  );
}

export function CexRewardDialog() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    setOpen(true);
  }, []);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className={`${styles.rewardDialog} max-w-md gap-0 overflow-y-auto p-0`}>
        <DialogHeader className="sr-only">
          <DialogTitle>交易所福利说明</DialogTitle>
          <DialogDescription>
            使用邀请码注册币安、Bitget、欧易、Bybit、WEEX 或 Gate，完成 1000U 入金、保留 UID 记录并完成 10000U 合约交易后，可加入 VIP 群并领取现金红包奖励。Kraken 海妖、MEXC 返佣与 BIT 美股账户奖励见各自卡片和教程。
          </DialogDescription>
        </DialogHeader>

        <div className={styles.rewardLayout}>
          <div className={styles.rewardHeading}>
            <div className={styles.rewardHeadingRow}>
              <div className={styles.rewardGift}><Gift size={22} aria-hidden="true" /></div>
              <div>
                <p className={styles.rewardEyebrow}>Wise VIP Reward</p>
                <h3 className={styles.rewardTitle}>交易所专属福利说明</h3>
              </div>
            </div>
            <p className={styles.rewardDescription}>
              使用页面里的邀请码注册币安、Bitget、欧易、Bybit、WEEX 或 Gate，入金 <strong>1000U</strong>
              、保留 UID 记录，并完成 <strong>10000U 合约交易</strong>后，
              可加入 VIP 群，并且可找 Wise 领取
              <strong className={styles.rewardAmount}> 5U 现金红包奖励</strong>。
            </p>
          </div>

          <div className={styles.rewardSteps}>
            {[
              { icon: Ticket, label: "使用页面里的专属邀请码完成注册" },
              { icon: Banknote, label: "完成 1000U 入金后保留 UID / 记录" },
              { icon: TrendingUp, label: "完成 10000U 合约交易，满足福利领取条件" },
              { icon: Users, label: "联系 Wise 加入 VIP 群并领取 5U 红包" },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.label}
                  className={styles.rewardStep}
                >
                  <span className={styles.rewardStepIcon}>
                    <Icon size={16} aria-hidden="true" />
                  </span>
                  <span>{item.label}</span>
                </div>
              );
            })}
          </div>

          <p className={styles.rewardNote}>
            注册时请核对邀请码，避免福利漏绑。Kraken 海妖的返佣与 10 USDC 任务奖励、MEXC 的 20% 返佣及 BIT 美股账户入金奖励见对应卡片和教程，分别按各自条件办理。
          </p>

          <button
            type="button"
            onClick={() => setOpen(false)}
            className={`mt-5 w-full ${styles.primaryAction}`}
          >
            我知道了
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
