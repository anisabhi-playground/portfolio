const $ = s => document.querySelector(s);
const say = t => { $("#msg").textContent = t; };
const KEYS = ["owner","repo","token"];
try{ KEYS.forEach(k => $("#"+k).value = localStorage.getItem("ed_"+k) || ""); $("#keep").checked = !!$("#token").value; }catch(e){}
$("#date").valueAsDate = new Date(); $("#bdate").valueAsDate = new Date();

function remember(){
  try{ KEYS.forEach(k => {
    if(k !== "token" || $("#keep").checked) localStorage.setItem("ed_"+k, $("#"+k).value.trim());
    else localStorage.removeItem("ed_"+k);
  }); }catch(e){}
}
$("#keep").onchange = remember;

async function api(path, body){
  const [o,r,t] = KEYS.map(k => $("#"+k).value.trim());
  if(!o || !r || !t) throw new Error("Fill in username, repository and token first.");
  const res = await fetch(`https://api.github.com/repos/${o}/${r}/contents/${path}`, {
    method: body ? "PUT" : "GET", cache: "no-store",
    headers: {Authorization: "Bearer " + t, Accept: "application/vnd.github+json"},
    body: body && JSON.stringify(body)
  });
  if(res.status === 404 && !body) return null;
  if(!res.ok) throw new Error("GitHub said " + res.status + ". Check the name and token permission.");
  remember();
  return res.json();
}
const toB64 = text => btoa(Array.from(new TextEncoder().encode(text), c => String.fromCharCode(c)).join(""));
const fromB64 = b => new TextDecoder().decode(Uint8Array.from(atob(b.replace(/\n/g,"")), c => c.charCodeAt(0)));

async function put(path, content){
  const old = await api(path);
  await api(path, {message: "Update " + path, content, ...(old && {sha: old.sha})});
}
async function changeData(change){
  const old = await api("data.json");
  const data = old ? JSON.parse(fromB64(old.content)) : {};
  change(data);
  await api("data.json", {message: "Update journal", content: toB64(JSON.stringify(data, null, 2)), ...(old && {sha: old.sha})});
  return data;
}
const readB64 = f => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result.split(",")[1]); r.onerror = no; r.readAsDataURL(f); });

async function run(form, job){
  const btn = form.querySelector("button"); btn.disabled = true; say("Saving…");
  try{ await job(); form.reset(); $("#date").valueAsDate = new Date(); $("#bdate").valueAsDate = new Date(); say("Saved ✓ Your site updates in a minute or two."); }
  catch(e){ say(e.message); }
  btn.disabled = false;
}

$("#add").onsubmit = e => { e.preventDefault(); run(e.target, () => changeData(d => {
  (d[$("#type").value] ||= []).unshift({title: $("#title").value.trim(), date: $("#date").value, rating: +$("#rating").value, note: $("#note").value.trim()});
})); };

$("#up").onsubmit = e => { e.preventDefault(); run(e.target, async () => {
  const group = $("#group").value, title = $("#name").value.trim(), path = "files/" + Date.now() + ".pdf";
  await put(path, await readB64($("#doc").files[0]));
  await changeData(d => (d[group] ||= []).unshift({title, file: path}));
}); };

$("#pic").onsubmit = e => { e.preventDefault(); run(e.target, async () => {
  // shrink the picture so the site stays fast
  const bmp = await createImageBitmap($("#img").files[0]);
  const k = Math.min(1, 1200 / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas"); c.width = bmp.width * k; c.height = bmp.height * k;
  c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height);
  await put("photo" + $("#slot").value + ".jpg", c.toDataURL("image/jpeg", .85).split(",")[1]);
}); };

function draw(data){
  $("#list").textContent = "";
  Object.keys(data).forEach(group => data[group].forEach(item => {
    const b = document.createElement("button");
    b.className = "item file"; b.style.cssText = "width:100%;background:none;border-width:1px 0 0;text-align:left";
    b.textContent = "✕ " + item.title;
    b.onclick = async () => {
      if(!confirm("Remove “" + item.title + "” from the site?")) return;
      try{ draw(await changeData(d => { d[group] = d[group].filter(x => JSON.stringify(x) !== JSON.stringify(item)); })); say("Removed ✓"); }
      catch(e){ say(e.message); }
    };
    $("#list").append(b);
  }));
  if(!$("#list").children.length) $("#list").textContent = "Nothing yet.";
}
$("#load").onclick = async () => {
  try{ const f = await api("data.json"); draw(f ? JSON.parse(fromB64(f.content)) : {}); say("Loaded."); }
  catch(e){ say(e.message); }
};

/* ---- BCS posts ---- */
const stSel = $("#bstage"), sbSel = $("#bsubject");
BCS.stages.forEach(s => stSel.add(new Option(s.name, s.id)));
function fillSubjects(){
  sbSel.textContent = "";
  BCS.stages.find(s => s.id === stSel.value).subjects.forEach(x => sbSel.add(new Option(x, x)));
}
stSel.onchange = fillSubjects; fillSubjects();
$("#bform").addEventListener("reset", () => setTimeout(fillSubjects));

async function shrink(file){
  const bmp = await createImageBitmap(file);
  const k = Math.min(1, 1200 / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas"); c.width = bmp.width * k; c.height = bmp.height * k;
  c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height);
  return c.toDataURL("image/jpeg", .85).split(",")[1];
}

$("#bform").onsubmit = e => { e.preventDefault(); run(e.target, async () => {
  const post = {stage: stSel.value, subject: sbSel.value, title: $("#btitle").value.trim(), text: $("#btext").value.trim(), date: $("#bdate").value};
  const img = $("#bimg").files[0], pdf = $("#bpdf").files[0], id = Date.now();
  if(img){ post.image = "bcs/" + id + ".jpg"; await put(post.image, await shrink(img)); }
  if(pdf){ post.file = "bcs/" + id + ".pdf"; await put(post.file, await readB64(pdf)); }
  await changeData(d => { (d.bcs ||= []).unshift(post); });
}); };
