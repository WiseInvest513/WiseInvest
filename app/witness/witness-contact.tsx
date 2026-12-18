"use client";

import { WechatQrImage } from "@/components/wechat-qr-image";
import { useState } from "react";
import { MessageCircle, QrCode, ShieldCheck } from "lucide-react";
import styles from "./witness.module.css";

export function WitnessContact() {
  const [open, setOpen] = useState(false);
  const [failed, setFailed] = useState(false);
  return (
    <section id="contact" className={styles.contact}>
      <MessageCircle size={24} aria-hidden />
      <h2>个人微信咨询</h2>
      <p>添加 Wise Invest 个人微信，备注「见证开户」，说明所在城市和目标银行即可。</p>
      <button className={styles.gold} type="button" aria-expanded={open} aria-controls="witness-qr"
        onClick={() => { setOpen(!open); setFailed(false); }}>
        <QrCode size={17} aria-hidden />{open ? "收起二维码" : "查看个人微信二维码"}
      </button>
      <div hidden={!open} id="witness-qr">
        {open && (failed
          ? <p role="alert">二维码加载失败。可收起后重试，或从上方的银行官网查询网点。</p>
          : <>
            <WechatQrImage bankContact className={styles.qr} onError={() => setFailed(true)} />
            <p className={styles.scan}>请用微信扫一扫，或保存图片后从微信相册识别。</p>
          </>)}
      </div>
      <p className={styles.privacy}><ShieldCheck size={18} aria-hidden />请勿发送证件照片、账户余额、密码或验证码。申请材料只交银行指定渠道。</p>
    </section>
  );
}
