const EMAIL = "anisavi@std.cu.ac.bd";
const $ = s => document.querySelector(s), $$ = s => document.querySelectorAll(s);
const el = (tag, cls, text) => { const e = document.createElement(tag); if(cls) e.className = cls; if(text) e.textContent = text; return e; };
const mail = (subject, body) => "mailto:" + EMAIL + "?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(body);

/* service topics open an email with the subject filled in */
$$("[data-service]").forEach(box => box.querySelectorAll("a").forEach(a => {
  const s = box.dataset.service + " - " + a.textContent;
  a.href = mail(s, "Hello Anis,\n\nI need help with: " + a.textContent + "\n\n");
}));

$("#request").onsubmit = e => {
  e.preventDefault();
  const kind = $("#kind").value, topic = $("#topic").value.trim(), who = $("#who").value.trim();
  location.href = mail(kind + " request - " + topic, "Hello Anis,\n\nPlease send me " + kind + " on: " + topic + "\n\n" + who);
};

$("#copy").onclick = async () => {
  try{ await navigator.clipboard.writeText(EMAIL); $("#copy").textContent = "Copied ✓"; }
  catch(e){ $("#copy").textContent = EMAIL; }
};

/* 3D photo stack: photo1.jpg, photo2.jpg, photo3.jpg */
Promise.all([1,2,3].map(n => new Promise(done => {
  const i = new Image(); i.onload = () => done(i.src); i.onerror = () => done(null); i.src = "photo" + n + ".jpg";
}))).then(found => {
  const real = found.filter(Boolean);
  const hues = ["#ff8a4c","#7a1f86","#2c7be5","#16a085","#d92d0f"];
  const base = real.length ? real : hues;
  let list = [];
  while(list.length < 5) list = list.concat(base);
  const N = list.length, half = Math.floor(N / 2), stage = $("#stage"), prev = [];
  const cards = list.map((src, k) => {
    const c = el("div","pic");
    if(real.length){ const i = new Image(); i.src = src; i.alt = "Anis Avi photo"; c.append(i); }
    else { const p = el("div","ph", k % 2 ? "" : "A"); p.style.background = "linear-gradient(160deg," + src + ",#141413)"; c.append(p); }
    stage.append(c); return c;
  });
  let at = 0;
  function place(first){
    cards.forEach((c, i) => {
      const r = ((i - at + half) % N + N) % N - half, a = Math.abs(r);
      if(!first && prev[i] !== undefined && Math.abs(r - prev[i]) > 2) c.style.transition = "none";
      const y = r * 92 + Math.sign(r) * (a ? 10 : 0);
      c.style.transform = "translateY(" + y + "%) rotateX(" + (r * 20) + "deg) scale(" + (r === 0 ? 1.12 : 1 - a * .03) + ")";
      c.style.opacity = a > 2 ? 0 : 1;
      c.style.filter = a === 2 ? "blur(1.5px) brightness(.8)" : a === 1 ? "brightness(.92)" : "none";
      c.style.zIndex = 10 - a;
      prev[i] = r;
      if(c.style.transition === "none"){ void c.offsetWidth; c.style.transition = ""; }
    });
    $("#num").textContent = String((at % (real.length || 5)) + 1).padStart(2, "0");
  }
  place(true);
  const next = () => { at = (at + 1) % N; place(); };
  let timer = setInterval(next, 3200);
  stage.onclick = () => { next(); clearInterval(timer); timer = setInterval(next, 3200); };
});

/* journal and files come from data.json (edited with admin.html) */
function fill(id, list, make){
  const box = $("#" + id);
  if(!list || !list.length) return box.append(el("div","item empty","Coming soon"));
  list.forEach(x => box.append(make(x)));
}
const when = d => d ? new Date(d + "T00:00").toLocaleDateString("en-GB", {day:"numeric", month:"short", year:"numeric"}) : "";
function entry(title, date, extra, stars){
  const d = el("div","item");
  d.append(el("h3","",title));
  if(stars) d.append(el("div","stars","★".repeat(stars) + "☆".repeat(5 - stars)));
  if(extra) d.append(el("p","sub",extra));
  if(date) d.append(el("span","label",when(date)));
  return d;
}
const file = f => { const a = el("a","item file"); a.href = f.file; a.target = "_blank"; a.append(el("span","",f.title), el("span","","↓")); return a; };

