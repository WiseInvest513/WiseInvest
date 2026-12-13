import { WealthPage, wealthMetadata, type WealthPageProps } from "../wealth-page";

export function generateMetadata({ searchParams }: WealthPageProps) {
  return wealthMetadata("mindset", searchParams);
}

export default function Page({ searchParams }: WealthPageProps) {
  return <WealthPage section="mindset" searchParams={searchParams} />;
}
