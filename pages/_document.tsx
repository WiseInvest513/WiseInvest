import { Head, Html, Main, NextScript } from "next/document";
import { A7sScripts } from "@/components/a7s-scripts";

export default function Document() {
  return (
    <Html lang="zh-CN">
      <Head><A7sScripts /></Head>
      <body>
        <Main />
        <NextScript />
      </body>
    </Html>
  );
}
