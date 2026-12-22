// 문의를 화면 이동 없이 보낸다. 실패하면 쓴 내용이 그대로 남는다.
(function () {
  var form = document.getElementById('form'), say = document.getElementById('say'), done = document.getElementById('done');
  if (!form || !window.fetch || !window.AbortController) return;
  var button = form.querySelector('button'), label = button.textContent, busy = false;

  // 같은 문의를 다시 눌러도 메일이 두 통 가지 않게 하는 표. 내용을 고치면 새로 만든다.
  function newToken() {
    var bytes = crypto.getRandomValues(new Uint8Array(16));
    form.elements.token.value = Array.from(bytes, function (b) { return b.toString(16).padStart(2, '0'); }).join('');
  }
  newToken();
  form.addEventListener('input', function () { if (!busy) newToken(); });

  function fail(message) {
    say.textContent = message + ' 쓰신 내용은 그대로 있습니다.';
    say.hidden = false;
    say.scrollIntoView({ block: 'nearest' });
  }

  form.addEventListener('submit', function (event) {
    event.preventDefault();
    if (busy) return;
    var body = new FormData(form), stop = new AbortController();
    var timer = setTimeout(function () { stop.abort(); }, 80000);
    busy = true; button.disabled = true; button.textContent = '보내는 중입니다'; say.hidden = true;
    form.querySelectorAll('input,textarea,select').forEach(function (el) { el.disabled = true; });
    fetch(form.getAttribute('action'), { method: 'POST', body: body, headers: { Accept: 'application/json' }, signal: stop.signal })
      .then(function (r) { return r.json(); })
      .then(function (data) {
        if (data.ok !== true || !data.number) { fail(data.message || '보내지 못했습니다.'); return; }
        document.getElementById('number').textContent = data.number;
        form.reset(); newToken(); form.hidden = true; done.hidden = false; done.focus();
      })
      .catch(function () { fail('접수됐는지 확인하지 못했습니다. 다시 보내기를 눌러주세요. 이미 접수됐다면 두 번 가지 않습니다.'); })
      .finally(function () {
        clearTimeout(timer); busy = false; button.disabled = false; button.textContent = say.hidden ? label : '다시 보내기';
        form.querySelectorAll('input,textarea,select').forEach(function (el) { el.disabled = false; });
      });
  });
  document.getElementById('again').addEventListener('click', function () { done.hidden = true; form.hidden = false; form.elements.name.focus(); });
})();

// 첫 화면: 때와 방을 고르면 장면과 요금이 바뀐다. 글자를 먼저 보여준 뒤에 3D를 불러오고, 문제가 생기면 사진으로 바꾼다.
var priceOf = {};   // 엑셀에서 읽은 요금. { '바다방/일요일부터 목요일': '190000' }
(function () {
  var TIMES = {
    '아침': '7시 30분부터 물가 식당에서 아침을 냅니다. 바다가 가장 잔잔한 때입니다.',
    '낮': '수영장은 5월부터 9월까지 엽니다. 모래밭 파라솔은 먼저 앉는 분이 쓰시면 됩니다.',
    '해 질 녘': '나무 다리 끝이 해가 가장 잘 보이는 자리입니다.',
    '밤': '모래밭에 불을 피웁니다. 10시까지 둘러앉아 계셔도 됩니다.'
  };
  var ROOMS = ['전체', '바다방', '마당방', '물가 독채'], NIGHTS = ['일요일부터 목요일', '금요일과 토요일'], NIGHTLABEL = ['일~목', '금, 토'];
  // 해 지는 시각을 셈하는 자리입니다. 리조트의 위도와 경도로 바꾸세요.
  var LAT = 36.5, LON = 126.33;
  var root = document.documentElement, $ = function (id) { return document.getElementById(id); }, names = Object.keys(TIMES);
  var canvas = $('cv'), form = $('form'), message = form.elements.message, scene = null, time = 2, room = 0, night = 0, filled = '';
  document.querySelectorAll('#ct article').forEach(function (a) { a.querySelectorAll('li').forEach(function (l) { priceOf[a.querySelector('h3').textContent + '/' + l.querySelector('b').textContent] = l.querySelector('.p').textContent.replace(/[,원]/g, ''); }); });
  function won(name, n) { var p = String(priceOf[name + '/' + NIGHTS[n]] || '').replace(/,/g, ''); return /^\d+$/.test(p) ? Number(p) : 0; }
  function draw() {
    [['time', names, time], ['room', ROOMS, room], ['night', NIGHTLABEL, night]].forEach(function (x) {
      var box = $(x[0]); while (box.children.length < x[1].length) add(box, x[0], box.children.length);
      x[1].forEach(function (t, i) { box.children[i].textContent = t; box.children[i].setAttribute('aria-pressed', String(i === x[2])); });
    });
    $('line').textContent = TIMES[names[time]];
    var list = (room ? [ROOMS[room]] : ROOMS.slice(1)).map(function (r) { return won(r, night); }).filter(Boolean), low = Math.min.apply(null, list);
    $('what').textContent = room ? '1박, 두 분' : '1박, 두 분 (가장 낮은 방)'; $('won').textContent = list.length ? low.toLocaleString('ko-KR') + (room ? '원' : '원부터') : '전화로 안내';
  }
  function add(box, k, i) { var b = document.createElement('button'); b.type = 'button'; b.addEventListener('click', function () { if (k === 'time') { time = i; if (scene) scene.time(names[i]); } else if (k === 'room') { room = i; if (scene) scene.room(ROOMS[i]); } else night = i; draw(); }); box.appendChild(b); }
  window.redraw = draw;
  $('book').addEventListener('click', function () {
    var text = '방: ' + (room ? ROOMS[room] : '추천 받고 싶음') + '\n주무시는 날: ' + NIGHTS[night] + '\n도착하는 날과 며칠 묵는지: \n몇 분인지: ';
    if (!message.value || message.value === filled) { message.value = filled = text; form.elements.kind.value = room ? ROOMS[room] : '방 추천 받기'; message.dispatchEvent(new Event('input', { bubbles: true })); }
    $('ask').scrollIntoView();
  });
  // 미리 채운 글에 날짜를 적지 않으면 보내지 않는다.
  function check() { message.setCustomValidity(/며칠 묵는지:[ \t]*(\n|$)/.test(message.value) ? '도착하는 날과 며칠 묵는지 적어 주세요.' : ''); }
  message.addEventListener('input', check); form.addEventListener('reset', function () { setTimeout(check); });
  // 오늘 해 지는 시각. 산이나 날씨 때문에 몇 분 다를 수 있다.
  (function () {
    var now = new Date(Date.now() + 9 * 36e5), n = Math.floor((now - Date.UTC(now.getUTCFullYear(), 0, 0)) / 864e5), r = Math.PI / 180, b = 2 * Math.PI * (n - 81) / 364;
    var eq = 9.87 * Math.sin(2 * b) - 7.53 * Math.cos(b) - 1.5 * Math.sin(b), dec = 23.45 * Math.sin(2 * Math.PI * (284 + n) / 365) * r, h = Math.acos((Math.sin(-0.833 * r) - Math.sin(LAT * r) * Math.sin(dec)) / (Math.cos(LAT * r) * Math.cos(dec))) / r;
    var m = Math.round(720 + 4 * h - 4 * (LON - 135) - eq); $('sunset').textContent = '오후 ' + (Math.floor(m / 60) - 12) + '시 ' + m % 60 + '분쯤'; $('sunday').textContent = '오늘 해가 지는 시각입니다.';
  })();
  document.querySelectorAll('.pick [hidden]').forEach(function (f) { f.hidden = false; }); draw();   // 고르는 칸은 3D가 없어도 쓸 수 있다.
  function flat() { scene = null; root.classList.remove('d3'); }
  if (!root.classList.contains('d3')) return;
  function load() {
    var sign = '물녘 리조트', font = document.fonts ? Promise.race([document.fonts.load('700 40px "Gowun Batang"', sign).catch(function () {}), new Promise(function (r) { setTimeout(r, 2500); })]) : null;
    Promise.all([import('./scene.js'), font]).then(function (all) { return all[0].start(canvas, { still: matchMedia('(prefers-reduced-motion: reduce)').matches, onLost: flat, sign: sign }); }).then(function (s) { scene = canvas.scene = s; s.time(names[time]); s.room(ROOMS[room]); canvas.classList.add('on'); }).catch(flat);
  }
  if (document.readyState === 'complete') load(); else addEventListener('load', load);
})();

