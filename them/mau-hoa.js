// Câu mẫu Hoá học kỳ II: kéo hai chất vào ống nghiệm, xem hiện tượng rồi cân bằng. Phương trình lấy từ bộ 20 câu đang có (số 13, 14, 15).
// Màu và hiện tượng đã tra: RSC Education 1917 (CuO đen tan, dung dịch từ không màu sang xanh), Chemguide (BaSO₄ kết tủa trắng, không tan), dãy hoạt động hoá học (Cu đứng sau H).
(() => {
  const D = document, $ = s => D.querySelector(s), ANH = './them/anh/mau/', nhe = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const CHAT = {
    ba: { ct: 'BaCl₂', ten: 'dung dịch', long: 1 }, axit: { ct: 'H₂SO₄', ten: 'loãng', long: 1 },
    fe: { ct: 'Fe', ten: 'bột sắt', mau: [.36, .355, .35], anh: .5 }, cuo: { ct: 'CuO', ten: 'bột đen', mau: [.055, .055, .06], anh: .1 }, cu: { ct: 'Cu', ten: 'vụn đồng', mau: [.72, .31, .16], anh: .55 }
  };
  // khoá là hai chất xếp theo bảng chữ cái
  const PU = {
    'axit+ba': { kieu: 'tua', ra: 'BaSO₄ và HCl', ht: 'Kết tủa trắng BaSO₄ hiện ra ngay rồi lắng dần xuống đáy.' },
    'axit+fe': { kieu: 'khi', ra: 'FeSO₄ và khí H₂', ht: 'Bột sắt tan dần, bọt khí H₂ thoát ra.' },
    'axit+cuo': { kieu: 'xanh', ra: 'CuSO₄ và H₂O', ht: 'Bột đen CuO tan dần, dung dịch không màu chuyển sang màu xanh lam.' },
    'axit+cu': { vi: 'Cu đứng sau H trong dãy hoạt động hoá học nên không đẩy được H₂ ra khỏi H₂SO₄ loãng.' },
    'ba+fe': { vi: 'Ba hoạt động mạnh hơn Fe rất nhiều, nên Fe không đẩy được Ba ra khỏi muối BaCl₂.' },
    'ba+cu': { vi: 'Ba hoạt động mạnh hơn Cu rất nhiều, nên Cu không đẩy được Ba ra khỏi muối BaCl₂.' },
    'ba+cuo': { vi: 'CuO là oxide không tan trong nước, không phản ứng với muối BaCl₂.' },
    'cu+fe': { vi: 'Hai kim loại trộn với nhau thì không phản ứng, trong ống cũng chưa có dung dịch nào.' },
    'cuo+fe': { vi: 'Hai chất rắn này phải nung nóng mới phản ứng. Ở đây chỉ trộn nguội nên không có gì xảy ra.' },
    'cu+cuo': { vi: 'Hai chất rắn trộn nguội thì không phản ứng, trong ống cũng chưa có dung dịch nào.' }
  };
  const BAI = [
    { so: 15, can: 'axit+ba', de: 'Kéo hoặc chạm hai chất để cho vào ống, sao cho có <b>kết tủa BaSO₄</b>.', ra: ['BaSO₄↓', '+', 'HCl'], he: 2, ho: 2, tat: ['BaCl₂', 'H₂SO₄'], can_: ['ba', 'axit'], vi: n => `Vế trái có 2 nguyên tử Cl trong BaCl₂, vế phải đang có ${n}.`, ion: 'Thực chất là Ba²⁺ + SO₄²⁻ → BaSO₄↓. Vì vậy BaCl₂ dùng để nhận biết ion SO₄²⁻.' },
    { so: 13, can: 'axit+fe', de: 'Kéo hoặc chạm hai chất để cho vào ống, sao cho có <b>khí H₂ thoát ra</b>.', ra: ['FeSO₄', '+', 'H₂↑'], he: 1, ho: 2, can_: ['fe', 'axit'], vi: n => `Vế trái có 2 nguyên tử H trong H₂SO₄, vế phải đang có ${2 * n}.`, ion: 'H₂SO₄ loãng chỉ đưa Fe lên Fe²⁺, nên muối tạo ra là FeSO₄ chứ không phải Fe₂(SO₄)₃.' },
    { so: 14, can: 'axit+cuo', de: 'Kéo hoặc chạm hai chất để cho vào ống, sao cho có <b>dung dịch màu xanh lam</b>.', ra: ['CuSO₄', '+', 'H₂O'], he: 1, ho: 2, can_: ['cuo', 'axit'], vi: n => `Vế trái có 2 nguyên tử H trong H₂SO₄, vế phải đang có ${2 * n}.`, ion: 'CuO là oxide base nên tan trong acid, màu xanh lam là của ion Cu²⁺ trong nước.' }];
  let bai = 0, co = [], buoc = 'chat', ban = 0, sai = false;

  /* ---- ống nghiệm: vẽ chất lỏng, kết tủa, bọt khí, bột rắn bằng ánh sáng ngay trên ảnh dựng 3D ---- */
  const O = { W: 280, H: 840, cx: 140, hw: 121, yc: 527 - 0 }, cv = $('.g-ong canvas'); // toạ độ trong mảnh ảnh 280x840, gốc trên trái
  const VS = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
  const FS = `precision highp float;uniform sampler2D ong,nen;uniform vec2 px;uniform float t,muc,rung,tua,lang,xanh,khi,ran,ranB,rot,rotRan,tanM;uniform vec3 mA,mB,mR;uniform vec2 kim;
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*n2(p);p=mat2(1.6,1.2,-1.2,1.6)*p+7.3;a*=.5;}return s;}
void main(){
 vec2 p=vec2(gl_FragCoord.x,px.y-gl_FragCoord.y)*vec2(280.,840.)/px;vec2 uv=p/vec2(280.,840.);
 float x=p.x-140.,YC=703.,BOT=824.,y=p.y,hw=y>YC?sqrt(max(0.,14641.-(y-YC)*(y-YC))):121.;float nx=x/max(hw,1.);
 vec3 T=texture2D(ong,uv).rgb,N=texture2D(nen,uv).rgb;vec4 ra=vec4(0.);float trong_=step(abs(x),hw-1.);
 float song=rung*(sin(x*.06+t*9.)*3.+sin(x*.11-t*13.)*1.6),YL=muc+song,b=max(2.,(muc-250.)*.019+3.)*sqrt(max(0.,1.-nx*nx));
 vec3 kinh=clamp(T/max(N,.04),.0,1.);kinh=mix(vec3(1.),kinh,.75);vec3 loe=max(T-N,0.);
 // đống chất rắn dưới đáy
 float tong=ran+ranB,gh=h1(floor(p/3.4)),dinh=BOT-tong*(1.-.42*nx*nx)+(n2(vec2(x*.09,3.))-.5)*9.*min(1.,tong*.04);
 bool coRan=tong>1.&&y>dinh&&trong_>.5;
 bool coLong=muc<BOT-2.&&y>YL+b&&trong_>.5;bool mat_=muc<BOT-2.&&y>YL-b&&y<=YL+b&&trong_>.5;
 float day=sqrt(max(0.,1.-nx*nx)),sangT=.60+.44*(day*.72-nx*.62);
 if(coLong){
  vec2 q=vec2(140.+hw*(-nx*1.05-.75*nx*nx*nx),y);vec3 c=texture2D(nen,clamp(q/vec2(280.,840.),.004,.996)).rgb;c=c*vec3(.93,.965,.975);
  c*=mix(1.,.5,smoothstep(.86,1.,abs(nx)));c+=.10*smoothstep(.16,.0,abs(nx+.62))*vec3(1.,.97,.9);
  // màu xanh lam toả từ đáy lên
  float cao=(BOT-y)/(BOT-muc),lo=clamp(xanh*1.9-cao*.95+(fb(vec2(x*.018,y*.012-t*.12))-.5)*.7*(1.-xanh),0.,1.)*xanh;c*=exp(-vec3(2.5,.75,.05)*lo*(.35+day));c+=vec3(.0,.03,.10)*lo*day;
  // kết tủa trắng: cuộn từ trên xuống, đục cả ống, rồi lắng
  if(tua>0.){float d1=muc+tua*(BOT-muc)*1.5,f=fb(vec2(x*.021,y*.016-t*.22+fb(vec2(x*.03,y*.02+t*.15))*1.6)),d=smoothstep(d1,d1-150.,y+(f-.5)*230.);d*=mix(smoothstep(.32,.62,f+tua*.5),1.,min(1.,tua*.9));
   float mt=mix(muc-30.,BOT-92.,lang)+(f-.5)*46.*(1.-lang),loang_=smoothstep(mt-36.,mt+50.,y);float duc=d*mix(1.,.24+.76*loang_,lang);float sd=BOT-lang*74.*(1.-.35*nx*nx);duc=max(duc,smoothstep(sd-5.,sd+5.,y)*lang);
   vec3 w=vec3(.985,.975,.945)*(sangT*.93+.06)*(.93+.12*f);c=mix(c,w,clamp(duc*(.55+.6*day),0.,.985));}
  // bọt khí
  if(khi>0.){for(int i=0;i<34;i++){float k=float(i),s=h1(vec2(k,3.1)),v=.16+.22*h1(vec2(k,8.7)),ph=fract(t*v+s);if(k>34.*khi)break;float r=(2.2+4.2*h1(vec2(k,5.5)))*(.55+.75*ph),yb=mix(BOT-tong*.7,YL+b+r*.6,ph),x0=(h1(vec2(k,1.7))*2.-1.)*82.*(.45+.55*ph)+sin(t*3.+k*2.)*3.;vec2 e=(p-vec2(140.+x0,yb))/r;float l=length(e);if(l<1.){float vi=smoothstep(.55,1.,l);c=mix(c*1.05+.04,c*.55,vi*.8);c+=smoothstep(.42,.0,length(e-vec2(-.35,-.38)))*.8;c+=smoothstep(.3,.0,length(e-vec2(.35,.42)))*.22;}}
   float bl=h1(floor(vec2(x*.13+floor(t*5.)*3.,0.)));if(y<YL+b+7.&&bl<khi*.75){vec2 e=vec2(fract(x*.13)-.5,(y-YL-b-3.)*.13);float l=length(e)*2.2;if(l<1.)c=mix(c,vec3(.95),.55*smoothstep(.3,1.,l)+.12);}}
  ra=vec4(c,1.);
 }
 if(mat_){float s=smoothstep(YL-b,YL+b,y);vec3 c=mix(N*.92+.14,N*.8+.05,s);c*=exp(-vec3(2.,.6,.05)*xanh*.8);if(tua>0.)c=mix(c,vec3(.95,.94,.91)*sangT,min(1.,tua*1.6)*(1.-lang*.8)*.85);float vien=smoothstep(2.2,.0,abs(y-YL-b));c+=vien*.16;ra=vec4(c,1.);}
 if(coRan){float ab=step(h1(floor(p/3.4)+9.),ranB/max(tong,1.));vec3 m=mix(mA,mB,ab);float g=mix(kim.x,kim.y,ab),l=.42+.95*gh;vec3 c=m*l*(sangT*1.15);c+=step(.86,h1(floor(p/3.4)+3.3+floor(nx*3.)))*g*.75*sangT;c*=mix(.62,1.,smoothstep(dinh,dinh+7.,y)*.0+1.);
  if(muc<BOT-2.)c*=.88;c=mix(c,vec3(.985,.975,.945)*sangT,0.);ra=vec4(c,1.);}
 if(ra.a>0.){ra.rgb=ra.rgb*kinh+loe*.55;}
 // dòng rót và hạt rơi
 if(rot>0.){float w=4.2+sin(y*.05-t*20.)*.9;float d=abs(x+18.);if(d<w&&y<max(YL,0.)+4.&&y<BOT-tong){float n=d/w;ra=vec4(N*(.86+.2*(1.-n))+smoothstep(.5,.0,abs((x+18.)/w+.35))*.5,1.)*min(1.,rot*4.);}}
 if(rotRan>0.){vec2 o=vec2(floor(x/3.6),0.);if(abs(x+6.)<30.){float s=h1(o+2.),v=y*.0+fract(s+t*1.5)*(BOT-tong);for(int i=0;i<3;i++){float yy=fract(s+t*1.35+float(i)*.333);yy=yy*yy*(BOT-tong);if(abs(y-yy)<2.4&&h1(o+float(i)*7.1)<.5*rotRan&&y<BOT-tong){vec3 c=mR*(.6+.8*h1(o+float(i)));ra=vec4(c,1.);}}}}
 gl_FragColor=vec4(ra.rgb*ra.a,ra.a);
}`;
  const U = { muc: 830, rung: 0, tua: 0, lang: 0, xanh: 0, khi: 0, ran: 0, ranB: 0, rot: 0, rotRan: 0, tanM: 0, mA: [0, 0, 0], mB: [0, 0, 0], mR: [0, 0, 0], kim: [0, 0] };
  let gl, g2, vt = {}, ho = 0, viec = [], bd = 0;
  const tai = u => new Promise((ok, no) => { const i = new Image; i.onload = () => ok(i); i.onerror = no; i.src = u });
  const san = (async () => { await 0;
    gl = cv.getContext('webgl', { premultipliedAlpha: true, alpha: true }); if (!gl) { g2 = cv.getContext('2d'); return co_() } const p = gl.createProgram(); for (const [k, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) { const o = gl.createShader(k); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) { console.error(gl.getShaderInfoLog(o)); gl = null; return } gl.attachShader(p, o) }
    gl.linkProgram(p); gl.useProgram(p); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(p, 0, 'a'); const a = gl.getAttribLocation(p, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    const im = await Promise.all([ONG_ANH.ong, ONG_ANH.nen].map(tai)); im.forEach((i, k) => { gl.activeTexture(gl.TEXTURE0 + k); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, i); for (const [n, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, n, v) });
    for (const n of ['ong', 'nen', 'px', 't', ...Object.keys(U)]) vt[n] = gl.getUniformLocation(p, n); gl.uniform1i(vt.ong, 0); gl.uniform1i(vt.nen, 1); co_();
  })().catch(e => { console.error(e); gl = null });
  const ve = () => { if (!ho) ho = requestAnimationFrame(khung) };
  // máy không bật được WebGL: vẽ chất lỏng, kết tủa, bọt khí bằng canvas thường
  function phang(t) {
    const g = g2, k = cv.width / 280, rgb = (c, l = 1) => `rgb(${c.map(v => Math.min(255, v * 255 * l) | 0)})`; g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, 280, 840); g.save(); g.beginPath(); g.moveTo(20, 0); g.lineTo(20, 703); g.arc(140, 703, 120, Math.PI, 0, true); g.lineTo(260, 0); g.clip();
    const ngang = (a, b, c) => { const d = g.createLinearGradient(20, 0, 260, 0); d.addColorStop(0, a); d.addColorStop(.3, b); d.addColorStop(1, c); return d }, day = 824, o = U.muc < 822;
    if (o) { g.fillStyle = ngang('rgba(70,100,110,.55)', 'rgba(225,238,240,.28)', 'rgba(60,90,100,.55)'); g.fillRect(0, U.muc, 280, 600); if (U.xanh) { g.globalAlpha = U.xanh; g.fillStyle = ngang('rgba(20,70,165,.85)', 'rgba(70,140,225,.7)', 'rgba(15,60,150,.85)'); g.fillRect(0, U.muc, 280, 600); g.globalAlpha = 1 }
      if (U.tua) { const y1 = U.muc + (day - U.muc) * Math.min(1, U.tua * 1.2), mt = U.muc + (day - 80 - U.muc) * U.lang, d = g.createLinearGradient(0, U.muc, 0, y1 + 40); d.addColorStop(0, `rgba(245,243,236,${.95 - .7 * U.lang})`); d.addColorStop(Math.min(.98, Math.max(.02, (mt - U.muc) / (y1 + 40 - U.muc))), `rgba(245,243,236,${.95 - .45 * U.lang})`); d.addColorStop(1, `rgba(245,243,236,${U.tua < .84 ? 0 : .97})`); g.fillStyle = d; g.fillRect(0, U.muc, 280, y1 + 40 - U.muc) }
      g.fillStyle = 'rgba(255,255,255,.45)'; g.fillRect(20, U.muc - 2, 240, 4) }
    for (const [c, a, b] of [[U.mA, 0, U.ran], [U.mB, U.ran, U.ranB]]) if (b > 1) { let z = 5; for (let y = day - a; y > day - a - b; y -= 4) for (let x = 22; x < 258; x += 4) { z = z * 16807 % 2147483647; g.fillStyle = rgb(c, .6 + .8 * (z % 100) / 100); g.fillRect(x, y - 4, 4.4, 4.4) } }
    if (o && U.khi) for (let i = 0; i < 30 * U.khi; i++) { const f = (i * .618 + t / 1000 * (.18 + (i % 7) * .03)) % 1, x = 140 + ((i * 97) % 170 - 85) * (.5 + .5 * f), y = day - U.ran - f * (day - U.ran - U.muc - 6), r = 2.5 + (i % 4); g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 1.3; g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke() }
    if (U.rot) { g.fillStyle = `rgba(230,242,245,${.6 * U.rot})`; g.fillRect(118, 0, 8, Math.min(U.muc, day)) } if (U.rotRan) for (let i = 0; i < 40; i++) { const f = (i * .37 + t / 700) % 1; g.fillStyle = rgb(U.mR); g.fillRect(118 + (i * 53) % 34, f * f * (day - U.ran - U.ranB), 4, 4) } g.restore();
  }
  function khung(t) {
    ho = 0; viec = viec.filter(v => { const k = Math.min(1, Math.max(0, (t - v.t) / v.d)); if (t >= v.t) { if (!v.tu) { v.tu = U[v.n] } U[v.n] = v.tu + (v.den - v.tu) * (v.e ? v.e(k) : k); if (k === 1) v.xong?.() } return k < 1 });
    if (g2) { phang(t); if (viec.length || (U.khi > 0 && !nhe)) ve(); return } if (!gl || !vt.t) return; const s = (t - bd) / 1000; gl.uniform2f(vt.px, cv.width, cv.height); gl.uniform1f(vt.t, nhe ? 3 : s); for (const [n, v] of Object.entries(U)) Array.isArray(v) ? gl['uniform' + v.length + 'fv'](vt[n], v) : gl.uniform1f(vt[n], v); gl.drawArrays(gl.TRIANGLES, 0, 3); if (viec.length || (U.khi > 0 && !nhe)) ve();
  }
  // ảnh ống phủ kín khung (object-fit: cover), canvas đặt đúng chỗ ống
  function co_() { const w = $('.g-ong').clientWidth, h = $('.g-ong').clientHeight, k = Math.max(w / 880, h / 1100), x = (w - 880 * k) / 2, y = (h - 1100 * k) / 2; Object.assign(cv.style, { left: x + 300 * k + 'px', top: y + 110 * k + 'px', width: 280 * k + 'px', height: 840 * k + 'px' }); const p = Math.min(2, devicePixelRatio || 1); cv.width = Math.round(280 * k * p); cv.height = Math.round(840 * k * p); if (gl) gl.viewport(0, 0, cv.width, cv.height); ve() }
  new ResizeObserver(co_).observe($('.g-ong'));
  const lam = (n, den, d, tre = 0, them = {}) => { viec = viec.filter(v => v.n !== n || tre); viec.push({ n, den, d: nhe ? 1 : d, t: performance.now() + (nhe ? 0 : tre), tu: undefined, ...them }); ve() }, em = k => 1 - (1 - k) ** 3;

  function do_(id) { // cho một chất vào ống, trả về lúc xong
    const c = CHAT[id];
    if (c.long) { U.rot = 1; lam('rung', 1, 200); lam('muc', U.muc > 800 ? 610 : 440, 1100, 150); lam('rot', 0, 160, 1200); lam('rung', 0, 900, 1250); return 1300 }
    U.mR = c.mau; const b = U.ran > 0; if (b) { U.mB = c.mau; U.kim = [U.kim[0], c.anh] } else { U.mA = c.mau; U.kim = [c.anh, 0] } U.rotRan = 1; lam(b ? 'ranB' : 'ran', b ? 38 : 58, 1100, 150); lam('rotRan', 0, 250, 1050); return 1300
  }
  function hienTuong(k) {
    if (k === 'tua') { lam('tua', 1, 2300, 0, { e: em }); lam('lang', 1, 6500, 2600) }
    if (k === 'khi') { lam('khi', 1, 900); lam('ran', 26, 9000, 1200) }
    if (k === 'xanh') { lam('xanh', 1, 5200, 200); lam('ran', 5, 5200, 200) }
  }
  const rua = () => { viec = []; Object.assign(U, { muc: 830, rung: 0, tua: 0, lang: 0, xanh: 0, khi: 0, ran: 0, ranB: 0, rot: 0, rotRan: 0 }); ve() };

  /* ---- lời và phương trình ---- */
  const B = () => BAI[bai], o = (t, c = '') => `<span class="g-o ${c}">${t}</span>`;
  function vePT(he) {
    const b = B(), dung = buoc !== 'chat', x = i => { const id = dung ? b.can_[i] : co[i]; return id ? o(CHAT[id].ct, dung ? 'dung' : sai ? 'sai' : 'co') : o('?') };
    $('.g-pt').innerHTML = x(0) + '<span>+</span>' + x(1) + '<span>→</span>' + `<span>${b.ra[0]}</span><span>+</span>` + (buoc === 'chat' ? '' : o(he ?? '?', 'he ' + (buoc === 'xong' ? 'dung' : ''))) + `<span>${b.ra[2]}</span>`;
  }
  const tin = h => { $('.g-tin').innerHTML = h; if (h.includes('<b')) requestAnimationFrame(() => $('.g-tin').scrollIntoView({ block: 'nearest', behavior: nhe ? 'auto' : 'smooth' })) };
  function lamMoi() { ban++; sai = false; co = []; buoc = 'chat'; rua(); $('.g-de').innerHTML = B().de; D.querySelectorAll('.g-chat').forEach(b => b.disabled = false); $('.g-rua').hidden = true; vePT(); tin('') }
  function cho(id) {
    if (buoc !== 'chat' || co.length > 1 || co.includes(id)) return; co.push(id); D.querySelector(`[data-chat=${id}]`).disabled = true; $('.g-rua').hidden = false; vePT(); const ms = do_(id), lan = ban;
    if (co.length < 2) return tin(`Đã cho ${CHAT[id].ct} vào ống. Chọn thêm một chất nữa.`);
    D.querySelectorAll('.g-chat').forEach(b => b.disabled = true); tin(''); const p = PU[[...co].sort().join('+')], dung = [...co].sort().join('+') === B().can;
    setTimeout(() => { if (lan !== ban) return; if (p.kieu) hienTuong(p.kieu);
      if (dung) { buoc = 'he'; vePT(); tin(`<b class="dung">Đúng hai chất rồi</b>${p.ht}<br>Còn hệ số của ${B().ra[2].replace('↑', '')} là bao nhiêu?<div class="g-chon">${[1, 2, 3, 4].map(n => `<button type="button" data-he="${n}">${n}</button>`).join('')}</div>`) }
      else { sai = true; vePT(); tin((p.kieu ? `<b class="sai">Có phản ứng, nhưng chưa đúng đề</b>${p.ht} Cặp này tạo ra ${p.ra}.` : `<b class="sai">Không có hiện tượng gì</b>${p.vi}`) + '<div class="g-chon"><button type="button" class="chinh" data-lai>Rửa ống, chọn lại</button></div>') } }, nhe ? 30 : ms - 250);
  }
  D.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; if (b.matches('.g-rua,[data-lai]')) return lamMoi(); if (b.dataset.bai) { bai = +b.dataset.bai; lamMoi(); $('.g-ong').scrollIntoView({ block: 'nearest', behavior: nhe ? 'auto' : 'smooth' }); return }
    if (b.dataset.he && buoc === 'he') { const n = +b.dataset.he, t = B();
      if (n === t.he) { buoc = 'xong'; vePT(n === 1 ? '1' : n); tin(`<b class="dung">Phương trình đã cân bằng</b>${n === 1 ? 'Hệ số 1 thì khi viết bỏ đi. ' : ''}${t.ion}<div class="g-chon">${BAI.map((x, i) => i === bai ? '' : `<button type="button" class="chinh" data-bai="${i}">${['Ghép câu có kết tủa', 'Ghép câu có khí H₂', 'Ghép câu có màu xanh'][i]}</button>`).join('')}</div>`) }
      else { vePT(n); b.disabled = true; let g = $('.g-sai'); if (!g) { $('.g-chon').insertAdjacentHTML('afterend', '<p class="g-sai sai" style="margin:10px 0 0" role="status"></p>'); g = $('.g-sai') } g.textContent = t.vi(n); $('.g-tin').scrollIntoView({ block: 'nearest', behavior: nhe ? 'auto' : 'smooth' }) } }
  });
  // kéo hoặc chạm
  let bay = null; const khay = $('.g-khay');
  khay.innerHTML = Object.entries(CHAT).map(([k, c]) => `<button type="button" class="g-chat" data-chat="${k}"><img src="${ANH}c-${k}.webp" width="280" height="280" alt="" draggable="false"><span>${c.ct}<small>${c.ten}</small></span></button>`).join('');
  const trongOng = e => { const r = $('.g-ong').getBoundingClientRect(); return e.clientX > r.left && e.clientX < r.right && e.clientY > r.top && e.clientY < r.bottom };
  const thoi = () => { bay?.el?.remove(); bay = null; $('.g-ong').classList.remove('nhan') };
  khay.addEventListener('pointerdown', e => { const b = e.target.closest('.g-chat'); if (!b || b.disabled || e.button) return; thoi(); bay = { id: b.dataset.chat, x: e.clientX, y: e.clientY, p: e.pointerId, b }; try { b.setPointerCapture(e.pointerId) } catch { } });
  khay.addEventListener('pointermove', e => { if (!bay || e.pointerId !== bay.p) return; if (!bay.el) { if (Math.hypot(e.clientX - bay.x, e.clientY - bay.y) < 7) return; bay.el = Object.assign(D.createElement('img'), { className: 'g-bay', src: `${ANH}c-${bay.id}.webp`, alt: '' }); D.body.append(bay.el) } bay.el.style.transform = `translate(${e.clientX - 44}px,${e.clientY - 66}px)`; $('.g-ong').classList.toggle('nhan', trongOng(e)) });
  khay.addEventListener('pointerup', e => { if (!bay) return; const { id, el } = bay, vao = !el || trongOng(e); thoi(); if (vao) { bam = Date.now(); cho(id) } }); let bam = 0;
  khay.addEventListener('pointercancel', thoi);
  khay.addEventListener('click', e => { const b = e.target.closest('.g-chat'); if (b && !e.detail && Date.now() - bam > 400) cho(b.dataset.chat) }); // bàn phím
  lamMoi(); window.ONG = { U, san, cho, xem: () => ({ bai, co, buoc }) };
})();
