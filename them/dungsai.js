// Mục "Đúng/Sai" của Hoá: gom 12 câu Phần II sẵn có của Bài 5, 7, 9 thành một bài riêng, dùng nguyên máy làm bài của trang gốc (chạy sau chemica-core.js, trước stage.js).
(() => {
  const C = CHEMICA_CORE, DL = CHEMICA_DATA, D = document, qs = DL.lessons.flatMap(l => l.questions.filter(q => q.part === 'tf').map(q => ({ ...q, label_verbatim: `${q.label_verbatim}, Bài ${l.number}` }))).map((q, i) => ({ ...q, number: i + 1 }));
  const bai = { id: 'dung-sai', number: 'Đúng/Sai', slug: 'dung-sai.html', symbol: 'Đ / S', chapter: 'Chương 2 và 3', title_full: 'Luyện riêng Đúng/Sai', title_short: 'Luyện riêng Đúng/Sai', questions: qs };
  if (D.body.dataset.lessonId) return void DL.lessons.push(bai);
  // trang chính: thẻ riêng đặt trên 6 bài, chỉ hiện ở bản Mới
  const s = D.createElement('section'); s.className = 'plates-section t-ds'; s.setAttribute('aria-labelledby', 't-ds'); D.querySelector('.plates-section').before(s);
  const ve = () => {
    const st = C.loadLessonState(bai), m = C.computeLessonMetrics(bai, st), sai = st.submitted ? m.wrongUids.length : m.checkedWrongUids.length, lam = m.touchedCount > 0;
    s.innerHTML = `<div class="plates-section-head"><h2 id="t-ds" class="plates-heading">Phần Đúng/Sai, làm một lượt</h2><p class="plates-note">Bài 5: 3 câu · Bài 7: 4 câu · Bài 9: 5 câu</p></div>
<article class="specimen-plate"><div class="plate-media"><img src="./them/anh/dung-sai.webp" width="1000" height="600" alt="Hai ống nghiệm trên giá đồng, một ống đỏ, một ống xanh"><div class="plate-media-badges"><span class="plate-badge">ĐÚNG/SAI</span><span class="plate-symbol-pill">Đ / S</span></div><div class="plate-media-footer"><span class="plate-chapter-tag">${bai.chapter}</span><span class="plate-count-pill">${m.total} câu</span></div></div>
<div class="plate-body"><div><h3 class="plate-title">${bai.title_short}</h3><div class="plate-parts-breakdown"><span class="part-chip is-tf">${m.tfTotal} câu Đ/S (${m.tfSubTotal} ý)</span><span class="part-chip">Chấm lũy tiến 0,10 đến 1,00đ</span></div></div>
<div class="plate-bottom-group"><div class="plate-progress-box"><div class="plate-progress-meta"><span>${st.submitted ? `Đã nộp · ${C.formatViNumber(m.score10)} / 10 điểm` : st.drill ? 'Đang luyện câu sai' : lam ? 'Đang làm dở' : 'Chưa làm'}</span><span class="plate-progress-right">${st.submitted ? `${m.correctTotal}/${m.total} câu đúng` : `${m.answeredCount} / ${m.total} câu`}</span></div><div class="plate-vein-bar"><div class="plate-vein-fill" style="width:${Math.round(m.answeredCount / m.total * 100)}%"></div></div></div>
<div class="plate-actions" style="margin-top:12px"><div class="plate-primary-row"><a class="btn-open-plate" href="./dung-sai.html">${st.submitted ? 'Mở lại phần Đúng/Sai' : lam ? `Làm tiếp (${m.answeredCount}/${m.total})` : 'Bắt đầu phần Đúng/Sai'}</a></div>${st.submitted || sai ? `<div class="plate-secondary-row">${st.submitted ? '<a class="btn-results-plate" href="./dung-sai.html?view=results">Bảng kết quả</a>' : ''}${sai ? `<a class="btn-retry-plate" href="./dung-sai.html?retry=wrong">Luyện ${sai} câu ${st.submitted ? '' : 'vừa '}sai</a>` : ''}</div>` : ''}</div></div></div></article>`;
  };
  ve(); addEventListener('pageshow', e => e.persisted && ve()); addEventListener('storage', ve);
})();
