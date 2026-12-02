/* ============================================================================
 * ควบคุมการทำงานหลักของเว็บ: กล่องของขวัญ, บอร์ดโพลารอยด์, ไลต์บ็อกซ์, หิมะ และหน้าสุดท้าย 3D ASCII
 * ============================================================================ */
(function () {
  "use strict";

  var cfg = window.GIFT_CONFIG || {};
  var memories = Array.isArray(cfg.memories) ? cfg.memories : [];
  var reducedMotion = Boolean(
    window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );

  // สติกเกอร์คริสต์มาสน่ารักๆ แบบ SVG (ใช้เฉพาะ template คงที่ ไม่ปนข้อความจาก config)
  var STICKERS = {
    holly:
      '<svg viewBox="0 0 36 36" aria-hidden="true"><path d="M18 19 C11 10, 3 12, 4 21 C10 24, 15 22, 18 19 Z" fill="#0F766E"/><path d="M18 19 C25 10, 33 12, 32 21 C26 24, 21 22, 18 19 Z" fill="#14B8A6"/><circle cx="18" cy="19" r="3.5" fill="#E11D48"/><circle cx="15" cy="22" r="2.6" fill="#FB7185"/><circle cx="21" cy="22" r="2.6" fill="#E11D48"/></svg>',
    tree:
      '<svg viewBox="0 0 36 36" aria-hidden="true"><rect x="15" y="26" width="6" height="6" rx="1" fill="#7C4A2D"/><polygon points="18,4 7,26 29,26" fill="#0F766E"/><polygon points="18,9 9,22 27,22" fill="#14B8A6"/><circle cx="18" cy="4" r="2.6" fill="#FDE047"/><circle cx="15" cy="18" r="2" fill="#FB7185"/><circle cx="21" cy="21" r="2" fill="#FDE047"/></svg>',
    star:
      '<svg viewBox="0 0 36 36" aria-hidden="true"><polygon points="18,3 22,13 33,14 24,21 27,32 18,26 9,32 12,21 3,14 14,13" fill="#FBBF24" stroke="#FEF08A" stroke-width="1.5"/></svg>',
    gingerbread:
      '<svg viewBox="0 0 36 36" aria-hidden="true"><circle cx="18" cy="11" r="6" fill="#B97A45"/><rect x="12" y="16" width="12" height="14" rx="5" fill="#B97A45"/><circle cx="16" cy="10" r="1.1" fill="#242236"/><circle cx="20" cy="10" r="1.1" fill="#242236"/><circle cx="18" cy="21" r="1.6" fill="#E11D48"/><circle cx="18" cy="26" r="1.6" fill="#FFFDF8"/></svg>',
    candycane:
      '<svg viewBox="0 0 36 36" aria-hidden="true"><path d="M13 13 C13 6, 23 6, 23 13 L23 30" fill="none" stroke="#E11D48" stroke-width="5.5" stroke-linecap="round"/><path d="M13 13 C13 6, 23 6, 23 13 L23 30" fill="none" stroke="#FFFDF8" stroke-width="5.5" stroke-dasharray="4 5" stroke-linecap="round"/></svg>',
    bow:
      '<svg viewBox="0 0 36 36" aria-hidden="true"><ellipse cx="11" cy="18" rx="8" ry="6" transform="rotate(-15 11 18)" fill="#E11D48"/><ellipse cx="25" cy="18" rx="8" ry="6" transform="rotate(15 25 18)" fill="#E11D48"/><circle cx="18" cy="18" r="4" fill="#FDE047"/></svg>',
    snowflake:
      '<svg viewBox="0 0 36 36" aria-hidden="true"><g stroke="#38BDF8" stroke-width="2.4" stroke-linecap="round"><line x1="18" y1="4" x2="18" y2="32"/><line x1="6" y1="11" x2="30" y2="25"/><line x1="30" y1="11" x2="6" y2="25"/></g><circle cx="18" cy="18" r="3" fill="#BAE6FD"/></svg>',
    heart:
      '<svg viewBox="0 0 36 36" aria-hidden="true"><path d="M18 14 C18 9, 9 7, 7 13 C5 19, 18 29, 18 29 C18 29, 31 19, 29 13 C27 7, 18 9, 18 14 Z" fill="#FB7185"/></svg>',
    mug:
      '<svg viewBox="0 0 36 36" aria-hidden="true"><path d="M25 16 C30 16, 30 24, 25 24" fill="none" stroke="#E11D48" stroke-width="3"/><rect x="8" y="13" width="17" height="16" rx="4" fill="#E11D48"/><ellipse cx="16.5" cy="13" rx="8.5" ry="3" fill="#FFFDF8"/></svg>'
  };

  function $(id) {
    return document.getElementById(id);
  }

  function setText(id, value) {
    var el = $(id);
    if (el && typeof value === "string") {
      el.textContent = value;
    }
  }

  // --------------------------------------------------------------------------
  // 1. ใส่ข้อความจาก config.js ลงในหน้าเว็บ
  // --------------------------------------------------------------------------
  function hydrateCopy() {
    if (cfg.pageTitle) document.title = cfg.pageTitle;

    if (cfg.intro) {
      setText("intro-tag", cfg.intro.tagLabel);
      setText("intro-headline", cfg.intro.headline);
      setText("intro-subline", cfg.intro.subline);
      setText("intro-hint", cfg.intro.buttonHint);
    }

    if (cfg.hero) {
      setText("hero-badge", cfg.hero.badge);
      setText("hero-title", cfg.hero.title);
      setText("hero-subtitle", cfg.hero.subtitle);
      setText("hero-instruction", cfg.hero.instruction);
    }

    if (cfg.letter) {
      setText("letter-badge", cfg.letter.badge);
      setText("letter-heading", cfg.letter.heading);
      setText("letter-greeting", cfg.letter.greeting);
      setText("letter-closing", cfg.letter.closing);
      setText("letter-signature", cfg.letter.signature);
      setText("letter-ps", cfg.letter.ps);

      var pWrap = $("letter-paragraphs");
      if (pWrap && Array.isArray(cfg.letter.paragraphs)) {
        pWrap.textContent = "";
        cfg.letter.paragraphs.forEach(function (text) {
          var p = document.createElement("p");
          p.textContent = text;
          pWrap.appendChild(p);
        });
      }
    }

    if (cfg.finale) {
      setText("open-finale-label", cfg.finale.triggerButtonText);
      setText("finale-cta-sub", cfg.finale.triggerSubtext);
      setText("finale-badge", cfg.finale.badge);
      setText("finale-title", cfg.finale.title);
      setText("finale-closing", cfg.finale.closing);
      setText("finale-signature", cfg.finale.signature);
      setText("finale-back-btn", cfg.finale.backButtonText);
      setText("finale-replay-btn", cfg.finale.replayButtonText);
    }

    if (cfg.footer) {
      setText("footer-note", cfg.footer.note);
      setText("replay-gift-btn", cfg.footer.replayGiftText);
    }
  }

  // --------------------------------------------------------------------------
  // 2. สร้างการ์ดโพลารอยด์บนบอร์ด (3D Flip + ซูมเต็มจอ)
  // --------------------------------------------------------------------------
  function renderPolaroids() {
    var board = $("polaroid-board");
    if (!board) return;
    board.textContent = "";

    memories.forEach(function (mem, index) {
      var scene = document.createElement("div");
      scene.className = "polaroid-scene";
      var tilt = typeof mem.tilt === "number" ? mem.tilt : (index % 2 === 0 ? -2.2 : 2.2);
      scene.style.setProperty("--tilt", tilt + "deg");

      var card = document.createElement("div");
      card.className = "polaroid-card";
      card.tabIndex = 0;
      card.setAttribute("role", "button");
      card.setAttribute("aria-pressed", "false");
      card.setAttribute("aria-label", (mem.caption || "รูปความทรงจำ") + " — แตะเพื่อพลิกอ่านข้อความด้านหลัง");

      // ด้านหน้า
      var front = document.createElement("div");
      front.className = "polaroid-face polaroid-face--front";

      var tape = document.createElement("span");
      tape.className = "washi-tape tape--" + (mem.tape || "aurora-teal");
      tape.setAttribute("aria-hidden", "true");
      front.appendChild(tape);

      var photoWrap = document.createElement("div");
      photoWrap.className = "polaroid-photo-wrap";

      var img = document.createElement("img");
      img.className = "polaroid-img";
      img.src = mem.image || "";
      img.alt = mem.caption || "รูปความทรงจำ";
      img.loading = "lazy";
      img.onerror = function () {
        img.style.display = "none";
        var fb = document.createElement("div");
        fb.className = "polaroid-img-fallback";
        fb.textContent = "ไม่พบไฟล์รูป (" + (mem.image || "") + ")";
        photoWrap.appendChild(fb);
      };
      photoWrap.appendChild(img);

      var zoomBtn = document.createElement("button");
      zoomBtn.type = "button";
      zoomBtn.className = "zoom-btn";
      zoomBtn.setAttribute("aria-label", "ซูมดูรูป " + (mem.caption || ""));
      zoomBtn.innerHTML =
        '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16.65" y2="16.65"/><line x1="11" y1="8" x2="11" y2="14"/><line x1="8" y1="11" x2="14" y2="11"/></svg>';
      zoomBtn.addEventListener("click", function (ev) {
        ev.stopPropagation();
        openLightbox(index, zoomBtn);
      });
      photoWrap.appendChild(zoomBtn);
      front.appendChild(photoWrap);

      var capRow = document.createElement("div");
      capRow.className = "polaroid-caption-row";
      var cap = document.createElement("p");
      cap.className = "polaroid-caption";
      cap.textContent = mem.caption || "";
      capRow.appendChild(cap);

      var stickerWrap = document.createElement("span");
      stickerWrap.className = "polaroid-sticker";
      stickerWrap.setAttribute("aria-hidden", "true");
      stickerWrap.innerHTML = STICKERS[mem.sticker] || STICKERS.star;
      capRow.appendChild(stickerWrap);
      front.appendChild(capRow);

      var hint = document.createElement("p");
      hint.className = "polaroid-flip-hint";
      hint.textContent = "แตะเพื่อพลิกอ่านข้อความด้านหลัง ↻";
      front.appendChild(hint);

      // ด้านหลัง
      var back = document.createElement("div");
      back.className = "polaroid-face polaroid-face--back";

      var backHead = document.createElement("div");
      backHead.className = "back-header";
      var dateBadge = document.createElement("span");
      dateBadge.className = "back-date";
      dateBadge.textContent = mem.date || "ความทรงจำ";
      backHead.appendChild(dateBadge);

      var backSticker = document.createElement("span");
      backSticker.className = "polaroid-sticker";
      backSticker.setAttribute("aria-hidden", "true");
      backSticker.innerHTML = STICKERS[mem.sticker] || STICKERS.heart;
      backHead.appendChild(backSticker);
      back.appendChild(backHead);

      var msg = document.createElement("p");
      msg.className = "back-message";
      msg.textContent = mem.message || "";
      back.appendChild(msg);

      var backFooter = document.createElement("div");
      backFooter.className = "back-footer";

      var backZoomBtn = document.createElement("button");
      backZoomBtn.type = "button";
      backZoomBtn.className = "back-zoom-btn";
      backZoomBtn.textContent = "ดูรูปเต็มจอ";
      backZoomBtn.addEventListener("click", function (ev) {
        ev.stopPropagation();
        openLightbox(index, backZoomBtn);
      });
      backFooter.appendChild(backZoomBtn);

      var backHint = document.createElement("span");
      backHint.className = "back-flip-hint";
      backHint.textContent = "แตะเพื่อพลิกกลับ ↺";
      backFooter.appendChild(backHint);
      back.appendChild(backFooter);

      card.appendChild(front);
      card.appendChild(back);

      function toggleFlip() {
        var flipped = card.classList.toggle("is-flipped");
        card.setAttribute("aria-pressed", flipped ? "true" : "false");
      }

      card.addEventListener("click", toggleFlip);
      card.addEventListener("keydown", function (ev) {
        if (ev.key === "Enter" || ev.key === " ") {
          ev.preventDefault();
          toggleFlip();
        }
      });

      scene.appendChild(card);
      board.appendChild(scene);
    });
  }

  // --------------------------------------------------------------------------
  // 3. หน้าต่างซูมรูปเต็มจอ (Lightbox)
  // --------------------------------------------------------------------------
  var activeLightboxIndex = 0;
  var lastFocusedEl = null;

  function renderLightboxItem(index) {
    if (!memories.length) return;
    activeLightboxIndex = ((index % memories.length) + memories.length) % memories.length;
    var item = memories[activeLightboxIndex];
    var img = $("lightbox-img");
    if (img) {
      img.src = item.image || "";
      img.alt = item.caption || "";
    }
    setText("lightbox-date", item.date || "");
    setText("lightbox-caption", item.caption || "");
    setText("lightbox-message", item.message || "");
    setText("lightbox-counter", "รูปที่ " + (activeLightboxIndex + 1) + " / " + memories.length);
  }

  function openLightbox(index, triggerEl) {
    var lb = $("lightbox");
    if (!lb) return;
    lastFocusedEl = triggerEl || document.activeElement;
    renderLightboxItem(index);
    lb.hidden = false;
    document.body.classList.add("is-modal-open");
    var closeBtn = $("lightbox-close");
    if (closeBtn) closeBtn.focus();
  }

  function closeLightbox() {
    var lb = $("lightbox");
    if (!lb || lb.hidden) return;
    lb.hidden = true;
    document.body.classList.remove("is-modal-open");
    if (lastFocusedEl && typeof lastFocusedEl.focus === "function") {
      lastFocusedEl.focus();
    }
  }

  // --------------------------------------------------------------------------
  // 4. หิมะตกเบาๆ และพลุกระดาษตอนเปิดกล่องของขวัญ
  // --------------------------------------------------------------------------
  var snowPaused = false;
  var snowRaf = null;

  function startSnowfall() {
    if (reducedMotion || (cfg.settings && cfg.settings.enableSnow === false)) return;
    var canvas = $("snow-canvas");
    if (!canvas) return;
    var ctx = canvas.getContext("2d");
    var flakes = [];
    var w = 0;
    var h = 0;

    function resize() {
      w = window.innerWidth || 1024;
      h = window.innerHeight || 768;
      canvas.width = w;
      canvas.height = h;
    }

    resize();
    window.addEventListener("resize", resize);

    var count = w < 640 ? 42 : 76;
    for (var i = 0; i < count; i++) {
      flakes.push({
        x: Math.random() * w,
        y: Math.random() * h,
        r: 1.3 + Math.random() * 2.5,
        vy: 0.45 + Math.random() * 0.9,
        vx: (Math.random() - 0.3) * 0.5,
        gold: Math.random() > 0.84
      });
    }

    function step() {
      if (!snowPaused && !document.hidden) {
        ctx.clearRect(0, 0, w, h);
        for (var j = 0; j < flakes.length; j++) {
          var f = flakes[j];
          f.y += f.vy;
          f.x += f.vx;
          if (f.y > h) {
            f.y = -6;
            f.x = Math.random() * w;
          }
          if (f.x > w) f.x = 0;
          if (f.x < 0) f.x = w;
          ctx.fillStyle = f.gold ? "rgba(253, 224, 71, 0.72)" : "rgba(248, 250, 252, 0.72)";
          ctx.beginPath();
          ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      snowRaf = window.requestAnimationFrame(step);
    }

    snowRaf = window.requestAnimationFrame(step);
  }

  function launchConfettiBurst() {
    if (reducedMotion) return;
    var canvas = $("confetti-canvas");
    if (!canvas) return;
    var ctx = canvas.getContext("2d");
    var w = window.innerWidth || 1024;
    var h = window.innerHeight || 768;
    canvas.width = w;
    canvas.height = h;

    var colors = ["#34D399", "#2DD4BF", "#FDE047", "#FB7185", "#A78BFA", "#FFFDF8"];
    var pieces = [];
    for (var i = 0; i < 85; i++) {
      var angle = -Math.PI / 2 + (Math.random() - 0.5) * 1.9;
      var speed = 4 + Math.random() * 9;
      pieces.push({
        x: w * 0.5,
        y: h * 0.48,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 2,
        size: 5 + Math.random() * 6,
        rot: Math.random() * Math.PI * 2,
        vr: (Math.random() - 0.5) * 0.2,
        color: colors[i % colors.length],
        alpha: 1
      });
    }

    function frame() {
      ctx.clearRect(0, 0, w, h);
      var alive = false;
      for (var i = 0; i < pieces.length; i++) {
        var p = pieces[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.24;
        p.rot += p.vr;
        p.alpha -= 0.012;
        if (p.alpha <= 0) continue;
        alive = true;
        ctx.save();
        ctx.globalAlpha = p.alpha;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size / 2, -p.size / 3, p.size, p.size * 0.65);
        ctx.restore();
      }
      if (alive) {
        window.requestAnimationFrame(frame);
      } else {
        ctx.clearRect(0, 0, w, h);
      }
    }

    window.requestAnimationFrame(frame);
  }

  // --------------------------------------------------------------------------
  // 5. หน้าสุดท้าย: ต้นคริสต์มาส 3D ASCII + ข้อความซึ้งๆ ทีละประโยค
  // --------------------------------------------------------------------------
  var asciiTree = null;
  var finaleTimers = [];
  var finaleFocusReturn = null;

  function clearFinaleTimers() {
    while (finaleTimers.length) {
      window.clearTimeout(finaleTimers.pop());
    }
  }

  function playFinaleMessages() {
    clearFinaleTimers();
    var linesContainer = $("finale-lines");
    var signoff = $("finale-signoff");
    if (!linesContainer) return;

    linesContainer.textContent = "";
    if (signoff) signoff.classList.remove("is-visible");

    var lines = (cfg.finale && Array.isArray(cfg.finale.lines)) ? cfg.finale.lines : [];
    var stepMs = (cfg.settings && cfg.settings.finaleLineIntervalMs) || 2100;

    lines.forEach(function (text, idx) {
      var p = document.createElement("p");
      p.className = "finale-line";
      p.textContent = text;
      linesContainer.appendChild(p);

      if (reducedMotion) {
        p.classList.add("is-visible");
      } else {
        var timer = window.setTimeout(function () {
          p.classList.add("is-visible");
        }, 450 + idx * stepMs);
        finaleTimers.push(timer);
      }
    });

    if (signoff) {
      if (reducedMotion) {
        signoff.classList.add("is-visible");
      } else {
        var endTimer = window.setTimeout(function () {
          signoff.classList.add("is-visible");
        }, 650 + lines.length * stepMs);
        finaleTimers.push(endTimer);
      }
    }
  }

  function openFinale(triggerEl) {
    var page = $("finale-page");
    var canvas = $("ascii-tree-canvas");
    if (!page || !canvas) return;

    finaleFocusReturn = triggerEl || document.activeElement;
    snowPaused = true;
    page.hidden = false;
    document.body.classList.add("is-modal-open");

    window.requestAnimationFrame(function () {
      page.classList.add("is-visible");
      if (!asciiTree && window.AsciiChristmasTree) {
        asciiTree = new window.AsciiChristmasTree(canvas, { reducedMotion: reducedMotion });
      }
      if (asciiTree) {
        asciiTree.restart();
      }
      playFinaleMessages();
    });

    var backBtn = $("finale-back-btn");
    if (backBtn) backBtn.focus();
  }

  function closeFinale() {
    var page = $("finale-page");
    if (!page || page.hidden) return;
    clearFinaleTimers();
    if (asciiTree) asciiTree.stop();
    page.classList.remove("is-visible");
    page.hidden = true;
    document.body.classList.remove("is-modal-open");
    snowPaused = false;
    if (finaleFocusReturn && typeof finaleFocusReturn.focus === "function") {
      finaleFocusReturn.focus();
    }
  }

  // --------------------------------------------------------------------------
  // 6. การเชื่อมต่อ Event ทั้งหมดเมื่อโหลดหน้าเว็บ
  // --------------------------------------------------------------------------
  function bindEvents() {
    var intro = $("gift-intro");
    var giftBtn = $("gift-box-btn");
    var mainContent = $("main-content");
    var replayGiftBtn = $("replay-gift-btn");

    if (giftBtn && intro && mainContent) {
      giftBtn.addEventListener("click", function () {
        if (giftBtn.classList.contains("is-opening")) return;
        giftBtn.classList.add("is-opening");
        launchConfettiBurst();

        window.setTimeout(function () {
          intro.classList.add("is-leaving");
          mainContent.classList.remove("is-hidden");
          mainContent.setAttribute("aria-hidden", "false");
          mainContent.focus();
        }, reducedMotion ? 50 : 620);
      });
    }

    if (replayGiftBtn && intro && giftBtn && mainContent) {
      replayGiftBtn.addEventListener("click", function () {
        window.scrollTo({ top: 0, behavior: reducedMotion ? "auto" : "smooth" });
        giftBtn.classList.remove("is-opening");
        intro.classList.remove("is-leaving");
        mainContent.classList.add("is-hidden");
        mainContent.setAttribute("aria-hidden", "true");
        giftBtn.focus();
      });
    }

    // Lightbox events
    var lbBackdrop = $("lightbox-backdrop");
    var lbClose = $("lightbox-close");
    var lbPrev = $("lightbox-prev");
    var lbNext = $("lightbox-next");

    if (lbBackdrop) lbBackdrop.addEventListener("click", closeLightbox);
    if (lbClose) lbClose.addEventListener("click", closeLightbox);
    if (lbPrev) lbPrev.addEventListener("click", function () { renderLightboxItem(activeLightboxIndex - 1); });
    if (lbNext) lbNext.addEventListener("click", function () { renderLightboxItem(activeLightboxIndex + 1); });

    // Swipe บนมือถือใน Lightbox
    var touchStartX = 0;
    var lb = $("lightbox");
    if (lb) {
      lb.addEventListener("touchstart", function (ev) {
        if (ev.touches && ev.touches[0]) touchStartX = ev.touches[0].clientX;
      }, { passive: true });
      lb.addEventListener("touchend", function (ev) {
        if (!ev.changedTouches || !ev.changedTouches[0]) return;
        var dx = ev.changedTouches[0].clientX - touchStartX;
        if (Math.abs(dx) > 45) {
          renderLightboxItem(activeLightboxIndex + (dx < 0 ? 1 : -1));
        }
      }, { passive: true });
    }

    // Finale events
    var openFinaleBtn = $("open-finale-btn");
    var finaleBackBtn = $("finale-back-btn");
    var finaleReplayBtn = $("finale-replay-btn");

    if (openFinaleBtn) {
      openFinaleBtn.addEventListener("click", function () {
        openFinale(openFinaleBtn);
      });
    }
    if (finaleBackBtn) {
      finaleBackBtn.addEventListener("click", closeFinale);
    }
    if (finaleReplayBtn) {
      finaleReplayBtn.addEventListener("click", function () {
        if (asciiTree) asciiTree.restart();
        playFinaleMessages();
      });
    }

    // คีย์บอร์ด
    document.addEventListener("keydown", function (ev) {
      var finalePage = $("finale-page");
      if (finalePage && !finalePage.hidden) {
        if (ev.key === "Escape") closeFinale();
        return;
      }
      if (lb && !lb.hidden) {
        if (ev.key === "Escape") closeLightbox();
        if (ev.key === "ArrowLeft") renderLightboxItem(activeLightboxIndex - 1);
        if (ev.key === "ArrowRight") renderLightboxItem(activeLightboxIndex + 1);
      }
    });

    window.addEventListener("resize", function () {
      var finalePage = $("finale-page");
      if (asciiTree && finalePage && !finalePage.hidden) {
        asciiTree.resize();
      }
    });
  }

  function init() {
    hydrateCopy();
    renderPolaroids();
    bindEvents();
    startSnowfall();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
