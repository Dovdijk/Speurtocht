/* Kerstkaart (avond) als SVG. Alleen nummers en gevonden namen, nooit toekomstige locaties. */
(function () {
  const PTS = [[34, 688], [62, 640], [170, 628], [290, 600], [305, 530], [190, 500], [75, 450], [165, 395], [300, 360], [250, 295], [115, 260], [195, 205], [295, 150]];

  function curve(pts) {
    if (pts.length < 2) return '';
    let d = 'M' + pts[0][0] + ',' + pts[0][1];
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
      const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
      const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
      d += ' C' + c1.map(n => n.toFixed(1)) + ' ' + c2.map(n => n.toFixed(1)) + ' ' + p2[0] + ',' + p2[1];
    }
    return d;
  }

  const DEFS = `
  <defs>
    <linearGradient id="nsky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0E2A20"/><stop offset="1" stop-color="#1E5B3A"/></linearGradient>
    <radialGradient id="glow"><stop offset="0" stop-color="#E8B33C" stop-opacity="0.85"/><stop offset="1" stop-color="#E8B33C" stop-opacity="0"/></radialGradient>
    <radialGradient id="fog"><stop offset="0" stop-color="#FFFFFF" stop-opacity="0.97"/><stop offset="1" stop-color="#FFFFFF" stop-opacity="0"/></radialGradient>
    <g id="tree"><rect x="-2.5" y="-2" width="5" height="7" fill="#6B4A2B"/><path d="M0,-38 L15,-14 L-15,-14 Z" fill="#26694F"/><path d="M0,-28 L18,0 L-18,0 Z" fill="#1F5A45"/><path d="M0,-38 L6,-29 L-6,-29 Z" fill="#FFFFFF"/><path d="M-13,-6 Q0,-1 13,-8" stroke="#E8B33C" stroke-width="1.5" fill="none"/><circle cx="-7" cy="-10" r="2.2" fill="#C0272D"/><circle cx="6" cy="-18" r="2.2" fill="#E8B33C"/><circle cx="9" cy="-5" r="2.2" fill="#C0272D"/><circle cx="-3" cy="-22" r="2" fill="#C0272D"/><path d="M0,-46 L2,-41 L7,-40 L3,-37 L4,-32 L0,-35 L-4,-32 L-3,-37 L-7,-40 L-2,-41 Z" fill="#E8B33C"/></g>
    <g id="elf"><path d="M-6,-15 L6,-15 L3,-29 Z" fill="#C0272D"/><circle cx="3" cy="-30" r="2.2" fill="#E8B33C"/><path d="M-9,-13 L-5,-11 M9,-13 L5,-11" stroke="#F2C9A0" stroke-width="3" stroke-linecap="round"/><circle cx="0" cy="-10" r="5.5" fill="#F2C9A0"/><path d="M-6,-15 L6,-15" stroke="#FFFFFF" stroke-width="2.5"/><path d="M-7,6 L-6,-5 L6,-5 L7,6 Z" fill="#2E7D4F"/><rect x="-7" y="-1" width="14" height="2" fill="#3B2A1A"/><rect x="-6" y="6" width="4" height="4" fill="#3B2A1A"/><rect x="2" y="6" width="4" height="4" fill="#3B2A1A"/></g>
    <g id="gift"><rect x="-8" y="-12" width="16" height="12" fill="#C0272D"/><rect x="-1.5" y="-12" width="3" height="12" fill="#E8B33C"/><rect x="-8" y="-8" width="16" height="3" fill="#E8B33C"/><path d="M0,-12 Q-6,-19 -5,-12 M0,-12 Q6,-19 5,-12" stroke="#E8B33C" stroke-width="2" fill="none"/></g>
    <g id="gift2"><rect x="-7" y="-11" width="14" height="11" fill="#1F5A45"/><rect x="-1.5" y="-11" width="3" height="11" fill="#FFFFFF"/><rect x="-7" y="-7" width="14" height="3" fill="#FFFFFF"/></g>
    <g id="cane"><path d="M0,0 L0,-22 Q0,-30 6,-30 Q12,-30 12,-24" stroke="#FFFFFF" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M0,0 L0,-22 Q0,-30 6,-30 Q12,-30 12,-24" stroke="#C0272D" stroke-width="5" fill="none" stroke-linecap="round" stroke-dasharray="3 4"/></g>
    <g id="house"><rect x="-14" y="-14" width="28" height="18" fill="#B5703A"/><path d="M-18,-14 L0,-30 L18,-14 Z" fill="#FFFFFF"/><rect x="-4" y="-6" width="8" height="10" fill="#7A4B2A"/><rect x="-11" y="-9" width="5" height="5" fill="#FFC857"/><rect x="6" y="-9" width="5" height="5" fill="#FFC857"/><circle cx="0" cy="-20" r="2.5" fill="#C0272D"/></g>
    <g id="snowman"><circle cx="0" cy="-8" r="9" fill="#FFFFFF" stroke="#D6E3EF" stroke-width="1.5"/><circle cx="0" cy="-22" r="6.5" fill="#FFFFFF" stroke="#D6E3EF" stroke-width="1.5"/><path d="M0,-22 L6,-21 L0,-20 Z" fill="#E07A2B"/><rect x="-5" y="-33" width="10" height="6" fill="#1A1A1A"/><rect x="-7" y="-28" width="14" height="2" fill="#1A1A1A"/><path d="M-6,-17 Q0,-14 6,-17" stroke="#C0272D" stroke-width="3" fill="none"/></g>
    <g id="santa">
      <ellipse cx="0" cy="2" rx="12" ry="3.5" fill="#00000033"/>
      <circle cx="-9" cy="-16" r="8" fill="#8B5A2B"/>
      <rect x="-6" y="-6" width="5" height="8" fill="#1A1A1A"/><rect x="1" y="-6" width="5" height="8" fill="#1A1A1A"/>
      <ellipse cx="0" cy="-15" rx="10" ry="12" fill="#C0272D"/>
      <rect x="-10" y="-14" width="20" height="3.5" fill="#1A1A1A"/><rect x="-2.5" y="-14.5" width="5" height="4.5" fill="#E8B33C"/>
      <rect x="-1.5" y="-26" width="3" height="11" fill="#FFFFFF"/>
      <circle cx="0" cy="-31" r="6.5" fill="#F2C9A0"/>
      <path d="M-6.5,-31 Q-7,-20 0,-19 Q7,-20 6.5,-31 Q3,-27 0,-28 Q-3,-27 -6.5,-31 Z" fill="#FFFFFF"/>
      <circle cx="0" cy="-30" r="1.6" fill="#E8968C"/>
      <path d="M-7,-35 L7,-35 L11,-46 Z" fill="#C0272D"/>
      <rect x="-8" y="-37" width="16" height="4" rx="2" fill="#FFFFFF"/>
      <circle cx="11.5" cy="-46.5" r="3" fill="#FFFFFF"/>
      <circle cx="11" cy="-16" r="3" fill="#FFFFFF"/>
    </g>
  </defs>`;

  const SCENERY = `
    <rect x="0" y="0" width="390" height="720" fill="url(#nsky)"/>
    <g fill="#FFFFFF"><circle cx="40" cy="40" r="1.6"/><circle cx="120" cy="70" r="1.2"/><circle cx="350" cy="30" r="1.4"/><circle cx="250" cy="20" r="1.2"/><circle cx="370" cy="110" r="1.5"/><circle cx="190" cy="40" r="1"/><circle cx="20" cy="120" r="1.3"/><circle cx="90" cy="20" r="1"/><circle cx="310" cy="80" r="1"/></g>
    <path d="M-20,740 L-20,230 Q100,145 195,152 Q300,160 410,220 L410,740 Z" fill="#F2F6FA"/>
    <path d="M-20,330 Q60,292 140,320 Q90,350 -20,360 Z" fill="#E1EAF3"/>
    <path d="M410,300 Q330,282 280,310 Q340,340 410,335 Z" fill="#E1EAF3"/>
    <path d="M-20,520 Q80,482 150,520 Q60,560 -20,555 Z" fill="#E8EFF6"/>
    <path d="M250,700 Q320,660 410,680 L410,740 Q330,730 250,700 Z" fill="#E8EFF6"/>
    <g fill="url(#glow)"><circle cx="45" cy="384" r="26"/><circle cx="345" cy="330" r="26"/><circle cx="30" cy="560" r="22"/><circle cx="362" cy="585" r="22"/><circle cx="366" cy="376" r="20"/><circle cx="140" cy="322" r="20"/></g>
    <use href="#tree" x="30" y="578"/><use href="#tree" x="50" y="596"/><use href="#tree" x="362" y="602"/><use href="#tree" x="342" y="624"/>
    <use href="#tree" x="22" y="432"/><use href="#tree" x="366" y="392"/><use href="#tree" x="28" y="332"/><use href="#tree" x="352" y="258"/>
    <use href="#tree" x="370" y="276"/><use href="#tree" x="140" y="338"/><use href="#tree" x="232" y="266"/><use href="#tree" x="160" y="690"/>
    <use href="#tree" x="125" y="578"/><use href="#tree" x="255" y="462"/><use href="#tree" x="370" y="700"/>
    <use href="#house" x="45" y="392"/><use href="#house" x="345" y="338"/>
    <use href="#snowman" x="350" y="468"/><use href="#snowman" x="150" y="455"/>
    <use href="#cane" x="345" y="530"/><use href="#cane" x="40" y="505"/><use href="#cane" x="160" y="300"/><use href="#cane" x="300" y="698"/>
    <use href="#gift" x="110" y="525"/><use href="#gift2" x="124" y="527"/><use href="#gift" x="330" y="300"/><use href="#gift2" x="65" y="570"/><use href="#gift" x="225" y="690"/><use href="#gift2" x="210" y="335"/>
    <use href="#elf" x="108" y="630"/><use href="#elf" x="235" y="535"/><use href="#elf" x="72" y="300"/><use href="#elf" x="338" y="212"/>
    <g transform="translate(55,190)">
      <path d="M-22,8 Q-26,8 -26,4 L-26,-6 L-16,-6 L-16,0 L12,0 L14,-8 L20,-8 L18,6 Q17,8 14,8 Z" fill="#C0272D"/>
      <path d="M-30,12 L22,12 Q28,12 28,6" stroke="#E8B33C" stroke-width="2.5" fill="none" stroke-linecap="round"/>
      <circle cx="-3" cy="-4" r="7" fill="#8B5A2B"/>
      <path d="M30,6 L46,6 L46,-2 L30,-2 Z" fill="#8B5A2B"/><path d="M46,-2 L52,-10 L56,-8 L50,0 Z" fill="#8B5A2B"/>
      <path d="M52,-10 L50,-18 M53,-10 L58,-17 M33,6 L33,12 M43,6 L43,12" stroke="#8B5A2B" stroke-width="2"/>
    </g>
    <g transform="translate(34,700)"><rect x="-2" y="-30" width="3" height="30" fill="#6B4A2B"/><path d="M1,-30 L22,-24 L1,-18 Z" fill="#C0272D"/></g>`;

  function cabinet(n, x, y, col, mode) {
    // mode: done | next | closed
    const big = mode === 'next';
    const s = big ? 1.15 : 1;
    let g = `<g transform="translate(${x},${y + 8}) scale(${s})">`;
    if (mode === 'next') g = `<circle cx="${x}" cy="${y - 10}" r="30" fill="url(#glow)" class="pulse"/><ellipse cx="${x}" cy="${y + 7}" rx="24" ry="8" fill="none" stroke="#E8B33C" stroke-width="3" stroke-dasharray="5 4"/>` + g;
    g += `<rect x="-13" y="-32" width="26" height="30" rx="3" fill="${col}"/><rect x="-15" y="-35" width="30" height="7" rx="3.5" fill="#FFFFFF"/>`;
    if (mode === 'done') {
      g += `<rect x="-9" y="-26" width="18" height="20" rx="2" fill="#FFD86B"/><path d="M-9,-26 L-17,-23 L-17,-3 L-9,-6 Z" fill="${col}" stroke="#E8B33C" stroke-width="1.5"/><path d="M-5,-16 L-1,-12 L6,-20" stroke="${col === '#9E1B1F' ? '#1F4D3A' : '#9E1B1F'}" stroke-width="2.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
    } else {
      g += `<rect x="-9" y="-26" width="18" height="20" rx="2" fill="${col}" stroke="#E8B33C" stroke-width="2"/><text x="0" y="-11" text-anchor="middle" font-size="${n > 9 ? 11 : 12}" font-weight="700" fill="#FFF6E6">${n}</text><circle cx="0" cy="-38" r="3" fill="#E8B33C"/>`;
    }
    return g + '</g>';
  }

  function herberg(found, total) {
    const [x, y] = PTS[total];
    const revealed = found >= total;
    let g = `<g transform="translate(${x},${y + 10})">`;
    g += `<circle cx="0" cy="-58" r="${revealed ? 40 : 26}" fill="url(#glow)"/><path d="M0,-72 L4,-62 L15,-60 L6,-54 L9,-43 L0,-49 L-9,-43 L-6,-54 L-15,-60 L-4,-62 Z" fill="#E8B33C"/>`;
    g += `<g transform="scale(1.4)"><use href="#house"/></g>`;
    if (!revealed) {
      g += `<ellipse cx="0" cy="-12" rx="50" ry="30" fill="url(#fog)"/><circle cx="0" cy="-12" r="13" fill="#FFFFFF" stroke="#9E1B1F" stroke-width="2" stroke-dasharray="3 3"/><text x="0" y="-7" text-anchor="middle" font-size="14" font-weight="700" fill="#9E1B1F">?</text>`;
    } else {
      g += `<rect x="-30" y="14" width="60" height="20" rx="10" fill="#E8B33C"/><text x="0" y="28" text-anchor="middle" font-size="11" font-weight="700" fill="#2A1A14">Eindpunt</text>`;
    }
    return g + '</g>';
  }

  function santaPos(found) { const p = PTS[Math.min(found, PTS.length - 1)]; return [p[0] - 24, p[1] + 6]; }

  window.KerstKaart = {
    render(found, total) {
      const doneD = curve(PTS.slice(0, found + 1));
      const restD = curve(PTS.slice(found));
      const allD = curve(PTS);
      let m = '';
      for (let i = 1; i < total; i++) {
        const [x, y] = PTS[i];
        const col = i % 2 ? '#9E1B1F' : '#1F4D3A';
        m += cabinet(i, x, y, col, i <= found ? 'done' : (i === found + 1 ? 'next' : 'closed'));
      }
      const [sx, sy] = santaPos(found);
      return `<svg viewBox="0 0 390 720" preserveAspectRatio="xMidYMax meet" role="img" aria-label="Kerstkaart: ${found} van ${total} deurtjes open" font-family="Inter, sans-serif">
        ${DEFS}${SCENERY}
        <path d="${allD}" fill="none" stroke="#DCE6F0" stroke-width="20" stroke-linecap="round"/>
        <path d="${allD}" fill="none" stroke="#FFFFFF" stroke-width="14" stroke-linecap="round"/>
        <path d="${restD}" fill="none" stroke="#B9A88E" stroke-width="2.5" stroke-dasharray="1 7" stroke-linecap="round"/>
        ${found > 0 ? `<path d="${doneD}" fill="none" stroke="#C0272D" stroke-width="6" stroke-linecap="round"/><path d="${doneD}" fill="none" stroke="#FFFFFF" stroke-width="6" stroke-dasharray="5 7"/>` : ''}
        ${herberg(found, total)}
        ${m}
        <g id="santa-pos" style="transform: translate(${sx}px, ${sy}px)"><use href="#santa"/><g transform="translate(0,-60)"><rect x="-26" y="-8" width="52" height="18" rx="9" fill="#1F4D3A"/><text x="0" y="5" text-anchor="middle" font-size="11" font-weight="700" fill="#FFFFFF">Jullie</text></g></g>
      </svg>`;
    },
    santaPos
  };
})();
