/* ==========================================================================
   KRYSTEN LOI · FORGING DIGITAL THUNDER
   Vanilla JS. No libraries. Every page loads this one file.
   ========================================================================== */
(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = matchMedia("(pointer: fine)").matches;
  const store = {
    get(k) { try { return sessionStorage.getItem(k); } catch { return null; } },
    set(k, v) { try { sessionStorage.setItem(k, v); } catch {} },
  };


  /* ---------- 0. Smooth scroll (lerped wheel, no speed cap) ---------- */
  const smoothOn = finePointer && !reduce;
  let sTarget = scrollY, sCurrent = scrollY, sRunning = false;
  const maxY = () => document.documentElement.scrollHeight - innerHeight;
  const sTick = () => {
    if (!sRunning) return; // discard a frame resumed from the browser's back/forward cache
    sCurrent += (sTarget - sCurrent) * 0.18;           // ~300ms settle: smooth, never sluggish
    if (Math.abs(sTarget - sCurrent) < 0.5) { sCurrent = sTarget; sRunning = false; }
    window.scrollTo(0, sCurrent);
    if (sRunning) requestAnimationFrame(sTick);
  };
  const sKick = () => { if (!sRunning) { sRunning = true; requestAnimationFrame(sTick); } };
  if (smoothOn) {
    addEventListener("wheel", (e) => {
      if (e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      if (e.target.closest && e.target.closest(".lightbox.is-open, .nav.is-open")) return;
      e.preventDefault();
      let dy = e.deltaY;
      if (e.deltaMode === 1) dy *= 40; else if (e.deltaMode === 2) dy *= innerHeight;
      if (!sRunning) sCurrent = scrollY;
      sTarget = Math.max(0, Math.min(maxY(), (sRunning ? sTarget : scrollY) + dy));
      sKick();
    }, { passive: false });
    // keyboard, scrollbar drag, find-in-page: hand control back to the browser
    addEventListener("scroll", () => { if (!sRunning) sTarget = sCurrent = scrollY; }, { passive: true });
  }
  const scrollToY = (y) => {
    y = Math.max(0, Math.min(maxY(), y));
    if (!smoothOn) return window.scrollTo({ top: y, behavior: reduce ? "auto" : "smooth" });
    sCurrent = scrollY; sTarget = y; sKick();
  };
  const scrollToEl = (el) => scrollToY(el.getBoundingClientRect().top + scrollY - 90);

  /* ---------- 1. Split text into letters / words ---------- */
  $$("[data-split]").forEach((el) => {
    let i = 0;
    const walk = (node) => {
      [...node.childNodes].forEach((n) => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach((word) => {
            if (!word) return;
            if (!word.trim()) { frag.appendChild(document.createTextNode(" ")); return; }
            const wrap = document.createElement("span"); wrap.className = "word";
            [...word].forEach((c) => {
              const s = document.createElement("span");
              s.className = "ch"; s.style.setProperty("--i", i++); s.textContent = c;
              wrap.appendChild(s);
            });
            frag.appendChild(wrap);
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1) walk(n);
      });
    };
    walk(el);
    el.classList.add("split");
  });

  $$("[data-words]").forEach((el) => {
    const walk = (node) => {
      [...node.childNodes].forEach((n) => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach((w) => {
            if (!w.trim()) { frag.appendChild(document.createTextNode(w)); return; }
            const s = document.createElement("span");
            s.className = "w" + (node.dataset && node.dataset.gold !== undefined ? " gold" : "");
            s.textContent = w;
            frag.appendChild(s);
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1) walk(n);
      });
    };
    walk(el);
  });

  /* ---------- 2. Storm canvas: procedural lightning ---------- */
  const canvas = $("#storm");
  const ctx = canvas.getContext("2d");
  const sky = $(".sky");
  const flash = $(".flash");
  let W = 0, H = 0, DPR = Math.min(devicePixelRatio || 1, 2);
  const bolts = [];

  const resize = () => {
    W = innerWidth; H = innerHeight;
    canvas.width = W * DPR; canvas.height = H * DPR;
    canvas.style.width = W + "px"; canvas.style.height = H + "px";
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  };
  resize();
  addEventListener("resize", resize);

  // Midpoint displacement: a jagged path that still "knows" where it's going.
  function path(x1, y1, x2, y2, rough, depth) {
    let pts = [[x1, y1], [x2, y2]];
    let off = Math.hypot(x2 - x1, y2 - y1) * rough;
    for (let d = 0; d < depth; d++) {
      const next = [pts[0]];
      for (let i = 0; i < pts.length - 1; i++) {
        const [ax, ay] = pts[i], [bx, by] = pts[i + 1];
        const mx = (ax + bx) / 2, my = (ay + by) / 2;
        const nx = -(by - ay), ny = bx - ax, len = Math.hypot(nx, ny) || 1;
        const r = (Math.random() * 2 - 1) * off;
        next.push([mx + (nx / len) * r, my + (ny / len) * r], pts[i + 1]);
      }
      pts = next; off /= 2;
    }
    return pts;
  }

  function makeBolt(tx, ty, power = 1) {
    const sx = tx + (Math.random() - 0.5) * W * 0.35;
    const main = path(sx, -20, tx, ty, 0.22, 7);
    const branches = [];
    const n = Math.round(2 + Math.random() * 4 * power);
    for (let b = 0; b < n; b++) {
      const at = main[Math.floor(main.length * (0.15 + Math.random() * 0.6))];
      const ang = Math.atan2(ty - at[1], tx - at[0]) + (Math.random() - 0.5) * 1.6;
      const len = (60 + Math.random() * 220) * power;
      branches.push(path(at[0], at[1], at[0] + Math.cos(ang) * len, at[1] + Math.sin(ang) * len, 0.3, 5));
    }
    bolts.push({ main, branches, born: performance.now(), life: 520, power });
  }

  function strokePath(pts, width, alpha) {
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.lineWidth = width;
    ctx.globalAlpha = alpha;
    ctx.stroke();
  }

  function draw(now) {
    ctx.clearRect(0, 0, W, H);
    for (let i = bolts.length - 1; i >= 0; i--) {
      const b = bolts[i];
      const t = (now - b.born) / b.life;
      if (t >= 1) { bolts.splice(i, 1); continue; }
      // real lightning re-strikes the same channel: flicker 2-3 times then fade
      const flick = t < 0.1 ? 1 : t < 0.18 ? 0.25 : t < 0.3 ? 0.95 : t < 0.36 ? 0.3 : 1 - t;
      const a = Math.max(0, flick) * b.power;
      ctx.lineCap = "round"; ctx.lineJoin = "round";
      ctx.shadowBlur = 28; ctx.shadowColor = "#e3c15f";
      ctx.strokeStyle = "#e3c15f";
      strokePath(b.main, 8, a * 0.45);
      b.branches.forEach((p) => strokePath(p, 3, a * 0.25));
      ctx.shadowBlur = 8; ctx.strokeStyle = "#fff8e8";
      strokePath(b.main, 2.6, a);
      b.branches.forEach((p) => strokePath(p, 0.9, a * 0.7));
    }
    ctx.globalAlpha = 1; ctx.shadowBlur = 0;
    requestAnimationFrame(draw);
  }
  requestAnimationFrame(draw);

  /* ---------- 3. Thunder audio (synthesised, no files) ---------- */
  let audio = null, soundOn = store.get("kl-sound") === "on";
  function thunder(distance) {
    if (!soundOn) return;
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    const dur = 2.2 + distance * 0.6;
    const buf = audio.createBuffer(1, audio.sampleRate * dur, audio.sampleRate);
    const d = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < d.length; i++) { // brown noise
      const w = Math.random() * 2 - 1;
      last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5;
    }
    const src = audio.createBufferSource(); src.buffer = buf;
    const lp = audio.createBiquadFilter(); lp.type = "lowpass";
    lp.frequency.value = 900 - Math.min(distance, 3) * 220;
    const g = audio.createGain(); const t0 = audio.currentTime;
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(0.9 / (1 + distance), t0 + 0.04);
    g.gain.exponentialRampToValueAtTime(0.25 / (1 + distance), t0 + 0.6);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    src.connect(lp).connect(g).connect(audio.destination);
    src.start();
  }
  const soundBtn = $(".sound");
  if (soundBtn) {
    const sync = () => {
      soundBtn.classList.toggle("is-on", soundOn);
      soundBtn.querySelector("span").textContent = soundOn ? "Sound on" : "Sound off";
      soundBtn.setAttribute("aria-pressed", soundOn);
    };
    sync();
    soundBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      soundOn = !soundOn; store.set("kl-sound", soundOn ? "on" : "off"); sync();
      if (soundOn) strike(W / 2, H * 0.4, 0.8);
    });
  }

  /* ---------- 4. Strike: flash now, rumble later (sound is slower than light) ---------- */
  const kanji = $(".hero-kanji");
  const heroTitle = $(".hero-title");
  const readout = $("[data-readout]");
  let glowRaf = 0;

  function strike(x, y, power = 1) {
    makeBolt(x, y, power);
    if (power > 0.6 && Math.random() > 0.5) setTimeout(() => makeBolt(x + (Math.random() - 0.5) * 120, y, power * 0.5), 60);

    // cloud light + screen flash
    sky.style.setProperty("--fx", (x / W) * 100 + "%");
    sky.style.setProperty("--fy", (y / H) * 60 + "%");
    const start = performance.now();
    cancelAnimationFrame(glowRaf);
    const glow = (now) => {
      const t = (now - start) / 700;
      const v = t > 1 ? 0 : (t < 0.08 ? 1 : t < 0.15 ? 0.3 : t < 0.25 ? 0.9 : 1 - t) * power;
      sky.style.setProperty("--glow", Math.max(0, v));
      flash.style.opacity = Math.max(0, v) * 0.35;
      if (t <= 1) glowRaf = requestAnimationFrame(glow);
    };
    glowRaf = requestAnimationFrame(glow);

    if (kanji) { kanji.classList.add("is-lit"); setTimeout(() => kanji.classList.remove("is-lit"), 220); }
    if (heroTitle) { heroTitle.classList.add("is-charged"); setTimeout(() => heroTitle.classList.remove("is-charged"), 260); }

    // distance in km -> delay. Real sound is ~3s/km; compressed 6x so it feels responsive.
    const km = +(0.3 + Math.random() * 2.7).toFixed(1);
    const delay = (km / 0.343) * 1000 / 6;
    setTimeout(() => {
      thunder(km);
      if (reduce) return;
      $$(".rumble").forEach((el) => {
        el.classList.remove("is-rumbling"); void el.offsetWidth; el.classList.add("is-rumbling");
      });
    }, delay);
  }
  window.KL_strike = strike;

  addEventListener("pointerdown", (e) => {
    if (e.target.closest("a, button, input, .lightbox, iframe, video, [data-drag-carousel], .connect")) return;
    strike(e.clientX, e.clientY, 1);
  });

  // ambient storm, only while the tab is visible
  const ambient = () => {
    if (!document.hidden && !reduce) {
      strike(W * (0.15 + Math.random() * 0.7), H * (0.25 + Math.random() * 0.4), 0.35 + Math.random() * 0.25);
    }
    setTimeout(ambient, 7000 + Math.random() * 9000);
  };

  /* ---------- 5. Cursor ---------- */
  if (finePointer) {
    document.body.classList.add("has-cursor");
    const dot = $(".cursor"), ring = $(".cursor-ring");
    let mx = W / 2, my = H / 2, rx = mx, ry = my;
    addEventListener("pointermove", (e) => { mx = e.clientX; my = e.clientY; const pos = `translate(${mx}px, ${my}px) translate(-50%, -50%)`; dot.style.transform = pos; ring.style.transform = pos; });

    document.addEventListener("pointerover", (e) => {
      ring.classList.toggle("is-link", !!e.target.closest("a, button, [data-drag-carousel]"));
    });
  }

  /* ---------- 6. Magnetic elements ---------- */
  if (finePointer && !reduce) {
    $$("[data-magnetic]").forEach((el) => {
      el.style.transition = "transform 0.5s cubic-bezier(0.16, 1, 0.3, 1)";
      el.addEventListener("pointermove", (e) => {
        const r = el.getBoundingClientRect();
        const x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2;
        el.style.transform = `translate(${x * 0.3}px, ${y * 0.4}px)`;
      });
      el.addEventListener("pointerleave", () => { el.style.transform = ""; });
    });
  }

  /* ---------- 7. Scramble text on nav hover ---------- */
  const glyphs = "ϟ#%&*+=/<>雷01";
  $$("[data-scramble]").forEach((el) => {
    const original = el.textContent; let frame = 0, raf;
    el.addEventListener("mouseenter", () => {
      cancelAnimationFrame(raf); frame = 0;
      const run = () => {
        el.textContent = [...original].map((c, i) => (i < frame / 2 ? c : c === " " ? " " : glyphs[Math.floor(Math.random() * glyphs.length)])).join("");
        if (frame++ < original.length * 2) raf = requestAnimationFrame(run); else el.textContent = original;
      };
      run();
    });
  });

  /* ---------- 8. Reveals + manifesto scroll-light ---------- */
  const io = new IntersectionObserver((entries) => {
    entries.forEach((en) => { if (en.isIntersecting) { en.target.classList.add("is-in"); io.unobserve(en.target); } });
  }, { threshold: 0.15 });
  const startReveals = () => $$(".reveal, .split:not(.hero-title)").forEach((el) => io.observe(el));

  const words = $$(".manifesto .w");
  if (words.length) {
    const block = $(".manifesto");
    const onScroll = () => {
      const r = block.getBoundingClientRect();
      const p = Math.min(1, Math.max(0, (H * 0.85 - r.top) / (r.height + H * 0.1)));
      const lit = Math.floor(p * words.length * 1.15);
      words.forEach((w, i) => w.classList.toggle("is-lit", i < lit));
    };
    addEventListener("scroll", onScroll, { passive: true }); onScroll();
  }

  /* ---------- 9. Highlight peek (image follows cursor) ---------- */
  const peek = $(".peek");
  if (peek && finePointer) {
    let px = 0, py = 0, tx = 0, ty = 0;
    const items = $$(".work-item");
    items.forEach((item, i) => {
      item.addEventListener("mouseenter", () => {
        peek.classList.add("is-on");
        $$(".media", peek).forEach((m, j) => m.classList.toggle("is-active", j === i));
      });
      item.addEventListener("mouseleave", () => peek.classList.remove("is-on"));
    });
    addEventListener("pointermove", (e) => { tx = e.clientX; ty = e.clientY; });
    const follow = () => {
      px += (tx - px) * 0.12; py += (ty - py) * 0.12;
      peek.style.left = px + "px"; peek.style.top = py + "px";
      requestAnimationFrame(follow);
    };
    follow();
  }

  /* ---------- 10. Images: show a styled placeholder until the file exists ---------- */
  $$(".media img").forEach((img) => {
    const fig = img.closest(".media");
    fig.dataset.file = img.dataset.name || img.getAttribute("src").split("/").pop();
    const fail = () => fig.classList.add("is-empty");
    if (img.complete && img.naturalWidth === 0) fail();
    img.addEventListener("error", fail);
    img.addEventListener("load", () => fig.classList.remove("is-empty"));
  });

  // videos: lazy-load reels and only play while on screen
  $$(".media video").forEach((v) => {
    const fig = v.closest(".media");

    fig.dataset.file = v.dataset.name ||
      (v.dataset.src || v.getAttribute("src") || "").split("/").pop();

    v.addEventListener("error", () => fig.classList.add("is-empty"));
    v.addEventListener("loadeddata", () => fig.classList.remove("is-empty"));

    if (v.error) fig.classList.add("is-empty");

    if ("IntersectionObserver" in window) {
      new IntersectionObserver(([en]) => {
        if (en.isIntersecting) {

          // Load the video only when approaching the viewport
          if (v.dataset.src && !v.src) {
            v.src = v.dataset.src;
            v.load();
          }

          if (!reduce) v.play().catch(() => {});

        } else {
          v.pause();
        }
      }, {
        threshold: 0.1,
        rootMargin: "200px 0px"
      }).observe(v);

    } else {
      // Fallback for browsers without IntersectionObserver
      if (v.dataset.src) v.src = v.dataset.src;
    }
  });

  /* ---------- 10b. Pinned horizontal highlights ---------- */
  const hs = $("[data-hscroll]");
  if (hs) {
    const track = $(".hscroll-track", hs), bar = $(".hscroll-bar i", hs);
    const wide = matchMedia("(min-width: 901px)");
    let dist = 0;
    const update = () => {
      if (!dist) return;
      const p = Math.min(1, Math.max(0, -hs.getBoundingClientRect().top / dist));
      track.style.transform = `translate3d(${-p * dist}px, 0, 0)`;
      if (bar) bar.style.transform = `scaleX(${p})`;
    };
    const measure = () => {
      if (!wide.matches) { hs.style.height = ""; track.style.transform = ""; dist = 0; return; }
      dist = Math.max(0, track.offsetWidth - innerWidth);
      hs.style.height = dist + innerHeight + "px";
      update();
    };
    addEventListener("scroll", update, { passive: true });
    addEventListener("resize", measure);
    measure(); setTimeout(measure, 600);
    if (document.fonts) document.fonts.ready.then(measure);
  }

  /* ---------- 10c. Afterglow flash wall: tiles light up like a passing storm ---------- */
  const wall = $("[data-flashwall]");
  if (wall) {
    const fw = $$(".fw-tile", wall);
    if (reduce) fw.forEach((t) => t.classList.add("is-lit"));
    else {
      let last = -1;
      const pulse = () => {
        const r = wall.getBoundingClientRect();
        if (!document.hidden && r.top < innerHeight && r.bottom > 0) {
          let i; do { i = Math.floor(Math.random() * fw.length); } while (i === last && fw.length > 1);
          last = i; const t = fw[i];
          t.classList.add("is-lit"); setTimeout(() => t.classList.remove("is-lit"), 1400);
        }
        setTimeout(pulse, 1500 + Math.random() * 900);
      };
      pulse();
    }
  }

  /* ---------- 10d. Skills light up as you scroll (home + about) ---------- */
  $$("[data-skillwords]").forEach((box) => {
    const ws = $$(".sw", box);
    const onS = () => {
      const r = box.getBoundingClientRect();
      const p = Math.min(1, Math.max(0, (innerHeight * 0.85 - r.top) / (r.height + innerHeight * 0.25)));
      const lit = Math.ceil(p * ws.length);
      ws.forEach((w, i) => w.classList.toggle("is-lit", i < lit));
    };
    addEventListener("scroll", onS, { passive: true }); onS();
  });

  /* ---------- 10e. Philosophy: a horizontal zap behind the quote, each time it comes into view ---------- */
  const SVGNS = "http://www.w3.org/2000/svg";
  $$("[data-zap]").forEach((q) => {
    const svg = $(".zap", q);
    let armed = true;
    const zap = () => {
      const w = q.offsetWidth, h = q.offsetHeight;
      svg.setAttribute("viewBox", `0 0 ${w} ${h}`);
      // top-left corner -> bottom-right corner, weaving behind both lines of text
      const padY = Math.min(40, h * 0.05);
      const pts = path(-2, padY, w + 2, h - padY, 0.12, 6); // edge to edge of the screen
      const toD = (a) => "M" + a.map((p) => p[0].toFixed(1) + " " + p[1].toFixed(1)).join("L");
      const branches = [0.28, 0.55, 0.8].map((f) => {
        const a = pts[Math.floor(pts.length * (f + Math.random() * 0.06))];
        const ang = Math.atan2(h, w) + (Math.random() > 0.5 ? 0.9 : -0.9);
        const len = 60 + Math.random() * 90;
        return path(a[0], a[1], a[0] + Math.cos(ang) * len, a[1] + Math.sin(ang) * len, 0.3, 3);
      });
      svg.innerHTML = "";
      const mk = (cls, d) => { const p = document.createElementNS(SVGNS, "path"); p.setAttribute("class", cls); p.setAttribute("d", d); svg.appendChild(p); return p; };
      // Main bolt travels left -> right at an even pace; each branch only forks off
      // once the main bolt's head actually reaches its fork point (staggered).
      const DRAW = 900, TOTAL = 2300;
      const fade = [{ opacity: 0.9 }, { opacity: 0.9, offset: 0.4 }, { opacity: 0.3, offset: 0.47 }, { opacity: 0.85, offset: 0.55 }, { opacity: 0 }];
      const seg = (p, delay, draw, total) => {
        const L = p.getTotalLength();
        p.style.strokeDasharray = L; p.style.strokeDashoffset = L;
        p.animate([{ strokeDashoffset: L }, { strokeDashoffset: 0 }], { duration: draw, delay, easing: "linear", fill: "both" });
        p.animate(fade, { duration: total, delay, easing: "ease-out", fill: "both" });
      };
      const mainG = mk("zg", toD(pts)), mainC = mk("zc", toD(pts));
      // cumulative length of the main path, so each fork knows how far along it sits
      const cum = [0];
      for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
      const mainLen = cum[cum.length - 1];
      [mainG, mainC].forEach((p) => seg(p, 0, DRAW, TOTAL));
      branches.forEach((b) => {
        const i = pts.findIndex((p) => p[0] === b[0][0] && p[1] === b[0][1]);
        const at = (i < 0 ? b[0][0] / w : cum[i] / mainLen) * DRAW; // ms when the head arrives
        const g = mk("zg zb", toD(b)), c = mk("zc zb", toD(b));
        [g, c].forEach((p) => seg(p, at, 220, Math.max(900, TOTAL - at)));
      });
      q.classList.add("is-zapping", "is-zapped");
      setTimeout(() => q.classList.remove("is-zapping"), 900);
    };
    if (reduce) { q.classList.add("is-zapped"); return; }
    new IntersectionObserver(([en]) => {
      if (en.isIntersecting && armed) { armed = false; setTimeout(zap, 650); }
      else if (!en.isIntersecting) armed = true; // leave + come back = zap again
    }, { threshold: 0.55 }).observe(q);
  });

  /* ---------- 10f. Experience power grid: current runs along the wire, nodes switch on ---------- */
  const grid = $("[data-grid]");
  if (grid) {
    const wrap = $(".grid-wrap", grid), wire = $(".wire", grid), base = $(".wire-base", grid), live = $(".wire-live", grid);
    const nodes = $$(".node", grid);
    const desk = matchMedia("(min-width: 901px)");
    let xs = [], L = 0, started = false, loopT;
    let build = () => {
      const wr = wire.getBoundingClientRect(); // wire spans the full screen width
      wire.setAttribute("viewBox", `0 0 ${wr.width} ${wr.height}`);
      const c = nodes.map((n) => { const r = $(".node-tile", n).getBoundingClientRect(); return [r.left - wr.left + r.width / 2, r.top - wr.top - 1]; });
      xs = c.map((p) => p[0]);
      let pts = [[0, c[0][1]]];
      c.forEach((p, i) => { if (i) pts = pts.concat(path(c[i - 1][0], c[i - 1][1], p[0], p[1], 0.08, 4).slice(1)); else pts.push(p); });
      pts.push([wr.width, c[c.length - 1][1]]);
      const d = "M" + pts.map((p) => p[0].toFixed(1) + " " + p[1].toFixed(1)).join("L");
      base.setAttribute("d", d); live.setAttribute("d", d);
      L = live.getTotalLength();
    };
    const run = (first) => {
      if (!desk.matches) { // mobile: simple cascade, no wire
        nodes.forEach((n, i) => setTimeout(() => { n.classList.add("is-on"); if (!first) { n.classList.remove("is-hit"); void n.offsetWidth; n.classList.add("is-hit"); } }, i * 140));
        return;
      }
      build();
      const dur = 1800, seg = 180, W = wire.getBoundingClientRect().width;
      live.style.strokeDasharray = `${seg} ${L}`;
      live.animate([{ strokeDashoffset: seg, opacity: 1 }, { strokeDashoffset: -L, opacity: 1 }], { duration: dur, easing: "cubic-bezier(.45,0,.25,1)" });
      nodes.forEach((n, i) => {
        const t = (xs[i] / W) * dur * 0.92;
        setTimeout(() => { n.classList.add("is-on"); n.classList.remove("is-hit"); void n.offsetWidth; n.classList.add("is-hit"); }, t);
      });
    };
    if (reduce) nodes.forEach((n) => n.classList.add("is-on"));
    else {
      addEventListener("resize", () => desk.matches && build());
      const glowP = $(".wire-glow", grid);
      const origBuild = build;
      build = () => { origBuild(); if (glowP) glowP.setAttribute("d", base.getAttribute("d")); };
      let visible = false;
      const loop = () => { clearTimeout(loopT); if (!visible) return; if (!document.hidden) run(!started); started = true; loopT = setTimeout(loop, 4500); };
      new IntersectionObserver(([en]) => {
        if (en.isIntersecting && !visible) { visible = true; loopT = setTimeout(loop, 250); }
        else if (!en.isIntersecting) { visible = false; clearTimeout(loopT); }
      }, { threshold: 0.45 }).observe(grid);
      build();
    }
  }

  /* ---------- 11. Gallery: filters + lightbox ---------- */
  const tiles = $$(".tile");
  if (tiles.length) {
    const galleryGrid = $(".masonry");
    let galleryRaf = 0;
    // A fine-grained grid keeps varied image proportions without huge empty rows.
    const sizeGalleryRows = () => {
      galleryRaf = 0;
      if (!galleryGrid?.classList.contains("is-chronological-grid")) {
        tiles.forEach((tile) => tile.style.removeProperty("grid-row-end"));
        return;
      }
      const styles = getComputedStyle(galleryGrid);
      const row = parseFloat(styles.gridAutoRows), gap = parseFloat(styles.rowGap);
      if (!Number.isFinite(row) || !Number.isFinite(gap)) return;
      tiles.forEach((tile) => {
        if (!tile.classList.contains("is-hidden")) {
          const span = Math.max(1, Math.ceil((tile.getBoundingClientRect().height + gap) / (row + gap)));
          const value = `span ${span}`;
          if (tile.style.gridRowEnd !== value) tile.style.gridRowEnd = value;
        }
      });
    };
    const queueGalleryRows = () => { if (!galleryRaf) galleryRaf = requestAnimationFrame(sizeGalleryRows); };
    if ("ResizeObserver" in window) { const observer = new ResizeObserver(queueGalleryRows); tiles.forEach((tile) => observer.observe(tile)); }
    addEventListener("resize", queueGalleryRows, { passive: true });
    queueGalleryRows();
    $$(".filters button").forEach((btn) => {
      const f = btn.dataset.filter;
      const count = f === "all" ? tiles.length : tiles.filter((t) => t.dataset.cat === f).length;
      btn.addEventListener("click", () => {
        $$(".filters button").forEach((b) => b.classList.toggle("is-active", b === btn));
        const gallery = $(".masonry");
        gallery?.classList.toggle("is-video-grid", f === "video");
        gallery?.classList.toggle("is-chronological-grid", f === "all");
        // The All view follows the creation sequence. Individual tabs keep their established order.
        const sorted = f === "all" ? tiles : [...tiles].sort((a, b) => {
          const rank = (tile) => tile.dataset.cat === f ? Number(tile.dataset.filterOrder) : Infinity;
          return rank(a) - rank(b);
        });
        if (gallery) gallery.append(...sorted);
        tiles.forEach((t) => { const hide = f !== "all" && t.dataset.cat !== f; t.classList.toggle("is-hidden", hide); if (!hide) t.classList.add("is-in"); });
        queueGalleryRows();
        strike(btn.getBoundingClientRect().left + btn.offsetWidth / 2, btn.getBoundingClientRect().top, 0.5);
      });
    });

    const lb = $(".lightbox"), stage = $(".lightbox-stage", lb);
    const asset = (p) => (window.__KL_ASSET ? window.__KL_ASSET(p) : p);
    let idx = 0, deck = null;
    const viewable = (t) => !t.classList.contains("is-hidden") && (!t.classList.contains("tile-link") || t.dataset.external === "true");
    const visible = () => $$(".tile", $(".masonry")).filter(viewable);
    const close = () => { lb.classList.remove("is-open"); stage.innerHTML = ""; deck = null; };

    // PDF deck: pre-rendered pages, clickable prototype hotspots, thumbnails
    const renderDeck = (t) => {
      const total = +t.dataset.pages, links = JSON.parse(t.dataset.links || "[]"), ratios = JSON.parse(t.dataset.ratios || "[]");
      const pageMedia = (n) => {
        const groupSize = Number(t.dataset.spriteGroup || 0);
        if (!groupSize) return { url: asset(t.dataset.deck.replace("{n}", String(n).padStart(2, "0"))), position: null };
        const group = Math.floor((n - 1) / groupSize), first = group * groupSize;
        const count = Math.min(groupSize, total - first), offset = n - first - 1;
        return { url: asset(t.dataset.sprite.replace("{n}", String(group + 1).padStart(2, "0"))), position: count > 1 ? (offset / (count - 1)) * 100 : 0 };
      };
      stage.innerHTML = `<div class="deck"><div class="deck-viewer">
        <button class="deck-nav prev" type="button" aria-label="Previous page">‹</button>
        <div class="deck-page"><img alt="" /><div class="deck-links"></div></div>
        <button class="deck-nav next" type="button" aria-label="Next page">›</button>
        </div><div class="deck-bar"><span class="deck-count label"></span><div class="deck-thumbs"></div><a class="deck-pdf" target="_blank" rel="noopener">Open PDF ↗</a></div></div>`;
      const img = $(".deck-page img", stage), hot = $(".deck-links", stage), thumbs = $(".deck-thumbs", stage);
      $(".deck-pdf", stage).href = asset(t.dataset.pdf);
      for (let n = 1; n <= total; n++) {
        const b = document.createElement("button"); b.type = "button"; b.setAttribute("aria-label", "Page " + n);
        const media = pageMedia(n), thumb = document.createElement("img");
        thumb.src = media.url; thumb.alt = ""; thumb.loading = "lazy";
        if (media.position !== null) { thumb.style.objectFit = "cover"; thumb.style.objectPosition = `center ${media.position}%`; }
        b.append(thumb); b.addEventListener("click", () => go(n)); thumbs.appendChild(b);
      }
      const go = (n) => {
        deck.page = Math.min(total, Math.max(1, n));
        const media = pageMedia(deck.page);
        img.src = media.url; img.alt = `${t.dataset.title}, page ${deck.page}`;
        img.style.objectFit = media.position === null ? "contain" : "cover";
        img.style.objectPosition = media.position === null ? "center" : `center ${media.position}%`;
        $(".deck", stage).style.setProperty("--deck-ar", String(ratios[deck.page - 1] || (16 / 9)));
        hot.replaceChildren();
        links.filter((l) => l.p === deck.page).forEach((l) => {
          const link = document.createElement("a"), label = document.createElement("span");
          link.className = `deck-hotspot${l.compact ? " is-text-link" : ""}`;
          // Some preview serializers escape ampersands in data attributes twice.
          link.href = l.href.replace(/&amp;/g, "&"); link.target = "_blank"; link.rel = "noopener";
          link.setAttribute("aria-label", l.label || "Open prototype ↗");
          Object.assign(link.style, { left: `${l.x}%`, top: `${l.y}%`, width: `${l.w}%`, height: `${l.h}%` });
          label.textContent = l.label || "Open prototype ↗"; link.append(label); hot.append(link);
        });
        $(".deck-count", stage).textContent = `Page ${deck.page} / ${total}`;
        $$(".deck-thumbs button", stage).forEach((b, i) => b.classList.toggle("is-active", i + 1 === deck.page));
        $$(".deck-thumbs button", stage)[deck.page - 1].scrollIntoView({ block: "nearest", inline: "center" });
        $(".deck-nav.prev", stage).disabled = deck.page === 1; $(".deck-nav.next", stage).disabled = deck.page === total;
      };
      deck = { page: 1, go };
      $(".deck-nav.prev", stage).addEventListener("click", () => go(deck.page - 1));
      $(".deck-nav.next", stage).addEventListener("click", () => go(deck.page + 1));
      go(1);
    };

    // YouTube: gallery navigation shows a thumbnail linking to a new tab
    const renderVideo = (t) => {
      const id = t.dataset.yt, watch = `https://youtu.be/${id}`;
      const thumb = t.querySelector("img").getAttribute("src");
      const play = `<a class="yt-lb-play" href="${watch}" target="_blank" rel="noopener noreferrer">↗ Watch on YouTube</a>`;
      const ar = (t.style.getPropertyValue("--ar") || "16 / 9").split("/").map(Number);
      stage.innerHTML = `<div class="yt-lb" style="--yar:${ar[0] / ar[1]}"><img src="${thumb}" alt="${t.dataset.title}" />${play}</div>`;

    };

    const show = (i) => {
      const list = visible(); if (!list.length) return;
      idx = (i + list.length) % list.length;
      const t = list[idx]; deck = null;
      stage.innerHTML = "";
      if (t.dataset.kind === "deck") renderDeck(t);
      else if (t.dataset.kind === "youtube") renderVideo(t);
      else {
        const m = t.querySelector(".media").cloneNode(true);
        m.querySelector(".tile-kind")?.remove();
        m.style.setProperty("--ar", getComputedStyle(t).getPropertyValue("--ar") || "4 / 5");
        stage.appendChild(m);
      }
      $("[data-lb-title]", lb).textContent = t.dataset.title;
      $("[data-lb-count]", lb).textContent = `${String(idx + 1).padStart(2, "0")} / ${String(list.length).padStart(2, "0")}`;
    };
    tiles.forEach((t) => { if (!t.classList.contains("tile-link")) t.addEventListener("click", () => { show(visible().indexOf(t)); lb.classList.add("is-open"); }); });
    $("[data-lb-close]", lb).addEventListener("click", close);
    $("[data-lb-prev]", lb).addEventListener("click", () => show(idx - 1));
    $("[data-lb-next]", lb).addEventListener("click", () => show(idx + 1));
    addEventListener("keydown", (e) => {
      if (!lb.classList.contains("is-open")) return;
      if (e.key === "Escape") close();
      // arrows flip deck pages first, then move between gallery pieces
      if (e.key === "ArrowLeft") { if (deck && deck.page > 1) deck.go(deck.page - 1); else show(idx - 1); }
      if (e.key === "ArrowRight") { if (deck && deck.page < +visible()[idx].dataset.pages) deck.go(deck.page + 1); else show(idx + 1); }
    });
  }

  /* ---------- 11b. Drag carousel ---------- */
  $$("[data-drag-carousel]").forEach((el) => {
    let down = false, sx = 0, sl = 0, v = 0, lx = 0, raf;
    el.addEventListener("pointerdown", (e) => {
      if (e.pointerType !== "mouse") return; // touch uses native swipe
      down = true; sx = lx = e.clientX; sl = el.scrollLeft; v = 0; cancelAnimationFrame(raf);
      el.classList.add("is-dragging"); el.setPointerCapture(e.pointerId);
    });
    el.addEventListener("pointermove", (e) => {
      if (!down) return;
      el.scrollLeft = sl - (e.clientX - sx); v = e.clientX - lx; lx = e.clientX;
    });
    const end = () => {
      if (!down) return; down = false; el.classList.remove("is-dragging");
      const glide = () => { v *= 0.94; el.scrollLeft -= v; if (Math.abs(v) > 0.5) raf = requestAnimationFrame(glide); };
      glide();
    };
    el.addEventListener("pointerup", end); el.addEventListener("pointercancel", end);
  });

  /* ---------- 11c. Floating back-to-top + nav bolt ---------- */
  const toTop = $(".to-top");
  if (toTop) {
    const sync = () => toTop.classList.toggle("is-on", scrollY > H * 0.8);
    addEventListener("scroll", sync, { passive: true }); sync();
    toTop.addEventListener("click", () => scrollToY(0));
  }
  /* Nav bolt = quick connect card (email + LinkedIn) */
  const navBolt = $(".nav-bolt"), connect = $(".connect");
  if (navBolt && connect) {
    const setOpen = (open) => {
      connect.classList.toggle("is-open", open);
      connect.setAttribute("aria-hidden", open ? "false" : "true");
      navBolt.setAttribute("aria-expanded", open ? "true" : "false");
      if (open) { const r = navBolt.getBoundingClientRect(); strike(r.left + r.width / 2, Math.min(H * 0.35, 260), 0.6); }
    };
    navBolt.addEventListener("click", (e) => { e.stopPropagation(); setOpen(!connect.classList.contains("is-open")); });
    document.addEventListener("click", (e) => { if (connect.classList.contains("is-open") && !e.target.closest(".connect, .nav-bolt")) setOpen(false); });
    addEventListener("keydown", (e) => { if (e.key === "Escape" && connect.classList.contains("is-open")) { setOpen(false); navBolt.focus(); } });
    const copyBtn = $(".connect-copy", connect);
    if (copyBtn) copyBtn.addEventListener("click", async () => {
      const text = copyBtn.dataset.copy;
      let ok = false;
      try { await navigator.clipboard.writeText(text); ok = true; } catch (_) {
        const t = document.createElement("textarea"); t.value = text; t.style.position = "fixed"; t.style.opacity = "0";
        document.body.appendChild(t); t.select(); try { ok = document.execCommand("copy"); } catch (_) {} t.remove();
      }
      copyBtn.textContent = ok ? "Copied ✓" : "Copy failed";
      copyBtn.classList.toggle("is-done", ok);
      setTimeout(() => { copyBtn.textContent = "Copy"; copyBtn.classList.remove("is-done"); }, 1600);
    });
  }

  /* ---------- Desktop header contrast when scrolling ---------- */
  const header = $(".nav");
  if (header) {
    const syncHeader = () => header.classList.toggle("has-scrolled", window.scrollY > 12);
    addEventListener("scroll", syncHeader, { passive: true });
    syncHeader();
  }

  /* ---------- 12. Mobile menu ---------- */
  const menuBtn = $(".menu-btn");
  if (menuBtn) menuBtn.addEventListener("click", () => {
    const open = $(".nav").classList.toggle("is-open");
    menuBtn.textContent = open ? "Close" : "Menu";
    menuBtn.setAttribute("aria-expanded", String(open));
  });
  addEventListener("keydown", (e) => {
    if (e.key === "Escape" && menuBtn && $(".nav").classList.contains("is-open")) menuBtn.click();
  });

  /* ---------- 13. Page transitions ---------- */
  const veil = $(".veil");
  let navigationTimer = null;
  let isLeaving = false;
  const resetPageTransition = () => {
    clearTimeout(navigationTimer);
    navigationTimer = null;
    isLeaving = false;
    // Back/Forward can restore this exact document with the exit animation frozen at full blue.
    if (veil) {
      veil.getAnimations().forEach((animation) => animation.cancel());
      veil.classList.remove("is-in", "is-out");
      veil.style.removeProperty("transform");
    }
    sRunning = false;
    sTarget = sCurrent = window.scrollY;
  };
  addEventListener("pagehide", resetPageTransition);
  addEventListener("pageshow", (event) => {
    if (!event.persisted) return;
    resetPageTransition();
    document.documentElement.classList.add("no-loader");
    $(".loader")?.classList.add("is-done");
    $(".nav")?.classList.remove("is-open");
    if (menuBtn) { menuBtn.textContent = "Menu"; menuBtn.setAttribute("aria-expanded", "false"); }
    // Let the browser restore its scroll position without the old smooth-scroll target pulling it back.
    requestAnimationFrame(() => { if (!sRunning) sTarget = sCurrent = window.scrollY; });
  });
  function go(href) {
    if (window.__KL_PREVIEW) { window.parent.postMessage({ kl: "nav", href }, "*"); return; }
    location.href = href;
  }
  document.addEventListener("click", (e) => {
    const a = e.target.closest("a[href]");
    if (!a || a.target === "_blank" || e.metaKey || e.ctrlKey) return;
    const href = a.getAttribute("href");
    if (/^(mailto:|tel:|https?:)/.test(href)) return;
    if (href.startsWith("#")) { const t = $(href); if (t) { e.preventDefault(); scrollToEl(t); } return; }
    e.preventDefault();
    if (isLeaving) return;
    isLeaving = true;
    if (reduce || !veil) return go(href);
    veil.classList.remove("is-out"); veil.classList.add("is-in");
    navigationTimer = setTimeout(() => { navigationTimer = null; go(href); }, 450);
  });

  /* ---------- 14. Boot: preloader on first visit, veil on later pages ---------- */
  function boot() {
    if (heroTitle) {
      heroTitle.classList.add("is-in");
      setTimeout(() => strike(W * 0.62, H * 0.55, 1), 350);
    }
    startReveals();
    setTimeout(ambient, 6000);
    const hash = window.__KL_HASH || location.hash;
    if (hash && $(hash)) setTimeout(() => scrollToEl($(hash)), 500);
  }

  const loader = $(".loader");
  const firstVisit = !store.get("kl-charged");
  if (loader && firstVisit && !reduce) {
    store.set("kl-charged", "1");
    const lk = $(".loader-kanji"), pct = $("[data-pct]");
    const t0 = performance.now(), dur = 1900;
    const tick = (now) => {
      const p = Math.min(1, (now - t0) / dur);
      const e = 1 - Math.pow(1 - p, 3);
      lk.style.setProperty("--charge", e * 100 + "%");
      pct.textContent = Math.round(e * 100) + "%";
      if (p < 1) requestAnimationFrame(tick);
      else {
        strike(W / 2, H / 2, 1.2);
        setTimeout(() => { loader.classList.add("is-done"); boot(); }, 160);
      }
    };
    requestAnimationFrame(tick);
  } else {
    document.documentElement.classList.add("no-loader");
    if (!reduce) { veil.style.transform = "scaleY(1)"; requestAnimationFrame(() => { veil.style.transform = ""; veil.classList.add("is-out"); }); }
    setTimeout(boot, reduce ? 0 : 250);
  }

  /* year */
  $$("[data-year]").forEach((el) => (el.textContent = new Date().getFullYear()));
})();
