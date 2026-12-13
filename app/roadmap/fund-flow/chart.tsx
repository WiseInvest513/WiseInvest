import type { Ref } from "react";
import { Route as RouteIcon } from "lucide-react";
import { groups, groupIds, routes, stages, type Route, type Group, type Step } from "./routes";

const W = 1240;
const left = 126;
const gap = 84;
const stepWidth = 208;
const pitch = stepWidth + gap;
const rowHeight = 80;
const xAt = (i: number) => left + i * pitch;
const titleStyle = { fontWeight: 700, letterSpacing: 0.1 };
const light = { paper: "#fff", ink: "#172643", muted: "#556780", faint: "#e5ebf4", canvas: "#f7f9fe", note: "#3f516c" };
const night = { paper: "#1c2536", ink: "#eef4ff", muted: "#bbc9df", faint: "#384358", canvas: "#151c2a", note: "#c7d6ec" };

function colors(group: Group, dark: boolean) {
  const { ink, line, tint, border } = groups[group];
  return dark ? { ink: border, line: border, tint: ink + "42", border: line } : { ink, line, tint, border };
}

export function Mark({ mark, size = 34 }: { mark: Step["mark"]; size?: number }) {
  if (typeof mark === "string") {
    return <image href={`/images/capital-flow/${mark}.jpeg`} width={size} height={size} preserveAspectRatio="xMidYMid slice" />;
  }
  const Icon = mark;
  return <Icon width={size * .62} height={size * .62} x={size * .19} y={size * .19} strokeWidth={2} />;
}

type ChartProps = {
  filter: Group | "all";
  focusId?: string;
  reversed: boolean;
  onChoose?: (route: Route) => void;
  posterRef?: Ref<SVGSVGElement>;
  dark?: boolean;
};

