{
/* Google Apps Script that records requests. */
const ENDPOINT = 'https://script.google.com/macros/s/AKfycbzJ1bRF1WWA0rlqkmBJVCl68TCAGXjoHAr8Yw9PIX7XRouNZF3lA8S2tAHk2w9Vwf3fkA/exec';

/* bg: ground behind the pictures. h: book height in mm. k: picture height / book height. */
const BOOKS = [
  {id:'haircuts', title:'Haircuts; various forms', line:'Monographs', year:2026, krw:'80,000 KRW', eur:'50 EUR', status:'Accepting Requests',
   n:6, film:1, bg:'#e5e5e5', w:240, h:310, k:951/889, text:'for all those in their fragile, volatile time', more:[['Edition','30 copies'],['ISBN','979-11-220971-0-8']]},
  {id:'sihun', title:'Kim Sihun', line:'Zines', year:2026, krw:'10,000 KRW', eur:'7 EUR', status:'Accepting Requests',
   n:15, film:1, bg:'#e5e5e5', w:148, h:210, k:957/895, text:'A portrait zine of Kim Sihun, gathered from quiet, unplanned moments over a single season.', more:[['ISBN','979-11-220971-1-5']]},
  {id:'leo', title:'Leo', line:'Zines', year:2026, krw:'10,000 KRW', eur:'7 EUR', status:'Accepting Requests',
   n:9, film:1, bg:'#e5e5e5', w:148, h:210, k:815/763, text:'A portrait zine of Leo, built from fleeting gestures and the spaces around them.', more:[['ISBN','979-11-220971-2-2']]},
  {id:'25', title:'fluid ’25', line:'Fluidpaper', year:2025, krw:'40,000 KRW', eur:'29 EUR', status:'Accepting Requests',
   n:14, bg:'#000', w:280, h:350, k:1.08, text:'fluid ’25 shows fragmented and random experiences encountered by photographer Kang Minje over a specific period, reinterpreting them through visual imagery and attempting a poetic connection.', more:[['Pages','124p'],['Binding','Pamphlet stitch']]},
  {id:'24', title:'fluid ’24', line:'Fluidpaper', year:2024, krw:'30,000 KRW', eur:'22 EUR', status:'Out of paper',
   n:23, bg:'#1a1b19', cover:'#e5e5e5', w:210, h:285, k:1, text:'fluid ’24 is the conceptual beginning of our photography practice. A compilation of works defining the conceptual start of fluid.', more:[['Pages','90p']]}
];
/* Colours taken from the books themselves: covers, prints and film frames. */
const INKS = ['#fef200','#918e3d','#7995c0','#b58549','#9abedd','#9c8ba0','#c1523f','#748e94','#949e84','#4f86bd'];

const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const make = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const store = {get(k){try{return localStorage.getItem(k)}catch{return null}}, set(k,v){try{localStorage.setItem(k,v)}catch{}}};

/* doors */
const inks = [...INKS].sort(() => Math.random() - .5);
$$('#doors a').forEach((a, i) => a.style.background = inks[i]);

/* one book at a time, at relative size */
let cur = 0;
const stage = $('#stage'), tallest = Math.max(...BOOKS.map(b => b.h * b.k)), widest = Math.max(...BOOKS.map(b => b.w * b.k));
BOOKS.forEach(b => {
  const img = make('img', {src:`img/c-${b.id}.jpg`, alt:`${b.title}, cover`});
  img.style.height = `min(${(b.h*b.k/tallest*74).toFixed(2)}vh, ${(b.h*b.k/widest*86).toFixed(2)}vw)`;
  const d = make('div', {}, img); d.style.background = b.cover || b.bg; stage.append(d);
});
const showBook = i => {
  cur = (i + BOOKS.length) % BOOKS.length;
  const b = BOOKS[cur];
  [...stage.children].forEach((d, j) => d.classList.toggle('on', j === cur));
  $('#cap').textContent = `${cur+1}/${BOOKS.length} ${b.title}`;
  $('#cap').href = '#book-' + b.id;
  $('#mm').textContent = `${b.w} × ${b.h} mm`;
};
$('#books .prev').onclick = () => showBook(cur - 1);
$('#books .next').onclick = () => showBook(cur + 1);

/* index */
let money = store.get('cur') === 'eur' ? 'eur' : 'krw', filter = 'All', openId = null;
const rows = new Map();
const slideshow = b => {
  const total = b.n + (b.film || 0), box = make('div', {className:'show'}), count = make('span', {className:'count'});
  box.style.background = b.bg; let at = 0, media;
  const go = i => {
    at = (i + total) % total; media?.remove();
    if (at < b.n) media = make('img', {src:`img/${b.id}-${at+1}.jpg`, alt:`${b.title}, picture ${at+1}`});
    else { media = make('video', {src:`srcs/video/${b.id}-m.mp4`, muted:true, loop:true, playsInline:true, autoplay:true}); media.setAttribute('aria-label', `${b.title}, film`); }
    box.style.background = at < b.n ? b.bg : '#000';
    box.prepend(media); count.textContent = `${at+1} / ${total}`;
    if (at + 1 < b.n) new Image().src = `img/${b.id}-${at+2}.jpg`;
  };
  const half = (c, l, d) => { const e = make('button', {className:'half '+c, ariaLabel:l}, make('i', {textContent:'↓'})); e.onclick = () => go(at + d); return e; };
  box.append(half('prev','Previous picture',-1), half('next','Next picture',1), count);
  return {box, start:() => media || go(0), step:d => go(at + d), pause:() => media?.pause?.(), play:() => media?.play?.()?.catch(() => {})};
};
const request = b => {
  const f = make('form', {hidden:true});
  [['name','Name','text','name'],['email','E-mail','email','email'],['phone','Phone','tel','tel'],['country','Country','text','country-name'],['address','Address','text','street-address'],['zip','Zip code','text','postal-code'],['qty','Quantity','number','off']].forEach(([n,l,t,ac]) => {
    const i = make('input', {name:n, id:`${b.id}-${n}`, type:t, autocomplete:ac, required:true});
    if (n === 'qty') { i.min = 1; i.value = i.defaultValue = 1; }
    f.append(make('label', {}, make('span', {textContent:l}), i));
  });
  const note = make('p', {role:'status', textContent:'Production begins upon reaching a minimum order threshold. You will receive an invoice via email once the target is met.'});
  const send = make('button', {type:'submit', textContent:'Submit request'});
  f.append(make('div', {}, send), note);
  f.onsubmit = async e => {
    e.preventDefault();
    if (!ENDPOINT) { note.textContent = 'Preview. Nothing was sent.'; return; }
    const v = Object.fromEntries(new FormData(f)), d = new FormData(), now = new Date(), p = x => String(x).padStart(2,'0');
    Object.entries({date:`${now.getFullYear()}-${p(now.getMonth()+1)}-${p(now.getDate())}`, name:v.name, phone:"'"+v.phone, email:v.email, country:v.country, address:`${v.address} (${v.zip})`, qty:v.qty, project:b.title}).forEach(x => d.append(...x));
    send.disabled = true;
    try {
      const r = await fetch(ENDPOINT, {method:'POST', body:d}), j = await r.json();
      if (!r.ok || !j.ok) throw 0;
      f.reset(); note.textContent = 'Request received. Thank you. We’ll email you an invoice once production begins.';
    } catch { note.textContent = 'Your request could not be sent. Please try again, or email info@kangminje.com.'; }
    send.disabled = false;
  };
  return f;
};
BOOKS.forEach(b => {
  const s = slideshow(b), arrow = make('span', {textContent:'↓'}), price = make('dd');
  const row = make('button', {className:'row'}, ...[b.title, b.line, b.year].map(t => make('span', {textContent:t})), arrow);
  row.setAttribute('aria-expanded', 'false');
  const dl = make('dl');
  [['Price',price],['Status',b.status],...b.more,['Size',`${b.w} × ${b.h} mm`]].forEach(([k,v]) => dl.append(make('dt',{textContent:k}), v instanceof Node ? v : make('dd',{textContent:v})));
  const inner = make('div', {className:'in'}, s.box, make('p', {textContent:b.text}), dl);
  if (b.status === 'Accepting Requests') {
    const f = request(b), t = make('button', {className:'u', textContent:'Request'});
    t.setAttribute('aria-expanded','false');
    t.onclick = () => { f.hidden = !f.hidden; t.setAttribute('aria-expanded', !f.hidden); if (!f.hidden) f.elements[0].focus(); };
    inner.append(t, f);
  }
  const li = make('li', {}, row, make('div', {className:'fold'}, make('div', {}, inner)));
  row.onclick = () => { history.replaceState(null, '', openId === b.id ? '#index' : '#book-' + b.id); unfold(openId === b.id ? null : b.id); };
  rows.set(b.id, {b, li, row, arrow, price, s}); $('#list').append(li);
});
const unfold = id => {
  openId = id;
  rows.forEach((r, k) => {
    const on = k === id;
    r.li.classList.toggle('open', on); r.row.setAttribute('aria-expanded', on); r.arrow.textContent = on ? '↑' : '↓';
    if (on) { r.s.start(); r.s.play(); } else r.s.pause();
  });
};
const setFilter = f => {
  filter = f;
  rows.forEach(r => r.li.hidden = f !== 'All' && r.b.line !== f);
  $$('#filter button').forEach(x => x.setAttribute('aria-pressed', x.textContent === f));
};
['All','Fluidpaper','Monographs','Zines'].forEach(f => { const x = make('button', {textContent:f}); x.onclick = () => setFilter(f); $('#filter').append(x); });
const setMoney = m => {
  money = m; store.set('cur', m);
  rows.forEach(r => r.price.textContent = r.b[m]);
  $$('[data-cur]').forEach(x => x.setAttribute('aria-pressed', x.dataset.cur === m));
};
$$('[data-cur]').forEach(x => x.onclick = () => setMoney(x.dataset.cur));
setFilter('All'); setMoney(money);

/* routes */
const route = () => {
  const h = location.hash.slice(1), id = h.startsWith('book-') && rows.has(h.slice(5)) ? h.slice(5) : null;
  const door = BOOKS.findIndex(b => b.line.toLowerCase() === h);
  const view = id || h === 'index' ? 'index' : h === 'about' ? 'about' : door >= 0 || h === 'books' ? 'books' : 'doors';
  $$('[data-view]').forEach(v => v.hidden = v.id !== view);
  $('#paper').hidden = view !== 'index' && view !== 'about';
  $('#filter').hidden = view !== 'index';
  $$('[data-nav]').forEach(a => a.dataset.nav === view ? a.setAttribute('aria-current','page') : a.removeAttribute('aria-current'));
  if (view === 'books') showBook(door >= 0 ? door : cur);
  if (id) setFilter('All');
  unfold(id); scrollTo(0, 0);
};
const old = new URLSearchParams(location.search).get('view');
if (old && !location.hash) history.replaceState(null, '', location.pathname + (old === 'monographs' || old === 'zines' ? '#' + old : ''));
addEventListener('hashchange', route); route();
addEventListener('keydown', e => {
  const d = {ArrowLeft:-1, ArrowRight:1}[e.key];
  if (!d || e.target.matches('input')) return;
  if (!$('#books').hidden) showBook(cur + d); else if (openId) rows.get(openId).s.step(d);
});
}
