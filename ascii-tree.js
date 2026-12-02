/* ============================================================================
 * ฉากต้นคริสต์มาส 3 มิติแบบตัวอักษร ASCII ความละเอียด 88x74 (จาก christmas_tree.py)
 * ใช้ TypedArray เพื่อความลื่นไหลบนมือถือและเปิดผ่าน file:// ได้โดยตรง
 * ============================================================================ */
(function (global) {
  "use strict";

  var TAU = Math.PI * 2;
  var LOOP_SECONDS = 21.0;

  var COLS = 88;
  var ROWS = 74;
  var CW = 9;
  var CH = 14;
  var WIDTH = COLS * CW;   // 792px internal resolution
  var HEIGHT = ROWS * CH;  // 1036px internal resolution

  var GROUND = -0.98;
  var Y0 = -0.78;
  var Y1 = 1.08;

  var T_GROW_0 = 0.25;
  var T_GROW_1 = 5.15;
  var T_TINSEL_0 = 5.20;
  var T_TINSEL_1 = 7.75;
  var T_BAUBLES_0 = 7.80;
  var T_BAUBLES_1 = 9.55;
  var T_GIFTS_0 = 9.60;
  var T_GIFTS_1 = 11.75;
  var T_STAR = 11.85;
  var T_MSG = 13.50;

  var RAMP = " .:-=+*#%@";

  var PALETTE = [
    "#14532D", // 0 deep pine
    "#15803D", // 1 mid pine
    "#22C55E", // 2 bright pine
    "#34D399", // 3 lush emerald
    "#F8FAFC", // 4 white snow
    "#092619", // 5 inner occlusion cone
    "#52301D", // 6 bark dark
    "#7C4A2D", // 7 bark light
    "#FDE047", // 8 gold
    "#F59E0B", // 9 amber
    "#EF4444", // 10 red
    "#DC2626", // 11 crimson
    "#E2E8F0", // 12 silver
    "#FFFBEB", // 13 highlight
    "#FEF08A", // 14 warm light
    "#92400E", // 15 dim light
    "#2563EB", // 16 blue gift
    "#16A34A", // 17 green gift
    "#E11D48", // 18 rose gift
    "#0D9488", // 19 teal gift
    "#FFFFFF", // 20 flash white
    "#CA8A04", // 21 ray gold
    "#64748B", // 22 dim snow/hud
    "#E8CE94"  // 23 hud gold
  ];

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function growTime(y) {
    return T_GROW_0 + (T_GROW_1 - T_GROW_0) * clamp((y - GROUND) / (Y1 - GROUND), 0, 1);
  }

  function envelope(y) {
    var u = clamp((Y1 - y) / (Y1 - Y0), 0, 1);
    return 0.04 + 0.86 * Math.pow(u, 0.94);
  }

  function createRng(seed) {
    var s = seed >>> 0;
    return function () {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }

  function gauss(rng) {
    var u1 = Math.max(1e-6, rng());
    var u2 = rng();
    return Math.sqrt(-2 * Math.log(u1)) * Math.cos(TAU * u2);
  }

  function fibSphere(n) {
    var pts = [];
    var golden = Math.PI * (3 - Math.sqrt(5));
    for (var i = 0; i < n; i++) {
      var y = 1 - (i / Math.max(1, n - 1)) * 2;
      var r = Math.sqrt(Math.max(0, 1 - y * y));
      var theta = golden * i;
      pts.push([Math.cos(theta) * r, y, Math.sin(theta) * r]);
    }
    return pts;
  }

  function AsciiChristmasTree(canvas, options) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.reducedMotion = Boolean(options && options.reducedMotion);
    this.onTimeUpdate = options && typeof options.onTimeUpdate === "function" ? options.onTimeUpdate : null;

    this.cols = COLS;
    this.rows = ROWS;
    this.cellW = CW;
    this.cellH = CH;
    this.width = WIDTH;
    this.height = HEIGHT;

    var total = COLS * ROWS;
    this.zBuf = new Float32Array(total);
    this.chBuf = new Array(total);
    this.colIdxBuf = new Int16Array(total);

    this.bannerText = "HAPPY ANNIVERSARY & MERRY CHRISTMAS";
    if (global.GIFT_CONFIG && global.GIFT_CONFIG.finale && global.GIFT_CONFIG.finale.treeBanner) {
      this.bannerText = global.GIFT_CONFIG.finale.treeBanner;
    }

    this.rafId = null;
    this.running = false;
    this.startMs = 0;
    this.lastTime = 0;

    this._build();
    this._initSnow();
    this.resize();
  }

  AsciiChristmasTree.prototype._build = function () {
    var rng = createRng(20261225);
    var raw = [];
    var tips = [];
    var i, b, j, k;

    function pushPt(x, y, z, appear, colIdx, ch, twinkle, phase) {
      raw.push(x, y, z, appear, colIdx, ch.charCodeAt(0), twinkle ? 1 : 0, phase || 0);
    }

    // 1. กิ่งสน 24 ชั้นความละเอียดสูง + เกล็ดหิมะปลายกิ่ง
    var layers = 24;
    for (i = 0; i < layers; i++) {
      var yBase = Y0 + 0.02 + ((Y1 - 0.06 - (Y0 + 0.02)) * i) / (layers - 1);
      var u = (yBase - Y0) / (Y1 - Y0);
      var R = envelope(yBase) + 0.05;
      var nb = Math.floor(6 + 12 * (1 - u));

      for (b = 0; b < nb; b++) {
        var a = TAU * (b + 0.5 * rng()) / nb + i * 0.77;
        var L = R * (0.65 + 0.35 * rng());
        var n = Math.floor(26 + 85 * (1 - u));
        var dx = Math.cos(a);
        var dz = Math.sin(a);
        var sx = -dz;
        var sz = dx;

        for (j = 0; j < n; j++) {
          var s = Math.pow(rng(), 0.65);
          var spread = (0.025 + 0.09 * s) * gauss(rng);
          var px = dx * (L * s) + sx * spread + 0.012 * gauss(rng);
          var pz = dz * (L * s) + sz * spread + 0.012 * gauss(rng);
          var py = yBase + 0.06 * s - 0.20 * s * s + 0.012 * gauss(rng);
          var isSnow = i > 5 && s > 0.60 && rng() > 0.50;
          var shade = clamp(0.28 + 0.72 * s, 0.2, 1);

          var colIdx = isSnow ? 4 : shade > 0.78 ? 3 : shade > 0.55 ? 2 : shade > 0.35 ? 1 : 0;
          var ch = isSnow ? "*" : RAMP[Math.min(RAMP.length - 1, Math.floor(2 + shade * 6))];
          pushPt(px, py, pz, growTime(py), colIdx, ch, false, 0);
        }

        tips.push({ x: dx * L, y: yBase + 0.06 - 0.20, z: dz * L });
      }
    }

    // 2. กรวยทึบด้านในบังหิมะหลังต้น
    for (i = 0; i < 1800; i++) {
      var uy = rng();
      var cy = Y0 + (Y1 - 0.08 - Y0) * uy;
      var phi = rng() * TAU;
      var cr = 0.62 * envelope(cy);
      pushPt(Math.cos(phi) * cr, cy, Math.sin(phi) * cr, growTime(cy), 5, ".", false, 0);
    }

    // 3. ลำต้นไม้
    for (i = 0; i < 450; i++) {
      var ty = GROUND + rng() * (Y0 + 0.12 - GROUND);
      var ta = rng() * TAU;
      var tr = 0.10 + 0.045 * rng();
      var bark = 0.6 + 0.4 * Math.sin(ta * 6 + ty * 5);
      pushPt(Math.cos(ta) * tr, ty, Math.sin(ta) * tr, growTime(ty), bark > 0.65 ? 7 : 6, bark > 0.65 ? "#" : "|", false, 0);
    }

    // 4. สายรุ้งเกลียวทอง
    var tinselSteps = 720;
    var turns = 3.4;
    for (i = 0; i < tinselSteps; i++) {
      var tu = i / (tinselSteps - 1);
      var yg = Y0 + 0.14 + (Y1 - Y0 - 0.40) * tu;
      var ag = TAU * turns * tu;
      var swag = -0.07 * Math.abs(Math.sin(ag * 2.5));
      var rg = envelope(yg) * 1.01;
      var appearT = T_TINSEL_0 + (T_TINSEL_1 - T_TINSEL_0) * tu;
      pushPt(Math.cos(ag) * rg + 0.01 * gauss(rng), yg + swag + 0.01 * gauss(rng), Math.sin(ag) * rg + 0.01 * gauss(rng), appearT, 8, "*", true, rng() * TAU);
      pushPt(Math.cos(ag) * rg, yg + swag - 0.012, Math.sin(ag) * rg, appearT, 9, "=", false, 0);
    }

    // 5. ลูกบอลประดับ 34 ลูก
    var sphere = fibSphere(16);
    for (k = 0; k < 34; k++) {
      var bu = (k + rng()) / 34;
      var by = Y0 + 0.08 + bu * (Y1 - Y0 - 0.34);
      var ba = k * 2.39996 + rng() * 0.4;
      var br = envelope(by) * 1.03;
      var cx = Math.cos(ba) * br;
      var cz = Math.sin(ba) * br;
      var rad = 0.055 + 0.025 * (1 - bu);
      var bCol = k % 12 === 2 ? 8 : k % 9 === 5 ? 12 : 10;
      var bAppear = T_BAUBLES_0 + (T_BAUBLES_1 - T_BAUBLES_0) * (k / 34);

      for (j = 0; j < sphere.length; j++) {
        pushPt(cx + sphere[j][0] * rad, by + sphere[j][1] * rad, cz + sphere[j][2] * rad, bAppear, j === 0 ? 13 : bCol, "@", false, 0);
      }
    }

    // 6. ไฟประดับปลายกิ่ง
    var bulbPts = fibSphere(6);
    var lightCount = Math.min(110, tips.length);
    for (i = 0; i < lightCount; i++) {
      var tip = tips[Math.floor((i * tips.length) / lightCount)];
      var lAppear = T_BAUBLES_0 + (T_BAUBLES_1 - T_BAUBLES_0) * (i / lightCount);
      for (j = 0; j < bulbPts.length; j++) {
        pushPt(tip.x + bulbPts[j][0] * 0.025, tip.y + bulbPts[j][1] * 0.025, tip.z + bulbPts[j][2] * 0.025, lAppear, 14, "*", true, rng() * TAU);
      }
    }

    // 7. กล่องของขวัญ 6 กล่องรอบฐาน
    var gifts = [
      { a: 0.30, d: 1.02, w: 0.30, h: 0.25, dep: 0.28, box: 11, rib: 8 },
      { a: 1.35, d: 1.06, w: 0.26, h: 0.24, dep: 0.26, box: 9, rib: 11 },
      { a: 2.35, d: 1.08, w: 0.31, h: 0.22, dep: 0.27, box: 16, rib: 8 },
      { a: 3.40, d: 1.04, w: 0.28, h: 0.26, dep: 0.28, box: 17, rib: 10 },
      { a: 4.45, d: 1.06, w: 0.24, h: 0.20, dep: 0.24, box: 18, rib: 13 },
      { a: 5.45, d: 1.02, w: 0.27, h: 0.23, dep: 0.25, box: 19, rib: 8 }
    ];

    for (var g = 0; g < gifts.length; g++) {
      var gf = gifts[g];
      var gx0 = Math.cos(gf.a) * gf.d;
      var gz0 = Math.sin(gf.a) * gf.d;
      var gAppear = T_GIFTS_0 + (T_GIFTS_1 - T_GIFTS_0) * (g / gifts.length);
      var steps = 6;
      for (var ix = 0; ix <= steps; ix++) {
        for (var iy = 0; iy <= steps; iy++) {
          for (var iz = 0; iz <= steps; iz++) {
            var onFace = ix === 0 || ix === steps || iy === 0 || iy === steps || iz === 0 || iz === steps;
            if (!onFace) continue;
            var fx = ix / steps - 0.5;
            var fy = iy / steps;
            var fz = iz / steps - 0.5;
            var isRib = Math.abs(fx) < 0.16 || Math.abs(fz) < 0.16;
            pushPt(gx0 + fx * gf.w, GROUND + fy * gf.h, gz0 + fz * gf.dep, gAppear, isRib ? gf.rib : gf.box, isRib ? "+" : "#", false, 0);
          }
        }
      }
      pushPt(gx0, GROUND + gf.h + 0.03, gz0, gAppear, gf.rib, "*", false, 0);
    }

    // แปลงเป็น TypedArrays เพื่อความเร็วสูงสุด
    var count = raw.length / 8;
    this.ptCount = count;
    this.ptX = new Float32Array(count);
    this.ptY = new Float32Array(count);
    this.ptZ = new Float32Array(count);
    this.ptAppear = new Float32Array(count);
    this.ptCol = new Uint8Array(count);
    this.ptCh = new Uint8Array(count);
    this.ptTwinkle = new Uint8Array(count);
    this.ptPhase = new Float32Array(count);

    for (i = 0; i < count; i++) {
      var o = i * 8;
      this.ptX[i] = raw[o];
      this.ptY[i] = raw[o + 1];
      this.ptZ[i] = raw[o + 2];
      this.ptAppear[i] = raw[o + 3];
      this.ptCol[i] = raw[o + 4];
      this.ptCh[i] = raw[o + 5];
      this.ptTwinkle[i] = raw[o + 6];
      this.ptPhase[i] = raw[o + 7];
    }
  };

  AsciiChristmasTree.prototype._initSnow = function () {
    var rng = createRng(775533);
    this.snow = [];
    for (var i = 0; i < 220; i++) {
      this.snow.push({
        x: rng(),
        y: rng(),
        speed: 0.04 + rng() * 0.075,
        depth: 0.5 + rng() * 0.9,
        ch: rng() > 0.7 ? "*" : rng() > 0.35 ? "+" : "."
      });
    }
  };

  AsciiChristmasTree.prototype.resize = function () {
    this.canvas.width = WIDTH;
    this.canvas.height = HEIGHT;
    this.ctx.setTransform(1, 0, 0, 1, 0, 0);
  };

  AsciiChristmasTree.prototype._plot = function (col, row, depth, ch, colIdx) {
    var c = Math.round(col);
    var r = Math.round(row);
    if (c < 0 || c >= COLS || r < 0 || r >= ROWS) return;
    var idx = r * COLS + c;
    if (depth < this.zBuf[idx]) {
      this.zBuf[idx] = depth;
      this.chBuf[idx] = ch;
      this.colIdxBuf[idx] = colIdx;
    }
  };

  AsciiChristmasTree.prototype._project = function (x, y, z) {
    var camDist = 2.88;
    var depth = camDist + z;
    if (depth < 0.4) return null;
    var scale = (WIDTH * 0.94) / depth;
    var px = WIDTH * 0.5 + x * scale;
    var py = HEIGHT * 0.54 - y * scale;
    return { col: px / CW, row: py / CH, depth: depth };
  };

  AsciiChristmasTree.prototype._drawStar = function (t) {
    if (t < T_STAR) return;
    var center = this._project(0, Y1 + 0.08, 0);
    if (!center) return;

    var flash = clamp(1 - (t - T_STAR) / 1.0, 0, 1);
    flash = flash * flash;
    var starColIdx = flash > 0.35 ? 20 : 8;

    var shape = [
      [0, -2, "*"], [-1, -1, "/"], [0, -1, "*"], [1, -1, "\\"],
      [-2, 0, "-"], [-1, 0, "*"], [0, 0, "@"], [1, 0, "*"], [2, 0, "-"],
      [-1, 1, "/"], [0, 1, "*"], [1, 1, "\\"], [-2, 2, "*"], [2, 2, "*"]
    ];
    for (var i = 0; i < shape.length; i++) {
      this._plot(center.col + shape[i][0], center.row + shape[i][1], 0.3, shape[i][2], starColIdx);
    }

    var power = 1 + 1.8 * flash;
    var rays = [
      [1, 0, "-"], [-1, 0, "-"], [0, 1, "|"], [0, -1, "|"],
      [1, -1, "/"], [-1, 1, "/"], [1, 1, "\\"], [-1, -1, "\\"]
    ];
    for (var r = 0; r < rays.length; r++) {
      var reach = Math.round(1 + power * 1.6);
      for (var step = 3; step <= 2 + reach; step++) {
        this._plot(
          center.col + rays[r][0] * step,
          center.row + rays[r][1] * step * 0.72,
          0.32,
          rays[r][2],
          step > 3 && flash < 0.25 ? 21 : 14
        );
      }
    }
  };

  AsciiChristmasTree.prototype.renderAtTime = function (rawTime, dtOverride) {
    var t = ((rawTime % LOOP_SECONDS) + LOOP_SECONDS) % LOOP_SECONDS;
    var dt = typeof dtOverride === "number" ? dtOverride : 1 / 60;
    var angle = t * 0.55;
    var cosA = Math.cos(angle);
    var sinA = Math.sin(angle);

    var i;
    for (i = 0; i < this.snow.length; i++) {
      var sn = this.snow[i];
      sn.y += sn.speed * dt * sn.depth;
      sn.x += 0.025 * dt * sn.depth;
      if (sn.y > 1) sn.y -= 1;
      if (sn.x > 1) sn.x -= 1;
    }

    var total = COLS * ROWS;
    this.zBuf.fill(9999);
    this.colIdxBuf.fill(-1);

    var ctx = this.ctx;
    ctx.fillStyle = "#060911";
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    var aur = ctx.createRadialGradient(WIDTH * 0.5, HEIGHT * 0.34, 14, WIDTH * 0.5, HEIGHT * 0.34, WIDTH * 0.56);
    aur.addColorStop(0, "rgba(45, 212, 191, 0.12)");
    aur.addColorStop(0.6, "rgba(99, 102, 241, 0.05)");
    aur.addColorStop(1, "rgba(6, 9, 17, 0)");
    ctx.fillStyle = aur;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    var camDist = 2.88;
    var scaleBase = WIDTH * 0.94;
    var lettersCount = 0;

    for (i = 0; i < this.ptCount; i++) {
      if (t < this.ptAppear[i]) continue;
      var x = this.ptX[i];
      var z = this.ptZ[i];
      var rx = x * cosA - z * sinA;
      var rz = x * sinA + z * cosA;
      var depth = camDist + rz;
      if (depth < 0.4) continue;

      var scale = scaleBase / depth;
      var c = Math.round((WIDTH * 0.5 + rx * scale) / CW);
      var r = Math.round((HEIGHT * 0.54 - this.ptY[i] * scale) / CH);
      if (c < 0 || c >= COLS || r < 0 || r >= ROWS) continue;

      var idx = r * COLS + c;
      if (depth < this.zBuf[idx]) {
        this.zBuf[idx] = depth;
        if (this.ptTwinkle[i]) {
          var lit = Math.sin(t * 5.2 + this.ptPhase[i]) > -0.15;
          this.chBuf[idx] = lit ? "*" : "+";
          this.colIdxBuf[idx] = lit ? this.ptCol[i] : 15;
        } else {
          this.chBuf[idx] = String.fromCharCode(this.ptCh[i]);
          this.colIdxBuf[idx] = this.ptCol[i];
        }
      }
    }

    this._drawStar(t);

    for (i = 0; i < this.snow.length; i++) {
      var s = this.snow[i];
      this._plot(s.x * COLS, s.y * ROWS, 2.2 + (1 - s.depth), s.ch, s.depth > 0.9 ? 12 : 22);
    }

    if (t >= T_MSG) {
      var msg = this.bannerText;
      var shown = Math.min(msg.length, Math.floor((t - T_MSG) * 10));
      var startCol = Math.max(0, Math.floor((COLS - msg.length) / 2));
      var msgRow = ROWS - 6;
      var tintCols = [10, 8, 2];
      for (i = 0; i < shown; i++) {
        if (msg[i] !== " ") {
          this._plot(startCol + i, msgRow, 0.1, msg[i], tintCols[i % 3]);
        }
      }
    }

    // HUD มุมบนขวาและมุมล่างซ้ายเหมือนในคลิป
    var timeLabel = "t " + t.toFixed(2).padStart(5, "0") + "s";
    for (i = 0; i < timeLabel.length; i++) {
      this._plot(COLS - timeLabel.length - 2 + i, 1, 0.05, timeLabel[i], 23);
    }

    var deg = ((angle * 180) / Math.PI) % 360;
    var rotLabel = "rotation " + deg.toFixed(1) + "°";
    for (i = 0; i < rotLabel.length; i++) {
      this._plot(2 + i, ROWS - 3, 0.05, rotLabel[i], 22);
    }

    // วาดตารางตัวอักษร 88x74 ลง Canvas
    ctx.font = '600 13px "Cascadia Mono", "Consolas", "Courier New", monospace';
    ctx.textBaseline = "top";
    var lastCol = -1;
    for (var row = 0; row < ROWS; row++) {
      var yPx = row * CH;
      for (var col = 0; col < COLS; col++) {
        var idx = row * COLS + col;
        var ci = this.colIdxBuf[idx];
        if (ci < 0) continue;
        lettersCount++;
        if (ci !== lastCol) {
          ctx.fillStyle = PALETTE[ci];
          lastCol = ci;
        }
        ctx.fillText(this.chBuf[idx], col * CW, yPx);
      }
    }

    // แสดงจำนวนตัวอักษรจริงมุมล่างซ้าย
    ctx.fillStyle = PALETTE[22];
    ctx.fillText("letters " + lettersCount.toLocaleString("en-US"), 2 * CW, (ROWS - 2) * CH);

    if (this.onTimeUpdate) {
      this.onTimeUpdate(t, LOOP_SECONDS);
    }
  };

  AsciiChristmasTree.prototype._tick = function (now) {
    if (!this.running) return;
    var elapsed = (now - this.startMs) / 1000;
    var dt = this.lastTime ? Math.min(0.05, (now - this.lastTime) / 1000) : 1 / 60;
    this.lastTime = now;
    this.renderAtTime(elapsed, dt);
    this.rafId = global.requestAnimationFrame(this._tick.bind(this));
  };

  AsciiChristmasTree.prototype.start = function () {
    if (this.running) return;
    this.resize();
    if (this.reducedMotion) {
      this.renderAtTime(16.0, 0.02);
      return;
    }
    this.running = true;
    this.startMs = global.performance ? global.performance.now() : Date.now();
    this.lastTime = this.startMs;
    this.rafId = global.requestAnimationFrame(this._tick.bind(this));
  };

  AsciiChristmasTree.prototype.restart = function () {
    this.stop();
    this._initSnow();
    this.start();
  };

  AsciiChristmasTree.prototype.stop = function () {
    this.running = false;
    if (this.rafId !== null && global.cancelAnimationFrame) {
      global.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  };

  global.AsciiChristmasTree = AsciiChristmasTree;
})(window);
