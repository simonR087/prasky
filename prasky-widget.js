// Prášky – widget na plochu iPhonu (pro aplikaci Scriptable, zdarma v App Store)
// Klepnutí na widget = odškrtnout dnešní prášky. Data zůstávají v telefonu.

// ===== NASTAVENÍ (můžeš upravit) =====
const ROD = "";                    // "m" = on, "z" = ona, "" = neřeš
const PRIPOMINKY = ["09:00", "20:00"]; // kdy připomenout, když ještě nejsou vzaté ([] = vypnout)
// =====================================

const fm = FileManager.local();
const FILE = fm.joinPath(fm.documentsDirectory(), "prasky.json");
const a = s => s.replace(/\{a\}/g, ROD === "m" ? "" : ROD === "z" ? "a" : "(a)");
const pick = arr => arr[Math.floor(Math.random() * arr.length)];
const pad = n => String(n).padStart(2, "0");
const dk = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const hm = d => `${d.getHours()}:${pad(d.getMinutes())}`;
const dny = n => n === 1 ? "den" : n >= 2 && n <= 4 ? "dny" : "dní";

function load() {
  try { if (fm.fileExists(FILE)) return JSON.parse(fm.readString(FILE)); } catch (e) {}
  return { days: {} };
}
function save(s) { fm.writeString(FILE, JSON.stringify(s)); }
function streak(s) {
  const d = new Date(); let n = 0;
  if (!s.days[dk(d)]) d.setDate(d.getDate() - 1);
  while (s.days[dk(d)]) { n++; d.setDate(d.getDate() - 1); }
  return n;
}

const WAIT_WIDGET = ["Prášek ťuká prstíkem", "Játra se ptají…", "Prášek se urazil", "Haló? Prášky?", "Babička se dívá"];
const WAIT_NOC = ["Prášek sepisuje závěť", "Poslední výzva!"];
const OK_WIDGET = ["Legenda.", "Dospělost odemčena", "Mise splněna", "Mamka je hrdá", "Porota dává 10"];
const OK_ALERT = [
  "Legenda. Mýtus. Člověk, co si vzal{a} prášky.",
  "Zapsáno do kroniky. Budoucí generace budou vyprávět.",
  "Zásilka doručena. Kurýr dostal pět hvězdiček.",
  "Tvoje tělo ti právě poslalo srdíčko.",
  "Bezchybné provedení. Porota dává desítky."
];
const NAG = [
  "Prášek se ptá, jestli ho ještě máš rád{a}.",
  "Tvoje játra posílají pozdrav a dotaz, jak to vypadá.",
  "Prášek si mezitím přečetl příbalovku. Dvakrát.",
  "Babička by se zlobila. Jen říkám.",
  "Prášek začíná uvažovat o kariéře bonbonu."
];

const RUN_URL = `scriptable:///run/${encodeURIComponent(Script.name())}?akce=klik`;

async function scheduleReminders(s) {
  for (const t of PRIPOMINKY) {
    const [h, m] = t.split(":").map(Number);
    const when = new Date(); when.setHours(h, m, 0, 0);
    if (s.days[dk(new Date())] || when <= new Date()) when.setDate(when.getDate() + 1);
    const n = new Notification();
    n.identifier = "prasky-" + t;
    n.title = "Prášky!";
    n.body = a(pick(NAG));
    n.openURL = RUN_URL;
    n.setTriggerDate(when);
    try { await n.schedule(); } catch (e) {}
  }
}

function buildWidget(s) {
  const now = new Date();
  const t = s.days[dk(now)];
  const w = new ListWidget();
  w.backgroundColor = t ? new Color("#ffd23f") : new Color("#ff4b3e");
  w.url = RUN_URL;
  const ink = t ? new Color("#1b1b1b") : Color.white();

  const top = w.addStack(); top.centerAlignContent();
  const sym = SFSymbol.named("pills.fill"); sym.applyFont(Font.boldSystemFont(16));
  const img = top.addImage(sym.image); img.tintColor = ink; img.imageSize = new Size(20, 20);
  top.addSpacer(6);
  const title = top.addText("Prášky"); title.font = Font.heavyRoundedSystemFont(16); title.textColor = ink;

  w.addSpacer();
  const big = w.addText(t ? "✓ " + t : "Ještě ne");
  big.font = Font.heavyRoundedSystemFont(t ? 30 : 26); big.textColor = ink; big.minimumScaleFactor = 0.6;
  const line = w.addText(t ? pick(OK_WIDGET) : pick(now.getHours() >= 22 ? WAIT_NOC : WAIT_WIDGET));
  line.font = Font.semiboldRoundedSystemFont(13); line.textColor = ink; line.textOpacity = 0.85;
  w.addSpacer();

  const n = streak(s);
  const foot = w.addText(t ? `Série: ${n} ${dny(n)}` : "Klepni, až je dáš");
  foot.font = Font.boldRoundedSystemFont(12); foot.textColor = ink; foot.textOpacity = 0.75;

  // Obnovit o půlnoci (nový den), jinak každých 15 min
  const midnight = new Date(now); midnight.setHours(24, 0, 5, 0);
  const soon = new Date(now.getTime() + 15 * 60 * 1000);
  w.refreshAfterDate = midnight < soon ? midnight : soon;
  return w;
}

async function handleTap(s) {
  const key = dk(new Date());
  const t = s.days[key];
  const al = new Alert();
  if (!t) {
    s.days[key] = hm(new Date()); save(s);
    al.title = "Odškrtnuto v " + s.days[key];
    al.message = a(pick(OK_ALERT));
    al.addAction("Paráda");
    al.addDestructiveAction(a("Ups, nevzal{a} jsem, vrátit"));
    const i = await al.presentAlert();
    if (i === 1) { delete s.days[key]; save(s); }
  } else {
    al.title = "Už je máš! (v " + t + ")";
    al.message = a("Dvakrát se to nepočítá – a hlavně je neber znovu. Prášek už pracuje.");
    al.addAction("Jasně");
    al.addDestructiveAction(a("Vlastně jsem je nevzal{a}, vrátit"));
    const i = await al.presentAlert();
    if (i === 1) { delete s.days[key]; save(s); }
  }
}

const state = load();
if (config.runsInWidget) {
  Script.setWidget(buildWidget(state));
} else {
  if (args.queryParameters.akce) {
    await handleTap(state);            // klepnutí na widget nebo na notifikaci
  } else {
    await buildWidget(state).presentSmall(); // ruční spuštění v appce = jen náhled
  }
}
await scheduleReminders(state);
Script.complete();
