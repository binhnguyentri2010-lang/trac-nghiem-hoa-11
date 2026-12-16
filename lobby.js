/* ==========================================================================
   CHEMICA 11 — POSTER LOBBY CONTROLLER (index.html)
   6 Independent Lesson Plates + Legacy Hash Redirect + Specular Tracking
   ========================================================================== */
(function () {
  "use strict";

  var CORE = window.CHEMICA_CORE;

  // Backward-compatible redirect from legacy SPA hashes (#bai-5, #bai-9-kiem-tra)
  function checkLegacyHashRedirect() {
    var h = (window.location.hash || "").trim().toLowerCase();
    var m = /^#bai-(5|6|7|8|9|10)(-kiem-tra)?$/.exec(h);
    if (m) {
      var target = "./bai-" + m[1] + ".html" + (m[2] ? "?mode=exam" : "");
      window.location.replace(target);
      return true;
    }
    return false;
  }

  function renderLobby() {
    if (!CORE) return;
    var data = CORE.getData();
    var lessons = data.lessons || [];
    var grid = document.getElementById("specimen-plates-grid");
    var ledgerList = document.getElementById("independent-ledger-list");
    var ledgerCaption = document.getElementById("overall-stat-caption");
    var eqBadge = document.getElementById("eq-mastered-pill");
    if (!grid) return;

    var completedLessons = 0;
    var startedLessons = 0;
    var cardsHtml = [];
    var ledgerRowsHtml = [];

    for (var i = 0; i < lessons.length; i++) {
      var lesson = lessons[i];
      var state = CORE.loadLessonState(lesson);
      var m = CORE.computeLessonMetrics(lesson, state);

      if (state.submitted) completedLessons++;
      if (m.touchedCount > 0 || state.submitted) startedLessons++;

      var pct = m.total > 0 ? Math.round((m.answeredCount / m.total) * 100) : 0;

      var statusLeft = "Chưa làm";
      var statusRight = "0 / " + m.total + " câu";
      var ledgerStatus = "0 / " + m.total + " câu";
      var primaryLabel = "Bắt đầu Bài " + lesson.number;
      var primaryHref = "./" + lesson.slug;

      if (state.submitted) {
        statusLeft = "Đã nộp · " + CORE.formatViNumber(m.score10) + " / 10 điểm";
        statusRight = m.correctTotal + "/" + m.total + " câu đúng";
        ledgerStatus = CORE.formatViNumber(m.score10) + "/10đ";
        primaryLabel = m.wrongUids.length === 0 ? "Xem lại (Đạt 100%)" : "Mở lại Bài " + lesson.number;
      } else if (m.answeredCount > 0) {
        statusLeft = state.drill ? "Đang luyện câu sai" : "Đang làm dở";
        statusRight = m.answeredCount + " / " + m.total + " câu";
        ledgerStatus = m.answeredCount + "/" + m.total + " câu";
        primaryLabel = "Làm tiếp (" + m.answeredCount + "/" + m.total + ")";
      } else if (m.partialCount > 0) {
        statusLeft = "Đang chọn dở Đ/S";
        statusRight = m.partialCount + " câu chọn dở";
        ledgerStatus = "Chọn dở";
        primaryLabel = "Làm tiếp Bài " + lesson.number;
      }

      ledgerRowsHtml.push(
        '<div class="ledger-lesson-row">' +
          '<span class="ledger-lesson-name">Bài ' +
          CORE.escapeHtml(lesson.number) +
          "</span>" +
          '<span class="ledger-lesson-val' +
          (state.submitted ? " is-done" : m.touchedCount > 0 ? " is-active" : "") +
          '">' +
          CORE.escapeHtml(ledgerStatus) +
          "</span>" +
          "</div>"
      );

      var secondaryButtons = [];
      if (state.submitted) {
        secondaryButtons.push(
          '<a class="btn-results-plate" href="./' +
            CORE.escapeHtml(lesson.slug) +
            '?view=results">Bảng kết quả</a>'
        );
        if (m.wrongUids.length > 0) {
          secondaryButtons.push(
            '<a class="btn-retry-plate" href="./' +
              CORE.escapeHtml(lesson.slug) +
              '?retry=wrong">Luyện ' +
              m.wrongUids.length +
              " câu sai</a>"
          );
        }
      } else if (m.checkedWrongUids.length > 0) {
        secondaryButtons.push(
          '<a class="btn-retry-plate" href="./' +
            CORE.escapeHtml(lesson.slug) +
            '?retry=wrong">Luyện ' +
            m.checkedWrongUids.length +
            " câu vừa sai</a>"
        );
      }

      var badgeCode = "BÀI " + (lesson.number < 10 ? "0" + lesson.number : lesson.number);
      var tfChipHtml =
        m.tfTotal > 0
          ? '<span class="part-chip is-tf">Phần II: ' +
            m.tfTotal +
            " câu Đ/S (" +
            m.tfSubTotal +
            " ý)</span>"
          : '<span class="part-chip">Chỉ có Phần I (ABCD)</span>';

      cardsHtml.push(
        '<article class="specimen-plate" data-lesson-card="' +
          CORE.escapeHtml(lesson.id) +
          '">' +
          '<div class="plate-media">' +
          '<img src="' +
          CORE.escapeHtml(lesson.art) +
          '" width="800" height="480" alt="' +
          CORE.escapeHtml(lesson.title_full) +
          '" loading="eager" />' +
          '<div class="plate-media-badges">' +
          '<span class="plate-badge">' +
          CORE.escapeHtml(badgeCode) +
          "</span>" +
          '<span class="plate-symbol-pill">' +
          CORE.escapeHtml(lesson.symbol) +
          "</span>" +
          "</div>" +
          '<div class="plate-media-footer">' +
          '<span class="plate-chapter-tag">' +
          CORE.escapeHtml(lesson.chapter) +
          "</span>" +
          '<span class="plate-count-pill">' +
          m.total +
          " câu</span>" +
          "</div>" +
          "</div>" +
          '<div class="plate-body">' +
          "<div>" +
          '<h3 class="plate-title">' +
          CORE.escapeHtml(lesson.title_short) +
          "</h3>" +
          '<div class="plate-parts-breakdown">' +
          '<span class="part-chip">Phần I: ' +
          m.mcqTotal +
          " câu ABCD</span>" +
          tfChipHtml +
          "</div>" +
          "</div>" +
          '<div class="plate-bottom-group">' +
          '<div class="plate-progress-box">' +
          '<div class="plate-progress-meta">' +
          "<span>" +
          CORE.escapeHtml(statusLeft) +
          "</span>" +
          '<span class="plate-progress-right">' +
          CORE.escapeHtml(statusRight) +
          "</span>" +
          "</div>" +
          '<div class="plate-vein-bar"><div class="plate-vein-fill" style="width:' +
          pct +
          '%"></div></div>' +
          "</div>" +
          '<div class="plate-actions" style="margin-top:12px;">' +
          '<div class="plate-primary-row">' +
          '<a class="btn-open-plate" href="' +
          CORE.escapeHtml(primaryHref) +
          '">' +
          CORE.escapeHtml(primaryLabel) +
          "</a>" +
          '<button type="button" class="btn-share-plate" data-share-lesson="' +
          CORE.escapeHtml(lesson.slug) +
          '" data-share-title="' +
          CORE.escapeHtml(lesson.title_full + " — CHEMICA 11") +
          '" aria-label="Chia sẻ ' +
          CORE.escapeHtml(lesson.title_full) +
          '">' +
          '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.59 13.51l6.83 3.98M15.41 6.51l-6.82 3.98"/></svg>' +
          "<span>Chia sẻ</span>" +
          "</button>" +
          "</div>" +
          (secondaryButtons.length > 0
            ? '<div class="plate-secondary-row">' + secondaryButtons.join("") + "</div>"
            : "") +
          "</div>" +
          "</div>" +
          "</div>" +
          "</article>"
      );
    }

    grid.innerHTML = cardsHtml.join("");
    if (ledgerList) ledgerList.innerHTML = ledgerRowsHtml.join("");
    if (ledgerCaption) {
      if (startedLessons === 0) {
        ledgerCaption.textContent = "Mỗi bài lưu tiến độ và chấm điểm tách biệt ngay trên thiết bị của bạn.";
      } else {
        ledgerCaption.textContent =
          "Đã mở " + startedLessons + "/" + lessons.length + " bài · Hoàn tất " + completedLessons + "/" + lessons.length + " bài.";
      }
    }

    if (eqBadge) {
      var eqMap = CORE.loadEquationMastery();
      var mastered = Object.keys(eqMap).filter(function (k) { return eqMap[k] === true; }).length;
      var eqTotal = (data.equations || []).length;
      eqBadge.textContent = mastered > 0 ? "Đã thuộc " + mastered + "/" + eqTotal + " PT" : eqTotal + " phương trình";
    }
  }

  function bindLobbyEvents() {
    var shareMainBtn = document.getElementById("btn-share-lobby");
    if (shareMainBtn) {
      shareMainBtn.addEventListener("click", function () {
        CORE.shareLink({
          url: "./index.html",
          title: "CHEMICA 11 — Ôn tập Hóa học 11 Học kỳ I",
          text: "Bộ đề trắc nghiệm + Đúng/Sai Hóa học 11 Học kỳ I (6 bài độc lập + 20 phương trình trọng tâm):"
        });
      });
    }

    document.addEventListener("click", function (ev) {
      var shareBtn = ev.target.closest("[data-share-lesson]");
      if (shareBtn) {
        ev.preventDefault();
        CORE.shareLink({
          url: "./" + shareBtn.getAttribute("data-share-lesson"),
          title: shareBtn.getAttribute("data-share-title"),
          text: "Cùng luyện đề " + shareBtn.getAttribute("data-share-title")
        });
      }
    });

    // Subtle specular spotlight tracking on desktop pointer devices only
    var finePointer = window.matchMedia && window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    if (finePointer) {
      document.addEventListener("pointermove", function (ev) {
        var plate = ev.target.closest && ev.target.closest(".specimen-plate");
        if (!plate) return;
        var rect = plate.getBoundingClientRect();
        plate.style.setProperty("--mx", (ev.clientX - rect.left).toFixed(1) + "px");
        plate.style.setProperty("--my", (ev.clientY - rect.top).toFixed(1) + "px");
      });
    }

    window.addEventListener("pageshow", renderLobby);
    window.addEventListener("storage", renderLobby);
    window.addEventListener("hashchange", checkLegacyHashRedirect);
  }

  if (checkLegacyHashRedirect()) return;

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () {
      renderLobby();
      bindLobbyEvents();
    });
  } else {
    renderLobby();
    bindLobbyEvents();
  }
})();
