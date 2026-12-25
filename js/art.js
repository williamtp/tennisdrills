/* Animated SVG illustrations (SMIL, no external files). art(key) -> svg string */
(function () {
  const SH = '0 -68'; // shoulder pivot (relative to the kid's feet)

  function rot(values, keyTimes, dur, extra = '') {
    return `<animateTransform attributeName="transform" type="rotate" values="${values.map(v => v + ' ' + SH).join(';')}"` +
      (keyTimes ? ` keyTimes="${keyTimes.join(';')}"` : '') + ` dur="${dur}s" repeatCount="indefinite" ${extra}/>`;
  }
  function move(values, keyTimes, dur, extra = '') {
    return `<animateTransform attributeName="transform" type="translate" values="${values.join(';')}"` +
      (keyTimes ? ` keyTimes="${keyTimes.join(';')}"` : '') + ` dur="${dur}s" repeatCount="indefinite" ${extra}/>`;
  }
  function path(values, keyTimes, dur, extra = '') {
    return `<animateMotion values="${values.join(';')}"` + (keyTimes ? ` keyTimes="${keyTimes.join(';')}"` : '') +
      ` dur="${dur}s" repeatCount="indefinite" ${extra}/>`;
  }
  function blink(values, keyTimes, dur, extra = '') {
    return `<animate attributeName="opacity" calcMode="discrete" values="${values.join(';')}" keyTimes="${keyTimes.join(';')}" dur="${dur}s" repeatCount="indefinite" ${extra}/>`;
  }
  const ball = (inner, x = 0, y = 0) => `<circle cx="${x}" cy="${y}" r="6" class="ball">${inner || ''}</circle>`;

  /* The little player. x = feet position. */
  function kid(x, o = {}) {
    const flat = o.flat;
    const racquet = o.noRacquet ? (o.handBall ? `<circle cx="23" cy="-62" r="6" class="ball">${o.handBall}</circle>` : '') :
      `<line x1="20" y1="-62" x2="31" y2="-62" class="rq-h"/>` +
      (flat ? `<ellipse cx="43" cy="-62" rx="12" ry="3" class="rq"/>` : `<ellipse cx="43" cy="-62" rx="12" ry="9" class="rq"/>` +
        `<line x1="34" y1="-62" x2="52" y2="-62" class="rq-s"/><line x1="43" y1="-70" x2="43" y2="-54" class="rq-s"/>`) +
      (o.ballOnRacquet ? `<circle cx="43" cy="-71" r="6" class="ball"/>` : '');

    let rightArm, leftArm;
    if (o.arms === 'up') {
      rightArm = `<line x1="0" y1="-68" x2="22" y2="-102" class="limb"/>`;
      leftArm = `<line x1="0" y1="-68" x2="-22" y2="-102" class="limb"/>`;
    } else if (o.arms === 'catch') {
      rightArm = `<line x1="0" y1="-68" x2="19" y2="-57" class="limb"/>`;
      leftArm = `<line x1="0" y1="-67" x2="17" y2="-53" class="limb back"/>`;
    } else {
      rightArm = `<g>${o.arm || ''}<line x1="0" y1="-68" x2="20" y2="-62" class="limb"/>` +
        (o.twoHands ? `<line x1="0" y1="-66" x2="19" y2="-61" class="limb back"/>` : '') + racquet + `</g>`;
      leftArm = o.twoHands ? '' : `<g>${o.leftArm || ''}<line x1="0" y1="-68" x2="-14" y2="-52" class="limb back"/></g>`;
    }

    return `<g transform="translate(${x},160)${o.flip ? ' scale(-1,1)' : ''}"><g>${o.body || ''}
      <circle cx="-13" cy="-91" r="6.5" class="hair"/>
      ${leftArm}
      <line x1="0" y1="-42" x2="-10" y2="-2" class="limb"/><line x1="0" y1="-42" x2="10" y2="-2" class="limb"/>
      <ellipse cx="-12" cy="-1" rx="6" ry="3" class="shoe"/><ellipse cx="12" cy="-1" rx="6" ry="3" class="shoe"/>
      <path d="M-9 -73 Q0 -78 9 -73 L13 -38 Q0 -34 -13 -38 Z" class="shirt"/>
      <circle cx="0" cy="-87" r="13" class="skin"/>
      <path d="M-13 -89 Q-12 -103 2 -101 Q12 -99 13 -90 Q4 -95 -13 -89 Z" class="hair"/>
      <path d="M-4 -99 Q6 -104 18 -96 L13 -93 Z" class="visor"/>
      <circle cx="-3" cy="-87" r="1.6" class="eye"/><circle cx="6" cy="-87" r="1.6" class="eye"/>
      <circle cx="-6" cy="-82" r="2.2" class="cheek"/><circle cx="9" cy="-82" r="2.2" class="cheek"/>
      <path d="M-2 -81 Q2 -77 6 -81" class="smile"/>
      ${rightArm}
    </g></g>`;
  }

  const cone = (x) => `<path d="M${x - 8} 160 L${x} 140 L${x + 8} 160 Z" class="cone"/><rect x="${x - 10}" y="158" width="20" height="3" rx="1" class="cone"/>`;
  const net = (x) => `<rect x="${x - 2}" y="128" width="4" height="32" class="post"/>` +
    Array.from({ length: 6 }, (_, i) => `<line x1="${x}" y1="${131 + i * 5}" x2="${x}" y2="${133 + i * 5}" class="mesh"/>`).join('') +
    `<line x1="${x}" y1="128" x2="${x}" y2="160" class="netline"/>`;

  function frame(inner, o = {}) {
    return `<svg viewBox="0 0 300 180" class="art" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="animated drill picture">
      <rect width="300" height="180" class="sky"/>
      <circle cx="262" cy="30" r="14" class="sun"/>
      <rect y="160" width="300" height="20" class="court"/><line x1="0" y1="161" x2="300" y2="161" class="courtline"/>
      ${inner}</svg>`;
  }

  /* Forehand-style swing: back (150) -> contact (10) -> finish (-120) -> back down behind (-210 == 150) */
  const SWING = [[150, 150, 10, -120, -120, -210], [0, 0.35, 0.5, 0.62, 0.85, 1]];

  const scenes = {
    bounceup: () => kid(110, { flat: true, arm: rot([0, -6, 0], [0, 0.5, 1], 1) }) +
      ball(`<animate attributeName="cy" values="89;35;89" keyTimes="0;0.5;1" calcMode="spline" keySplines="0.2 0.6 0.4 1;0.6 0 0.8 0.4" dur="1s" repeatCount="indefinite"/>`, 153, 89),

    dribble: () => kid(110, { flat: true, arm: rot([0, 5, 0], [0, 0.15, 1], 0.9) }) +
      ball(`<animate attributeName="cy" values="107;154;107" keyTimes="0;0.5;1" calcMode="spline" keySplines="0.4 0 1 1;0 0 0.6 1" dur="0.9s" repeatCount="indefinite"/>`, 153, 107),

    balance: () => cone(25) + cone(275) +
      kid(150, { flat: true, ballOnRacquet: true, body: move(['-95 0', '75 0', '-95 0'], null, 6) }),

    forehand: () => net(240) + kid(100, { arm: rot(SWING[0], SWING[1], 2) }) +
      ball(path(['300,50', '250,90', '205,154', '175,125', '140,105', '200,70', '260,45', '300,40'],
        [0, 0.12, 0.3, 0.4, 0.5, 0.6, 0.72, 1], 2) + blink([1, 0], [0, 0.72], 2)),

    backhand: () => `<g transform="translate(300,0) scale(-1,1)">` + net(240) +
      kid(100, { twoHands: true, arm: rot(SWING[0], SWING[1], 2) }) +
      ball(path(['300,50', '250,90', '205,154', '175,125', '140,105', '200,70', '260,45', '300,40'],
        [0, 0.12, 0.3, 0.4, 0.5, 0.6, 0.72, 1], 2) + blink([1, 0], [0, 0.72], 2)) + `</g>`,

    wall: () => `<rect x="272" y="40" width="28" height="120" class="wall"/>` +
      Array.from({ length: 6 }, (_, i) => `<line x1="272" y1="${60 + i * 20}" x2="300" y2="${60 + i * 20}" class="brick"/>`).join('') +
      kid(100, { arm: rot(SWING[0], SWING[1], 2) }) +
      ball(path(['266,85', '225,154', '180,120', '140,105', '205,92', '266,85', '266,85'],
        [0, 0.28, 0.4, 0.5, 0.62, 0.74, 1], 2)),

    serve: () => net(220) +
      kid(110, {
        arm: rot([150, 150, 210, 280, 460, 460, 510], [0, 0.15, 0.35, 0.55, 0.7, 0.9, 1], 2.4),
        leftArm: rot([0, 0, 139, 139, 0, 0], [0, 0.1, 0.35, 0.5, 0.7, 1], 2.4),
      }) +
      ball(path(['96,108', '96,108', '110,70', '118,28', '123,46', '300,118', '300,118'],
        [0, 0.1, 0.35, 0.45, 0.55, 0.8, 1], 2.4) + blink([1, 0], [0, 0.8], 2.4)),

    toss: () => `<ellipse cx="128" cy="159" rx="13" ry="3" class="rq"/><line x1="141" y1="159" x2="156" y2="159" class="rq-h"/>` +
      kid(110, { arm: rot([60, 60], null, 1), leftArm: rot([0, 139, 139, 139, 0], [0, 0.3, 0.55, 0.8, 1], 2.4) }) +
      ball(path(['96,108', '110,71', '112,16', '110,71', '96,108'], [0, 0.3, 0.55, 0.8, 1], 2.4)),

    throw: () => `<circle cx="276" cy="125" r="14" class="tgt1"/><circle cx="276" cy="125" r="9" class="tgt2"/><circle cx="276" cy="125" r="4" class="tgt1"/><line x1="276" y1="139" x2="276" y2="160" class="post"/>` +
      kid(110, {
        noRacquet: true, handBall: blink([1, 0], [0, 0.55], 2.4),
        arm: rot([150, 150, 210, 280, 460, 460, 510], [0, 0.2, 0.4, 0.55, 0.7, 0.9, 1], 2.4),
      }) +
      ball(path(['119,73', '119,73', '180,52', '230,72', '270,125', '270,125'], [0, 0.55, 0.62, 0.7, 0.8, 1], 2.4) +
        blink([0, 1, 0], [0, 0.55, 0.82], 2.4)),

    volley: () => net(215) +
      kid(120, { arm: rot([-25, -25, -38, -25, -25], [0, 0.45, 0.5, 0.6, 1], 1.8) }) +
      ball(path(['300,70', '163,80', '300,52'], [0, 0.5, 1], 1.8)),

    shuffle: () => cone(40) + cone(260) +
      kid(150, { arm: rot([-35, -35], null, 1), body: move(['-80 0', '80 0', '-80 0'], null, 2.4) }),

    run: () => cone(30) + cone(270) + `<rect x="136" y="146" width="28" height="14" rx="3" class="basket"/>` +
      ball('', 40, 154) + ball('', 260, 154) +
      kid(150, { arm: rot([40, 70, 40], null, 0.5), body: move(['-110 0', '-110 -6', '110 0', '110 -6', '-110 0'], [0, 0.1, 0.5, 0.6, 1], 3) }),

    jump: () => Array.from({ length: 5 }, (_, i) => `<rect x="${60 + i * 36}" y="161" width="36" height="8" class="ladder"/>`).join('') +
      kid(150, { noRacquet: true, arms: 'up', body: move(['0 0', '0 -32', '0 0', '0 0'], [0, 0.35, 0.7, 1], 0.9) }),

    ready: () => kid(150, { arm: rot([-45, -45], null, 1), body: move(['0 0', '0 -9', '0 0', '0 0'], [0, 0.15, 0.3, 1], 1.4) }),

    balloon: () => kid(110, { flat: true, arm: rot([0, -12, 0], [0, 0.5, 1], 2.4) }) +
      `<g><ellipse cx="153" cy="0" rx="15" ry="18" class="balloon"/><path d="M153 18 q-4 8 2 16" class="string"/>` +
      `<animateTransform attributeName="transform" type="translate" values="0 45;0 72;0 45" keyTimes="0;0.5;1" calcMode="spline" keySplines="0.4 0 0.6 1;0.4 0 0.6 1" dur="2.4s" repeatCount="indefinite"/></g>`,

    catch: () => kid(110, { noRacquet: true, arms: 'catch' }) +
      ball(path(['300,70', '250,118', '225,154', '180,118', '131,104', '131,104'], [0, 0.18, 0.3, 0.45, 0.62, 1], 2.2)),

    target: () => `<g>` + [250, 262, 274].map(x => `<rect x="${x - 4}" y="134" width="9" height="26" rx="3" class="bottle"/>`).join('') +
      `<animateTransform attributeName="transform" type="rotate" values="0 262 160;0 262 160;70 262 160;70 262 160" keyTimes="0;0.74;0.8;1" dur="2.4s" repeatCount="indefinite"/></g>` +
      kid(70, { arm: rot(SWING[0], SWING[1], 2.4) }) +
      ball(path(['113,70', '116,154', '110,105', '180,95', '252,140', '252,140'], [0, 0.3, 0.5, 0.62, 0.75, 1], 2.4)),

    rally: () => net(150) +
      kid(60, { arm: rot([-350, -480, -570, -570, -710], [0, 0.15, 0.5, 0.85, 1], 2.4) }) +
      kid(240, { flip: true, arm: rot([-350, -480, -570, -570, -710], [0, 0.15, 0.5, 0.85, 1], 2.4, 'begin="-1.2s"') }) +
      ball(path(['100,105', '140,55', '170,154', '200,105', '160,55', '130,154', '100,105'], [0, 0.2, 0.38, 0.5, 0.7, 0.88, 1], 2.4)),

    stretch: () => kid(150, { noRacquet: true, arms: 'up', body: `<animateTransform attributeName="transform" type="rotate" values="-9 0 0;9 0 0;-9 0 0" dur="3s" repeatCount="indefinite"/>` }),
  };

  window.art = function (key) {
    return frame((scenes[key] || scenes.ready)());
  };
})();
