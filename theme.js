/* ============================================================================
   Organic Liquid / Water-Spread Bidirectional Light <-> Dark Theme Engine
   - Uses View Transitions API (document.startViewTransition)
   - Procedurally generates 3 fresh RANDOMIZED non-circular fluid alpha masks
     (two asymmetric multi-lobe water waves + organic leading water droplets)
     plus a late-filling elliptical core.
   - Asymmetric elliptical scaling + random directional flow drift ensures it
     NEVER looks circular and feels unique on every click (~4.1s, 3-5s target).
   ============================================================================ */

(function () {
  const STORAGE_KEY = "novaai-theme";
  const MASK_SIZE = 768; // Crisp organic curves, <10ms offscreen generation
  const DURATION_MS = 4100; // Right in the 3-5 second sweet spot

  let isTransitioning = false;
  let activeMaskSet = null;
  let maskBuildPromise = null;

  function rand(min, max) {
    return min + Math.random() * (max - min);
  }

  function preloadImage(src) {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        if (typeof img.decode === "function") {
          img.decode().then(() => resolve()).catch(() => resolve());
        } else {
          resolve();
        }
      };
      img.onerror = () => resolve();
      img.src = src;
    });
  }

  function canvasToBlobUrl(canvas) {
    return new Promise((resolve) => {
      canvas.toBlob(
        (blob) => {
          if (blob) {
            resolve(URL.createObjectURL(blob));
          } else {
            resolve(canvas.toDataURL("image/png"));
          }
        },
        "image/png"
      );
    });
  }

  /**
   * Draws a smooth, organic, strongly non-circular liquid puddle alpha mask.
   * Uses low-to-mid frequency Fourier harmonics with random amplitudes & phases
   * plus slight off-center bulge so water shoots further in random directions.
   */
  function createWaterLobeCanvas(options) {
    const {
      baseRadius = 0.29,
      minRadius = 0.19,
      maxRadius = 0.44,
      blurPx = 3.5,
      lobeCount = 7,
      skewAngle = rand(0, Math.PI * 2),
      skewStrength = rand(0.18, 0.30)
    } = options;

    const canvas = document.createElement("canvas");
    canvas.width = MASK_SIZE;
    canvas.height = MASK_SIZE;
    const ctx = canvas.getContext("2d");

    const cx = MASK_SIZE / 2;
    const cy = MASK_SIZE / 2;

    // Random harmonics creating organic bulbous water fingers (smooth, not spiky)
    const harmonics = [];
    for (let k = 2; k <= lobeCount; k++) {
      // Lower harmonics get bigger fluid lobes; higher harmonics add gentle water ripples
      const weight = k <= 4 ? rand(0.035, 0.085) : rand(0.012, 0.032);
      harmonics.push({
        freq: k,
        amp: weight,
        phase: rand(0, Math.PI * 2)
      });
    }

    const steps = 220;
    const pts = [];
    for (let i = 0; i < steps; i++) {
      const theta = (i / steps) * Math.PI * 2;
      let r = baseRadius;

      // Strong directional water surge (breaks circular symmetry!)
      r += Math.cos(theta - skewAngle) * (skewStrength * 0.28);
      r += Math.cos(2 * (theta - skewAngle + 0.6)) * (skewStrength * 0.22);

      for (const h of harmonics) {
        r += Math.sin(h.freq * theta + h.phase) * h.amp;
      }

      r = Math.max(minRadius, Math.min(maxRadius, r));
      const px = cx + Math.cos(theta) * (r * MASK_SIZE);
      const py = cy + Math.sin(theta) * (r * MASK_SIZE);
      pts.push([px, py]);
    }

    // Soft liquid meniscus edge via shadowBlur + solid opaque interior
    ctx.save();
    ctx.filter = `blur(${blurPx}px)`;
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    for (let i = 0; i < pts.length; i++) {
      const [x, y] = pts[i];
      const [nx, ny] = pts[(i + 1) % pts.length];
      const mx = (x + nx) / 2;
      const my = (y + ny) / 2;
      if (i === 0) {
        const [px, py] = pts[pts.length - 1];
        ctx.moveTo((px + x) / 2, (py + y) / 2);
      }
      ctx.quadraticCurveTo(x, y, mx, my);
    }
    ctx.closePath();
    ctx.fill();

    // Add 3-4 flowing liquid rivulets (curved water arms with rounded bulbous tips)
    const rivulets = Math.floor(rand(3, 5));
    ctx.strokeStyle = "#ffffff";
    ctx.lineCap = "round";
    for (let rIdx = 0; rIdx < rivulets; rIdx++) {
      const baseAng = skewAngle + (rIdx / rivulets) * Math.PI * 2 + rand(-0.55, 0.55);
      const bend = rand(-0.42, 0.42);
      const startR = rand(0.14, 0.22) * MASK_SIZE;
      const midR = rand(0.28, 0.35) * MASK_SIZE;
      const endR = rand(0.36, 0.45) * MASK_SIZE;
      const sx = cx + Math.cos(baseAng) * startR;
      const sy = cy + Math.sin(baseAng) * startR;
      const mx = cx + Math.cos(baseAng + bend) * midR;
      const my = cy + Math.sin(baseAng + bend) * midR;
      const ex = cx + Math.cos(baseAng + bend * 0.65) * endR;
      const ey = cy + Math.sin(baseAng + bend * 0.65) * endR;

      ctx.lineWidth = rand(0.045, 0.085) * MASK_SIZE;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.quadraticCurveTo(mx, my, ex, ey);
      ctx.stroke();

      // Bulbous rounded meniscus head at the tip of the water finger
      const tipRx = rand(0.038, 0.068) * MASK_SIZE;
      const tipRy = tipRx * rand(0.8, 1.25);
      ctx.save();
      ctx.translate(ex, ey);
      ctx.rotate(baseAng + bend);
      ctx.beginPath();
      ctx.ellipse(0, 0, tipRx, tipRy, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();

    return canvas;
  }

  /**
   * Draws smooth organic water droplets & small leading puddles scattered
   * asymmetrically ahead of the main liquid front.
   */
  function createWaterDropletsCanvas(mainAngle) {
    const canvas = document.createElement("canvas");
    canvas.width = MASK_SIZE;
    canvas.height = MASK_SIZE;
    const ctx = canvas.getContext("2d");

    const cx = MASK_SIZE / 2;
    const cy = MASK_SIZE / 2;
    const count = Math.floor(rand(22, 34));

    ctx.save();
    ctx.filter = "blur(1.5px)";
    ctx.fillStyle = "#ffffff";

    for (let i = 0; i < count; i++) {
      // Cluster more droplets along 3 random flow streams rather than a uniform ring
      const streamOffset = (i % 3) * ((Math.PI * 2) / 3) + rand(-0.48, 0.48);
      const ang = mainAngle + streamOffset;
      const dist = rand(0.22, 0.45) * MASK_SIZE;
      const rx = rand(0.012, 0.038) * MASK_SIZE;
      const ry = rx * rand(0.55, 1.45);

      ctx.save();
      ctx.translate(cx + Math.cos(ang) * dist, cy + Math.sin(ang) * dist);
      ctx.rotate(ang + rand(-0.35, 0.35));
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();

    return canvas;
  }

  async function buildRandomWaterMasks() {
    const primaryAngle = rand(0, Math.PI * 2);
    const secondaryAngle = primaryAngle + rand(1.1, 2.3);

    const c1 = createWaterLobeCanvas({
      baseRadius: 0.29,
      minRadius: 0.19,
      maxRadius: 0.43,
      blurPx: 3.5,
      lobeCount: 7,
      skewAngle: primaryAngle,
      skewStrength: rand(0.20, 0.32)
    });

    const c2 = createWaterLobeCanvas({
      baseRadius: 0.27,
      minRadius: 0.18,
      maxRadius: 0.44,
      blurPx: 2.5,
      lobeCount: 8,
      skewAngle: secondaryAngle,
      skewStrength: rand(0.22, 0.34)
    });

    const c3 = createWaterDropletsCanvas(primaryAngle);

    const [url1, url2, url3] = await Promise.all([
      canvasToBlobUrl(c1),
      canvasToBlobUrl(c2),
      canvasToBlobUrl(c3)
    ]);

    await Promise.all([preloadImage(url1), preloadImage(url2), preloadImage(url3)]);

    return {
      url1,
      url2,
      url3,
      primaryAngle,
      secondaryAngle,
      // Asymmetric elliptical stretch ratios so expansion is genuinely non-circular
      ratio1X: rand(1.06, 1.28),
      ratio1Y: rand(0.82, 0.98),
      ratio2X: rand(0.82, 0.98),
      ratio2Y: rand(1.08, 1.30),
      ratio3X: rand(0.92, 1.18),
      ratio3Y: rand(0.92, 1.18)
    };
  }

  function revokeMaskSet(set) {
    if (!set) return;
    [set.url1, set.url2, set.url3].forEach((u) => {
      if (u && u.startsWith("blob:")) {
        try {
          URL.revokeObjectURL(u);
        } catch (_) {}
      }
    });
  }

  function prepareNextMaskSet() {
    maskBuildPromise = buildRandomWaterMasks().then((set) => {
      activeMaskSet = set;
      return set;
    });
    return maskBuildPromise;
  }

  function getCurrentTheme() {
    return document.documentElement.classList.contains("dark") ? "dark" : "light";
  }

  function syncToggleButtons(theme) {
    document.querySelectorAll("[data-theme-toggle]").forEach((btn) => {
      const isDark = theme === "dark";
      btn.setAttribute("aria-pressed", String(isDark));
      btn.setAttribute("title", isDark ? "Switch to Light Mode" : "Switch to Dark Mode");
      const label = btn.querySelector(".theme-toggle-label");
      if (label) label.textContent = isDark ? "Light" : "Dark";
      const sunIcon = btn.querySelector(".icon-sun");
      const moonIcon = btn.querySelector(".icon-moon");
      if (sunIcon) sunIcon.classList.toggle("hidden", !isDark);
      if (moonIcon) moonIcon.classList.toggle("hidden", isDark);
    });
  }

  function applyThemeImmediate(nextTheme) {
    const root = document.documentElement;
    if (nextTheme === "dark") {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
    try {
      localStorage.setItem(STORAGE_KEY, nextTheme);
    } catch (_) {}
    syncToggleButtons(nextTheme);
  }

  async function toggleTheme(e) {
    if (isTransitioning) return;

    const currentTheme = getCurrentTheme();
    const nextTheme = currentTheme === "light" ? "dark" : "light";

    const reducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (typeof document.startViewTransition !== "function" || reducedMotion) {
      applyThemeImmediate(nextTheme);
      return;
    }

    // Capture trigger coordinates BEFORE any async await
    let ox = window.innerWidth - 64;
    let oy = 36;
    if (e && e.currentTarget && typeof e.currentTarget.getBoundingClientRect === "function") {
      const rect = e.currentTarget.getBoundingClientRect();
      ox = rect.left + rect.width / 2;
      oy = rect.top + rect.height / 2;
    } else if (e && typeof e.clientX === "number") {
      ox = e.clientX;
      oy = e.clientY;
    }

    isTransitioning = true;

    const masks = activeMaskSet || (await (maskBuildPromise || prepareNextMaskSet()));
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const maxCorner = Math.hypot(Math.max(ox, vw - ox), Math.max(oy, vh - oy));

    // Directional fluid drift vectors (pushes water unevenly across viewport, killing circularity!)
    const drift1Dist = maxCorner * 0.14;
    const drift2Dist = maxCorner * 0.17;
    const d1x = Math.cos(masks.primaryAngle) * drift1Dist;
    const d1y = Math.sin(masks.primaryAngle) * drift1Dist;
    const d2x = Math.cos(masks.secondaryAngle) * drift2Dist;
    const d2y = Math.sin(masks.secondaryAngle) * drift2Dist;

    // Guaranteed full-viewport coverage end sizes (accounting for min lobe radius 0.18 + drift)
    const baseEnd1 = Math.ceil(maxCorner * 6.2);
    const baseEnd2 = Math.ceil(maxCorner * 6.5);
    const baseEnd3 = Math.ceil(maxCorner * 5.8);
    const baseEnd4 = Math.ceil(maxCorner * 4.8); // Late-filling soft core guarantees zero pinholes

    function frame(f1, f2, f3, f4, driftProg) {
      const w1 = Math.round(baseEnd1 * f1 * masks.ratio1X);
      const h1 = Math.round(baseEnd1 * f1 * masks.ratio1Y);
      const w2 = Math.round(baseEnd2 * f2 * masks.ratio2X);
      const h2 = Math.round(baseEnd2 * f2 * masks.ratio2Y);
      const w3 = Math.round(baseEnd3 * f3 * masks.ratio3X);
      const h3 = Math.round(baseEnd3 * f3 * masks.ratio3Y);
      const w4 = Math.round(baseEnd4 * f4 * 1.12);
      const h4 = Math.round(baseEnd4 * f4 * 0.92);

      const c1x = ox + d1x * driftProg;
      const c1y = oy + d1y * driftProg;
      const c2x = ox + d2x * driftProg;
      const c2y = oy + d2y * driftProg;
      const c3x = ox + (d1x * 0.8 + d2x * 0.4) * driftProg;
      const c3y = oy + (d1y * 0.8 + d2y * 0.4) * driftProg;
      const c4x = ox + d1x * 0.45 * driftProg;
      const c4y = oy + d1y * 0.45 * driftProg;

      return {
        maskSize: `${w1}px ${h1}px, ${w2}px ${h2}px, ${w3}px ${h3}px, ${w4}px ${h4}px`,
        maskPosition:
          `${(c1x - w1 / 2).toFixed(1)}px ${(c1y - h1 / 2).toFixed(1)}px, ` +
          `${(c2x - w2 / 2).toFixed(1)}px ${(c2y - h2 / 2).toFixed(1)}px, ` +
          `${(c3x - w3 / 2).toFixed(1)}px ${(c3y - h3 / 2).toFixed(1)}px, ` +
          `${(c4x - w4 / 2).toFixed(1)}px ${(c4y - h4 / 2).toFixed(1)}px`
      };
    }

    // 5-stage fluid pour choreography over ~4.1s:
    // Droplets & secondary lobes surge ahead unevenly while the backup core stays hidden until late!
    const keyframes = [
      { ...frame(0.0,  0.0,  0.0,  0.0,  0.0),  offset: 0.0 },
      { ...frame(0.22, 0.14, 0.30, 0.0,  0.28), offset: 0.22 },
      { ...frame(0.46, 0.42, 0.62, 0.06, 0.62), offset: 0.52 },
      { ...frame(0.76, 0.78, 0.90, 0.28, 0.88), offset: 0.78 },
      { ...frame(1.0,  1.0,  1.0,  1.0,  1.0),  offset: 1.0 }
    ];

    const root = document.documentElement;
    root.style.setProperty("--water-mask-1", `url("${masks.url1}")`);
    root.style.setProperty("--water-mask-2", `url("${masks.url2}")`);
    root.style.setProperty("--water-mask-3", `url("${masks.url3}")`);
    root.classList.add("venom-transition");

    const transition = document.startViewTransition(() => {
      applyThemeImmediate(nextTheme);
    });

    transition.ready
      .then(() => {
        root.animate(keyframes, {
          duration: DURATION_MS,
          easing: "cubic-bezier(0.22, 0.61, 0.36, 1)",
          pseudoElement: "::view-transition-new(root)",
          fill: "forwards"
        });
      })
      .catch(() => {
        root.classList.remove("venom-transition");
        isTransitioning = false;
      });

    transition.finished.finally(() => {
      root.classList.remove("venom-transition");
      isTransitioning = false;
      // Pre-generate a brand-new random water pattern in the background for the next click!
      const usedMasks = masks;
      activeMaskSet = null;
      prepareNextMaskSet().then(() => revokeMaskSet(usedMasks));
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    prepareNextMaskSet();
    syncToggleButtons(getCurrentTheme());

    document.querySelectorAll("[data-theme-toggle]").forEach((btn) => {
      btn.addEventListener("click", (e) => toggleTheme(e));
    });
  });
})();
