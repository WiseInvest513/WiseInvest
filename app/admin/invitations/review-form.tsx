"use client";

import { useActionState } from "react";
import { processWithdrawal } from "./actions";
import styles from "../../account/invitations/invitations.module.css";

export function ReviewForm({ withdrawalId }: { withdrawalId: string }) {
  const [message, formAction, pending] = useActionState(processWithdrawal, "");
  return (
    <details className={styles.details}>
      <summary className={styles.summary}>处理这笔提现申请</summary>
      <form action={formAction} className={styles.stack}>
        <input type="hidden" name="withdrawalId" value={withdrawalId} />
        <label className={styles.stack}>
          <span className={styles.sub}>处理结果</span>
          <select className={styles.input} name="decision" required defaultValue="">
            <option value="" disabled>请选择处理结果</option>
            <option value="SETTLED">已完成人工付款，登记结算</option>
            <option value="REJECTED">退回申请</option>
          </select>
        </label>
        <label className={styles.stack}>
          <span className={styles.sub}>给申请人的说明（可填结算凭证编号或退回原因）</span>
          <input className={styles.input} name="note" maxLength={500} />
        </label>
        <div><button className={styles.button} type="submit" disabled={pending}>
          {pending ? "正在保存…" : "保存处理结果"}
        </button></div>
        {message && <p role="status" className={styles.notice}>{message}</p>}
      </form>
    </details>
  );
}
