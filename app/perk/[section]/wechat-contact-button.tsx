"use client";

import { useState } from "react";
import type { ReactNode } from "react";
import { MessageCircle } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import styles from "./section-intro.module.css";
import { WechatQrImage } from "@/components/wechat-qr-image";

export function WechatContactButton({
  platform,
  className,
  children = "联系博主",
  contactNotice,
  bankContact = false,
}: {
  platform: string;
  className?: string;
  children?: ReactNode;
  contactNotice?: string;
  bankContact?: boolean;
}) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button data-perk-action="contact" type="button" onClick={() => setOpen(true)} className={className}>
        {children}
      </button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className={`w-[90vw] max-w-sm max-h-[calc(100dvh-2rem)] overflow-y-auto rounded-2xl p-0 sm:rounded-2xl ${styles.dialogSurface}`}>
          <DialogHeader className="sr-only">
            <DialogTitle>{bankContact ? "个人微信二维码" : "微信联系二维码"}</DialogTitle>
          </DialogHeader>
          <div className={`p-6 text-center ${styles.dialogBody}`}>
            <div className={`mx-auto mb-3 h-11 w-11 ${styles.iconTile}`}>
              <MessageCircle className="h-5 w-5" />
            </div>
            <p className="text-base font-black text-slate-950 dark:text-white">
              {bankContact ? "添加 Wise Invest 个人微信" : "添加微信，获取专属开户支持"}
            </p>
            <DialogDescription className="mt-1 text-xs leading-5 text-slate-600 dark:text-slate-300">
              {bankContact ? `请扫码添加好友，备注「${platform}」。` : (
                <>扫码添加好友，发送「<span className="font-bold">{platform}</span>」即可获取开户协助。</>
              )}
            </DialogDescription>
            {contactNotice && (
              <p className={`mt-2 px-3 py-2 text-xs font-bold leading-5 ${styles.dialogNotice}`}>
                {contactNotice}
              </p>
            )}
            <div className="mx-auto mt-4 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-700" style={{ maxWidth: 260 }}>
              <WechatQrImage bankContact={bankContact} />
            </div>
            <p className="mt-3 text-xs leading-5 text-slate-600 dark:text-slate-300">
              {bankContact ? "保存后可用微信扫一扫从相册识别。" : "这张图片是 WiseInvest 微信咨询入口，用于获取开户支持和费率协助。"}
            </p>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
