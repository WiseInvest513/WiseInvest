import { ToolFrame } from "../tool-frame";
import { TimeWealthMachine } from "@/components/tools/TimeWealthMachine";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "财富时光机 - Wise Invest",
  description: "时光倒流：看看如果X年前投资现在会有多少钱",
};

export default function TimeWealthMachinePage() {
  return (
    <ToolFrame wide>
      <TimeWealthMachine />
    </ToolFrame>
  );
}
