import { a7sQueue, a7sScriptProps } from "@/lib/a7s-browser";

export function A7sScripts() {
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: a7sQueue }} />
      <script {...a7sScriptProps} />
    </>
  );
}
