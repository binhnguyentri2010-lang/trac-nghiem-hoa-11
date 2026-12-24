// Dùng chung cho ba câu mẫu học kỳ II: khung "từng bước" và thẻ mở câu mẫu ở trang chính của Toán, Lý, Hoá.
(() => {
  const D = document, MON = D.currentScript.dataset.mon, A = D.currentScript.src.replace(/mau\.js.*/, 'anh/mau/');
  window.MAU = {
    // ds: [{ten, html}], doi(i) chạy khi mở bước i
    buoc(ds, doi) {
      const host = D.createElement('div'); host.className = 't-m-buoc'; let nay = -1;
      host.innerHTML = `<div class="t-m-so" role="group" aria-label="Các bước giải">${ds.map((b, i) => `<button type="button" data-i="${i}" aria-label="Bước ${i + 1}: ${b.ten}">${i + 1}</button>`).join('')}<button type="button" class="t-m-tiep"></button></div><div class="t-m-loi" aria-live="polite"></div>`;
      const loi = host.querySelector('.t-m-loi'), tiep = host.querySelector('.t-m-tiep');
      const mo = i => { nay = i; host.querySelectorAll('[data-i]').forEach((b, k) => { b.setAttribute('aria-pressed', k === i); b.classList.toggle('qua', k < i) }); loi.innerHTML = `<h4>${ds[i].ten}</h4><div>${ds[i].html}</div>`; tiep.textContent = i < ds.length - 1 ? 'Bước tiếp' : 'Xem lại'; doi(i) };
      host.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; e.stopPropagation(); mo(b === tiep ? (nay + 1) % ds.length : +b.dataset.i) });
      return { host, mo, xem: () => nay };
    }
  };
  const THE = { toan: ['mau.html', 'toan', 'Hình chóp xoay được, bấm từng bước để dựng', 'Một câu Quan hệ vuông góc, chương VII'], ly: ['mau.html', 'ly', 'Kéo hai điện tích, xem lực và đường sức đổi theo', 'Một câu về định luật Coulomb'], hoa: ['ghep.html', 'hoa', 'Kéo chất vào ống nghiệm để ghép phương trình', 'Ba phương trình trong bộ 20 câu đang có'] }[MON];
  if (!THE || D.body.dataset.lessonId || D.body.dataset.mau) return;
  const gan = () => { const neo = D.querySelector(MON === 'toan' ? '.lobby .section' : '.plates-section'); if (!neo || D.querySelector('.t-mau')) return; neo.insertAdjacentHTML('beforebegin', `<a class="t-mau" href="./${THE[0]}"><img src="${A}the-${THE[1]}.webp" width="420" height="300" alt=""><span><b>${THE[2]}</b><span>Câu mẫu cho học kì II. ${THE[3]}.</span></span></a>`) };
  gan(); if (MON === 'toan') new MutationObserver(gan).observe(D.querySelector('#app'), { childList: true });
})();
