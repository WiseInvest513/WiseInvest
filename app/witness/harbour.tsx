import styles from "./witness.module.css";

// A small, static Victoria Harbour engraving. Reuse the skyline for the water
// reflection and tile window patterns instead of drawing individual windows.
export function Harbour() {
  return (
    <svg className={styles.harbour} viewBox="0 0 720 324" aria-hidden="true" focusable="false" fill="none">
      <defs>
        <radialGradient id="wh-dusk">
          <stop stopColor="#C79F62" stopOpacity=".36" />
          <stop offset=".58" stopColor="#59718B" stopOpacity=".2" />
          <stop offset="1" stopColor="#254667" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="wh-glass" x2="1" y2=".12">
          <stop stopColor="#122A44" />
          <stop offset=".65" stopColor="#274361" />
          <stop offset="1" stopColor="#0F263E" />
        </linearGradient>
        <linearGradient id="wh-water" x2="0" y2="1">
          <stop stopColor="white" />
          <stop offset="1" />
        </linearGradient>
        <mask id="wh-reflections"><rect y="251" width="720" height="72" fill="url(#wh-water)" /></mask>
        <linearGradient id="wh-coast">
          <stop stopColor="white" stopOpacity="0" />
          <stop offset=".12" stopColor="white" />
          <stop offset=".87" stopColor="white" />
          <stop offset="1" stopColor="white" stopOpacity="0" />
        </linearGradient>
        <mask id="wh-edges"><rect width="720" height="324" fill="url(#wh-coast)" /></mask>
        <clipPath id="wh-brand"><rect x="595" y="12" width="108" height="29.5" rx="5.9" /></clipPath>
        <pattern id="wh-windows" width="13" height="16" patternUnits="userSpaceOnUse">
          <path d="M1 1h2m3 0h2m2 0h2M1 9h2m3 0h2m2 0h2M1 13h2m7-8h2" stroke="#7E96A9" strokeWidth=".8" />
          <path d="M1 5h2m3 8h2m2 0h2" stroke="#FFDA8F" strokeWidth="1.45" />
        </pattern>
        <pattern id="wh-flutes" width="5" height="16" patternUnits="userSpaceOnUse">
          <path d="M1 0v16m2-16v16" stroke="#A1B6C4" strokeWidth=".45" />
          <path d="M1 2v5m2 3v3" stroke="#F0C883" strokeWidth=".7" />
        </pattern>
        <pattern id="wh-ripple" width="71" height="11" patternUnits="userSpaceOnUse">
          <path d="M0 1h30m9 0h8M10 4h13m5 0h37M4 8h12m20 0h17m4 0h14" stroke="#A1B9C6" strokeWidth=".6" opacity=".55" />
          <path d="M49 1h10M18 8h7m32-2h8" stroke="#F8D699" strokeWidth=".85" />
        </pattern>
        <path id="wh-spire" d="M0 -5V5M-5 0H5" stroke="#FADCA4" strokeWidth=".9" />
        <path id="wh-hills" d="M0 211Q57 208 83 188L98 185 128 170 141 172 154 159 161 160 181 141 214 140 231 147 261 142 295 149 326 164 355 150 390 165 407 162 421 164 452 153 482 152 506 142 529 144 543 138 554 140 576 133 583 126 600 127 629 147 643 145 651 151 696 164 720 169" />
      </defs>
      <g mask="url(#wh-edges)">
        <ellipse cx="407" cy="195" rx="378" ry="221" fill="url(#wh-dusk)" />
        <g stroke="#CFB27B" strokeWidth=".65">
          <circle cx="384" cy="210" r="198" opacity=".22" />
          <circle cx="384" cy="210" r="187" strokeDasharray="1 6" opacity=".6" />
          <path d="M22 192Q355 -35 706 128M99 102Q291 28 659 143" opacity=".38" />
          <path d="M179 66h42m-16-4h42m249 24h67m-31-5h50M70 155h64m485-53h42" opacity=".5" />
        </g>
        <g fill="#FBD291">
          <circle cx="523" cy="66" r="3" /><circle cx="201" cy="131" r="3" />
          <circle cx="523" cy="66" r="7" opacity=".18" /><circle cx="201" cy="131" r="7" opacity=".18" />
          <circle cx="306" cy="45" r="1.5" /><circle cx="422" cy="69" r="1.25" />
          <circle cx="567" cy="112" r="1" /><circle cx="120" cy="98" r="1" />
          <use href="#wh-spire" x="386" y="36" /><use href="#wh-spire" x="160" y="120" />
          <use href="#wh-spire" x="650" y="75" />
        </g>
        <g stroke="#BFA882" strokeWidth=".75" opacity=".49">
          {[0, 5, 11, 18, 27].map(y => <use key={y} href="#wh-hills" y={y} opacity={1 - y / 33} />)}
        </g>
        <g id="wh-island" strokeLinejoin="round" stroke="#DABB87" strokeWidth=".85">
          <path fill="#142F4B" d="M0 249V223h45v-7h9v-7h13v13h16v-31h17v27h19v-11h20v-15h20v7h19v-32h34v12h20v-28h14v47h18v-8h35v18h16v-54h20v52h24v-32h18v10h33v-33h23v40h23v-21h21v12h22v-30h24v34h21v-47h17v49h19v-24h15v23h19v-9h17v-23h28v28h18v-13h22v15h22v-22h25v87H0Z" opacity=".65" />
          <g fill="url(#wh-glass)">
            <path d="M99 245v-44h8v-7h20v51m9 0v-66l26-11v77m9 0v-44h17v-9h17v53m7 0v-78h5v-12h23v90m6 0v-46h31v46m55 0v-70l29-16v86m93 0v-62h34v62m62 0V124l42 12v109m8 0v-72h8v-12h22v84m10 0v-56h25v56m19 0v-33h21v33" />
            <path d="M280 246V96q1-28 10-44h27q9 16 10 44v150Z" />
            <path d="M272 246V114q0-15 8-29v161m47 0V85q8 14 8 29v132M293 52v-9h21v9M286 67h35m-39 9h43m-45 11h47m-47 46h47m-47 3h47m-47 46h47" />
            <path d="M376 245v-99l31-26V79l32 25v141Z" />
            <path d="M476 245V132l24-38 24 38v113m-48-113h48m-24 0V64m-6 41V91h12v14m-24 26v114m36 0V131" />
          </g>
          <path fill="url(#wh-flutes)" stroke="none" d="M282 91h43v130h-43zm5-20h32v19h-32zm192 66h42v85h-42zm73-10 37 11v87h-37z" />
          <path fill="url(#wh-windows)" stroke="none" d="M100 202h26v38h-26zm39-21 21-10v67h-21zm34 23h29v31h-29zm42-35h23v67h-23zm35 32h23v37h-23zm85-23 24-14v74h-24zm44-30 30-25v106h-30zm32-61 25 21v121h-25zm118 104h18v50h-18zm75-15h24v61h-24zm38 15h20v47h-20z" />
          <path stroke="#FBE1AA" strokeWidth="1.8" d="M375 244l64-55-63-43 63-42m-32-25v164m32-139-32-25v42l32 25-63 43 63 55" />
          <path d="M411 82V47m7 40V53m-28 84-1 96m36-121v117m49-90h52m-50 23h48m-48 27h48m-48 4h48M138 186l22-9m-22 16 22-9m393-47 37 11m-37-4 37 11m-37 40 37 11" />
          <path d="M5 248v-6h49v-12h43v10h31v-8h65v-7h87v9h36v-12h30v7h29v6h54v-12h48v12h18v-16h65v12h50v-7h28v13h49v6h33v5Z" fill="#14273D" />
          <path d="M17 246h680m-626-4h33m39-4h48m10-7h67m48 1h33m92-3h33m24-4h60m-60 5h60m12 8h35m9-4h23" strokeWidth="2" strokeDasharray="2 3" />
          <g transform="translate(220 218)" stroke="#EBC880">
            <circle r="27" fill="#10253F" /><circle r="24" />
            {Array.from({ length: 12 }, (_, i) => <g key={i} transform={"rotate(" + i * 15 + ")"}>
              <path d="M0 -26V26" strokeWidth=".6" /><circle cy="-27" r="1" /><circle cy="27" r="1" />
            </g>)}
            <path d="M-10 29 0 0 11 29" strokeWidth="2" /><circle r="3" fill="#EFD9A6" />
          </g>
          <path d="M18 249H714" stroke="#FFDC94" strokeWidth="1.5" />
        </g>
        <g mask="url(#wh-reflections)">
          <use href="#wh-island" transform="translate(0 340) scale(1 -.36)" opacity=".38" />
          <path d="M0 251h720v65H0z" fill="url(#wh-ripple)" opacity=".75" />
          <path d="M276 255h68m-56 6h39m-30 7h20m64-15h61m-36 5h18m48-4h73m-49 6h15M148 278h108m-85 10h51" stroke="#FBD795" />
        </g>
        <g transform="translate(108 258)" stroke="#F2D19B" fill="#10233D" strokeWidth="1">
          <path d="M-26-4Q7 2 52-6l-9 10h-57Z" /><path d="M-12-4V-47M9-2v-62M33-6v-33" />
          <path d="M8-61q-30 16-23 52l24 1ZM-13-46q-22 13-15 35l14 1Zm45 8Q11-30 15-10l18-2Z" fill="#B68248" />
          <path d="m-4-50 12 3m-19 7 19 4m-23 6 23 3m-24 7 24 2m-35-9 13 3m34-3 12 1m-15 7h15" />
        </g>
      </g>
      <image href="/images/brand/wise-invest-signature.png" x="595" y="12" width="108" height="29.5" clipPath="url(#wh-brand)" />
    </svg>
  );
}
