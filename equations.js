/* ==========================================================================
   CHEMICA 11 — 20 REACTION EQUATIONS FLASHCARD STUDIO (phuong-trinh.html)
   ========================================================================== */
(function () {
  "use strict";

  var CORE = window.CHEMICA_CORE;
  if (!CORE) return;

  var equations = (CORE.getData().equations || []).slice();
  var mastery = CORE.loadEquationMastery();
  var filterGroup = "ALL"; // ALL | N | S | UNMASTERED
  var recallMode = true;   // true = hide RHS for self-testing
  var revealedIds = {};

  var grid = document.getElementById("eq-grid");
  var counterEl = document.getElementById("eq-progress-text");
  var filterWrap = document.getElementById("eq-filter-pills");
  var recallBtn = document.getElementById("btn-toggle-recall");

  function getMasteredCount() {
    return equations.filter(function (e) { return mastery[e.id] === true; }).length;
  }

  function render() {
    if (!grid) return;
    var masteredCount = getMasteredCount();
    if (counterEl) {
      counterEl.textContent = "Đã thuộc " + masteredCount + " / " + equations.length + " phương trình";
    }
    if (recallBtn) {
      recallBtn.textContent = recallMode ? "Đang ẩn vế sản phẩm (Tự nhẩm)" : "Đang hiện đầy đủ 20 phương trình";
      recallBtn.setAttribute("aria-pressed", recallMode ? "true" : "false");
    }

    if (filterWrap) {
      var nCount = equations.filter(function (e) { return e.group === "N"; }).length;
      var sCount = equations.filter(function (e) { return e.group === "S"; }).length;
      var unCount = equations.length - masteredCount;
      var tabs = [
        { k: "ALL", label: "Tất cả (" + equations.length + ")" },
        { k: "N", label: "Hợp chất Nitrogen (" + nCount + ")" },
        { k: "S", label: "Hợp chất Sulfur (" + sCount + ")" },
        { k: "UNMASTERED", label: "Chưa thuộc (" + unCount + ")" }
      ];
      filterWrap.innerHTML = tabs
        .map(function (t) {
          return '<button type="button" class="filter-tab' + (filterGroup === t.k ? " is-active" : "") + '" data-eq-filter="' + t.k + '">' + t.label + "</button>";
        })
        .join("");
    }

    var list = equations.filter(function (e) {
      if (filterGroup === "N") return e.group === "N";
      if (filterGroup === "S") return e.group === "S";
      if (filterGroup === "UNMASTERED") return !mastery[e.id];
      return true;
    });

    if (!list.length) {
      grid.innerHTML = '<div class="empty-review-box" style="grid-column:1/-1;">Tuyệt vời! Bạn đã đánh dấu thuộc hết nhóm phương trình này.</div>';
      return;
    }

    function renderArrow(condHtml) {
      var clean = String(condHtml || "→").trim();
      if (clean === "→" || clean === "⇌") {
        return '<span class="eq-arrow-wrap"><span class="eq-arrow-sym">' + clean + "</span></span>";
      }
      var isRev = clean.indexOf("⇌") !== -1;
      var sym = isRev ? "⇌" : "→";
      var label = clean.replace(/\s*\(⇌\)\s*/g, "").trim();
      return (
        '<span class="eq-arrow-wrap">' +
        '<span class="eq-cond-top">' + label + "</span>" +
        '<span class="eq-arrow-sym">' + sym + "</span>" +
        "</span>"
      );
    }

    grid.innerHTML = list
      .map(function (eq) {
        var isDone = mastery[eq.id] === true;
        var isShown = !recallMode || Boolean(revealedIds[eq.id]);
        var rhsPart = isShown
          ? (recallMode
              ? '<button type="button" class="eq-rhs-masked" style="border-style:solid;background:transparent;color:var(--ink);" data-reveal-eq="' + eq.id + '" title="Chạm để ẩn lại">' + eq.rhs_html + "</button>"
              : "<span>" + eq.rhs_html + "</span>")
          : '<button type="button" class="eq-rhs-masked" data-reveal-eq="' + eq.id + '">Chạm để lật sản phẩm &amp; hệ số</button>';

        var tipSection = isShown
          ? '<p class="eq-tip">' + eq.tip_html + "</p>"
          : '<p class="eq-tip">Tự viết hoặc nhẩm hệ số cân bằng và sản phẩm, sau đó chạm vào khung trên để đối chiếu.</p>';

        return (
          '<article class="eq-card' + (isDone ? " is-mastered" : "") + '">' +
          '<div class="eq-card-top">' +
          '<div class="eq-badge-group">' +
          '<span class="eq-num">PT ' + (eq.id < 10 ? "0" + eq.id : eq.id) + "</span>" +
          '<span class="eq-el-tag">' + (eq.group === "N" ? "Nhóm N" : "Nhóm S") + "</span>" +
          "</div>" +
          '<button type="button" class="btn-eq-action' + (isDone ? " is-done" : "") + '" data-toggle-master="' + eq.id + '">' +
          (isDone ? "✓ Đã thuộc" : "Đã thuộc") +
          "</button>" +
          "</div>" +
          '<div class="eq-formula-stage">' +
          "<span>" + eq.lhs_html + "</span>" +
          renderArrow(eq.cond_html) +
          rhsPart +
          "</div>" +
          tipSection +
          "</article>"
        );
      })
      .join("");
  }

  document.addEventListener("click", function (ev) {
    var fBtn = ev.target.closest("[data-eq-filter]");
    if (fBtn) {
      filterGroup = fBtn.getAttribute("data-eq-filter");
      render();
      return;
    }
    var rBtn = ev.target.closest("[data-reveal-eq]");
    if (rBtn) {
      var id = rBtn.getAttribute("data-reveal-eq");
      revealedIds[id] = !revealedIds[id];
      render();
      return;
    }
    var mBtn = ev.target.closest("[data-toggle-master]");
    if (mBtn) {
      var mid = mBtn.getAttribute("data-toggle-master");
      if (mastery[mid]) delete mastery[mid];
      else mastery[mid] = true;
      CORE.saveEquationMastery(mastery);
      render();
      if (getMasteredCount() === equations.length) {
        CORE.launchGoldCelebration();
        CORE.showToast("Xuất sắc! Bạn đã thuộc trọn vẹn 20/20 phương trình!");
      }
    }
  });

  if (recallBtn) {
    recallBtn.addEventListener("click", function () {
      recallMode = !recallMode;
      revealedIds = {};
      render();
    });
  }

  render();
})();