// One coordinate system for the interactive map, the focused view and the downloaded poster.
export function Chart({ filter, focusId, reversed, onChoose, posterRef, dark = false }: ChartProps) {
  const poster = !!posterRef;
  const p = dark ? night : light;
  const id = poster ? "fund-print" : "fund-ui";
  const all = filter === "all";
  const displayed = routes.filter(route => all || route.group === filter);
  const header = poster ? 100 : 0;
  const investmentStart = routes.findIndex(route => route.group === "fund");
  const yAt = (i: number) => header + 92 + i * rowHeight + (all && i >= investmentStart ? 38 : 0);
  const split = yAt(investmentStart - 1) + rowHeight / 2;
  const bottom = yAt(displayed.length - 1) + 48;
  const height = bottom + (poster ? 56 : 0);
  const branch = displayed.length > 1 && displayed[0].group === "outbound";
  const forkY = (yAt(0) + yAt(1)) / 2;

  function node(s: Step, i: number, y: number, group: Group) {
    const c = colors(group, dark);
    const goal = i === 3;
    return <g key={i} transform={`translate(${xAt(i)} ${y - 32})`}>
      <rect width={stepWidth} height="64" rx="12" fill={goal ? c.tint : p.paper} stroke={goal ? c.border : p.faint} strokeWidth="1.35" />
      <g transform="translate(13 14)" color={c.ink}>
        <rect width="36" height="36" rx="10" fill={goal ? p.paper : c.tint} />
        <g clipPath={`url(#${id}-badge)`}><Mark mark={s.mark} size={36} /></g>
      </g>
      <text x="59" y="27" fontSize="16" fill={goal ? c.ink : p.ink} {...titleStyle}>{s.title}</text>
      <text x="59" y="48" fontSize="13" fill={p.muted}>{s.caption}</text>
    </g>;
  }

  function arrow(label: string, i: number, y: number, group: Group, back?: string) {
    const { line, ink } = colors(group, dark);
    const start = xAt(i) + stepWidth;
    const end = xAt(i + 1);
    const fork = branch && group === "outbound" && i === 0;
    const direction = y < forkY ? -1 : 1;
    const bend = fork
      ? `M${start} ${forkY} h6 q10 0 10 ${10 * direction} V${y - 10 * direction} q0 ${10 * direction} 10 ${10 * direction}`
      : `M${start} ${y}`;
    return <g key={i} fontSize="12.5" textAnchor="middle" fontWeight="600" fill={ink}>
      <g transform={back ? "translate(0 -7)" : undefined}>
        <path d={bend + " H" + (end - 6)} stroke={line} strokeWidth="2" fill="none" />
        <path d={`M${end - 9} ${y - 4.5}l9 4.5 -9 4.5Z`} fill={line} />
        <text x={(start + end) / 2 + (fork ? 8 : 0)} y={y - 8}>{label}</text>
      </g>
      {back && <>
        <path d={`M${end} ${y + 7}H${start + 6}`} fill="none" strokeDasharray="4 3" strokeWidth="1.7" stroke={line} />
        <path d={`M${start + 9} ${y + 2.5}l-9 4.5 9 4.5Z`} fill={line} />
        <text x={(start + end) / 2} y={y + 24}>{back}</text>
      </>}
    </g>;
  }

  return <svg ref={posterRef} xmlns="http://www.w3.org/2000/svg" viewBox={`0 0 ${W} ${height}`} width={W} height={height}
    data-poster={poster || undefined} role={poster ? "img" : "group"} aria-label="资金出入地图，按用途查看办理渠道、收款去向和核对方式"
    fontFamily={'"PingFang SC","Microsoft YaHei","Noto Sans CJK SC",sans-serif'}>
    <defs>
      <clipPath id={`${id}-badge`}><rect width="36" height="36" rx="10" /></clipPath>
      <clipPath id={`${id}-sign`}><rect x="1028" y="23" width="184" height="50.27" rx="10" /></clipPath>
    </defs>
    <rect width={W} height={height} fill={p.paper} />
    {poster && <>
      <rect x="26" y="23" width="54" height="54" rx="15" fill="#3757c2" />
      <RouteIcon x="38" y="35" width="30" height="30" color="#fff" />
      <text x="96" y="46" fill={p.ink} fontSize="29" {...titleStyle}>资金出入地图</text>
      <text x="97" y="73" fontSize="15" fill={p.muted}>按用途看资金从哪里来、转到哪里，以及最后要核对什么。</text>
      <image href="/images/brand/wise-invest-signature.png" x="1028" y="23" width="184" height="50.27" clipPath={`url(#${id}-sign)`} />
    </>}
    <g transform={`translate(0 ${header})`}>
      <path d="M0 49H1240" stroke={p.faint} />
      <text x="60" y="31" textAnchor="middle" fontWeight="600" fontSize="14" fill={p.muted}>资金用途</text>
      {stages.map((name, i) => <g key={name} transform={`translate(${xAt(i) + 50} 0)`}>
        <text x="0" y="31" fill={p.muted} fontSize="13" fontWeight="600">0{i + 1}</text>
        <text x="26" y="32" fill={p.ink} fontSize="16" {...titleStyle}>{name}</text>
      </g>)}
    </g>
    <rect y={header + 50} width={W} height={bottom - header - 50} fill={p.canvas} />
    {all && <g>
      <path d={`M22 ${yAt(1) + 40}H1218`} stroke={p.faint} />
      <rect y={split} width={W} height="38" fill={p.paper} />
      <path d={`M0 ${split}H1240 M0 ${split + 38}H1240`} stroke={p.faint} />
      <text x="24" y={split + 24} fill={p.ink} fontSize="14" fontWeight="700">投资路线</text>
      <text x="104" y={split + 24} fill={p.note} fontSize="13.5">以下各有独立起点。个人生活、留学购汇不能转作境外证券投资。</text>
      <path d={`M972 ${split + 19}h30`} stroke={p.muted} strokeWidth="1.5" strokeDasharray="4 3" />
      <text x="1010" y={split + 24} fontSize="13.5" fill={p.muted}>虚线表示资金返回的方向</text>
    </g>}
    {groupIds.map(group => {
      const first = displayed.findIndex(r => r.group === group);
      if (first < 0) return null;
      const rows = displayed.filter(r => r.group === group).length;
      const c = colors(group, dark);
      const Icon = groups[group].icon;
      return <g key={group} transform={`translate(16 ${yAt(first) - 32})`} color={c.ink}>
        <rect width="88" height={64 + (rows - 1) * rowHeight} rx="12" fill={c.tint} />
        <g transform={`translate(0 ${(rows - 1) * rowHeight / 2})`}>
          <Icon x="33" y="10" width="22" height="22" />
          <text x="44" y="51" textAnchor="middle" fontSize="14.5" fill={c.ink} {...titleStyle}>{groups[group].title}</text>
        </g>
      </g>;
    })}
    {branch && node(displayed[0].steps[0], 0, forkY, "outbound")}
    {displayed.map((route, row) => {
      const y = yAt(row);
      const choice = reversed && route.id === focusId && route.reversal ? route.reversal : route;
      const c = colors(route.group, dark);
      const skipFirst = branch && route.group === "outbound";
      return <g key={route.id} role={poster ? undefined : "button"} tabIndex={poster ? undefined : 0}
        aria-label={poster ? undefined : route.purpose} aria-pressed={poster ? undefined : route.id === focusId}
        onClick={() => onChoose?.(route)} onKeyDown={e => {
          if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onChoose?.(route); }
        }}>
        <rect x={skipFirst ? xAt(1) - 6 : left - 6} y={y - 37} width={skipFirst ? 1096 - pitch : 1096}
          height="74" rx="15" fill={c.tint} stroke={c.line} strokeWidth="1.5" opacity={focusId === route.id ? 1 : 0} />
        {choice.actions.map((action, i) => arrow(action, i, y, route.group, all && i < 2 ? route.reversal?.actions[1 - i] : undefined))}
        {choice.steps.map((s, i) => skipFirst && !i ? null : node(s, i, y, route.group))}
      </g>;
    })}
    {poster && <text x="24" y={bottom + 33} fill={p.note} fontSize="13.5">
      路线示意 · 银行和平台仅为示例。请按实际用途核实身份、账户资格、支持币种与费用，到账以收款方的记录为准。
    </text>}
  </svg>;
}
