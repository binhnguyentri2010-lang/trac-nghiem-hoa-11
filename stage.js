/* ==========================================================================
   CHEMICA 11 — SPECIMEN FOCUS STAGE & RAPID REFLEX ENGINE
   1-Question Focus · Progressive True/False · Instant & Exam · Wrong Drill
   ========================================================================== */
(function () {
  "use strict";

  var CORE = window.CHEMICA_CORE;
  if (!CORE) return;

  var lessonId = document.body.getAttribute("data-lesson-id") || "bai-5";
  var lesson = CORE.getLesson(lessonId);
  if (!lesson) return;

  var questionMap = {};
  var partBuckets = { mcq: [], tf: [] };
  (lesson.questions || []).forEach(function (q) {
    questionMap[q.uid] = q;
    if (partBuckets[q.part]) partBuckets[q.part].push(q);
  });

  var state = CORE.loadLessonState(lesson);
  var transientHint = "";
  var highlightMissingTf = false;
  var resetConfirmPending = false;
  var resetConfirmTimer = null;
  var lastFocusedBeforeModal = null;
  var currentLightboxNatW = 0;
  var currentLightboxNatH = 0;

  var dom = {
    lessonCodeTag: document.getElementById("lesson-code-tag"),
    lessonDesktopTitle: document.getElementById("lesson-desktop-title"),
    stageCounter: document.getElementById("stage-counter"),
    btnShareTop: document.getElementById("btn-share-top"),
    btnMapTrigger: document.getElementById("btn-map-trigger"),
    mapTriggerLabel: document.getElementById("map-trigger-label"),
    veinFill: document.getElementById("progress-vein-fill"),
    veinTrack: document.getElementById("progress-vein-track"),
    stageSubbar: document.getElementById("stage-subbar"),
    partPillsWrap: document.getElementById("part-pills"),
    modeSwitchWrap: document.getElementById("mode-switch-group"),
    btnSubmitInline: document.getElementById("btn-submit-inline"),
    drillBanner: document.getElementById("drill-banner"),
    drillBannerText: document.getElementById("drill-banner-text"),
    btnExitDrill: document.getElementById("btn-exit-drill"),
    focusMain: document.getElementById("focus-main"),
    resultsContainer: document.getElementById("results-container"),
    reflexDock: document.getElementById("reflex-dock"),
    btnPrev: document.getElementById("btn-prev-q"),
    btnNext: document.getElementById("btn-next-q"),
    btnPrimaryReflex: document.getElementById("btn-primary-reflex"),

    drawerBackdrop: document.getElementById("drawer-backdrop"),
    drawerTitle: document.getElementById("drawer-title"),
    btnCloseDrawer: document.getElementById("btn-close-drawer"),
    drawerBody: document.getElementById("drawer-body"),
    btnSubmitDrawer: document.getElementById("btn-submit-drawer"),
    btnResetDrawer: document.getElementById("btn-reset-drawer"),

    dialogBackdrop: document.getElementById("dialog-backdrop"),
    dialogTitle: document.getElementById("dialog-title"),
    dialogDesc: document.getElementById("dialog-desc"),
    btnDialogCancel: document.getElementById("btn-dialog-cancel"),
    btnDialogConfirm: document.getElementById("btn-dialog-confirm"),

    lightboxBackdrop: document.getElementById("lightbox-backdrop"),
    lightboxTitle: document.getElementById("lightbox-title"),
    lightboxViewport: document.getElementById("lightbox-viewport"),
    lightboxImg: document.getElementById("lightbox-img"),
    btnCloseLightbox: document.getElementById("btn-close-lightbox")
  };

  var activeDialogCallback = null;

  function anyOverlayOpen() {
    return Boolean(
      (dom.drawerBackdrop && !dom.drawerBackdrop.hidden) ||
        (dom.dialogBackdrop && !dom.dialogBackdrop.hidden) ||
        (dom.lightboxBackdrop && !dom.lightboxBackdrop.hidden)
    );
  }

  function syncBodyScrollLock() {
    document.body.style.overflow = anyOverlayOpen() ? "hidden" : "";
  }

  function captureFocusOrigin() {
    if (!anyOverlayOpen() && document.activeElement && document.activeElement !== document.body) {
      lastFocusedBeforeModal = document.activeElement;
    }
  }

  function restoreFocusOrigin() {
    syncBodyScrollLock();
    if (!anyOverlayOpen() && lastFocusedBeforeModal && typeof lastFocusedBeforeModal.focus === "function") {
      try {
        if (document.contains(lastFocusedBeforeModal)) lastFocusedBeforeModal.focus();
      } catch (_e) {}
      lastFocusedBeforeModal = null;
    }
  }

  function isDrillActive() {
    return Boolean(state.drill && Array.isArray(state.drill.queue) && state.drill.queue.length > 0);
  }

  function getActiveQuestions() {
    if (isDrillActive()) {
      return state.drill.queue.map(function (uid) { return questionMap[uid]; }).filter(Boolean);
    }
    return lesson.questions || [];
  }

  function getCurrentIndex(activeQs) {
    if (!activeQs.length) return 0;
    if (isDrillActive()) {
      var idx = state.drill.idx || 0;
      if (idx < 0 || idx >= activeQs.length) idx = 0;
      return idx;
    }
    for (var i = 0; i < activeQs.length; i++) {
      if (activeQs[i].uid === state.currentUid) return i;
    }
    state.currentUid = activeQs[0].uid;
    return 0;
  }

  function getActiveAnswer(uid) {
    return isDrillActive() ? state.drill.answers[uid] : state.answers[uid];
  }

  function setActiveAnswer(uid, val) {
    if (isDrillActive()) state.drill.answers[uid] = val;
    else state.answers[uid] = val;
  }

  function isQuestionGradedInCurrentContext(uid) {
    if (isDrillActive()) return Boolean(state.drill.checked[uid]);
    if (state.submitted) return true;
    if (state.mode === "instant" && state.checked[uid]) return true;
    return false;
  }

  function persist() {
    CORE.saveLessonState(lesson.id, state);
  }

  /* --------------------------------------------------------------------------
     Topbar & Progress Vein Nodes
     -------------------------------------------------------------------------- */
  function renderVeinNodes() {
    if (!dom.veinTrack) return;
    var oldNodes = dom.veinTrack.querySelectorAll(".vein-node");
    for (var i = 0; i < oldNodes.length; i++) oldNodes[i].remove();
    if (isDrillActive()) return;

    var total = (lesson.questions || []).length;
    if (total <= 0) return;
    var m = CORE.computeLessonMetrics(lesson, state);
    if (partBuckets.tf.length === 0) return;
    var count = partBuckets.mcq.length;
    var pct = Math.min(100, Math.round((count / total) * 100));
    var dot = document.createElement("span");
    dot.className = "vein-node" + (m.answeredCount >= count ? " is-reached" : "");
    dot.style.left = pct + "%";
    dom.veinTrack.appendChild(dot);
  }

  function updateChrome() {
    var m = CORE.computeLessonMetrics(lesson, state);
    var activeQs = getActiveQuestions();
    var idx = getCurrentIndex(activeQs);

    if (dom.lessonCodeTag) dom.lessonCodeTag.textContent = "Bài " + lesson.number;
    if (dom.lessonDesktopTitle) dom.lessonDesktopTitle.textContent = lesson.title_short || lesson.title_full || "";
    if (dom.drawerTitle) dom.drawerTitle.textContent = "Bản đồ " + m.total + " câu · Bài " + lesson.number;

    var veinStrip = dom.veinTrack ? dom.veinTrack.parentElement : null;
    if (state.view === "results") {
      if (dom.stageCounter) dom.stageCounter.textContent = "Kết quả";
      if (veinStrip) veinStrip.hidden = true;
      if (dom.mapTriggerLabel) dom.mapTriggerLabel.textContent = "Bản đồ (" + m.answeredCount + "/" + m.total + ")";
      return;
    }
    if (veinStrip) veinStrip.hidden = false;

    if (isDrillActive()) {
      var d = state.drill;
      var drillAnswered = 0;
      d.queue.forEach(function (u) {
        if (CORE.isQuestionAnswered(questionMap[u], d.answers[u])) drillAnswered++;
      });
      var dPct = d.queue.length > 0 ? Math.round((drillAnswered / d.queue.length) * 100) : 0;
      if (dom.stageCounter) dom.stageCounter.textContent = "Luyện sai " + (idx + 1) + " / " + d.queue.length;
      if (dom.veinFill) dom.veinFill.style.width = dPct + "%";
      if (dom.mapTriggerLabel) dom.mapTriggerLabel.textContent = "Bản đồ (" + drillAnswered + "/" + d.queue.length + ")";
    } else {
      var pct = m.total > 0 ? Math.round((m.answeredCount / m.total) * 100) : 0;
      if (dom.stageCounter) dom.stageCounter.textContent = "Câu " + (idx + 1) + " / " + m.total;
      if (dom.veinFill) dom.veinFill.style.width = pct + "%";
      if (dom.mapTriggerLabel) dom.mapTriggerLabel.textContent = "Bản đồ (" + m.answeredCount + "/" + m.total + ")";
    }

    renderVeinNodes();
    renderSubbar(m, activeQs[idx]);
    updateReflexDock(activeQs, idx);
  }

  function renderSubbar(metrics, currentQ) {
    if (!dom.stageSubbar) return;

    if (isDrillActive()) {
      dom.stageSubbar.hidden = true;
      if (dom.drillBanner) {
        dom.drillBanner.hidden = false;
        var d = state.drill;
        if (dom.drillBannerText) {
          dom.drillBannerText.textContent =
            "Vòng " + d.round + " · Đã gỡ " + d.masteredTotal + "/" + d.initialTotal + " câu";
        }
      }
      return;
    }

    if (dom.drillBanner) dom.drillBanner.hidden = true;
    dom.stageSubbar.hidden = false;

    if (dom.partPillsWrap) {
      var curPart = currentQ ? currentQ.part : "mcq";
      var pillsData = [{ key: "mcq", label: "Phần I · ABCD (" + metrics.mcqAnswered + "/" + metrics.mcqTotal + ")" }];
      if (metrics.tfTotal > 0) {
        pillsData.push({ key: "tf", label: "Phần II · Đúng/Sai (" + metrics.tfAnswered + "/" + metrics.tfTotal + ")" });
      }
      dom.partPillsWrap.innerHTML = pillsData
        .map(function (p) {
          return (
            '<button type="button" class="part-pill' +
            (curPart === p.key ? " is-active" : "") +
            '" data-jump-part="' +
            p.key +
            '">' +
            p.label +
            "</button>"
          );
        })
        .join("");
    }

    if (dom.modeSwitchWrap) {
      if (state.submitted) {
        dom.modeSwitchWrap.innerHTML = '<button type="button" class="mode-btn is-active" data-open-results="1">Xem kết quả</button>';
      } else {
        dom.modeSwitchWrap.innerHTML =
          '<button type="button" class="mode-btn' +
          (state.mode === "instant" ? " is-active" : "") +
          '" data-set-mode="instant" aria-pressed="' +
          (state.mode === "instant" ? "true" : "false") +
          '">Tức thì</button>' +
          '<button type="button" class="mode-btn' +
          (state.mode === "exam" ? " is-active" : "") +
          '" data-set-mode="exam" aria-pressed="' +
          (state.mode === "exam" ? "true" : "false") +
          '">Trọn bài</button>';
      }
    }

    if (dom.btnSubmitInline) dom.btnSubmitInline.hidden = Boolean(state.submitted);
  }

  function updateReflexDock(activeQs, idx) {
    if (!dom.reflexDock || state.view === "results") return;
    var q = activeQs[idx];
    if (!q) return;

    var isLast = idx >= activeQs.length - 1;
    if (dom.btnPrev) dom.btnPrev.disabled = idx <= 0;
    if (dom.btnNext) dom.btnNext.disabled = isLast;
    if (!dom.btnPrimaryReflex) return;

    dom.btnPrimaryReflex.className = "btn-reflex-primary";
    var graded = isQuestionGradedInCurrentContext(q.uid);
    var ans = getActiveAnswer(q.uid);
    var answered = CORE.isQuestionAnswered(q, ans);

    if (isDrillActive()) {
      if (!graded) {
        dom.btnPrimaryReflex.textContent = "Kiểm tra câu này";
        if (answered) dom.btnPrimaryReflex.classList.add("is-ready");
      } else if (!isLast) {
        dom.btnPrimaryReflex.textContent = "Câu sai tiếp theo →";
        dom.btnPrimaryReflex.classList.add("is-ready");
      } else {
        dom.btnPrimaryReflex.textContent = "Tổng kết vòng luyện";
        dom.btnPrimaryReflex.classList.add("is-submit");
      }
      return;
    }

    if (state.submitted) {
      if (!isLast) dom.btnPrimaryReflex.textContent = "Câu tiếp theo →";
      else {
        dom.btnPrimaryReflex.textContent = "Về bảng kết quả";
        dom.btnPrimaryReflex.classList.add("is-ready");
      }
      return;
    }

    if (state.mode === "instant") {
      if (!graded) {
        dom.btnPrimaryReflex.textContent = "Kiểm tra đáp án";
        if (answered) dom.btnPrimaryReflex.classList.add("is-ready");
      } else if (!isLast) {
        dom.btnPrimaryReflex.textContent = "Câu tiếp theo →";
        dom.btnPrimaryReflex.classList.add("is-ready");
      } else {
        dom.btnPrimaryReflex.textContent = "Nộp bài & Xem tổng kết";
        dom.btnPrimaryReflex.classList.add("is-submit");
      }
    } else {
      if (!isLast) {
        dom.btnPrimaryReflex.textContent = answered ? "Lưu & Sang câu tiếp →" : "Câu tiếp theo →";
        if (answered) dom.btnPrimaryReflex.classList.add("is-ready");
      } else {
        dom.btnPrimaryReflex.textContent = "Nộp bài & Chấm điểm";
        dom.btnPrimaryReflex.classList.add("is-submit");
      }
    }
  }

  /* --------------------------------------------------------------------------
     Render Focus Stage Question
     -------------------------------------------------------------------------- */
  function renderQuestionStage() {
    if (!dom.focusMain) return;
    var activeQs = getActiveQuestions();
    var idx = getCurrentIndex(activeQs);
    var q = activeQs[idx];
    if (!q) return;

    var graded = isQuestionGradedInCurrentContext(q.uid);
    var ans = getActiveAnswer(q.uid);
    var ev = CORE.evaluateQuestion(q, ans);
    var isFlagged = Boolean(state.flagged[q.uid]);

    var interactionHtml = q.part === "mcq"
      ? renderMcqOptions(q, ans, graded)
      : renderTfStatements(q, ans, graded);

    var hintHtml = transientHint
      ? '<div class="inline-hint-alert" role="alert">' + CORE.escapeHtml(transientHint) + "</div>"
      : "";

    var feedbackHtml = graded ? renderFeedbackBanner(q, ev) : "";

    var kbdHint = q.part === "mcq"
      ? '<span>Chọn nhanh: <kbd class="kbd-chip">A–D</kbd> hoặc <kbd class="kbd-chip">1–4</kbd></span>'
      : '<span>Chọn đủ 4 mệnh đề Đúng/Sai rồi nhấn <kbd class="kbd-chip">Enter</kbd></span>';

    dom.focusMain.innerHTML =
      '<article class="specimen-card" data-question-uid="' +
      CORE.escapeHtml(q.uid) +
      '">' +
      '<div class="specimen-card-head">' +
      '<span class="part-label-chip' + (q.part === "tf" ? " is-tf" : "") + '">' +
      (q.part === "tf" ? "Phần II · Đúng / Sai" : "Phần I · 4 lựa chọn") +
      "</span>" +
      '<button type="button" class="btn-flag' + (isFlagged ? " is-flagged" : "") + '" id="btn-toggle-flag" aria-pressed="' + (isFlagged ? "true" : "false") + '">' +
      '<svg width="15" height="15" viewBox="0 0 24 24" fill="' + (isFlagged ? "currentColor" : "none") + '" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/></svg>' +
      "<span>" + (isFlagged ? "Đã đánh dấu" : "Đánh dấu") + "</span>" +
      "</button>" +
      "</div>" +
      '<div class="question-label-verbatim">' + CORE.escapeHtml(q.label_verbatim) + "</div>" +
      '<div class="question-stem">' + CORE.renderStemBlocksHtml(q) + "</div>" +
      interactionHtml +
      hintHtml +
      feedbackHtml +
      "</article>" +
      '<div class="desktop-kbd-bar" aria-hidden="true">' +
      kbdHint +
      '<span>Chuyển câu: <kbd class="kbd-chip">←</kbd> <kbd class="kbd-chip">→</kbd> · Hành động chính: <kbd class="kbd-chip">Enter</kbd></span>' +
      "</div>";
  }

  function renderMcqOptions(q, ans, graded) {
    var rows = (q.options || []).map(function (opt) {
      var selected = ans === opt.key;
      var cls = ["mcq-option"];
      var stateTag = "";
      if (graded) {
        if (opt.key === q.answer) {
          cls.push("is-correct");
          stateTag = '<span class="mcq-state-tag">' + (selected ? "Bạn chọn · Đúng" : "Đáp án đúng") + "</span>";
        } else if (selected) {
          cls.push("is-wrong");
          stateTag = '<span class="mcq-state-tag">Bạn chọn · Sai</span>';
        }
      } else if (selected) {
        cls.push("is-selected");
      }

      return (
        '<button type="button" class="' + cls.join(" ") + '" data-mcq-key="' + CORE.escapeHtml(opt.key) + '" aria-pressed="' + (selected ? "true" : "false") + '"' + (graded ? " disabled" : "") + ">" +
        '<span class="mcq-key-badge">' + CORE.escapeHtml(opt.key) + "</span>" +
        '<span class="mcq-option-body">' + opt.html + "</span>" +
        stateTag +
        "</button>"
      );
    });
    return '<div class="mcq-list" role="group" aria-label="Các lựa chọn trả lời">' + rows.join("") + "</div>";
  }

  function renderTfStatements(q, ans, graded) {
    var obj = ans && typeof ans === "object" ? ans : {};
    var stmts = q.statements || [];

    var noteBar =
      '<div class="tf-scoring-note">' +
      "<span>Chọn Đúng hoặc Sai cho cả 4 mệnh đề a, b, c, d</span>" +
      "<span>Thang lũy tiến: 0,10 · 0,25 · 0,50 · 1,00đ</span>" +
      "</div>";

    var cards = stmts.map(function (s) {
      var picked = typeof obj[s.key] === "boolean" ? obj[s.key] : null;
      var expected = Boolean(s.is_true);
      var cardCls = ["tf-card"];
      var verdictHtml = "";
      var expHtml = "";

      if (graded) {
        var isMatch = picked !== null && picked === expected;
        cardCls.push(isMatch ? "is-graded-right" : "is-graded-wrong");
        var pickedWord = picked === true ? "Đúng" : picked === false ? "Sai" : "Chưa chọn";
        var expWord = expected ? "Đúng" : "Sai";
        verdictHtml =
          '<div class="tf-verdict-note">' +
          (isMatch ? "Chính xác (" + expWord + ")" : "Bạn chọn: " + pickedWord + " · Đáp án chuẩn: " + expWord) +
          "</div>";
        if (s.explain_html) {
          expHtml = '<div class="tf-explain-line">' + s.explain_html + "</div>";
        }
      } else if (highlightMissingTf && picked === null) {
        cardCls.push("is-missing-warning");
      }

      var trueCls = ["tf-choice-btn"];
      var falseCls = ["tf-choice-btn"];
      if (graded) {
        if (picked === true) trueCls.push(expected === true ? "is-correct-pick" : "is-wrong-pick");
        else if (expected === true) trueCls.push("is-actual-answer");

        if (picked === false) falseCls.push(expected === false ? "is-correct-pick" : "is-wrong-pick");
        else if (expected === false) falseCls.push("is-actual-answer");
      } else {
        if (picked === true) trueCls.push("is-selected");
        if (picked === false) falseCls.push("is-selected");
      }

      return (
        '<div class="' + cardCls.join(" ") + '">' +
        '<div class="tf-statement-row">' +
        '<span class="tf-marker">' + CORE.escapeHtml(s.key) + "</span>" +
        '<div class="tf-statement-text">' + s.html + verdictHtml + expHtml + "</div>" +
        "</div>" +
        '<div class="tf-dual-bar" role="group" aria-label="Mệnh đề ' + CORE.escapeHtml(s.marker_verbatim) + '">' +
        '<button type="button" class="' + trueCls.join(" ") + '" data-tf-key="' + CORE.escapeHtml(s.key) + '" data-tf-val="true" aria-pressed="' + (picked === true ? "true" : "false") + '"' + (graded ? " disabled" : "") + ">Đúng</button>" +
        '<button type="button" class="' + falseCls.join(" ") + '" data-tf-key="' + CORE.escapeHtml(s.key) + '" data-tf-val="false" aria-pressed="' + (picked === false ? "true" : "false") + '"' + (graded ? " disabled" : "") + ">Sai</button>" +
        "</div>" +
        "</div>"
      );
    });

    return noteBar + '<div class="tf-list">' + cards.join("") + "</div>";
  }

  function renderFeedbackBanner(q, ev) {
    var retryBtn =
      !state.submitted && !isDrillActive() && state.mode === "instant" && !ev.isCorrect
        ? '<div class="feedback-actions-row"><button type="button" class="btn-retry-single" data-retry-single="1">Thử lại câu này</button></div>'
        : "";

    if (q.part === "mcq") {
      var explainBlock = q.explain_html
        ? '<div class="feedback-explain-box"><div class="feedback-explain-label">Giải thích bản chất</div>' + q.explain_html + "</div>"
        : "";
      if (ev.isCorrect) {
        return (
          '<div class="feedback-banner is-right" role="status">' +
          '<div class="feedback-headline">Chính xác! Đáp án chuẩn là ' + CORE.escapeHtml(q.answer) + " (+0,25đ).</div>" +
          explainBlock +
          "</div>"
        );
      }
      var pickedTxt = ev.userAnswer ? "Bạn đã chọn " + CORE.escapeHtml(ev.userAnswer) + " · " : "Bạn chưa chọn đáp án · ";
      return (
        '<div class="feedback-banner is-wrong" role="status">' +
        '<div class="feedback-headline">Chưa chính xác</div>' +
        '<div class="feedback-detail">' + pickedTxt + "Đáp án đúng là <strong>" + CORE.escapeHtml(q.answer) + "</strong>.</div>" +
        explainBlock +
        retryBtn +
        "</div>"
      );
    }

    if (q.part === "tf") {
      var ptsStr = CORE.formatViNumber(ev.points);
      if (ev.isCorrect) {
        return (
          '<div class="feedback-banner is-right" role="status">' +
          '<div class="feedback-headline">Chính xác trọn vẹn 4/4 mệnh đề (+1,00 điểm)!</div>' +
          "</div>"
        );
      }
      var rightPattern = (q.statements || [])
        .map(function (s) { return s.key + ": " + (s.is_true ? "Đúng" : "Sai"); })
        .join(" · ");
      return (
        '<div class="feedback-banner is-wrong" role="status">' +
        '<div class="feedback-headline">Đúng ' + ev.subCorrect + "/" + ev.subTotal + " mệnh đề (+" + ptsStr + " / 1,00 điểm)</div>" +
        '<div class="feedback-detail">Đáp án chuẩn: <strong>' + CORE.escapeHtml(rightPattern) + "</strong></div>" +
        retryBtn +
        "</div>"
      );
    }
    return "";
  }

  /* --------------------------------------------------------------------------
     Results Dashboard & Review List
     -------------------------------------------------------------------------- */
  function renderResultsView() {
    if (!dom.resultsContainer) return;
    var m = CORE.computeLessonMetrics(lesson, state);
    var wrongCount = m.wrongUids.length;
    var rightCount = m.rightUids.length;

    var filter = state.reviewFilter || "all";
    var filteredQs = (lesson.questions || []).filter(function (q) {
      var isRight = CORE.evaluateQuestion(q, state.answers[q.uid]).isCorrect;
      if (filter === "wrong") return !isRight;
      if (filter === "right") return isRight;
      return true;
    });

    var reviewCards = [];
    if (filteredQs.length === 0) {
      reviewCards.push(
        '<div class="empty-review-box">' +
          (filter === "wrong" ? "Xuất sắc! Bạn không còn câu sai nào trong bài này." : "Chưa có câu hỏi nào trong bộ lọc này.") +
          "</div>"
      );
    } else {
      filteredQs.forEach(function (q) {
        var ev = CORE.evaluateQuestion(q, state.answers[q.uid]);
        var statusText = ev.isCorrect
          ? "Đúng trọn vẹn"
          : ev.answered
            ? q.part === "tf"
              ? "Đúng " + ev.subCorrect + "/4 ý (+" + CORE.formatViNumber(ev.points) + "đ)"
              : "Chưa đúng"
            : ev.partial
              ? "Chọn dở (" + ev.pickedCount + "/4 ý)"
              : "Chưa trả lời";

        var detailCompare = "";
        if (q.part === "mcq") {
          var rightOpt = (q.options || []).find(function (o) { return o.key === q.answer; });
          var pickedOpt = (q.options || []).find(function (o) { return o.key === ev.userAnswer; });
          detailCompare =
            '<div class="review-compare-box">' +
            "<div><strong>Bạn chọn:</strong> " +
            (pickedOpt ? CORE.escapeHtml(pickedOpt.key + ". ") + pickedOpt.html : "<em>Bỏ trống</em>") +
            "</div>" +
            "<div><strong>Đáp án chuẩn:</strong> " +
            (rightOpt ? CORE.escapeHtml(rightOpt.key + ". ") + rightOpt.html : CORE.escapeHtml(q.answer)) +
            "</div>" +
            (q.explain_html ? '<div class="tf-explain-line" style="margin-top:4px;">' + q.explain_html + "</div>" : "") +
            "</div>";
        } else if (q.part === "tf") {
          var tfItems = (q.statements || [])
            .map(function (s, idxS) {
              var dItem = ev.details[idxS];
              var pStr = dItem.picked === true ? "Đúng" : dItem.picked === false ? "Sai" : "Bỏ trống";
              var eStr = dItem.expected ? "Đúng" : "Sai";
              return (
                '<div class="review-tf-row">' +
                '<div class="review-tf-stmt">' +
                '<span class="review-tf-marker">' + CORE.escapeHtml(s.marker_verbatim) + "</span>" +
                '<div class="review-tf-text">' + s.html + "</div>" +
                "</div>" +
                '<div class="review-tf-verdict ' + (dItem.match ? "is-match" : "is-mismatch") + '">Bạn: ' + pStr + " · Chuẩn: " + eStr + "</div>" +
                (s.explain_html ? '<div class="tf-explain-line" style="margin-top:2px;">' + s.explain_html + "</div>" : "") +
                "</div>"
              );
            })
            .join("");
          detailCompare =
            '<div class="review-compare-box">' +
            "<div><strong>Kết quả Đúng/Sai:</strong> Đúng " + ev.subCorrect + "/4 ý · Ghi nhận <strong>" + CORE.formatViNumber(ev.points) + " / 1,00 điểm</strong></div>" +
            '<div class="review-tf-list">' + tfItems + "</div>" +
            "</div>";
        }

        reviewCards.push(
          '<article class="review-item ' + (ev.isCorrect ? "is-right" : "is-wrong") + '">' +
            '<div class="review-item-head">' +
            '<span class="part-label-chip' + (q.part === "tf" ? " is-tf" : "") + '">' + (q.part === "tf" ? "Phần II · Đúng/Sai" : "Phần I · ABCD") + "</span>" +
            '<span class="review-status-pill ' + (ev.isCorrect ? "pill-right" : "pill-wrong") + '">' + CORE.escapeHtml(statusText) + "</span>" +
            "</div>" +
            '<div class="question-label-verbatim">' + CORE.escapeHtml(q.label_verbatim) + "</div>" +
            '<div class="question-stem" style="margin-bottom:10px;">' + CORE.renderStemBlocksHtml(q) + "</div>" +
            detailCompare +
            "</article>"
        );
      });
    }

    var tfMetricCard =
      m.tfTotal > 0
        ? '<div class="metric-box">' +
          '<div class="metric-label">Phần II · Đúng/Sai</div>' +
          '<div class="metric-val">' + m.tfSubCorrect + " / " + m.tfSubTotal + " ý</div>" +
          '<div class="metric-sub">Điểm lũy tiến: ' + CORE.formatViNumber(m.tfPoints) + "/" + m.tfMaxPoints + "đ</div>" +
          "</div>"
        : '<div class="metric-box">' +
          '<div class="metric-label">Phần II · Đúng/Sai</div>' +
          '<div class="metric-val">—</div>' +
          '<div class="metric-sub">Bài này chỉ gồm ABCD</div>' +
          "</div>";

    dom.resultsContainer.innerHTML =
      '<section class="results-hero">' +
      '<p class="results-eyebrow">BÁO CÁO KẾT QUẢ · BÀI ' + lesson.number + " (" + CORE.escapeHtml(lesson.symbol) + ")</p>" +
      '<h1 class="results-title">' + CORE.escapeHtml(lesson.title_short) + "</h1>" +
      '<p class="results-summary-line">' +
      (wrongCount === 0
        ? "Xuất sắc! Bạn đạt trọn vẹn 10/10 điểm (" + m.total + "/" + m.total + " câu · " + m.subCorrectTotal + "/" + m.subTotalAll + " ý đúng) của bài này."
        : "Đạt " + CORE.formatViNumber(m.score10) + "/10 điểm (Đúng trọn vẹn " + m.correctTotal + "/" + m.total + " câu · " + m.subCorrectTotal + "/" + m.subTotalAll + " ý). Bấm Luyện lại riêng câu sai để gỡ sạch các lỗi nhầm!") +
      "</p>" +
      '<div class="results-metrics-grid">' +
      '<div class="metric-box"><div class="metric-label">Điểm thang 10</div><div class="metric-val">' + CORE.formatViNumber(m.score10) + ' / 10</div><div class="metric-sub">Gốc: ' + CORE.formatViNumber(m.totalPoints) + "/" + CORE.formatViNumber(m.maxPoints) + "đ</div></div>" +
      '<div class="metric-box"><div class="metric-label">Câu đúng trọn vẹn</div><div class="metric-val">' + m.correctTotal + " / " + m.total + '</div><div class="metric-sub">Tổng ý đúng: ' + m.subCorrectTotal + "/" + m.subTotalAll + "</div></div>" +
      '<div class="metric-box"><div class="metric-label">Phần I · 4 lựa chọn</div><div class="metric-val">' + m.mcqCorrect + " / " + m.mcqTotal + '</div><div class="metric-sub">0,25đ mỗi câu đúng</div></div>' +
      tfMetricCard +
      "</div>" +
      '<div class="results-cta-bar">' +
      (wrongCount > 0
        ? '<button type="button" class="btn-retry-wrong-hero" id="btn-start-wrong-drill">Luyện lại riêng ' + wrongCount + " câu sai</button>"
        : '<button type="button" class="btn-retry-wrong-hero" id="btn-start-wrong-drill" disabled>Đã thuộc 100% bài này!</button>') +
      '<button type="button" class="btn-secondary-hero" id="btn-back-to-stage">Soi lại từng câu</button>' +
      '<button type="button" class="btn-secondary-hero" id="btn-restart-fresh">Làm lại từ đầu</button>' +
      '<a class="btn-secondary-hero" href="./index.html">← Về sảnh CHEMICA</a>' +
      "</div>" +
      "</section>" +
      '<div class="review-filter-bar"><div class="filter-tabs" role="tablist" aria-label="Bộ lọc xem lại">' +
      '<button type="button" class="filter-tab' + (filter === "all" ? " is-active" : "") + '" data-review-filter="all">Tất cả (' + m.total + ")</button>" +
      '<button type="button" class="filter-tab' + (filter === "wrong" ? " is-active" : "") + '" data-review-filter="wrong">Câu sai (' + wrongCount + ")</button>" +
      '<button type="button" class="filter-tab' + (filter === "right" ? " is-active" : "") + '" data-review-filter="right">Câu đúng (' + rightCount + ")</button>" +
      "</div></div>" +
      '<div class="review-list">' + reviewCards.join("") + "</div>";
  }

  function renderApp() {
    if (state.view === "results" && state.submitted) {
      if (dom.stageSubbar) dom.stageSubbar.hidden = true;
      if (dom.drillBanner) dom.drillBanner.hidden = true;
      if (dom.focusMain) dom.focusMain.hidden = true;
      if (dom.reflexDock) dom.reflexDock.hidden = true;
      if (dom.resultsContainer) {
        dom.resultsContainer.hidden = false;
        renderResultsView();
      }
      updateChrome();
      return;
    }

    if (dom.resultsContainer) dom.resultsContainer.hidden = true;
    if (dom.focusMain) dom.focusMain.hidden = false;
    if (dom.reflexDock) dom.reflexDock.hidden = false;

    updateChrome();
    renderQuestionStage();
    if (dom.drawerBackdrop && !dom.drawerBackdrop.hidden) renderDrawerMap();
  }

  /* --------------------------------------------------------------------------
     Drawer Map, Dialogs & Lightbox Zoom
     -------------------------------------------------------------------------- */
  function renderDrawerMap() {
    if (!dom.drawerBody) return;
    var activeQs = getActiveQuestions();
    var curIdx = getCurrentIndex(activeQs);
    var curUid = activeQs[curIdx] ? activeQs[curIdx].uid : "";

    if (isDrillActive()) {
      var d = state.drill;
      var cells = d.queue
        .map(function (uid, i) {
          var q = questionMap[uid];
          if (!q) return "";
          var ev = CORE.evaluateQuestion(q, d.answers[uid]);
          var cls = ["map-cell"];
          if (uid === curUid) cls.push("is-current");
          if (d.checked[uid]) cls.push(ev.isCorrect ? "is-right" : "is-wrong");
          else if (ev.answered) cls.push("is-answered");
          else if (ev.partial) cls.push("is-partial");
          return '<button type="button" class="' + cls.join(" ") + '" data-map-idx="' + i + '">' + (i + 1) + (state.flagged[uid] ? '<span class="map-flag-dot"></span>' : "") + "</button>";
        })
        .join("");

      dom.drawerBody.innerHTML =
        '<div class="drawer-part-group"><h3 class="drawer-part-title">Vòng ' + d.round + " · Luyện câu sai (" + d.queue.length + ' câu)</h3><div class="drawer-grid">' + cells + "</div></div>";
      if (dom.btnSubmitDrawer) dom.btnSubmitDrawer.textContent = "Tổng kết vòng luyện";
      return;
    }

    var groups = [{ title: "PHẦN I · Trắc nghiệm 4 lựa chọn", items: partBuckets.mcq }];
    if (partBuckets.tf.length > 0) {
      groups.push({ title: "PHẦN II · Trắc nghiệm Đúng / Sai", items: partBuckets.tf });
    }

    dom.drawerBody.innerHTML = groups
      .map(function (g) {
        var btns = g.items
          .map(function (q) {
            var graded = state.submitted || (state.mode === "instant" && state.checked[q.uid]);
            var ev = CORE.evaluateQuestion(q, state.answers[q.uid]);
            var cls = ["map-cell"];
            if (q.uid === curUid && state.view === "stage") cls.push("is-current");
            if (graded) cls.push(ev.isCorrect ? "is-right" : "is-wrong");
            else if (ev.answered) cls.push("is-answered");
            else if (ev.partial) cls.push("is-partial");
            return '<button type="button" class="' + cls.join(" ") + '" data-map-uid="' + CORE.escapeHtml(q.uid) + '">' + q.number + (state.flagged[q.uid] ? '<span class="map-flag-dot"></span>' : "") + "</button>";
          })
          .join("");
        return '<div class="drawer-part-group"><h3 class="drawer-part-title">' + CORE.escapeHtml(g.title) + '</h3><div class="drawer-grid">' + btns + "</div></div>";
      })
      .join("");

    if (dom.btnSubmitDrawer) {
      dom.btnSubmitDrawer.textContent = state.submitted ? "Xem bảng kết quả" : "Nộp bài & Xem tổng kết";
    }
  }

  function openDrawer() {
    if (!dom.drawerBackdrop) return;
    captureFocusOrigin();
    resetConfirmPending = false;
    updateResetButtonLabel();
    renderDrawerMap();
    dom.drawerBackdrop.hidden = false;
    syncBodyScrollLock();
    if (dom.btnCloseDrawer) dom.btnCloseDrawer.focus();
  }

  function closeDrawer() {
    if (!dom.drawerBackdrop) return;
    dom.drawerBackdrop.hidden = true;
    restoreFocusOrigin();
  }

  function updateResetButtonLabel() {
    if (!dom.btnResetDrawer) return;
    if (resetConfirmPending) {
      dom.btnResetDrawer.textContent = "Nhấn lần nữa để xóa tiến độ bài này";
      dom.btnResetDrawer.classList.add("is-confirming");
    } else {
      dom.btnResetDrawer.textContent = "Làm mới bài này từ đầu";
      dom.btnResetDrawer.classList.remove("is-confirming");
    }
  }

  function openConfirmDialog(title, desc, confirmLabel, onConfirm) {
    if (!dom.dialogBackdrop) return;
    captureFocusOrigin();
    dom.dialogTitle.textContent = title;
    dom.dialogDesc.textContent = desc;
    dom.btnDialogConfirm.textContent = confirmLabel || "Đồng ý";
    activeDialogCallback = onConfirm || null;
    dom.dialogBackdrop.hidden = false;
    syncBodyScrollLock();
    dom.btnDialogConfirm.focus();
  }

  function closeConfirmDialog() {
    if (!dom.dialogBackdrop) return;
    dom.dialogBackdrop.hidden = true;
    activeDialogCallback = null;
    restoreFocusOrigin();
  }

  function applyLightboxZoom(mode) {
    if (!dom.lightboxImg || !dom.lightboxViewport) return;
    var btns = document.querySelectorAll("[data-lightbox-zoom]");
    for (var i = 0; i < btns.length; i++) {
      btns[i].classList.toggle("is-active", btns[i].getAttribute("data-lightbox-zoom") === mode);
    }

    var natW = currentLightboxNatW || 680;
    var natH = currentLightboxNatH || 320;
    var vpW = Math.max(260, dom.lightboxViewport.clientWidth - 28);
    var vpH = Math.max(220, dom.lightboxViewport.clientHeight - 28);

    if (mode === "fit") {
      dom.lightboxViewport.classList.remove("is-zoomed");
      var scale = Math.min(vpW / natW, vpH / natH, 1.35);
      dom.lightboxImg.style.width = Math.round(natW * scale) + "px";
      dom.lightboxImg.style.height = Math.round(natH * scale) + "px";
    } else if (mode === "actual") {
      dom.lightboxViewport.classList.add("is-zoomed");
      dom.lightboxImg.style.width = natW + "px";
      dom.lightboxImg.style.height = natH + "px";
    } else {
      dom.lightboxViewport.classList.add("is-zoomed");
      dom.lightboxImg.style.width = Math.round(natW * 1.65) + "px";
      dom.lightboxImg.style.height = Math.round(natH * 1.65) + "px";
    }
  }

  function openLightbox(src, label, natW, natH) {
    if (!dom.lightboxBackdrop || !dom.lightboxImg) return;
    captureFocusOrigin();
    currentLightboxNatW = parseInt(natW, 10) || 680;
    currentLightboxNatH = parseInt(natH, 10) || 320;
    dom.lightboxTitle.textContent = label || "Soi chi tiết sơ đồ";
    dom.lightboxImg.src = src;
    dom.lightboxImg.setAttribute("width", String(currentLightboxNatW));
    dom.lightboxImg.setAttribute("height", String(currentLightboxNatH));
    dom.lightboxBackdrop.hidden = false;
    syncBodyScrollLock();
    requestAnimationFrame(function () {
      applyLightboxZoom("fit");
    });
    if (dom.btnCloseLightbox) dom.btnCloseLightbox.focus();
  }

  function closeLightbox() {
    if (!dom.lightboxBackdrop) return;
    dom.lightboxBackdrop.hidden = true;
    restoreFocusOrigin();
  }

  /* --------------------------------------------------------------------------
     Navigation, Submit & Wrong Drill Flow
     -------------------------------------------------------------------------- */
  function goToIndex(newIdx) {
    var activeQs = getActiveQuestions();
    if (!activeQs.length) return;
    var clamped = Math.max(0, Math.min(activeQs.length - 1, newIdx));
    transientHint = "";
    highlightMissingTf = false;
    if (isDrillActive()) state.drill.idx = clamped;
    else state.currentUid = activeQs[clamped].uid;
    persist();
    renderApp();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function jumpToPart(partKey) {
    var list = partBuckets[partKey] || [];
    if (!list.length) return;
    var target = list[0];
    for (var i = 0; i < list.length; i++) {
      if (!CORE.isQuestionAnswered(list[i], state.answers[list[i].uid])) {
        target = list[i];
        break;
      }
    }
    state.currentUid = target.uid;
    transientHint = "";
    highlightMissingTf = false;
    persist();
    renderApp();
  }

  function checkCurrentQuestion() {
    var activeQs = getActiveQuestions();
    var idx = getCurrentIndex(activeQs);
    var q = activeQs[idx];
    if (!q) return;

    var ans = getActiveAnswer(q.uid);
    if (!CORE.isQuestionAnswered(q, ans)) {
      if (q.part === "tf") {
        var picked = CORE.countTfPicked(q, ans);
        transientHint = "Bạn mới chọn " + picked + "/4 mệnh đề — hãy chọn đủ cả 4 ý a, b, c, d trước khi kiểm tra.";
        highlightMissingTf = true;
      } else {
        transientHint = "Hãy chọn 1 đáp án (A, B, C hoặc D) trước khi kiểm tra.";
      }
      renderQuestionStage();
      return;
    }

    transientHint = "";
    highlightMissingTf = false;
    if (isDrillActive()) state.drill.checked[q.uid] = true;
    else state.checked[q.uid] = true;
    persist();
    renderApp();
  }

  function finalizeSubmitLesson() {
    state.submitted = true;
    state.drill = null;
    state.view = "results";
    state.reviewFilter = "all";
    persist();
    renderApp();
    window.scrollTo({ top: 0, behavior: "smooth" });
    var m = CORE.computeLessonMetrics(lesson, state);
    if (m.score10 >= 8.0) {
      CORE.launchGoldCelebration();
    }
  }

  function requestSubmitLesson() {
    if (state.submitted) {
      state.view = "results";
      persist();
      renderApp();
      return;
    }
    var m = CORE.computeLessonMetrics(lesson, state);
    var missing = m.total - m.answeredCount;
    if (missing > 0) {
      openConfirmDialog(
        "Nộp bài " + lesson.title_short + "?",
        "Bạn đã trả lời trọn vẹn " + m.answeredCount + "/" + m.total + " câu (còn " + missing + " câu chưa xong" + (m.partialCount > 0 ? ", gồm " + m.partialCount + " câu Đúng/Sai chọn dở" : "") + "). Bạn vẫn muốn nộp bài để xem kết quả chi tiết chứ?",
        "Nộp bài ngay",
        finalizeSubmitLesson
      );
    } else {
      finalizeSubmitLesson();
    }
  }

  function startWrongDrill(uids) {
    var clean = (uids || []).filter(function (u) { return Boolean(questionMap[u]); });
    if (!clean.length) {
      CORE.showToast("Tuyệt vời! Bạn không còn câu sai nào để luyện lại.");
      return;
    }
    state.drill = {
      round: 1,
      queue: clean,
      idx: 0,
      answers: {},
      checked: {},
      masteredTotal: 0,
      initialTotal: clean.length
    };
    state.view = "stage";
    transientHint = "";
    highlightMissingTf = false;
    persist();
    renderApp();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function finishDrillRound() {
    if (!isDrillActive()) return;
    var d = state.drill;
    var stillWrong = [];
    var masteredThisRound = 0;

    d.queue.forEach(function (uid) {
      var q = questionMap[uid];
      var ev = CORE.evaluateQuestion(q, d.answers[uid]);
      if (ev.isCorrect) {
        masteredThisRound++;
        // Update main record so mistake is resolved cleanly
        state.answers[uid] = d.answers[uid];
        state.checked[uid] = true;
      } else {
        stillWrong.push(uid);
      }
    });

    if (stillWrong.length === 0) {
      state.drill = null;
      if (state.submitted) state.view = "results";
      persist();
      renderApp();
      CORE.launchGoldCelebration();
      CORE.showToast("Xuất sắc! Bạn đã gỡ sạch 100% câu sai của Bài " + lesson.number + "!");
      return;
    }

    openConfirmDialog(
      "Kết thúc vòng " + d.round,
      "Bạn đã gỡ đúng thêm " + masteredThisRound + " câu! Vẫn còn " + stillWrong.length + " câu chưa đúng trọn vẹn — tiếp tục vòng " + (d.round + 1) + " để xử gọn nhé?",
      "Luyện tiếp " + stillWrong.length + " câu",
      function () {
        state.drill = {
          round: d.round + 1,
          queue: stillWrong,
          idx: 0,
          answers: {},
          checked: {},
          masteredTotal: d.masteredTotal + masteredThisRound,
          initialTotal: d.initialTotal
        };
        persist();
        renderApp();
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    );
  }

  function handlePrimaryReflex() {
    var activeQs = getActiveQuestions();
    var idx = getCurrentIndex(activeQs);
    var q = activeQs[idx];
    if (!q) return;
    var isLast = idx >= activeQs.length - 1;
    var graded = isQuestionGradedInCurrentContext(q.uid);

    if (isDrillActive()) {
      if (!graded) checkCurrentQuestion();
      else if (!isLast) goToIndex(idx + 1);
      else finishDrillRound();
      return;
    }

    if (state.submitted) {
      if (!isLast) goToIndex(idx + 1);
      else {
        state.view = "results";
        persist();
        renderApp();
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
      return;
    }

    if (state.mode === "instant") {
      if (!graded) checkCurrentQuestion();
      else if (!isLast) goToIndex(idx + 1);
      else requestSubmitLesson();
    } else {
      if (!isLast) goToIndex(idx + 1);
      else requestSubmitLesson();
    }
  }

  /* --------------------------------------------------------------------------
     Event Wiring & Keyboard Shortcuts
     -------------------------------------------------------------------------- */
  function bindEvents() {
    if (dom.btnPrev) dom.btnPrev.addEventListener("click", function () { goToIndex(getCurrentIndex(getActiveQuestions()) - 1); });
    if (dom.btnNext) dom.btnNext.addEventListener("click", function () { goToIndex(getCurrentIndex(getActiveQuestions()) + 1); });
    if (dom.btnPrimaryReflex) dom.btnPrimaryReflex.addEventListener("click", handlePrimaryReflex);
    if (dom.btnMapTrigger) dom.btnMapTrigger.addEventListener("click", openDrawer);
    if (dom.btnCloseDrawer) dom.btnCloseDrawer.addEventListener("click", closeDrawer);
    if (dom.btnSubmitInline) dom.btnSubmitInline.addEventListener("click", requestSubmitLesson);

    if (dom.btnShareTop) {
      dom.btnShareTop.addEventListener("click", function () {
        CORE.shareLink({
          url: "./" + lesson.slug,
          title: lesson.title_full + " — CHEMICA 11",
          text: "Cùng ôn tập " + lesson.title_full + " (Trắc nghiệm & Đúng/Sai):"
        });
      });
    }

    if (dom.btnExitDrill) {
      dom.btnExitDrill.addEventListener("click", function () {
        state.drill = null;
        if (state.submitted) state.view = "results";
        persist();
        renderApp();
      });
    }

    if (dom.btnSubmitDrawer) {
      dom.btnSubmitDrawer.addEventListener("click", function () {
        closeDrawer();
        if (isDrillActive()) finishDrillRound();
        else requestSubmitLesson();
      });
    }

    if (dom.btnResetDrawer) {
      dom.btnResetDrawer.addEventListener("click", function () {
        if (!resetConfirmPending) {
          resetConfirmPending = true;
          updateResetButtonLabel();
          if (resetConfirmTimer) clearTimeout(resetConfirmTimer);
          resetConfirmTimer = setTimeout(function () {
            resetConfirmPending = false;
            updateResetButtonLabel();
          }, 4200);
          return;
        }
        resetConfirmPending = false;
        state = CORE.clearLessonState(lesson);
        transientHint = "";
        highlightMissingTf = false;
        closeDrawer();
        renderApp();
        CORE.showToast("Đã làm mới toàn bộ Bài " + lesson.number + "!");
      });
    }

    if (dom.drawerBackdrop) {
      dom.drawerBackdrop.addEventListener("click", function (ev) {
        if (ev.target === dom.drawerBackdrop) closeDrawer();
      });
    }

    if (dom.btnDialogCancel) dom.btnDialogCancel.addEventListener("click", closeConfirmDialog);
    if (dom.btnDialogConfirm) {
      dom.btnDialogConfirm.addEventListener("click", function () {
        var cb = activeDialogCallback;
        closeConfirmDialog();
        if (typeof cb === "function") cb();
      });
    }
    if (dom.dialogBackdrop) {
      dom.dialogBackdrop.addEventListener("click", function (ev) {
        if (ev.target === dom.dialogBackdrop) closeConfirmDialog();
      });
    }

    if (dom.btnCloseLightbox) dom.btnCloseLightbox.addEventListener("click", closeLightbox);
    if (dom.lightboxBackdrop) {
      dom.lightboxBackdrop.addEventListener("click", function (ev) {
        if (ev.target === dom.lightboxBackdrop) closeLightbox();
      });
    }

    document.addEventListener("click", function (ev) {
      var t = ev.target;

      // Lightbox zoom open / controls
      var zoomBtn = t.closest("[data-zoom-src]");
      if (zoomBtn) {
        openLightbox(
          zoomBtn.getAttribute("data-zoom-src"),
          zoomBtn.getAttribute("data-zoom-label"),
          zoomBtn.getAttribute("data-natural-w"),
          zoomBtn.getAttribute("data-natural-h")
        );
        return;
      }
      var zCtrl = t.closest("[data-lightbox-zoom]");
      if (zCtrl) {
        applyLightboxZoom(zCtrl.getAttribute("data-lightbox-zoom"));
        return;
      }

      // Jump part pill
      var partBtn = t.closest("[data-jump-part]");
      if (partBtn) {
        jumpToPart(partBtn.getAttribute("data-jump-part"));
        return;
      }

      // Mode switch
      var modeBtn = t.closest("[data-set-mode]");
      if (modeBtn) {
        var nextMode = modeBtn.getAttribute("data-set-mode");
        if (nextMode !== state.mode) {
          state.mode = nextMode === "exam" ? "exam" : "instant";
          transientHint = "";
          persist();
          renderApp();
          CORE.showToast(state.mode === "instant" ? "Đã bật chế độ Phản hồi tức thì" : "Đã bật chế độ Thi trọn bài");
        }
        return;
      }

      if (t.closest("[data-open-results]")) {
        state.view = "results";
        persist();
        renderApp();
        return;
      }

      // Toggle Flag
      if (t.closest("#btn-toggle-flag")) {
        var activeQs = getActiveQuestions();
        var q = activeQs[getCurrentIndex(activeQs)];
        if (!q) return;
        if (state.flagged[q.uid]) delete state.flagged[q.uid];
        else state.flagged[q.uid] = true;
        persist();
        renderQuestionStage();
        return;
      }

      // MCQ option click
      var mcqBtn = t.closest("[data-mcq-key]");
      if (mcqBtn && !mcqBtn.disabled) {
        var aQs = getActiveQuestions();
        var curQ = aQs[getCurrentIndex(aQs)];
        if (!curQ || isQuestionGradedInCurrentContext(curQ.uid)) return;
        setActiveAnswer(curQ.uid, mcqBtn.getAttribute("data-mcq-key"));
        transientHint = "";
        persist();
        renderApp();
        return;
      }

      // True/False statement toggle
      var tfBtn = t.closest("[data-tf-key]");
      if (tfBtn && !tfBtn.disabled) {
        var tQs = getActiveQuestions();
        var tQ = tQs[getCurrentIndex(tQs)];
        if (!tQ || isQuestionGradedInCurrentContext(tQ.uid)) return;
        var curObj = getActiveAnswer(tQ.uid);
        curObj = curObj && typeof curObj === "object" ? Object.assign({}, curObj) : {};
        curObj[tfBtn.getAttribute("data-tf-key")] = tfBtn.getAttribute("data-tf-val") === "true";
        setActiveAnswer(tQ.uid, curObj);
        transientHint = "";
        if (CORE.isQuestionAnswered(tQ, curObj)) highlightMissingTf = false;
        persist();
        renderApp();
        return;
      }

      // Retry single wrong question in instant mode
      if (t.closest("[data-retry-single]")) {
        var rQs = getActiveQuestions();
        var rQ = rQs[getCurrentIndex(rQs)];
        if (!rQ) return;
        delete state.checked[rQ.uid];
        delete state.answers[rQ.uid];
        transientHint = "";
        persist();
        renderApp();
        return;
      }

      // Drawer Map cell clicks
      var mapUidBtn = t.closest("[data-map-uid]");
      if (mapUidBtn) {
        state.currentUid = mapUidBtn.getAttribute("data-map-uid");
        state.view = "stage";
        transientHint = "";
        highlightMissingTf = false;
        persist();
        closeDrawer();
        renderApp();
        window.scrollTo({ top: 0, behavior: "smooth" });
        return;
      }
      var mapIdxBtn = t.closest("[data-map-idx]");
      if (mapIdxBtn && isDrillActive()) {
        state.drill.idx = parseInt(mapIdxBtn.getAttribute("data-map-idx"), 10) || 0;
        transientHint = "";
        persist();
        closeDrawer();
        renderApp();
        return;
      }

      // Results actions
      var filtBtn = t.closest("[data-review-filter]");
      if (filtBtn) {
        state.reviewFilter = filtBtn.getAttribute("data-review-filter");
        persist();
        renderResultsView();
        return;
      }
      if (t.closest("#btn-start-wrong-drill")) {
        var m = CORE.computeLessonMetrics(lesson, state);
        startWrongDrill(m.wrongUids);
        return;
      }
      if (t.closest("#btn-back-to-stage")) {
        state.view = "stage";
        persist();
        renderApp();
        window.scrollTo({ top: 0, behavior: "smooth" });
        return;
      }
      if (t.closest("#btn-restart-fresh")) {
        openConfirmDialog(
          "Làm lại Bài " + lesson.number + " từ đầu?",
          "Toàn bộ đáp án và kết quả hiện tại của bài này sẽ được đặt lại để bạn luyện một lượt mới.",
          "Làm lại ngay",
          function () {
            state = CORE.clearLessonState(lesson);
            renderApp();
            window.scrollTo({ top: 0, behavior: "smooth" });
          }
        );
      }
    });

    document.addEventListener("keydown", function (ev) {
      if (ev.key === "Escape") {
        if (dom.lightboxBackdrop && !dom.lightboxBackdrop.hidden) { closeLightbox(); return; }
        if (dom.dialogBackdrop && !dom.dialogBackdrop.hidden) { closeConfirmDialog(); return; }
        if (dom.drawerBackdrop && !dom.drawerBackdrop.hidden) { closeDrawer(); return; }
      }
      if (anyOverlayOpen() || state.view === "results") return;
      var tag = ev.target && ev.target.tagName ? ev.target.tagName.toLowerCase() : "";
      if (tag === "input" || tag === "textarea" || tag === "select") return;

      var activeQs = getActiveQuestions();
      var idx = getCurrentIndex(activeQs);
      var q = activeQs[idx];
      if (!q) return;

      if (ev.key === "ArrowLeft") {
        ev.preventDefault();
        goToIndex(idx - 1);
      } else if (ev.key === "ArrowRight") {
        ev.preventDefault();
        goToIndex(idx + 1);
      } else if (ev.key === "Enter") {
        ev.preventDefault();
        handlePrimaryReflex();
      } else if (q.part === "mcq" && !isQuestionGradedInCurrentContext(q.uid)) {
        var keyMap = { "1": "A", "2": "B", "3": "C", "4": "D", a: "A", b: "B", c: "C", d: "D" };
        var mapped = keyMap[String(ev.key).toLowerCase()];
        if (mapped) {
          ev.preventDefault();
          setActiveAnswer(q.uid, mapped);
          transientHint = "";
          persist();
          renderApp();
        }
      }
    });
  }

  function handleQueryParams() {
    var params = new URLSearchParams(window.location.search || "");
    if (params.get("mode") === "exam" && !state.submitted) {
      state.mode = "exam";
    }
    if (params.get("view") === "results" && state.submitted) {
      state.view = "results";
    }
    if (params.get("retry") === "wrong") {
      var m = CORE.computeLessonMetrics(lesson, state);
      var pool = state.submitted ? m.wrongUids : m.checkedWrongUids;
      if (pool.length > 0) startWrongDrill(pool);
    }
    persist();
  }

  handleQueryParams();
  bindEvents();
  renderApp();
})();