/* BCS section: stage tabs > subject chips > posts */
function renderBcs(posts){
  const tabs = $("#tabs"), subs = $("#subs"), list = $("#posts");
  let stage = BCS.stages[0].id, subject = "All";
  function draw(){
    tabs.textContent = ""; subs.textContent = ""; list.textContent = "";
    BCS.stages.forEach(s => {
      const b = el("button", "tab" + (s.id === stage ? " on" : ""), s.name); b.type = "button";
      b.onclick = () => { stage = s.id; subject = "All"; draw(); subs.scrollLeft = 0; };
      tabs.append(b);
    });
    const cur = BCS.stages.find(s => s.id === stage);
    const mine = posts.filter(p => p.stage === stage);
    ["All"].concat(cur.subjects).forEach(name => {
      const n = name === "All" ? mine.length : mine.filter(p => p.subject === name).length;
      const b = el("button", "sub-chip" + (name === subject ? " on" : ""), name + (n ? " · " + n : "")); b.type = "button";
      b.onclick = () => { subject = name; draw(); };
      subs.append(b);
    });
    const show = mine.filter(p => subject === "All" || p.subject === subject);
    if(!show.length){ list.append(el("div", "card full empty", (subject === "All" ? cur.name : subject) + ": notes coming soon.")); return; }
    show.forEach(p => {
      const c = el("div", "card post two full");
      if(p.image){ const i = new Image(); i.src = p.image; i.alt = p.title; i.loading = "lazy"; c.append(i); }
      const body = el("div", "body");
      body.append(el("span", "label", p.subject + (p.date ? " · " + when(p.date) : "")), el("h3", "", p.title));
      const t = el("p", "clamp", p.text || ""); body.append(t);
      const more = el("button", "more", "Read more"); more.type = "button";
      more.onclick = () => { const o = t.classList.toggle("open"); more.textContent = o ? "Show less" : "Read more"; };
      body.append(more);
      if(p.file){ const a = el("a", "fileLink", "Open PDF ↓"); a.href = p.file; a.target = "_blank"; a.rel = "noopener"; body.append(a); }
      c.append(body); list.append(c);
      requestAnimationFrame(() => { if(t.scrollHeight <= t.clientHeight + 1) more.hidden = true; });
    });
  }
  draw();
}

fetch("data.json", {cache:"no-store"}).then(r => r.json()).catch(() => ({})).then(d => {
  fill("books", d.books, b => entry(b.title, b.date, b.note));
  fill("movies", d.movies, m => entry(m.title, m.date, m.note, Math.max(0, Math.min(5, +m.rating || 0))));
  fill("places", d.places, p => entry(p.title, p.date, p.note));
  fill("pdfs", d.pdfs, file);
  fill("notes", d.notes, file);
  renderBcs(d.bcs || []);
});

function tick(){
  const d = new Date(), z = {timeZone:"Asia/Dhaka"};
  $("#time").textContent = d.toLocaleTimeString("en-GB", {...z, hour:"2-digit", minute:"2-digit"});
  $("#day").textContent = d.toLocaleDateString("en-GB", {...z, weekday:"long"});
}
tick(); setInterval(tick, 10000);

function setTheme(t){ document.documentElement.dataset.theme = t; $("#mode").textContent = t === "dark" ? "Light mode" : "Dark mode"; }
let saved; try{ saved = localStorage.getItem("theme"); }catch(e){}
setTheme(saved || "dark");
$$("[data-theme-btn]").forEach(b => b.onclick = () => {
  const t = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  setTheme(t); try{ localStorage.setItem("theme", t); }catch(e){}
});

const show = new IntersectionObserver(es => es.forEach(e => { if(e.isIntersecting){ e.target.classList.add("in"); show.unobserve(e.target); } }), {threshold:.05});
$$(".reveal").forEach(e => show.observe(e));
const spy = new IntersectionObserver(es => es.forEach(e => {
  if(e.isIntersecting) $$(".dock a").forEach(a => a.classList.toggle("on", a.hash === "#" + e.target.id));
}), {rootMargin:"-40% 0px -55% 0px"});
$$("#home,section").forEach(s => spy.observe(s));
