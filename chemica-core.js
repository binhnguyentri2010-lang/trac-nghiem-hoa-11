/* ==========================================================================
   CHEMICA 11 — CORE ENGINE (STORAGE, PROGRESSIVE TF GRADING, THEME, CONFETTI)
   Zero-dependency IIFE · Safari Private & file:/// safe
   ========================================================================== */
(function () {
  "use strict";

  var STORAGE_PREFIX = "chemica11_state_v2_";
  var THEME_KEY = "chemica11_theme_v2";
  var EQ_KEY = "chemica11_equations_v2";
  var WN_PREFIX = "CHEMICA11_WN_V2:";
  var PUBLIC_BASE = "https://binhnguyentri2010-lang.github.io/trac-nghiem-hoa-11/";
  var PART2_SCORE = [0, 0.1, 0.25, 0.5, 1.0];

  var memoryFallback = {};
  var storageWarnShown = false;

  function escapeHtml(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function formatViNumber(num) {
    return Number(num || 0).toFixed(2).replace(/\.00$/, "").replace(/(\.\d)0$/, "$1").replace(".", ",");
  }

  function getData() {
    var d = window.CHEMICA_DATA;
    if (!d || !Array.isArray(d.lessons)) {
      return { app_name: "CHEMICA 11", doc_title: "", school_year: "", lessons: [], equations: [] };
    }
    return d;
  }

  function getLesson(lessonId) {
    var lessons = getData().lessons;
    for (var i = 0; i < lessons.length; i++) {
      if (lessons[i].id === lessonId) return lessons[i];
    }
    return null;
  }

  /* --------------------------------------------------------------------------
     Theme Controller (Porcelain Light ⇄ Obsidian Lab Dark)
     -------------------------------------------------------------------------- */
  function readSavedTheme() {
    try {
      var t = window.localStorage.getItem(THEME_KEY);
      if (t === "dark" || t === "light") return t;
    } catch (_e) {}
    return "light";
  }

  function applyTheme(theme, persistFlag) {
    var clean = theme === "dark" ? "dark" : "light";
    document.documentElement.setAttribute("data-theme", clean);
    var metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute("content", clean === "dark" ? "#09111E" : "#0E213A");
    }
    if (persistFlag) {
      try {
        window.localStorage.setItem(THEME_KEY, clean);
      } catch (_e) {}
    }
    updateThemeButtons(clean);
  }

  function updateThemeButtons(theme) {
    var btns = document.querySelectorAll("[data-toggle-theme]");
    for (var i = 0; i < btns.length; i++) {
      var b = btns[i];
      var isDark = theme === "dark";
      b.setAttribute("aria-pressed", isDark ? "true" : "false");
      b.setAttribute("aria-label", isDark ? "Chuyển sang giao diện Sáng" : "Chuyển sang giao diện Tối");
      var lbl = b.querySelector("[data-theme-label]");
      if (lbl) lbl.textContent = isDark ? "Sáng" : "Tối";
      var icon = b.querySelector("[data-theme-icon]");
      if (icon) {
        icon.innerHTML = isDark
          ? '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/>'
          : '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>';
      }
    }
  }

  function toggleTheme() {
    var next = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
    applyTheme(next, true);
  }

  applyTheme(readSavedTheme(), false);

  /* --------------------------------------------------------------------------
     3-Tier Resilient Storage (localStorage -> sessionStorage -> window.name)
     -------------------------------------------------------------------------- */
  function readWindowNameMap() {
    try {
      var raw = window.name || "";
      if (raw.indexOf(WN_PREFIX) === 0) {
        var parsed = JSON.parse(raw.slice(WN_PREFIX.length));
        if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) return parsed;
      }
    } catch (_e) {}
    return {};
  }

  function writeWindowNameMap(mapObj) {
    try {
      window.name = WN_PREFIX + JSON.stringify(mapObj || {});
    } catch (_e) {}
  }

  function createDefaultState(lessonId, firstUid) {
    return {
      version: 2,
      lessonId: lessonId,
      mode: "instant",
      currentUid: firstUid || "",
      answers: {},
      checked: {},
      flagged: {},
      submitted: false,
      view: "stage",
      reviewFilter: "all",
      drill: null,
      updatedAt: Date.now()
    };
  }

  function sanitizeAnswersMap(rawAnswers, validUids) {
    var clean = {};
    if (!rawAnswers || typeof rawAnswers !== "object" || Array.isArray(rawAnswers)) return clean;
    Object.keys(rawAnswers).forEach(function (uid) {
      var q = validUids[uid];
      if (!q) return;
      var val = rawAnswers[uid];
      if (q.part === "mcq") {
        if (val === "A" || val === "B" || val === "C" || val === "D") clean[uid] = val;
      } else if (q.part === "tf") {
        if (val && typeof val === "object" && !Array.isArray(val)) {
          var cleanTf = {};
          ["a", "b", "c", "d"].forEach(function (k) {
            if (typeof val[k] === "boolean") cleanTf[k] = val[k];
          });
          if (Object.keys(cleanTf).length > 0) clean[uid] = cleanTf;
        }
      }
    });
    return clean;
  }

  function sanitizeBoolMap(rawMap, validUids) {
    var clean = {};
    if (!rawMap || typeof rawMap !== "object" || Array.isArray(rawMap)) return clean;
    Object.keys(rawMap).forEach(function (uid) {
      if (validUids[uid] && rawMap[uid] === true) clean[uid] = true;
    });
    return clean;
  }

  function sanitizeState(raw, lesson) {
    var firstUid = lesson && lesson.questions && lesson.questions[0] ? lesson.questions[0].uid : "";
    var base = createDefaultState(lesson ? lesson.id : "", firstUid);
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return base;

    var validUids = {};
    if (lesson && Array.isArray(lesson.questions)) {
      for (var i = 0; i < lesson.questions.length; i++) {
        validUids[lesson.questions[i].uid] = lesson.questions[i];
      }
    }

    base.mode = raw.mode === "exam" ? "exam" : "instant";
    base.currentUid = typeof raw.currentUid === "string" && validUids[raw.currentUid] ? raw.currentUid : firstUid;
    base.submitted = Boolean(raw.submitted);
    base.view = raw.view === "results" && base.submitted ? "results" : "stage";
    base.reviewFilter = raw.reviewFilter === "wrong" || raw.reviewFilter === "right" ? raw.reviewFilter : "all";
    base.answers = sanitizeAnswersMap(raw.answers, validUids);
    base.checked = sanitizeBoolMap(raw.checked, validUids);
    base.flagged = sanitizeBoolMap(raw.flagged, validUids);

    if (raw.drill && typeof raw.drill === "object" && !Array.isArray(raw.drill) && Array.isArray(raw.drill.queue)) {
      var cleanQueue = raw.drill.queue.filter(function (uid) {
        return typeof uid === "string" && Boolean(validUids[uid]);
      });
      if (cleanQueue.length > 0) {
        var idx = Number(raw.drill.idx);
        if (!Number.isFinite(idx) || idx < 0 || idx >= cleanQueue.length) idx = 0;
        else idx = Math.floor(idx);
        base.drill = {
          round: Math.max(1, parseInt(raw.drill.round, 10) || 1),
          queue: cleanQueue,
          idx: idx,
          answers: sanitizeAnswersMap(raw.drill.answers, validUids),
          checked: sanitizeBoolMap(raw.drill.checked, validUids),
          masteredTotal: Math.max(0, parseInt(raw.drill.masteredTotal, 10) || 0),
          initialTotal: Math.max(cleanQueue.length, parseInt(raw.drill.initialTotal, 10) || cleanQueue.length)
        };
      }
    }
    return base;
  }

  function loadLessonState(lesson) {
    if (!lesson) return createDefaultState("", "");
    var key = STORAGE_PREFIX + lesson.id;
    try {
      var rawLocal = window.localStorage.getItem(key);
      if (rawLocal) return sanitizeState(JSON.parse(rawLocal), lesson);
    } catch (_e1) {}
    try {
      var rawSession = window.sessionStorage.getItem(key);
      if (rawSession) return sanitizeState(JSON.parse(rawSession), lesson);
    } catch (_e2) {}
    var wnMap = readWindowNameMap();
    if (wnMap[key]) return sanitizeState(wnMap[key], lesson);
    if (memoryFallback[key]) return sanitizeState(memoryFallback[key], lesson);
    return createDefaultState(lesson.id, lesson.questions[0] ? lesson.questions[0].uid : "");
  }

  function saveLessonState(lessonId, state) {
    if (!lessonId || !state) return;
    var key = STORAGE_PREFIX + lessonId;
    state.updatedAt = Date.now();
    memoryFallback[key] = state;
    var serialized = JSON.stringify(state);
    var savedLocal = false;
    try {
      window.localStorage.setItem(key, serialized);
      savedLocal = true;
    } catch (_errLocal) {
      savedLocal = false;
    }
    if (!savedLocal) {
      try {
        window.sessionStorage.setItem(key, serialized);
      } catch (_errSession) {}
      var wnMap = readWindowNameMap();
      wnMap[key] = state;
      writeWindowNameMap(wnMap);
      if (!storageWarnShown && typeof document !== "undefined" && document.body) {
        storageWarnShown = true;
        showToast("Trình duyệt đang tắt lưu trữ cố định — tiến độ vẫn được giữ trong phiên mở tab này.");
      }
    }
  }

  function clearLessonState(lesson) {
    if (!lesson) return createDefaultState("", "");
    var key = STORAGE_PREFIX + lesson.id;
    delete memoryFallback[key];
    try { window.localStorage.removeItem(key); } catch (_e1) {}
    try { window.sessionStorage.removeItem(key); } catch (_e2) {}
    var wnMap = readWindowNameMap();
    if (wnMap[key]) {
      delete wnMap[key];
      writeWindowNameMap(wnMap);
    }
    return createDefaultState(lesson.id, lesson.questions[0] ? lesson.questions[0].uid : "");
  }

  function loadEquationMastery() {
    try {
      var raw = window.localStorage.getItem(EQ_KEY);
      if (raw) {
        var obj = JSON.parse(raw);
        if (obj && typeof obj === "object" && !Array.isArray(obj)) return obj;
      }
    } catch (_e) {}
    return {};
  }

  function saveEquationMastery(mapObj) {
    try {
      window.localStorage.setItem(EQ_KEY, JSON.stringify(mapObj || {}));
    } catch (_e) {}
  }

  /* --------------------------------------------------------------------------
     Grading Logic (MCQ 0.25đ + True/False Progressive 0.1 / 0.25 / 0.5 / 1.0)
     -------------------------------------------------------------------------- */
  function countTfPicked(q, ans) {
    if (!q || q.part !== "tf" || !ans || typeof ans !== "object") return 0;
    var stmts = q.statements || [];
    var count = 0;
    for (var i = 0; i < stmts.length; i++) {
      if (typeof ans[stmts[i].key] === "boolean") count++;
    }
    return count;
  }

  function isQuestionAnswered(q, ans) {
    if (!q || ans == null) return false;
    if (q.part === "mcq") return ans === "A" || ans === "B" || ans === "C" || ans === "D";
    if (q.part === "tf") {
      var stmts = q.statements || [];
      return stmts.length > 0 && countTfPicked(q, ans) === stmts.length;
    }
    return false;
  }

  function evaluateQuestion(q, ans) {
    var answered = isQuestionAnswered(q, ans);
    if (q.part === "mcq") {
      var isRight = answered && ans === q.answer;
      return {
        answered: answered,
        partial: false,
        isCorrect: isRight,
        points: isRight ? 0.25 : 0,
        maxPoints: 0.25,
        userAnswer: answered ? ans : null,
        expectedAnswer: q.answer
      };
    }
    if (q.part === "tf") {
      var stmts = q.statements || [];
      var subCorrect = 0;
      var pickedCount = 0;
      var details = [];
      var obj = ans && typeof ans === "object" ? ans : {};
      for (var i = 0; i < stmts.length; i++) {
        var s = stmts[i];
        var picked = typeof obj[s.key] === "boolean" ? obj[s.key] : null;
        if (picked !== null) pickedCount++;
        var expected = Boolean(s.is_true);
        var match = picked !== null && picked === expected;
        if (match) subCorrect++;
        details.push({
          key: s.key,
          marker: s.marker_verbatim,
          picked: picked,
          expected: expected,
          match: match
        });
      }
      var pts = PART2_SCORE[Math.min(4, Math.max(0, subCorrect))] || 0;
      return {
        answered: answered,
        partial: pickedCount > 0 && pickedCount < stmts.length,
        pickedCount: pickedCount,
        isCorrect: answered && subCorrect === stmts.length,
        subCorrect: subCorrect,
        subTotal: stmts.length,
        points: pts,
        maxPoints: 1.0,
        details: details
      };
    }
    return { answered: false, partial: false, isCorrect: false, points: 0, maxPoints: 0 };
  }

  function computeLessonMetrics(lesson, state) {
    var questions = (lesson && lesson.questions) || [];
    var answers = (state && state.answers) || {};
    var checked = (state && state.checked) || {};
    var submitted = Boolean(state && state.submitted);

    var total = questions.length;
    var answeredCount = 0;
    var partialCount = 0;
    var correctTotal = 0;
    var mcqTotal = 0, mcqCorrect = 0, mcqAnswered = 0;
    var tfTotal = 0, tfFullCorrect = 0, tfSubTotal = 0, tfSubCorrect = 0, tfAnswered = 0, tfPartial = 0;
    var tfPoints = 0, tfMaxPoints = 0;
    var totalPoints = 0, maxPoints = 0;
    var wrongUids = [], rightUids = [], checkedWrongUids = [];

    for (var i = 0; i < questions.length; i++) {
      var q = questions[i];
      var ans = answers[q.uid];
      var ev = evaluateQuestion(q, ans);
      var isGraded = submitted || Boolean(checked[q.uid]);

      if (ev.answered) answeredCount++;
      else if (ev.partial) partialCount++;

      totalPoints += ev.points;
      maxPoints += ev.maxPoints;

      if (q.part === "mcq") {
        mcqTotal++;
        if (ev.answered) mcqAnswered++;
        if (ev.isCorrect) mcqCorrect++;
      } else if (q.part === "tf") {
        tfTotal++;
        tfSubTotal += ev.subTotal;
        tfMaxPoints += ev.maxPoints;
        tfPoints += ev.points;
        if (ev.answered) tfAnswered++;
        else if (ev.partial) tfPartial++;
        tfSubCorrect += ev.subCorrect;
        if (ev.isCorrect) tfFullCorrect++;
      }

      if (ev.isCorrect) {
        correctTotal++;
        rightUids.push(q.uid);
      } else {
        wrongUids.push(q.uid);
        if (isGraded) checkedWrongUids.push(q.uid);
      }
    }

    var score10 = maxPoints > 0 ? Math.round((totalPoints / maxPoints) * 100) / 10 : 0;

    return {
      total: total,
      answeredCount: answeredCount,
      partialCount: partialCount,
      touchedCount: answeredCount + partialCount,
      correctTotal: correctTotal,
      subTotalAll: mcqTotal + tfSubTotal,
      subCorrectTotal: mcqCorrect + tfSubCorrect,
      mcqTotal: mcqTotal,
      mcqCorrect: mcqCorrect,
      mcqAnswered: mcqAnswered,
      tfTotal: tfTotal,
      tfFullCorrect: tfFullCorrect,
      tfSubTotal: tfSubTotal,
      tfSubCorrect: tfSubCorrect,
      tfAnswered: tfAnswered,
      tfPartial: tfPartial,
      tfPoints: Math.round(tfPoints * 100) / 100,
      tfMaxPoints: tfMaxPoints,
      totalPoints: Math.round(totalPoints * 100) / 100,
      maxPoints: Math.round(maxPoints * 100) / 100,
      score10: score10,
      wrongUids: wrongUids,
      rightUids: rightUids,
      checkedWrongUids: checkedWrongUids
    };
  }

  /* --------------------------------------------------------------------------
     Stem Block Renderer (Explicit Width/Height for Safari Lightbox Safety)
     -------------------------------------------------------------------------- */
  function renderStemBlocksHtml(q) {
    var blocks = (q && q.stem_blocks) || [];
    var out = [];
    for (var i = 0; i < blocks.length; i++) {
      var b = blocks[i];
      if (!b) continue;
      if (b.type === "html") {
        out.push('<p class="stem-p">' + b.html + "</p>");
      } else if (b.type === "image" && b.src) {
        var w = b.width || 680;
        var h = b.height || 320;
        var cap = b.caption || b.alt || "Sơ đồ thí nghiệm";
        out.push(
          '<figure class="specimen-figure">' +
            '<button type="button" class="btn-zoom-image" data-zoom-src="' +
            escapeHtml(b.src) +
            '" data-zoom-label="' +
            escapeHtml(cap) +
            '" data-natural-w="' +
            w +
            '" data-natural-h="' +
            h +
            '" aria-label="Phóng to sơ đồ: ' +
            escapeHtml(cap) +
            '">' +
            '<img src="' +
            escapeHtml(b.src) +
            '" width="' +
            w +
            '" height="' +
            h +
            '" alt="' +
            escapeHtml(b.alt || cap) +
            '" loading="eager" />' +
            '<span class="zoom-caption">' +
            '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.35-4.35M11 8v6M8 11h6"/></svg>' +
            "<span>Chạm để phóng to soi chi tiết sơ đồ</span>" +
            "</span>" +
            "</button>" +
            "</figure>"
        );
      }
    }
    return out.join("");
  }

  /* --------------------------------------------------------------------------
     Toast & WebView-Safe Share Helper
     -------------------------------------------------------------------------- */
  var toastTimer = null;
  function showToast(msg) {
    var el = document.getElementById("chemica-toast");
    if (!el) {
      el = document.createElement("div");
      el.id = "chemica-toast";
      el.className = "chemica-toast";
      el.setAttribute("role", "status");
      el.setAttribute("aria-live", "polite");
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.hidden = false;
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      el.hidden = true;
    }, 3200);
  }

  function legacyCopySync(text) {
    try {
      var ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.top = "-9999px";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.focus();
      ta.select();
      ta.setSelectionRange(0, text.length);
      var ok = document.execCommand("copy");
      document.body.removeChild(ta);
      return Boolean(ok);
    } catch (_e) {
      return false;
    }
  }

  function showManualCopyModal(urlText) {
    var existing = document.getElementById("chemica-copy-modal");
    if (existing) existing.remove();
    var wrap = document.createElement("div");
    wrap.id = "chemica-copy-modal";
    wrap.className = "modal-backdrop";
    wrap.innerHTML =
      '<div class="dialog-card" role="dialog" aria-modal="true" aria-label="Sao chép liên kết">' +
      '<h2 class="dialog-title">Sao chép liên kết chia sẻ</h2>' +
      '<p class="dialog-desc">Chạm giữ ô dưới đây để sao chép liên kết gửi cho bạn bè:</p>' +
      '<input type="text" id="chemica-manual-url" class="manual-copy-input" readonly value="' +
      escapeHtml(urlText) +
      '" />' +
      '<div class="dialog-actions" style="margin-top:14px;">' +
      '<button type="button" id="btn-close-manual-copy" class="btn-dialog-confirm">Đóng</button>' +
      "</div>" +
      "</div>";
    document.body.appendChild(wrap);
    var inp = document.getElementById("chemica-manual-url");
    if (inp) {
      inp.focus();
      inp.select();
    }
    document.getElementById("btn-close-manual-copy").addEventListener("click", function () {
      wrap.remove();
    });
    wrap.addEventListener("click", function (ev) {
      if (ev.target === wrap) wrap.remove();
    });
  }

  function shareLink(opts) {
    var rel = (opts && opts.url) || window.location.href;
    var shareUrl = rel;
    try {
      shareUrl = new URL(rel, window.location.href).href;
    } catch (_e) {}

    var isHttp = /^https?:$/i.test(window.location.protocol);
    var title = (opts && opts.title) || "CHEMICA 11 — Ôn tập Hóa học 11 Học kỳ I";
    var text = (opts && opts.text) || title;

    if (!isHttp) {
      var slug = rel.replace(/^\.\//, "");
      if (slug === "index.html") slug = "";
      var pubUrl = PUBLIC_BASE + slug;
      if (legacyCopySync(pubUrl)) {
        showToast("Đã sao chép link web công khai để gửi bạn bè!");
      } else {
        showManualCopyModal(pubUrl);
      }
      return;
    }

    if (navigator.share) {
      navigator.share({ title: title, text: text, url: shareUrl }).catch(function () {});
      return;
    }

    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(shareUrl).then(
        function () { showToast("Đã sao chép liên kết chia sẻ!"); },
        function () {
          if (legacyCopySync(shareUrl)) showToast("Đã sao chép liên kết chia sẻ!");
          else showManualCopyModal(shareUrl);
        }
      );
      return;
    }

    if (legacyCopySync(shareUrl)) showToast("Đã sao chép liên kết chia sẻ!");
    else showManualCopyModal(shareUrl);
  }

  /* --------------------------------------------------------------------------
     Gold-Foil Confetti Burst (Self-hibernating at 0fps after 2.2s)
     -------------------------------------------------------------------------- */
  var confettiRaf = null;
  function launchGoldCelebration() {
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (document.hidden) return;
    var canvas = document.getElementById("chemica-confetti-canvas");
    if (!canvas) {
      canvas = document.createElement("canvas");
      canvas.id = "chemica-confetti-canvas";
      canvas.setAttribute("aria-hidden", "true");
      document.body.appendChild(canvas);
    }
    var ctx = canvas.getContext("2d");
    if (!ctx) return;

    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var w = window.innerWidth;
    var h = window.innerHeight;
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    var colors = ["#D6AE5E", "#F2D78E", "#1B3F6E", "#197A5B", "#E6C275"];
    var particles = [];
    for (var i = 0; i < 64; i++) {
      var angle = -Math.PI / 2 + (Math.random() - 0.5) * 1.4;
      var speed = 4.5 + Math.random() * 7.5;
      particles.push({
        x: w * (0.25 + Math.random() * 0.5),
        y: h * 0.42,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 2,
        w: 5 + Math.random() * 6,
        h: 3 + Math.random() * 4,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 0.22,
        color: colors[i % colors.length],
        alpha: 1
      });
    }

    if (confettiRaf) cancelAnimationFrame(confettiRaf);
    var start = performance.now();
    var duration = 2100;

    function tick(now) {
      var elapsed = now - start;
      if (elapsed >= duration || document.hidden) {
        ctx.clearRect(0, 0, w, h);
        confettiRaf = null;
        return;
      }
      ctx.clearRect(0, 0, w, h);
      var fade = elapsed > 1300 ? Math.max(0, 1 - (elapsed - 1300) / 800) : 1;
      for (var j = 0; j < particles.length; j++) {
        var p = particles[j];
        p.vy += 0.22;
        p.vx *= 0.99;
        p.x += p.vx;
        p.y += p.vy;
        p.rot += p.vrot;
        ctx.save();
        ctx.globalAlpha = fade;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        ctx.restore();
      }
      confettiRaf = requestAnimationFrame(tick);
    }
    confettiRaf = requestAnimationFrame(tick);
  }

  document.addEventListener("visibilitychange", function () {
    if (document.hidden && confettiRaf) {
      cancelAnimationFrame(confettiRaf);
      confettiRaf = null;
      var canvas = document.getElementById("chemica-confetti-canvas");
      if (canvas) {
        var ctx = canvas.getContext("2d");
        if (ctx) ctx.clearRect(0, 0, canvas.width, canvas.height);
      }
    }
  });

  function bindThemeControls() {
    updateThemeButtons(document.documentElement.getAttribute("data-theme") || "light");
  }

  document.addEventListener("click", function (ev) {
    var btn = ev.target && ev.target.closest ? ev.target.closest("[data-toggle-theme]") : null;
    if (btn) {
      ev.preventDefault();
      toggleTheme();
    }
  });

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", bindThemeControls);
  } else {
    bindThemeControls();
  }

  window.CHEMICA_CORE = {
    escapeHtml: escapeHtml,
    formatViNumber: formatViNumber,
    getData: getData,
    getLesson: getLesson,
    toggleTheme: toggleTheme,
    loadLessonState: loadLessonState,
    saveLessonState: saveLessonState,
    clearLessonState: clearLessonState,
    loadEquationMastery: loadEquationMastery,
    saveEquationMastery: saveEquationMastery,
    countTfPicked: countTfPicked,
    isQuestionAnswered: isQuestionAnswered,
    evaluateQuestion: evaluateQuestion,
    computeLessonMetrics: computeLessonMetrics,
    renderStemBlocksHtml: renderStemBlocksHtml,
    showToast: showToast,
    shareLink: shareLink,
    launchGoldCelebration: launchGoldCelebration
  };
})();
