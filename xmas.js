(function () {
  // === TEIL 1: INTERAKTIVER CANVAS-SCHNEE MIT LIEGENBLEIBEN ===
  const snowCanvas = document.createElement('canvas');
  snowCanvas.id = 'xmas-snow-canvas';
  Object.assign(snowCanvas.style, {
    position: 'fixed',
    top: '0',
    left: '0',
    width: '100vw',
    height: '100vh',
    pointerEvents: 'none',
    zIndex: '9999'
  });
  document.body.appendChild(snowCanvas);

  const sCtx = snowCanvas.getContext('2d');
  let sWidth = (snowCanvas.width = window.innerWidth);
  let sHeight = (snowCanvas.height = window.innerHeight);

  const colWidth = 4;
  let cols = Math.ceil(sWidth / colWidth);
  let snowPile = new Float32Array(cols);
  const maxPileHeight = 70;
  let snowEnabled = true;

  const mouse = { x: -1000, y: -1000, vx: 0, vy: 0 };
  window.addEventListener('mousemove', (e) => {
    mouse.vx = e.clientX - mouse.x;
    mouse.vy = e.clientY - mouse.y;
    mouse.x = e.clientX;
    mouse.y = e.clientY;
  });

  const flakeCount = Math.min(130, Math.floor(sWidth / 11));
  const flakes = [];

  function createFlake(startTop = false) {
    return {
      x: Math.random() * sWidth,
      y: startTop ? -10 : Math.random() * sHeight,
      r: Math.random() * 2.4 + 1.4,
      vy: Math.random() * 1.15 + 0.55,
      vx: (Math.random() - 0.5) * 0.45,
      sway: Math.random() * Math.PI * 2
    };
  }

  for (let i = 0; i < flakeCount; i++) {
    flakes.push(createFlake(false));
  }

  function pushSnowWithMouse() {
    const brushRadius = 45;
    const minCol = Math.max(0, Math.floor((mouse.x - brushRadius) / colWidth));
    const maxCol = Math.min(cols - 1, Math.ceil((mouse.x + brushRadius) / colWidth));

    for (let c = minCol; c <= maxCol; c++) {
      const colCenterX = c * colWidth + colWidth / 2;
      const pileTopY = sHeight - snowPile[c];
      const dx = colCenterX - mouse.x;
      const dy = pileTopY - mouse.y;
      const dist = Math.sqrt(dx * dx + dy * dy);

      if (dist < brushRadius && snowPile[c] > 0) {
        const force = (1 - dist / brushRadius) * 6;
        const removed = Math.min(snowPile[c], force);
        snowPile[c] -= removed;

        const pushDir = mouse.vx !== 0 ? Math.sign(mouse.vx) : (dx >= 0 ? 1 : -1);
        const targetCol = Math.min(cols - 1, Math.max(0, c + pushDir * 4));
        if (snowPile[targetCol] < maxPileHeight) {
          snowPile[targetCol] += removed * 0.65;
        }

        if (Math.random() < 0.35 && flakes.length < flakeCount + 60) {
          flakes.push({
            x: colCenterX,
            y: pileTopY - 2,
            r: Math.random() * 2 + 1.5,
            vy: -Math.random() * 2.5 - 0.8,
            vx: pushDir * (Math.random() * 2.5 + 1),
            sway: Math.random() * Math.PI * 2,
            temporary: true
          });
        }
      }
    }
  }

  function relaxSnowPile() {
    for (let i = 1; i < cols - 1; i++) {
      const diffLeft = snowPile[i] - snowPile[i - 1];
      if (diffLeft > 3) {
        const transfer = diffLeft * 0.25;
        snowPile[i] -= transfer;
        snowPile[i - 1] += transfer;
      }
      const diffRight = snowPile[i] - snowPile[i + 1];
      if (diffRight > 3) {
        const transfer = diffRight * 0.25;
        snowPile[i] -= transfer;
        snowPile[i + 1] += transfer;
      }
    }
  }

  function animateSnow() {
    if (snowEnabled) {
      sCtx.clearRect(0, 0, sWidth, sHeight);
      pushSnowWithMouse();
      relaxSnowPile();

      sCtx.save();
      sCtx.beginPath();
      sCtx.moveTo(0, sHeight);
      for (let c = 0; c < cols; c++) {
        sCtx.lineTo(c * colWidth, sHeight - snowPile[c]);
      }
      sCtx.lineTo(sWidth, sHeight);
      sCtx.closePath();
      sCtx.fillStyle = 'rgba(255, 255, 255, 0.95)';
      sCtx.shadowColor = 'rgba(65, 83, 137, 0.35)';
      sCtx.shadowBlur = 8;
      sCtx.shadowOffsetY = -2;
      sCtx.fill();
      sCtx.restore();

      for (let i = flakes.length - 1; i >= 0; i--) {
        const f = flakes[i];
        f.sway += 0.02;
        f.x += f.vx + Math.sin(f.sway) * 0.35;
        f.y += f.vy;

        if (f.vy < 1.2) f.vy += 0.06;

        const dx = f.x - mouse.x;
        const dy = f.y - mouse.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < 60) {
          f.vx += (dx / (dist || 1)) * 0.35;
          f.vy += (dy / (dist || 1)) * 0.2;
        }
        f.vx *= 0.96;

        sCtx.beginPath();
        sCtx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        sCtx.fillStyle = '#ffffff';
        sCtx.fill();
        sCtx.lineWidth = 0.6;
        sCtx.strokeStyle = 'rgba(65, 83, 137, 0.35)';
        sCtx.stroke();

        const colIdx = Math.floor(f.x / colWidth);
        if (colIdx >= 0 && colIdx < cols) {
          const groundY = sHeight - snowPile[colIdx];
          if (f.y >= groundY && f.vy > 0) {
            if (snowPile[colIdx] < maxPileHeight) {
              snowPile[colIdx] += f.r * 0.45;
            }
            if (f.temporary) {
              flakes.splice(i, 1);
            } else {
              Object.assign(f, createFlake(true));
            }
            continue;
          }
        }

        if (f.x > sWidth + 10) f.x = -10;
        if (f.x < -10) f.x = sWidth + 10;
        if (f.y > sHeight + 10) {
          if (f.temporary) {
            flakes.splice(i, 1);
          } else {
            Object.assign(f, createFlake(true));
          }
        }
      }
    }
    requestAnimationFrame(animateSnow);
  }
  animateSnow();

  // === TEIL 2: 3D-ASCII-WEIHNACHTSBAUM RECHTS AM BILDSCHIRMRAND ===
  const style = document.createElement('style');
  style.textContent = `
    #ascii-side-widget {
      position: fixed;
      right: 14px;
      bottom: 64px;
      width: 280px;
      height: 460px;
      z-index: 40;
      display: flex;
      flex-direction: column;
      align-items: center;
      pointer-events: auto;
    }
    @media (max-width: 1620px) {
      #ascii-side-widget {
        width: 230px;
        height: 400px;
        right: 8px;
      }
    }
    @media (max-width: 1490px) {
      #ascii-side-widget {
        display: none;
      }
    }
    #ascii-tree-canvas {
      width: 100%;
      height: 100%;
      display: block;
      cursor: grab;
    }
    #ascii-tree-canvas:active {
      cursor: grabbing;
    }
    .ascii-mini-controls {
      display: flex;
      gap: 6px;
      margin-bottom: 4px;
      opacity: 0.72;
      transition: opacity 0.2s ease;
    }
    #ascii-side-widget:hover .ascii-mini-controls {
      opacity: 1;
    }
    .ascii-mini-btn {
      background: rgba(24, 32, 48, 0.75);
      color: #cbd5e1;
      border: 1px solid rgba(115, 140, 224, 0.35);
      border-radius: 6px;
      padding: 3px 8px;
      font-size: 0.72rem;
      font-family: inherit;
      cursor: pointer;
      backdrop-filter: blur(4px);
      transition: all 0.2s ease;
    }
    .ascii-mini-btn:hover {
      border-color: #738ce0;
      color: #ffffff;
      transform: translateY(-1px);
    }
  `;
  document.head.appendChild(style);

  const widget = document.createElement('aside');
  widget.id = 'ascii-side-widget';
  widget.setAttribute('aria-label', 'Interaktiver 3D ASCII Weihnachtsbaum');
  widget.innerHTML = `
    <div class="ascii-mini-controls">
      <button class="ascii-mini-btn" id="tree-btn-replay" title="Aufbau neu starten">↺</button>
      <button class="ascii-mini-btn" id="tree-btn-flash" title="Sternenblitz">✦</button>
      <button class="ascii-mini-btn" id="tree-btn-palette" title="Farben wechseln">◈</button>
      <button class="ascii-mini-btn" id="tree-btn-snow" title="Schnee an/aus">❄</button>
    </div>
    <canvas id="ascii-tree-canvas"></canvas>
  `;
  document.body.appendChild(widget);

  const tCanvas = document.getElementById('ascii-tree-canvas');
  const tCtx = tCanvas.getContext('2d');

  const WORD = "MERRYCHRISTMASDAVID2026";
  const GREETING = "MERRY CHRISTMAS 2026";

  const T_GROUND = [0.0, 0.8];
  const T_TRUNK  = [0.5, 1.1];
  const T_TREE   = [1.0, 4.8];
  const T_LIGHTS = [4.8, 7.6];
  const T_ORN    = [5.2, 8.0];
  const T_STAR   = [7.8, 8.6];
  const T_TEXT   = [8.6, 10.8];

  const TIER_SPANS = [
    { top: 0.00, bot: 0.40, r0: 0.00, rmax: 0.30, power: 1.15 },
    { top: 0.26, bot: 0.70, r0: 0.32, rmax: 0.45, power: 1.00 },
    { top: 0.55, bot: 1.00, r0: 0.36, rmax: 0.60, power: 1.00 }
  ];

  const PALETTES = [
    {
      foliageDark: [16, 72, 38],
      foliageLight: [56, 205, 105],
      garland: [250, 215, 75],
      ornaments: [
        [239, 68, 68],
        [250, 204, 21],
        [56, 189, 248],
        [236, 72, 153]
      ],
      star: [254, 240, 138],
      trunk: [168, 92, 48],
      greeting: [143, 163, 235]
    },
    {
      foliageDark: [18, 60, 90],
      foliageLight: [94, 234, 212],
      garland: [255, 255, 255],
      ornaments: [
        [59, 130, 246],
        [168, 85, 247],
        [244, 63, 94],
        [253, 224, 71]
      ],
      star: [255, 255, 255],
      trunk: [125, 140, 160],
      greeting: [186, 230, 253]
    },
    {
      foliageDark: [25, 55, 45],
      foliageLight: [74, 222, 128],
      garland: [251, 146, 60],
      ornaments: [
        [220, 38, 38],
        [250, 204, 21],
        [255, 255, 255],
        [244, 114, 182]
      ],
      star: [253, 224, 71],
      trunk: [148, 72, 28],
      greeting: [253, 224, 71]
    }
  ];

  let currentPaletteIndex = 0;
  const treeState = {
    time: 0,
    timelineTime: 0,
    angleY: 0.35,
    autoRotateSpeed: 0.55,
    isDragging: false,
    lastMouseX: 0,
    dragVelocity: 0,
    starFlash: 0.0,
    starTriggered: false
  };

  let tCols = 0;
  let tRows = 0;
  let cellWidth = 6.2;
  let cellHeight = 10.5;

  let groundPoints = [];
  let trunkPoints = [];
  let treePoints = [];
  let garlandPoints = [];
  let ornaments = [];

  function getTreeRadiusAt(hq) {
    let maxR = 0;
    for (let k = 0; k < TIER_SPANS.length; k++) {
      const tier = TIER_SPANS[k];
      if (hq >= tier.top && hq <= tier.bot) {
        const u = (hq - tier.top) / (tier.bot - tier.top);
        const r = tier.rmax * (tier.r0 + (1 - tier.r0) * Math.pow(u, tier.power));
        if (r > maxR) maxR = r;
      }
    }
    return maxR;
  }

  function progressIn(t, span) {
    if (t <= span[0]) return 0;
    if (t >= span[1]) return 1;
    return (t - span[0]) / (span[1] - span[0]);
  }

  function initTreeData() {
    groundPoints = [];
    trunkPoints = [];
    treePoints = [];
    garlandPoints = [];
    ornaments = [];

    const treeBottomY = -0.74;
    const treeTopY = 0.88;
    const treeHeight = treeTopY - treeBottomY;

    // 1. Boden-Teppich als Ring um den Stamm
    for (let i = 0; i < 650; i++) {
      const angle = Math.random() * Math.PI * 2;
      const rad = 0.24 + Math.sqrt(Math.random()) * 0.76;
      const x = Math.cos(angle) * rad * 1.05;
      const z = Math.sin(angle) * rad * 0.85;
      const letterIdx = Math.floor(Math.abs(x * 11 + z * 7 + i)) % WORD.length;
      groundPoints.push({
        x, y: -1.16, z, dist: rad,
        char: WORD[letterIdx]
      });
    }

    // 2. Dichterer, durchgehender Stamm
    const trunkBottom = -1.14;
    const trunkTop = -0.70;
    const trunkSpan = trunkTop - trunkBottom;
    for (let y = trunkBottom; y <= trunkTop; y += 0.015) {
      const hNorm = (y - trunkBottom) / trunkSpan;
      const radius = 0.125;
      for (let a = 0; a < Math.PI * 2; a += 0.18) {
        trunkPoints.push({
          x: Math.cos(a) * radius,
          y,
          z: Math.sin(a) * radius,
          hNorm,
          char: '#'
        });
      }
    }

    // 3. Baum-Etagen
    const countsPerTier = [550, 800, 1050];
    TIER_SPANS.forEach((tier, k) => {
      const count = countsPerTier[k];
      for (let i = 0; i < count; i++) {
        const u = Math.pow(Math.random(), k === 0 ? 0.78 : 0.85);
        const hq = tier.top + u * (tier.bot - tier.top);
        const growProgress = 1.0 - hq;
        const y = treeTopY - hq * treeHeight;
        const maxR = tier.rmax * (tier.r0 + (1 - tier.r0) * Math.pow(u, tier.power)) * 1.45;
        const theta = Math.random() * Math.PI * 2;
        const wave = 1.0 + 0.08 * Math.sin(theta * 9 + hq * 22);
        const shell = 0.45 + 0.55 * Math.sqrt(Math.random());
        const r = maxR * wave * shell;
        const underOverhang = (k > 0 && u < 0.22) ? 0.55 : 1.0;

        const wordPos = Math.floor((hq * 35 + (theta / (Math.PI * 2)) * WORD.length + k * 5)) % WORD.length;
        const ch = Math.random() > 0.16 ? WORD[wordPos] : (Math.random() > 0.5 ? '+' : 'o');

        treePoints.push({
          x: Math.cos(theta) * r,
          y,
          z: Math.sin(theta) * r,
          hq,
          growProgress,
          underOverhang,
          char: ch,
          seed: Math.random()
        });
      }
    });

    // 4. Lichtergirlande
    const spiralTurns = 5.2;
    const spiralSteps = 220;
    for (let i = 0; i < spiralSteps; i++) {
      const growProgress = i / spiralSteps;
      const hq = 0.96 - growProgress * 0.91;
      const y = treeTopY - hq * treeHeight;
      const r = getTreeRadiusAt(hq) * 1.47 + 0.02;
      const theta = growProgress * Math.PI * 2 * spiralTurns;

      garlandPoints.push({
        x: Math.cos(theta) * r,
        y,
        z: Math.sin(theta) * r,
        growProgress,
        phase: i * 0.25
      });
    }

    // 5. Christbaumkugeln
    for (let i = 0; i < 110; i++) {
      const hq = 0.08 + Math.random() * 0.88;
      const popOrder = 1.0 - hq;
      const y = treeTopY - hq * treeHeight;
      const r = getTreeRadiusAt(hq) * 1.44 * (0.85 + Math.random() * 0.2);
      const theta = Math.random() * Math.PI * 2;

      ornaments.push({
        x: Math.cos(theta) * r,
        y,
        z: Math.sin(theta) * r,
        popOrder,
        colorIndex: Math.floor(Math.random() * 4),
        blinkOffset: Math.random() * Math.PI * 2,
        blinkSpeed: 1.5 + Math.random() * 2.5
      });
    }
  }

  function resizeTreeCanvas() {
    const rect = tCanvas.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    tCanvas.width = rect.width * dpr;
    tCanvas.height = rect.height * dpr;
    tCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const fontSize = 9.5;
    cellWidth = fontSize * 0.6;
    cellHeight = fontSize * 1.08;

    tCols = Math.floor(rect.width / cellWidth);
    tRows = Math.floor(rect.height / cellHeight);

    tCtx.font = `700 ${fontSize}px 'Courier New', monospace`;
    tCtx.textBaseline = 'top';
  }

  function project3D(x, y, z, angleY, scale, centerX, centerY) {
    const cosY = Math.cos(angleY);
    const sinY = Math.sin(angleY);

    const rx = x * cosY - z * sinY;
    const rz = x * sinY + z * cosY;

    const tilt = 0.14;
    const ry = y * Math.cos(tilt) - rz * Math.sin(tilt);
    const finalZ = y * Math.sin(tilt) + rz * Math.cos(tilt);

    const fov = 2.65;
    const depth = fov + finalZ;
    if (depth <= 0.2) return null;

    const factor = fov / depth;
    const screenX = centerX + rx * scale * factor;
    const screenY = centerY - ry * scale * factor * (cellWidth / cellHeight);

    return {
      col: Math.round(screenX),
      row: Math.round(screenY),
      z: finalZ,
      rx
    };
  }

  function renderStar(gridChars, gridColors, gridZ, cx, cy, t, appearProgress, flash) {
    if (appearProgress <= 0) return;

    const palette = PALETTES[currentPaletteIndex];
    const baseStar = palette.star;
    const effectiveFlash = Math.min(1, flash + (1 - appearProgress) * 0.9);
    const r = Math.min(255, Math.round(baseStar[0] + (255 - baseStar[0]) * effectiveFlash));
    const g = Math.min(255, Math.round(baseStar[1] + (255 - baseStar[1]) * effectiveFlash));
    const b = Math.min(255, Math.round(baseStar[2] + (255 - baseStar[2]) * effectiveFlash));
    const colorStr = `rgb(${r},${g},${b})`;

    const rayChars = ['-', '/', '|', '\\'];
    for (let k = 0; k < 8; k++) {
      const ang = (k * Math.PI * 2) / 8 + 0.1 * Math.sin(t * 0.7);
      if (Math.sin(ang) < -0.35) continue;

      const reach = (2.6 + 0.7 * Math.sin(t * 3 + k * 1.3)) * (k % 2 === 0 ? 1.2 : 0.85) * appearProgress * (1 + effectiveFlash * 1.1);
      const deg = ((ang * 180) / Math.PI + 360) % 180;
      const ch = rayChars[Math.round(deg / 45) % 4];

      for (let s = 1.2; s < reach; s += 0.65) {
        const sc = Math.round(cx + Math.cos(ang) * s * 1.5);
        const sr = Math.round(cy - Math.sin(ang) * s * 0.85);
        if (sc >= 0 && sc < tCols && sr >= 0 && sr < tRows) {
          const idx = sr * tCols + sc;
          if (gridZ[idx] < 1.5) {
            gridChars[idx] = ch;
            gridColors[idx] = `rgba(${r},${g},${b},${Math.max(0.25, 1 - s / reach)})`;
            gridZ[idx] = 1.5;
          }
        }
      }
    }

    const starPattern = [
      "  *  ",
      " ### ",
      "**@**",
      " ### "
    ];
    const startR = cy - 2;
    const startC = cx - 2;

    for (let pr = 0; pr < starPattern.length; pr++) {
      for (let pc = 0; pc < starPattern[pr].length; pc++) {
        const ch = starPattern[pr][pc];
        if (ch === ' ') continue;
        const gr = startR + pr;
        const gc = startC + pc;
        if (gc >= 0 && gc < tCols && gr >= 0 && gr < tRows) {
          const idx = gr * tCols + gc;
          gridChars[idx] = ch;
          gridColors[idx] = colorStr;
          gridZ[idx] = 2.0;
        }
      }
    }
  }

  function renderGreeting(gridChars, gridColors, gridZ, textProgress, t) {
    if (textProgress <= 0) return;

    const palette = PALETTES[currentPaletteIndex];
    const [gr, gg, gb] = palette.greeting;
    const colorStr = `rgb(${gr},${gg},${gb})`;

    const visibleLen = Math.floor(textProgress * GREETING.length);
    let displayStr = GREETING.slice(0, visibleLen);
    if (textProgress < 1.0 && Math.floor(t * 5) % 2 === 0) {
      displayStr += "_";
    }

    const targetRow = Math.min(tRows - 2, Math.floor(tRows * 0.94));
    const startCol = Math.max(1, Math.floor((tCols - GREETING.length) / 2));

    for (let i = 0; i < displayStr.length; i++) {
      const ch = displayStr[i];
      if (ch === ' ') continue;
      const c = startCol + i;
      if (c >= 0 && c < tCols && targetRow >= 0 && targetRow < tRows) {
        const idx = targetRow * tCols + c;
        gridChars[idx] = ch;
        gridColors[idx] = colorStr;
        gridZ[idx] = 5.0;
      }
    }
  }

  function renderTree() {
    const dt = 0.016;
    treeState.time += dt;
    treeState.timelineTime += dt;

    if (!treeState.isDragging) {
      treeState.angleY += (treeState.autoRotateSpeed + treeState.dragVelocity) * dt;
      treeState.dragVelocity *= 0.92;
    }

    if (treeState.starFlash > 0) {
      treeState.starFlash = Math.max(0, treeState.starFlash - dt * 1.8);
    }

    const rect = tCanvas.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0 || tCols <= 0 || tRows <= 0) {
      requestAnimationFrame(renderTree);
      return;
    }

    tCtx.clearRect(0, 0, rect.width, rect.height);

    const pGround = progressIn(treeState.timelineTime, T_GROUND);
    const pTrunk  = progressIn(treeState.timelineTime, T_TRUNK);
    const pTree   = progressIn(treeState.timelineTime, T_TREE);
    const pLights = progressIn(treeState.timelineTime, T_LIGHTS);
    const pOrn    = progressIn(treeState.timelineTime, T_ORN);
    const pStar   = progressIn(treeState.timelineTime, T_STAR);
    const pText   = progressIn(treeState.timelineTime, T_TEXT);

    if (pStar > 0 && !treeState.starTriggered) {
      treeState.starTriggered = true;
      treeState.starFlash = 1.0;
    }

    const totalCells = tCols * tRows;
    const gridChars = new Array(totalCells).fill('');
    const gridColors = new Array(totalCells).fill('');
    const gridZ = new Float32Array(totalCells).fill(-999);

    const palette = PALETTES[currentPaletteIndex];
    const scale = Math.min(tCols * 0.46, tRows * 0.62);
    const centerX = Math.floor(tCols * 0.5);
    const centerY = Math.floor(tRows * 0.46);

    const lightDir = { x: 0.45, y: 0.55, z: 0.7 };
    const lightLen = Math.hypot(lightDir.x, lightDir.y, lightDir.z);
    lightDir.x /= lightLen;
    lightDir.y /= lightLen;
    lightDir.z /= lightLen;

    // 1. Boden-Teppich (immer unterhalb des Stammes im Z-Buffer)
    if (pGround > 0) {
      for (let i = 0; i < groundPoints.length; i++) {
        const gp = groundPoints[i];
        if (gp.dist > pGround * 1.05) continue;
        const proj = project3D(gp.x, gp.y, gp.z, treeState.angleY, scale, centerX, centerY);
        if (!proj) continue;
        const { col, row, z } = proj;
        if (col < 0 || col >= tCols || row < 0 || row >= tRows) continue;
        const idx = row * tCols + col;
        const groundZ = z - 1.2;
        if (groundZ > gridZ[idx]) {
          gridZ[idx] = groundZ;
          const fade = Math.max(0.12, (1.0 - gp.dist / 1.05) * 0.45 * pGround);
          gridChars[idx] = gp.char;
          gridColors[idx] = `rgba(115, 140, 224, ${fade.toFixed(2)})`;
        }
      }
    }

    // 2. Baumstamm (liegt im Z-Buffer sauber über dem Boden-Teppich)
    if (pTrunk > 0) {
      for (let i = 0; i < trunkPoints.length; i++) {
        const tp = trunkPoints[i];
        if (tp.hNorm > pTrunk) continue;
        const proj = project3D(tp.x, tp.y, tp.z, treeState.angleY, scale, centerX, centerY);
        if (!proj) continue;
        const { col, row, z, rx } = proj;
        if (col < 0 || col >= tCols || row < 0 || row >= tRows) continue;
        const idx = row * tCols + col;
        const trunkZ = z + 0.25;
        if (trunkZ > gridZ[idx]) {
          gridZ[idx] = trunkZ;
          const shade = 0.65 + 0.35 * Math.max(0, rx * 3 + 0.4);
          gridChars[idx] = tp.char;
          gridColors[idx] = `rgb(${Math.round(palette.trunk[0] * shade)},${Math.round(palette.trunk[1] * shade)},${Math.round(palette.trunk[2] * shade)})`;
        }
      }
    }

    // 3. Baum-Etagen
    if (pTree > 0) {
      for (let i = 0; i < treePoints.length; i++) {
        const p = treePoints[i];
        if (p.growProgress > pTree) continue;
        const proj = project3D(p.x, p.y, p.z, treeState.angleY, scale, centerX, centerY);
        if (!proj) continue;
        const { col, row, z, rx } = proj;
        if (col < 0 || col >= tCols || row < 0 || row >= tRows) continue;
        const idx = row * tCols + col;
        if (z <= gridZ[idx]) continue;

        gridZ[idx] = z;
        const nx = rx;
        const ny = 0.35;
        const nz = z + 0.5;
        const nLen = Math.hypot(nx, ny, nz) || 1;
        const diff = Math.max(0.22, (nx * lightDir.x + ny * lightDir.y + nz * lightDir.z) / nLen);
        const shimmer = 0.88 + 0.12 * Math.sin(treeState.time * 2.2 + p.seed * 12);
        const mix = Math.min(1, diff * shimmer * p.underOverhang + (1 - p.hq) * 0.15);

        const rCol = Math.round(palette.foliageDark[0] + (palette.foliageLight[0] - palette.foliageDark[0]) * mix);
        const gCol = Math.round(palette.foliageDark[1] + (palette.foliageLight[1] - palette.foliageDark[1]) * mix);
        const bCol = Math.round(palette.foliageDark[2] + (palette.foliageLight[2] - palette.foliageDark[2]) * mix);

        gridChars[idx] = p.char;
        gridColors[idx] = `rgb(${rCol},${gCol},${bCol})`;
      }
    }

    // 4. Lichtergirlande
    if (pLights > 0) {
      for (let i = 0; i < garlandPoints.length; i++) {
        const gp = garlandPoints[i];
        if (gp.growProgress > pLights) continue;
        const proj = project3D(gp.x, gp.y, gp.z, treeState.angleY, scale, centerX, centerY);
        if (!proj) continue;
        const { col, row, z } = proj;
        if (col < 0 || col >= tCols || row < 0 || row >= tRows) continue;
        const idx = row * tCols + col;
        if (z + 0.02 > gridZ[idx]) {
          gridZ[idx] = z + 0.02;
          const wave = 0.7 + 0.3 * Math.sin(treeState.time * 4 - gp.phase);
          gridChars[idx] = wave > 0.85 ? '0' : 'o';
          gridColors[idx] = `rgb(${Math.round(palette.garland[0] * wave)},${Math.round(palette.garland[1] * wave)},${Math.round(palette.garland[2] * wave)})`;
        }
      }
    }

    // 5. Christbaumkugeln
    if (pOrn > 0) {
      for (let i = 0; i < ornaments.length; i++) {
        const o = ornaments[i];
        if (o.popOrder > pOrn) continue;
        const proj = project3D(o.x, o.y, o.z, treeState.angleY, scale, centerX, centerY);
        if (!proj) continue;
        const { col, row, z } = proj;
        if (col < 0 || col >= tCols || row < 0 || row >= tRows) continue;
        const idx = row * tCols + col;
        if (z + 0.04 > gridZ[idx]) {
          gridZ[idx] = z + 0.04;
          const pulse = 0.6 + 0.4 * Math.sin(treeState.time * o.blinkSpeed + o.blinkOffset);
          const baseCol = palette.ornaments[o.colorIndex % palette.ornaments.length];
          const rCol = Math.min(255, Math.round(baseCol[0] * (0.65 + pulse * 0.55)));
          const gCol = Math.min(255, Math.round(baseCol[1] * (0.65 + pulse * 0.55)));
          const bCol = Math.min(255, Math.round(baseCol[2] * (0.65 + pulse * 0.55)));

          gridChars[idx] = pulse > 0.82 ? '@' : '0';
          gridColors[idx] = `rgb(${rCol},${gCol},${bCol})`;
        }
      }
    }

    // 6. Stern
    const topProj = project3D(0, 0.94, 0, treeState.angleY, scale, centerX, centerY);
    if (topProj && pStar > 0) {
      renderStar(gridChars, gridColors, gridZ, topProj.col, topProj.row, treeState.time, pStar, treeState.starFlash);
    }

    // 7. Grußbotschaft
    if (pText > 0) {
      renderGreeting(gridChars, gridColors, gridZ, pText, treeState.time);
    }

    // Raster zeichnen
    for (let r = 0; r < tRows; r++) {
      const yPos = r * cellHeight;
      for (let c = 0; c < tCols; c++) {
        const idx = r * tCols + c;
        const ch = gridChars[idx];
        if (ch !== '') {
          tCtx.fillStyle = gridColors[idx];
          tCtx.fillText(ch, c * cellWidth, yPos);
        }
      }
    }

    requestAnimationFrame(renderTree);
  }

  // Interaktionen (Drehen, Blitzen, Buttons)
  tCanvas.addEventListener('pointerdown', (e) => {
    treeState.isDragging = true;
    treeState.lastMouseX = e.clientX;
    treeState.dragVelocity = 0;
  });

  window.addEventListener('pointermove', (e) => {
    if (!treeState.isDragging) return;
    const dx = e.clientX - treeState.lastMouseX;
    treeState.lastMouseX = e.clientX;
    const deltaAngle = dx * 0.015;
    treeState.angleY += deltaAngle;
    treeState.dragVelocity = deltaAngle * 25;
  });

  window.addEventListener('pointerup', () => {
    treeState.isDragging = false;
  });

  tCanvas.addEventListener('click', () => {
    if (Math.abs(treeState.dragVelocity) < 0.5) {
      treeState.starFlash = 1.0;
    }
  });

  document.getElementById('tree-btn-replay').addEventListener('click', () => {
    treeState.timelineTime = 0;
    treeState.starTriggered = false;
    treeState.starFlash = 0;
  });

  document.getElementById('tree-btn-flash').addEventListener('click', () => {
    treeState.starFlash = 1.0;
  });

  document.getElementById('tree-btn-palette').addEventListener('click', () => {
    currentPaletteIndex = (currentPaletteIndex + 1) % PALETTES.length;
    treeState.starFlash = 1.0;
  });

  const snowBtn = document.getElementById('tree-btn-snow');
  snowBtn.addEventListener('click', () => {
    snowEnabled = !snowEnabled;
    snowBtn.style.opacity = snowEnabled ? '1' : '0.45';
    if (!snowEnabled) {
      sCtx.clearRect(0, 0, sWidth, sHeight);
      snowPile.fill(0);
    }
  });

  window.addEventListener('resize', () => {
    sWidth = snowCanvas.width = window.innerWidth;
    sHeight = snowCanvas.height = window.innerHeight;
    cols = Math.ceil(sWidth / colWidth);
    snowPile = new Float32Array(cols);
    resizeTreeCanvas();
  });

  initTreeData();
  resizeTreeCanvas();
  requestAnimationFrame(renderTree);
})();