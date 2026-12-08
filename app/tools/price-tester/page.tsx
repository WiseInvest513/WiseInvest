import { ToolFrame, ToolHeading } from "../tool-frame";
import PriceTester from "@/components/tools/PriceTester";

export default function PriceTesterPage() {
  return (
    <ToolFrame>
      <ToolHeading title="价格服务测试工具" />
      <PriceTester />
    </ToolFrame>
  );
}
