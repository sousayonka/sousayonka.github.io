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
  function showLog(dlg) {
    var rows = dlg.log().map(function (l) {
      return '<li class="' + (l.who ? '' : 'narr') + '"><b>' + esc(l.who || '―') + '</b><p>' + esc(l.text) + (l.sub ? '<small>' + esc(l.sub) + '</small>' : '') + '</p></li>';
    }).join('');
    modal('<h2>BACKLOG<small>대화 기록</small></h2><ol class="vn-log">' + rows + '</ol>', 'log');
  }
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
  function boxHTML(quick) {
    return '<div class="vn-plate"><span class="vn-name"></span></div>' +
      '<p class="vn-text"></p><p class="vn-sub"></p><i class="vn-next" aria-hidden="true"></i>' +
      (quick ? '<div class="vn-quick">' + quick + '</div>' : '');
  }

  // ─────────── 페이지별 ───────────
  var pageDlg = null;
  function init() {
    if (pageDlg) { pageDlg.stop(); pageDlg = null; }
    setupCursor();
    initTitle();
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
    var box = document.createElement('div');
    box.className = 'vn-box vn-mini';
    box.setAttribute('role', 'button'); box.setAttribute('tabindex', '0');
    box.setAttribute('aria-label', who + ' 대사: ' + ko);
    box.innerHTML = boxHTML();
    q.replaceWith(box);
    var lines = [{ who: who, text: ko }];
    if (ja) lines.push({ who: who, text: ja, ja: true });
    var played = false;
    function start() {
      pageDlg = new Dialog(box, lines, {
        onLine: function (l) { box.classList.toggle('ja', !!l.ja); },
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
    n.innerHTML = '<b>SPOILER</b><span>' + (fine ? '마우스를 올리면 내용이 공개됩니다' : '탭하면 내용이 공개됩니다') + '</span>';
    if (h) h.after(n); else p.prepend(n);
    p.addEventListener('click', function (e) {
      if (!fine && !p.classList.contains('spo-open')) { e.preventDefault(); p.classList.add('spo-open'); }
    });
    // 다른 탭으로 갔다 오면 다시 가리기
    document.querySelectorAll('[data-tab]').forEach(function (t) {
      t.addEventListener('click', function () { p.classList.remove('spo-open'); });
    });
  }

  // 타이틀 화면
  var CAST = [
    { id: 'arima', name: '아리마 소이치로', en: 'ARIMA SOICHIRO', role: 'B CLASS HANDLER', href: 'arima.html', cut: 'https://i.imgur.com/kFA6JbE.png', thumb: 'https://i.imgur.com/agVr4YO.png', ko: '내기할까. 이 쓰레기들이 먼저 갈지, 내가 먼저 갈지.', ja: '賭けるか。このクズどもが先にくたばるか、俺が先に逝くか。' },
    { id: 'hayato', name: '아카바네 하야토', en: 'AKABANE HAYATO', role: 'S CLASS CHASER', href: 'hayato.html', cut: 'https://i.imgur.com/Yp2U6jM.png', thumb: 'https://i.imgur.com/ChLbR9o.png', ko: '당신이 저의 「사슬」이 될 사람이라고요. 그거 참 곤란한데.', ja: 'あなたが俺の『鎖』になる方、ですか。それは困りましたね。' },
    { id: 'renji', name: '하야미 렌지', en: 'HAYAMI RENJI', role: 'S CLASS CHASER', href: 'renji.html', cut: 'https://i.imgur.com/dyZt8kw.png', thumb: 'https://i.imgur.com/8L87IQa.png', ko: '쉽게 살면 개재밌지, 재미없겠냐? 그치, 파트너?', ja: '楽に生きりゃクソ面白えだろ、つまんねえか？ な、相棒？' },
    { id: 'itsuki', name: '텐도 이츠키', en: 'TENDO ITSUKI', role: 'S CLASS HANDLER', href: 'itsuki.html', cut: 'https://i.imgur.com/R8iJWLH.png', thumb: 'https://i.imgur.com/JcWxi3h.png', ko: '빡빡하게 굴지 말자고, 우리 사이에.', ja: '堅いこと言いっこなしだって、俺らの仲で。' },
    { id: 'sakuma', name: '사쿠마 류헤이', en: 'SAKUMA RYUHEI', role: 'A CLASS CHASER', href: 'sakuma.html', cut: 'https://i.imgur.com/q9moN05.png', thumb: 'https://i.imgur.com/YbM63P8.png', ko: '할 일도 많은데 말 걸지 마십쇼.', ja: 'やること山ほどあるんすから、話しかけないでください。' }
  ];
  function initTitle() {
    var ts = document.getElementById('ts');
    if (!ts || ts.dataset.vn) return;
    ts.dataset.vn = '1';
    var sig = new AbortController(); // 페이지가 바뀌면 키 입력 해제
    var spriteBox = ts.querySelector('.ts-sprites');
    var thumbs = ts.querySelector('.ts-cast');
    var plate = ts.querySelector('.ts-plate');
    CAST.forEach(function (c, i) {
      var s = document.createElement('div');
      s.className = 'ts-sprite'; s.dataset.id = c.id;
      s.style.backgroundImage = 'url(' + c.cut + ')';
      spriteBox.appendChild(s);
      var a = document.createElement('a');
      a.href = c.href; a.dataset.face = c.id; a.dataset.cursor = 'FILE';
      a.setAttribute('aria-label', c.name);
      a.style.backgroundImage = 'url(' + c.thumb + ')';
      a.innerHTML = '<span>0' + (i + 1) + '</span>';
      thumbs.appendChild(a);
      a.addEventListener('mouseenter', function () { pick(i, true); });
      a.addEventListener('focus', function () { pick(i, true); });
    });
    var lock = document.createElement('div');
    lock.className = 'lock'; lock.dataset.face = 'ginjo'; lock.setAttribute('aria-label', '긴죠 아키라 (공개 예정)');
    lock.style.backgroundImage = 'url(https://i.imgur.com/KWyclOl.png)';
    lock.dataset.cursor = 'LOCKED';
    lock.innerHTML = '<span>NEXT</span>';
    thumbs.appendChild(lock);

    var curI = -1, rot = null, plTimer = null;
    function pick(i, user) {
      if (i === curI) return;
      curI = i;
      var c = CAST[i];
      spriteBox.querySelectorAll('.ts-sprite').forEach(function (s) { s.classList.toggle('on', s.dataset.id === c.id); });
      thumbs.querySelectorAll('a').forEach(function (a) { a.classList.toggle('on', a.dataset.face === c.id); });
      plate.classList.remove('on');
      clearTimeout(plTimer);
      plTimer = setTimeout(function () {
        plate.querySelector('b').textContent = c.name;
        plate.querySelector('em').textContent = c.en + ' ／ ' + c.role;
        plate.querySelector('p').textContent = '「' + c.ko + '」';
        plate.classList.add('on');
      }, 260);
      if (user) { clearInterval(rot); rot = setInterval(function () { pick((curI + 1) % CAST.length); }, 7000); }
    }
    pick(1);
    rot = setInterval(function () { if (!ts.classList.contains('playing')) pick((curI + 1) % CAST.length); }, 7000);

    // PRESS ANY KEY
    var press = ts.querySelector('.ts-press');
    var seen = false;
    try { seen = sessionStorage.getItem('sid04-press') === '1'; } catch (e) {}
    function enter() {
      if (ts.classList.contains('ready')) return;
      ts.classList.add('ready');
      try { sessionStorage.setItem('sid04-press', '1'); } catch (e) {}
    }
    if (seen || reduce) { ts.classList.add('ready', 'skip-intro'); }
    else {
      press.addEventListener('click', enter);
      document.addEventListener('keydown', function k(e) { if (!ts.classList.contains('ready')) { enter(); } }, { signal: sig.signal });
    }

    // 메뉴
    ts.querySelector('[data-act="config"]').addEventListener('click', showConfig);
    ts.querySelector('[data-act="start"]').addEventListener('click', play);

    // 프롤로그
    var scene = ts.querySelector('.vn-scene');
    var box = scene.querySelector('.vn-box');
    box.innerHTML = boxHTML(
      '<button type="button" data-q="auto">AUTO</button><button type="button" data-q="skip">SKIP</button>' +
      '<button type="button" data-q="log">LOG</button><button type="button" data-q="config">CONFIG</button><button type="button" data-q="title">TITLE</button>');
    var choices = scene.querySelector('.vn-choices');
    var dlg = null;
    var C = {}; CAST.forEach(function (c) { C[c.id] = c; });
    var SCRIPT = [
      { text: '注意喚起 ― 야간 항만 지하 제3배수지 일대 출입 자제. 이상 개체 목격 시 즉시 4과로 연락할 것.' },
      { text: '경시청 본부 청사 지하 3층. 내선 0404.' },
      { text: '통제선을 이탈한 이능자들을 추적하는 경시청 직속 부서, 수사 제4과.' },
      { text: '끊임없이 이어지는 순직과 사직률 때문에, 이곳에는 이름이 하나 더 붙어 있다.' },
      { text: '경시청의 안치실.', big: true },
      { who: C.arima.name, text: C.arima.ko, sub: C.arima.ja, sprite: 'arima' },
      { who: C.hayato.name, text: C.hayato.ko, sub: C.hayato.ja, sprite: 'hayato' },
      { who: C.renji.name, text: C.renji.ko, sub: C.renji.ja, sprite: 'renji' },
      { who: C.itsuki.name, text: C.itsuki.ko, sub: C.itsuki.ja, sprite: 'itsuki' },
      { who: C.sakuma.name, text: C.sakuma.ko, sub: C.sakuma.ja, sprite: 'sakuma' },
      { text: '경시청의 사냥개들, 무법지대의 사형집행인. ― 어디부터 들여다보겠습니까?' }
    ];
    function play() {
      ts.classList.add('playing');
      scene.hidden = false;
      choices.classList.remove('on');
      requestAnimationFrame(function () { scene.classList.add('on'); });
      dlg = new Dialog(box, SCRIPT, {
        onLine: function (l) {
          var on = l.sprite || null;
          scene.querySelectorAll('.vn-actor').forEach(function (s) { s.classList.toggle('on', s.dataset.id === on); });
          scene.classList.toggle('dim', !on);
        },
        choices: function () { setTimeout(function () { choices.classList.add('on'); var f = choices.querySelector('a,button'); if (f) f.focus(); }, 200); }
      });
      box.focus();
    }
    // 배우 스프라이트
    var actors = scene.querySelector('.vn-actors');
    CAST.forEach(function (c) {
      var s = document.createElement('div');
      s.className = 'vn-actor'; s.dataset.id = c.id; s.style.backgroundImage = 'url(' + c.cut + ')';
      actors.appendChild(s);
    });
    function quit() {
      if (dlg) dlg.stop();
      scene.classList.remove('on');
      ts.classList.remove('playing');
      setTimeout(function () { scene.hidden = true; }, 500);
    }
    choices.querySelector('[data-act="title"]').addEventListener('click', quit);
    box.addEventListener('click', function (e) {
      var q = e.target.closest('[data-q]');
      if (!q) { if (dlg) dlg.next(); return; }
      e.stopPropagation();
      var k = q.dataset.q;
      if (k === 'auto') q.classList.toggle('on', dlg.toggleAuto());
      else if (k === 'skip') dlg.skip();
      else if (k === 'log') showLog(dlg);
      else if (k === 'config') showConfig();
      else if (k === 'title') quit();
    });
    document.addEventListener('keydown', function (e) {
      if (!ts.classList.contains('playing') || document.querySelector('.vn-modal')) return;
      if (e.target.closest && e.target.closest('.vn-choices')) return;
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); dlg && dlg.next(); }
      else if (e.key === 'Escape') quit();
    }, { signal: sig.signal });
    // 휠 아래로 = 다음
    scene.addEventListener('wheel', function (e) { if (e.deltaY > 0 && dlg && !document.querySelector('.vn-modal')) dlg.next(); }, { passive: true });

    // 페이지 이동 시 정리
    var obs = new MutationObserver(function () {
      if (!document.body.contains(ts)) { sig.abort(); clearInterval(rot); if (dlg) dlg.stop(); obs.disconnect(); }
    });
    obs.observe(document.body, { childList: true });
  }

  window.VNInit = function () { try { init(); } catch (e) { console.error(e); } };
  window.VNInit();
})();
