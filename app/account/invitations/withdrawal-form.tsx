"use client";

import { useActionState } from "react";
import { requestWithdrawal } from "./actions";
import styles from "./invitations.module.css";

export function WithdrawalForm({ requestKey, currency }: { requestKey: string; currency: string }) {
  const [result, formAction, pending] = useActionState(requestWithdrawal, "");
  return (
    <form action={formAction}>
      <input type="hidden" name="currency" value={currency} />
      <input type="hidden" name="requestKey" value={requestKey} />
      <button type="submit" className={styles.button} disabled={pending}>
        {pending ? "正在提交…" : "申请提现"}
      </button>
      {result && <p role="status" className={styles.notice}>{result}</p>}
    </form>
  );
}