// 엑셀 파일이나 구글 시트에 적은 가격과 소식을 보여준다. 읽지 못하면 index.html 에 적힌 내용이 그대로 남는다.
(function () {
  if (!window.fetch) return;
  var last = '';
  // 시트에 적힌 글은 태그로 해석하지 않고 글자로만 넣는다.
  function add(parent, tag, text, name) {
    var el = document.createElement(tag);
    if (text) el.textContent = text;
    if (name) el.className = name;
    parent.appendChild(el);
    return el;
  }
  function drawMenu(items) {
    var box = document.getElementById('ct'), groups = {}; box.textContent = ''; priceOf = {}; items.forEach(function (i) { priceOf[(i.group || '객실') + '/' + i.name] = i.soldout ? '' : i.price; }); if (window.redraw) window.redraw();
    items.forEach(function (item) {
      var name = item.group || '객실', list = groups['$' + name];
      if (!list) { var one = add(box, 'article'); add(one, 'h3', name); list = groups['$' + name] = add(one, 'ul'); }
      var li = add(list, 'li'), price = item.soldout ? '예약이 찼습니다' : /^[\d,]+$/.test(item.price) ? Number(item.price.replace(/,/g, '')).toLocaleString('ko-KR') + '원' : item.price;
      add(li, 'b', item.name); add(li, 'span', item.text, 'd'); add(li, 'span', price, 'p');
    });
  }
  function drawNews(items) {
    var section = document.getElementById('news'), box = section.querySelector('.two > div'), notice = document.getElementById('notice'), top = null;
    box.textContent = ''; section.hidden = !items.length;
    document.querySelector('header nav a[href="#news"]').hidden = !items.length;
    items.forEach(function (item) {
      var one = add(box, 'details'), head = add(one, 'summary', item.title);
      if (item.date) add(head, 'span', item.date);
      if (item.text) add(one, 'p', item.text);
      if (item.top && !top) top = { title: item.title, one: one };
    });
    notice.hidden = !top;
    if (top) { notice.textContent = top.title; notice.onclick = function () { top.one.open = true; }; }
  }
  function draw(data) {
    var now = JSON.stringify([data.menu, data.news]);
    if (now !== last) { last = now; if (data.menu) drawMenu(data.menu); if (data.news) drawNews(data.news); }
    return data;
  }
  function read(url) { return fetch(url, { cache: 'no-store' }).then(function (r) { return r.json(); }).then(draw); }
  // 읽어 둔 내용을 먼저 보여준다. 구글 시트를 쓰고 1분이 지난 것이면 시트를 다시 읽는다.
  read('content.php').then(function (data) { if (data.more) return read('content.php?refresh=1'); }).catch(function () {});
})();
