// ════════ 수사 4과 — 비주얼 노벨 레이어 ════════
// 커스텀 커서 · 마우스 궤적 · 대화창 엔진 · 타이틀 화면 · 환경설정 · 스포일러
(function () {
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = window.matchMedia('(pointer:fine)').matches;
  var root = document.documentElement;
  var CFG_KEY = 'sid04-vn';
  var cfg = { speed: 2, auto: 2, cursor: true, trail: true };
  try { Object.assign(cfg, JSON.parse(localStorage.getItem(CFG_KEY) || '{}')); } catch (e) {}
  function saveCfg() { try { localStorage.setItem(CFG_KEY, JSON.stringify(cfg)); } catch (e) {} }
  var SPEED = [0, 55, 32, 16, 6];        // 글자당 ms (1 느림 ~ 4 매우 빠름)
  var AUTO = [0, 3200, 2000, 1100];       // 자동 넘김 대기
  function keep(el) { el.setAttribute('data-keep', ''); document.body.appendChild(el); return el; }

  // ─────────── 커서 + 궤적 ───────────
  var cur = null, ring = null, cvs = null, ctx = null;
  var mx = -100, my = -100, rx = -100, ry = -100, seen = false;
  var pts = [], parts = [];
  function setupCursor() {
    if (!fine || cur) return;
    cur = keep(document.createElement('div')); cur.className = 'vc-dot'; cur.setAttribute('aria-hidden', 'true');
    ring = keep(document.createElement('div')); ring.className = 'vc-ring'; ring.setAttribute('aria-hidden', 'true');
    ring.innerHTML = '<i></i><i></i><i></i><i></i><b></b>';
    cvs = keep(document.createElement('canvas')); cvs.className = 'vc-trail'; cvs.setAttribute('aria-hidden', 'true');
    ctx = cvs.getContext('2d');
    function size() {
      var d = Math.min(window.devicePixelRatio || 1, 2);
      cvs.width = innerWidth * d; cvs.height = innerHeight * d;
      ctx.setTransform(d, 0, 0, d, 0, 0);
    }
    size(); window.addEventListener('resize', size);

    document.addEventListener('mousemove', function (e) {
      mx = e.clientX; my = e.clientY;
      if (!seen) { rx = mx; ry = my; seen = true; root.classList.add('vc-seen'); }
      if (cfg.trail && !reduce) {
        pts.push({ x: mx, y: my, t: performance.now() });
        if (Math.random() < .45) parts.push({ x: mx, y: my, vx: (Math.random() - .5) * .8, vy: Math.random() * .6 + .2, life: 1, s: Math.random() * 2.2 + .8, star: Math.random() < .25 });
      }
    }, { passive: true });
    document.addEventListener('mouseleave', function () { root.classList.remove('vc-seen'); seen = false; });
    document.addEventListener('mousedown', function (e) {
      root.classList.add('vc-down');
      if (!cfg.cursor) return;
      var b = document.createElement('i'); b.className = 'vc-burst';
      b.style.left = e.clientX + 'px'; b.style.top = e.clientY + 'px';
      keep(b); setTimeout(function () { b.remove(); }, 700);
      if (cfg.trail && !reduce) for (var k = 0; k < 14; k++) {
        var a = Math.PI * 2 * k / 14, v = 2 + Math.random() * 2.5;
        parts.push({ x: e.clientX, y: e.clientY, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1, s: 1.6 + Math.random() * 1.6, star: k % 3 === 0, burst: true });
      }
    });
    document.addEventListener('mouseup', function () { root.classList.remove('vc-down'); });

    // 누를 수 있는 것 위에서는 링이 커지며 라벨 표시
    var HOVER = 'a,button,[role="tab"],summary,label,input,select,[data-cursor],.sealed,.vn-box';
    document.addEventListener('mouseover', function (e) {
      var t = e.target.closest && e.target.closest(HOVER);
      root.classList.toggle('vc-hover', !!t);
      var lab = '';
      if (t) {
        lab = t.getAttribute('data-cursor') || (t.matches('.vn-box') ? 'NEXT' : t.matches('.sealed') ? 'LOCKED' : t.matches('a') ? 'OPEN' : 'SELECT');
      }
      ring.querySelector('b').textContent = lab;
      root.classList.toggle('vc-text', !!(e.target.closest && e.target.closest('p,li,dd,h3,.wtext,.quote')) && !t);
    });

    (function loop() {
      rx += (mx - rx) * .2; ry += (my - ry) * .2;
      cur.style.transform = 'translate(' + mx + 'px,' + my + 'px)';
      ring.style.transform = 'translate(' + rx + 'px,' + ry + 'px)';
      drawTrail();
      requestAnimationFrame(loop);
    })();
    applyCfg();
  }
  function drawTrail() {
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    if (!cfg.trail || reduce) { pts.length = 0; parts.length = 0; return; }
    var now = performance.now();
    while (pts.length && now - pts[0].t > 260) pts.shift();
    // 금빛 리본
    if (pts.length > 2) {
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      for (var i = 1; i < pts.length; i++) {
        var k = i / pts.length;
        ctx.strokeStyle = 'rgba(227,191,69,' + (k * .55) + ')';
        ctx.lineWidth = k * 3.2;
        ctx.beginPath(); ctx.moveTo(pts[i - 1].x, pts[i - 1].y); ctx.lineTo(pts[i].x, pts[i].y); ctx.stroke();
      }
    }
    // 금가루
    for (var j = parts.length - 1; j >= 0; j--) {
      var p = parts[j];
      p.x += p.vx; p.y += p.vy; p.vx *= p.burst ? .9 : .98; p.vy = p.burst ? p.vy * .9 + .05 : p.vy + .02;
      p.life -= p.burst ? .028 : .018;
      if (p.life <= 0) { parts.splice(j, 1); continue; }
      ctx.globalAlpha = p.life;
      ctx.fillStyle = p.star ? '#fff6d2' : '#e3bf45';
      ctx.shadowColor = '#e3bf45'; ctx.shadowBlur = 8;
      if (p.star) {
        var s = p.s * 2.4 * p.life;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y - s); ctx.quadraticCurveTo(p.x, p.y, p.x + s, p.y);
        ctx.quadraticCurveTo(p.x, p.y, p.x, p.y + s); ctx.quadraticCurveTo(p.x, p.y, p.x - s, p.y);
        ctx.quadraticCurveTo(p.x, p.y, p.x, p.y - s); ctx.fill();
      } else {
        ctx.beginPath(); ctx.arc(p.x, p.y, p.s * p.life, 0, Math.PI * 2); ctx.fill();
      }
    }
    ctx.globalAlpha = 1; ctx.shadowBlur = 0;
    if (parts.length > 260) parts.splice(0, parts.length - 260);
  }
  function applyCfg() {
    root.classList.toggle('vc-on', fine && cfg.cursor);
  }

  // ─────────── 대화창 엔진 ───────────
  // lines: [{who, text, sub, sprite, big}]  opts: {onEnd, onLine, choices}
  function Dialog(box, lines, opts) {
    opts = opts || {};
    var nameEl = box.querySelector('.vn-name'), txtEl = box.querySelector('.vn-text'), subEl = box.querySelector('.vn-sub');
    var idx = -1, typing = false, timer = null, autoT = null, full = '', auto = false, log = [];
    var self = this;
    function render(line) {
      box.classList.toggle('narr', !line.who);
      box.classList.toggle('big', !!line.big);
      nameEl.textContent = line.who || '';
      subEl.textContent = '';
      full = line.text; txtEl.textContent = '';
      box.classList.remove('done');
      typing = true;
      var i = 0, sp = SPEED[cfg.speed] || 32;
      clearTimeout(timer);
      if (reduce || sp <= 0) return finish();
      (function step() {
        i++; txtEl.textContent = full.slice(0, i);
        if (i >= full.length) return finish();
        var c = full.charAt(i - 1);
        timer = setTimeout(step, /[.,。、…!?」]/.test(c) ? sp * 5 : sp);
      })();
    }
    function finish() {
      clearTimeout(timer); typing = false;
      txtEl.textContent = full;
      var line = lines[idx];
      if (line && line.sub) subEl.textContent = line.sub;
      box.classList.add('done');
      if (idx === lines.length - 1 && opts.choices) opts.choices();
      if (auto && idx < lines.length - 1) { clearTimeout(autoT); autoT = setTimeout(next, AUTO[cfg.auto] + full.length * 25); }
    }
    function next() {
      clearTimeout(autoT);
      if (typing) return finish();
      if (idx >= lines.length - 1) { if (!opts.choices && opts.onEnd) opts.onEnd(); return; }
      idx++;
      var line = lines[idx];
      log.push(line);
      if (opts.onLine) opts.onLine(line, idx);
      render(line);
    }
    this.next = next;
    this.toggleAuto = function () { auto = !auto; if (auto && !typing) next(); return auto; };
    this.skip = function () { auto = false; clearTimeout(autoT); clearTimeout(timer); idx = lines.length - 2; typing = false; next(); finish(); };
    this.log = function () { return log; };
    this.stop = function () { clearTimeout(timer); clearTimeout(autoT); };
    next();
  }

  // 백로그 · 환경설정 모달 (공용)
  function modal(html, cls) {
    var m = document.createElement('div');
    m.className = 'vn-modal ' + (cls || '');
    m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true');
    m.innerHTML = '<div class="vn-modal-in">' + html + '<button type="button" class="vn-x" data-cursor="CLOSE" aria-label="닫기">CLOSE ✕</button></div>';
    keep(m);
    requestAnimationFrame(function () { m.classList.add('on'); });
    function close() { m.classList.remove('on'); setTimeout(function () { m.remove(); }, 400); document.removeEventListener('keydown', esc); }
    function esc(e) { if (e.key === 'Escape') close(); }
    document.addEventListener('keydown', esc);
    m.addEventListener('click', function (e) { if (e.target === m || e.target.closest('.vn-x')) close(); });
    var f = m.querySelector('button,input'); if (f) f.focus();
    return m;
  }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function showConfig() {
    function seg(key, labels) {
      return '<div class="vn-seg" data-key="' + key + '">' + labels.map(function (l, i) {
        var v = i + 1;
        return '<button type="button" aria-pressed="' + (cfg[key] === v) + '" data-v="' + v + '">' + l + '</button>';
      }).join('') + '</div>';
    }
    function tog(key) {
      return '<div class="vn-seg" data-key="' + key + '"><button type="button" data-v="1" aria-pressed="' + !!cfg[key] + '">ON</button><button type="button" data-v="0" aria-pressed="' + !cfg[key] + '">OFF</button></div>';
    }
    var m = modal(
      '<h2>CONFIG<small>환경 설정</small></h2>' +
      '<dl class="vn-cfg">' +
      '<div><dt>文字速度<span>텍스트 속도</span></dt><dd>' + seg('speed', ['느림', '보통', '빠름', '즉시']) + '</dd></div>' +
      '<div><dt>自動送り<span>오토 대기</span></dt><dd>' + seg('auto', ['길게', '보통', '짧게']) + '</dd></div>' +
      '<div><dt>カーソル<span>커스텀 커서</span></dt><dd>' + tog('cursor') + '</dd></div>' +
      '<div><dt>軌跡<span>마우스 궤적 효과</span></dt><dd>' + tog('trail') + '</dd></div>' +
      '</dl><p class="vn-cfg-note">설정은 이 브라우저에 저장됩니다.</p>', 'cfg');
    m.addEventListener('click', function (e) {
      var b = e.target.closest('.vn-seg button'); if (!b) return;
      var seg = b.parentNode, key = seg.dataset.key, v = +b.dataset.v;
      cfg[key] = (key === 'cursor' || key === 'trail') ? !!v : v;
      seg.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
      saveCfg(); applyCfg();
    });
  }
  window.VN = { config: showConfig };

  // 대화창 마크업
  function boxHTML() {
    return '<div class="vn-head"><span class="vn-plate"><b class="vn-name"></b><em></em></span><span class="vn-rec">● VOICE LOG</span></div>' +
      '<p class="vn-text"></p><p class="vn-sub"></p><i class="vn-next" aria-hidden="true"></i><i class="vn-prog" aria-hidden="true"></i>';
  }

  // ─────────── 페이지별 ───────────
  var pageDlg = null;
  function init() {
    if (pageDlg) { pageDlg.stop(); pageDlg = null; }
    setupCursor();
    initStage();
    initSpoiler();
    // 일반 페이지 상단 바에 CONFIG 버튼
    var nav = document.querySelector('.gnav');
    if (nav && !nav.querySelector('.vn-cfg-btn')) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'vn-cfg-btn'; b.setAttribute('aria-label', '환경 설정');
      b.innerHTML = '<i>⚙</i>CONFIG';
      b.addEventListener('click', showConfig);
      nav.appendChild(b);
    }
  }


  // 캐릭터 페이지: 대사 → 비주얼노벨 대화창
  function initStage() {
    var q = document.querySelector('.st-quote');
    if (!q || q.dataset.vn) return;
    q.dataset.vn = '1';
    var ko = q.querySelector('p').textContent, ja = (q.querySelector('small') || {}).textContent || '';
    var nm = document.querySelector('.st-ko');
    var who = nm ? nm.firstChild.textContent.trim() : '';
    var en = Array.from(document.querySelectorAll('.st-name span')).map(function (s) { return s.textContent.trim(); }).join(' ');
    var box = document.createElement('div');
    box.className = 'vn-box vn-mini';
    box.setAttribute('role', 'button'); box.setAttribute('tabindex', '0');
    box.setAttribute('aria-label', who + ' 대사: ' + ko);
    box.innerHTML = boxHTML();
    box.querySelector('.vn-plate em').textContent = en;
    q.remove();
    var anchor = document.querySelector('.st-ko');
    var view = document.querySelector('.st-view');
    if (anchor && anchor.parentNode === view) anchor.after(box);
    else if (view) view.appendChild(box);
    else return;
    var lines = [{ who: who, text: ko }];
    if (ja) lines.push({ who: who, text: ja, ja: true });
    var played = false;
    function start() {
      pageDlg = new Dialog(box, lines, {
        onLine: function (l, i) { box.classList.toggle('ja', !!l.ja); box.querySelector('.vn-prog').style.width = 'calc((100% - 40px) * ' + ((i + 1) / lines.length) + ')'; },
        onEnd: function () { pageDlg.stop(); start(); }
      });
    }
    setTimeout(function () { if (!played) { played = true; start(); } }, reduce ? 0 : 1300);
    box.addEventListener('click', function () { if (pageDlg) pageDlg.next(); });
    box.addEventListener('keydown', function (e) { if ((e.key === 'Enter' || e.key === ' ') && pageDlg) { e.preventDefault(); pageDlg.next(); } });
  }

  // 백스토리 스포일러
  function initSpoiler() {
    var p = document.getElementById('p-story');
    if (!p || p.dataset.spo) return;
    p.dataset.spo = '1';
    p.classList.add('spoiler');
    var h = p.querySelector('h2');
    var n = document.createElement('div');
    n.className = 'spo-note';
    n.innerHTML = '<b>SPOILER</b><span>' + '마우스를 올리거나 누르면 내용이 공개됩니다' + '</span>';
    if (h) h.after(n); else p.prepend(n);
    // 마우스를 올리면 공개, 벗어나면 다시 가림 / 클릭·탭하면 고정 공개
    p.addEventListener('mouseenter', function () { p.classList.add('spo-hover'); });
    p.addEventListener('mouseleave', function () { p.classList.remove('spo-hover'); });
    p.addEventListener('click', function () { p.classList.add('spo-open'); });
    // 다른 탭으로 갔다 오면 다시 가리기
    document.querySelectorAll('[data-tab]').forEach(function (t) {
      t.addEventListener('click', function () { p.classList.remove('spo-open'); });
    });
  }

  window.VNInit = function () { try { init(); } catch (e) { console.error(e); } };
  window.VNInit();
})();
