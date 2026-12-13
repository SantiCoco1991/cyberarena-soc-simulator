/* ============================================================================
   CYBERARENA THM — APP.JS (PARTE 1: TURNOS 15M-2H, RELEVO POPUP & HUNTING)
   ============================================================================ */

var shiftTimerInterval = null;
var autoAlertTimer = null;
var focusTimerInterval = null;

function showToast(msg) {
  var box = document.getElementById('toastContainer');
  if (!box) return;
  var div = document.createElement('div');
  div.className = 'toast-item';
  div.textContent = msg;
  box.appendChild(div);
  setTimeout(function () { div.remove(); }, 4200);
}

/* ==================== CAJÓN LATERAL & DIVISOR ARRASTRABLE ==================== */
function toggleModulesDrawer(force) {
  var drawer = document.getElementById('modulesDrawer');
  var back = document.getElementById('modulesDrawerBackdrop');
  if (!drawer || !back) return;
  var open = typeof force === 'boolean' ? force : !drawer.classList.contains('open');
  drawer.classList.toggle('open', open);
  back.classList.toggle('open', open);
}

function setupPaneResizer() {
  var resizer = document.getElementById('paneResizer');
  var leftPane = document.getElementById('leftMissionPane');
  if (!resizer || !leftPane) return;
  var dragging = false;

  resizer.addEventListener('mousedown', function (e) {
    e.preventDefault();
    dragging = true;
    resizer.classList.add('dragging');
  });

  window.addEventListener('mousemove', function (e) {
    if (!dragging) return;
    var pct = (e.clientX / window.innerWidth) * 100;
    if (pct >= 28 && pct <= 72) {
      leftPane.style.width = pct + '%';
    }
  });

  window.addEventListener('mouseup', function () {
    if (dragging) {
      dragging = false;
      resizer.classList.remove('dragging');
    }
  });
}

/* ==================== NAVEGACIÓN ENTRE MÓDULOS ==================== */
function switchModule(mod) {
  if (state.shiftRunning && mod !== 'siem' && mod !== 'career') {
    showToast('🔒 Tienes una guardia activa. Entrega el turno antes de salir de operaciones.');
    return;
  }

  state.activeModule = mod;
  toggleModulesDrawer(false);

  if (mod === 'career') {
    state.siemMode = 'career';
    if (!state.careerAlerts || !state.careerAlerts.length) {
      state.careerAlerts = [generateProceduralAlert(false), generateProceduralAlert(true)];
    }
  } else if (mod === 'siem') {
    state.siemMode = 'training';
  }

  document.querySelectorAll('.drawer-item').forEach(function (btn) {
    btn.classList.toggle('active', btn.dataset.mod === mod);
  });

  var labels = {
    siem: '🛡️ Consola SIEM',
    career: '🏢 Carrera SOC (RPG)',
    pentest: '🎯 Pentesting Ético',
    purple: '🟣 Purple Team Arena',
    hunting: '🏹 Threat Hunting (THM)',
    academy: '🎓 Modo Academia',
    thmgames: '🎮 Juegos THM',
    projects: '🛠️ Proyectos Portafolio',
    labs: '🧪 7 Labs Especializados',
    malware: '🦠 Malware Lab'
  };
  var badge = document.getElementById('activeModuleBadge');
  if (badge) badge.textContent = labels[mod] || mod;

  saveState();
  updateTopHeaderUI();
  renderActiveModuleUI();
  renderMasterXray();
}

function updateTopHeaderUI() {
  var rank = getRankInfo();
  var xpEl = document.getElementById('topXpVal');
  var rkEl = document.getElementById('topRankVal');
  if (xpEl) xpEl.textContent = String(state.xp || 0);
  if (rkEl) rkEl.textContent = 'Nivel ' + rank.level;

  var hcBtn = document.getElementById('btnHardcoreToggle');
  if (hcBtn) {
    hcBtn.textContent = state.hardcoreMode ? '🔥 Guardia Real (2x)' : '🎓 X-Ray: ON';
    hcBtn.className = state.hardcoreMode ? 'btn btn-sm btn-red' : 'btn btn-sm';
  }
  document.body.classList.toggle('hardcore-mode', !!state.hardcoreMode);
  document.body.classList.toggle('shift-focus-mode', !!state.shiftRunning);

  var lockBtn = document.getElementById('btnAdminLock');
  if (lockBtn) {
    lockBtn.textContent = state.roadmapStrictLock ? '🔒 Ruta' : '🔓 Libre';
    lockBtn.className = state.roadmapStrictLock ? 'btn btn-sm btn-red' : 'btn btn-sm btn-green';
  }

  var shiftBtn = document.getElementById('btnShiftToggle');
  if (shiftBtn) {
    shiftBtn.textContent = state.shiftRunning ? '📋 Entregar Turno' : '▶️ Iniciar Turno';
    shiftBtn.className = state.shiftRunning ? 'btn btn-xs btn-amber' : 'btn btn-xs btn-green';
  }

  document.querySelectorAll('#drawerModulesList .drawer-item').forEach(function (btn) {
    if (state.shiftRunning) {
      btn.style.display = (btn.dataset.mod === state.activeModule) ? 'block' : 'none';
    } else {
      btn.style.display = 'block';
    }
  });
}

function toggleHardcoreMode() {
  state.hardcoreMode = !state.hardcoreMode;
  saveState();
  updateTopHeaderUI();
  showToast(state.hardcoreMode ? '🔥 Modo Guardia Real: X-Ray oculto (2x XP).' : '🎓 Modo Aprendizaje: X-Ray visible.');
}

function cycleTheme() {
  var themes = ['', 'theme-red', 'theme-matrix', 'theme-purple'];
  var names = ['Cyber Blue', 'Red Team Crimson', 'Matrix Emerald', 'Purple Ops'];
  state.themeIdx = ((state.themeIdx || 0) + 1) % themes.length;
  document.body.classList.remove('theme-red', 'theme-matrix', 'theme-purple');
  if (themes[state.themeIdx]) document.body.classList.add(themes[state.themeIdx]);
  saveState();
  showToast('🎨 Tema visual: ' + names[state.themeIdx]);
}

function toggleAudio() {
  state.soundOn = !state.soundOn;
  var btn = document.getElementById('btnSoundToggle');
  if (btn) btn.textContent = state.soundOn ? '🔊 Audio' : '🔇 Silencio';
  saveState();
  if (state.soundOn) playTone('success');
}

/* ==================== TURNO CONFIGURABLE (15M - 2H) + POP-UP ENTREGA ==================== */
function handleShiftButtonClick() {
  if (state.shiftRunning) {
    openShiftHandoverSubmissionModal();
    return;
  }

  var card = openUniversalModal();
  makeModalHeader(card, '▶️ Configurar Turno de Guardia SOC');

  var lblDur = document.createElement('strong');
  lblDur.style.cssText = 'display:block; margin-bottom:0.35rem; font-size:0.82rem; color:#fde047;';
  lblDur.textContent = '⏱️ 1. Selecciona la duración de la guardia:';
  card.appendChild(lblDur);

  var durRow = document.createElement('div');
  durRow.style.cssText = 'display:flex; gap:0.45rem; flex-wrap:wrap; margin-bottom:0.85rem;';
  var selectedSecs = 1800;
  var durations = [
    { label: '15 Minutos', secs: 900 },
    { label: '30 Minutos', secs: 1800 },
    { label: '1 Hora', secs: 3600 },
    { label: '2 Horas', secs: 7200 }
  ];
  durations.forEach(function (d, idx) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'btn btn-sm ' + (idx === 1 ? 'btn-amber' : '');
    b.textContent = d.label;
    b.onclick = function () {
      selectedSecs = d.secs;
      Array.from(durRow.children).forEach(function (c) { c.className = 'btn btn-sm'; });
      b.className = 'btn btn-sm btn-amber';
    };
    durRow.appendChild(b);
  });
  card.appendChild(durRow);

  var lblRole = document.createElement('strong');
  lblRole.style.cssText = 'display:block; margin-bottom:0.45rem; font-size:0.82rem; color:#7dd3fc;';
  lblRole.textContent = '🎯 2. Selecciona el puesto operativo:';
  card.appendChild(lblRole);

  var grid = document.createElement('div');
  grid.style.cssText = 'display:grid; grid-template-columns:1fr 1fr; gap:0.75rem;';

  var boxSiem = document.createElement('div');
  boxSiem.className = 'step-box';
  boxSiem.style.borderColor = 'var(--accent)';
  var tS = document.createElement('strong');
  tS.style.color = 'var(--accent)';
  tS.textContent = '🛡️ Consola SIEM (Entrenamiento)';
  var dS = document.createElement('p');
  dS.style.cssText = 'font-size:0.76rem; margin:0.4rem 0 0.6rem 0;';
  dS.textContent = 'Guardia operativa libre para ganar XP sin riesgo financiero.';
  var bS = document.createElement('button');
  bS.type = 'button';
  bS.className = 'btn btn-sm btn-primary';
  bS.style.width = '100%';
  bS.textContent = '▶️ Iniciar en Consola SIEM';
  bS.onclick = function () { startFocusedShift('siem', selectedSecs); };
  boxSiem.appendChild(tS);
  boxSiem.appendChild(dS);
  boxSiem.appendChild(bS);

  var boxCar = document.createElement('div');
  boxCar.className = 'step-box';
  boxCar.style.borderColor = 'var(--green)';
  var tC = document.createElement('strong');
  tC.style.color = '#4ade80';
  tC.textContent = '🏢 Carrera SOC (Modo RPG)';
  var dC = document.createElement('p');
  dC.style.cssText = 'font-size:0.76rem; margin:0.4rem 0 0.6rem 0;';
  dC.textContent = 'Atiende empresas cliente, cobra salario (' + formatCop(state.career.salaryCop) + ') y sube reputación.';
  var bC = document.createElement('button');
  bC.type = 'button';
  bC.className = 'btn btn-sm btn-green';
  bC.style.width = '100%';
  bC.textContent = '▶️ Iniciar en Carrera SOC';
  bC.onclick = function () { startFocusedShift('career', selectedSecs); };
  boxCar.appendChild(tC);
  boxCar.appendChild(dC);
  boxCar.appendChild(bC);

  grid.appendChild(boxSiem);
  grid.appendChild(boxCar);
  card.appendChild(grid);
}

function startFocusedShift(targetMod, targetSecs) {
  closeUniversalModal();
  state.shiftRunning = true;
  state.shiftElapsedSec = 0;
  state.shiftTargetSec = targetSecs || 1800;
  state.career.shiftTicketsDone = 0;
  switchModule(targetMod);

  clearInterval(shiftTimerInterval);
  shiftTimerInterval = setInterval(function () {
    state.shiftElapsedSec++;
    var rem = Math.max(0, state.shiftTargetSec - state.shiftElapsedSec);
    var hrs = String(Math.floor(rem / 3600)).padStart(2, '0');
    var mins = String(Math.floor((rem % 3600) / 60)).padStart(2, '0');
    var secs = String(rem % 60).padStart(2, '0');
    var el = document.getElementById('shiftTimerDisplay');
    if (el) el.textContent = hrs + ':' + mins + ':' + secs;

    if (rem <= 0) {
      clearInterval(shiftTimerInterval);
      clearInterval(autoAlertTimer);
      playTone('critical');
      openShiftHandoverSubmissionModal();
    }
  }, 1000);

  clearInterval(autoAlertTimer);
  autoAlertTimer = setInterval(function () {

    if (!state.shiftRunning) return;
spawnNewAlertNow(Math.random() < 0.35);
}, 32000);
saveState();
updateTopHeaderUI();
showToast('🟢 Guardia iniciada (' + Math.round(state.shiftTargetSec / 60) + ' min).');
}
function openShiftHandoverSubmissionModal() {
var card = openUniversalModal();
card.style.borderColor = '#fbbf24';
makeModalHeader(card, '📋 Acta de Entrega de Turno (Relevo L1 -> L2)');
var list = state.siemMode === 'career' ? state.careerAlerts : state.alerts;
var pending = (list || new Array()).filter(function (a) { return a.status !== 'Closed'; });
var sumBox = document.createElement('div');
sumBox.className = 'theory-box';
sumBox.style.marginBottom = '0.6rem';
sumBox.textContent = '📊 Resumen de Guardia: Tickets atendidos en este turno: ' + state.career.shiftTicketsDone + ' | Alertas aún abiertas en cola: ' + pending.length;
card.appendChild(sumBox);
var lbl1 = document.createElement('strong');
lbl1.style.cssText = 'font-size:0.78rem; color:#7dd3fc; display:block; margin-bottom:0.2rem;';
lbl1.textContent = '1️⃣ ¿Qué incidencias atendiste y qué acciones SOAR aplicaste?';
var ta1 = document.createElement('textarea');
ta1.rows = 2;
ta1.placeholder = 'Ej: Se contuvo alerta crítica de PowerShell codificado aislando WKS-FINANZAS-04...';
ta1.style.marginBottom = '0.5rem';
var lbl2 = document.createElement('strong');
lbl2.style.cssText = 'font-size:0.78rem; color:#fca5a5; display:block; margin-bottom:0.2rem;';
lbl2.textContent = '2️⃣ ¿Qué alertas o tareas quedan pendientes para el siguiente analista?';
var ta2 = document.createElement('textarea');
ta2.rows = 2;
ta2.placeholder = pending.length ? 'Quedan ' + pending.length + ' alertas en cola (' + pending.map(function (x) { return x.id; }).join(', ') + ') para seguimiento...' : 'Cola entregada al 100% sin pendientes críticos.';
ta2.style.marginBottom = '0.6rem';
card.appendChild(lbl1);
card.appendChild(ta1);
card.appendChild(lbl2);
card.appendChild(ta2);
var btnSubmit = document.createElement('button');
btnSubmit.type = 'button';
btnSubmit.className = 'btn btn-sm btn-green';
btnSubmit.textContent = '✅ Firmar y Entregar Turno';
btnSubmit.onclick = function () {
if (ta1.value.trim().length < 15) {
playTone('critical');
showToast('⚠️ Describe brevemente lo que realizaste en tu turno antes de entregar.');
return;
}
state.shiftRunning = false;
clearInterval(shiftTimerInterval);
clearInterval(autoAlertTimer);
state.handoverHistory.unshift({
date: new Date().toLocaleString('es-CO'),
done: ta1.value.trim(),
pending: ta2.value.trim() || 'Sin pendientes'
});
if (state.siemMode === 'career' && state.career.shiftTicketsDone > 0) {
state.career.shiftsWorked++;
state.career.canCollectPay = true;
}
state.xp += 50;
state.shiftElapsedSec = 0;
var disp = document.getElementById('shiftTimerDisplay');
if (disp) disp.textContent = '00:00:00';
saveState();
closeUniversalModal();
updateTopHeaderUI();
renderActiveModuleUI();
playTone('success');
showToast('📋 ¡Turno entregado y archivado en Relevo! +50 XP.');
};
card.appendChild(btnSubmit);
}
/* ==================== POP-UP DE ALERTAS CRÍTICAS ==================== */
function showCriticalAlertPopup(al) {
if (!al) return;
playTone('critical');
var card = openUniversalModal();
card.style.borderColor = 'var(--red)';
card.style.maxWidth = '560px';
var h3 = document.createElement('h3');
h3.style.color = '#f87171';
h3.textContent = '🚨 ¡ALERTA CRÍTICA DE SEGURIDAD (SLA 15 MIN)!';
card.appendChild(h3);
var info = document.createElement('div');
info.className = 'step-box';
info.style.borderColor = 'var(--red)';
info.style.margin = '0.65rem 0';
var t1 = document.createElement('strong');
t1.style.display = 'block';
t1.textContent = '[' + al.id + '] ' + al.name;
var t2 = document.createElement('p');
t2.style.cssText = 'font-size:0.8rem; margin-top:0.35rem;';
t2.textContent = al.summary;
var t3 = document.createElement('div');
t3.style.cssText = 'font-size:0.75rem; color:#fca5a5; margin-top:0.35rem; font-family:var(--font-mono);';
t3.textContent = 'Host: ' + al.host + ' | Src: ' + al.srcIp + ' -> Dst: ' + al.dstIp;
info.appendChild(t1);
info.appendChild(t2);
info.appendChild(t3);
card.appendChild(info);
var row = document.createElement('div');
row.style.cssText = 'display:flex; justify-content:flex-end; gap:0.5rem;';
var btnLater = document.createElement('button');
btnLater.type = 'button';
btnLater.className = 'btn btn-sm';
btnLater.textContent = 'Dejar en Cola';
btnLater.onclick = closeUniversalModal;
var btnTake = document.createElement('button');
btnTake.type = 'button';
btnTake.className = 'btn btn-sm btn-red';
btnTake.textContent = '⚡ Tomar Alerta Ahora';
btnTake.onclick = function () {
closeUniversalModal();
takeAlertToDesk(al.id);
};
row.appendChild(btnLater);
row.appendChild(btnTake);
card.appendChild(row);
}
/* ==================== X-RAY MAESTRO ÚNICO ==================== */
function renderMasterXray() {
var box = document.getElementById('masterXrayBox');
if (!box) return;
box.innerHTML = '';
var snap = getActiveIocSnapshot();
var head = document.createElement('div');
head.className = 'xray-header';
var title = document.createElement('strong');
title.style.cssText = 'color:var(--accent); font-size:0.86rem;';
title.textContent = '🩻 X-Ray Maestro Unificado · ' + snap.source;
var badge = document.createElement('span');
badge.className = 'badge badge-blue';
badge.textContent = xrayLiveState.tool;
head.appendChild(title);
head.appendChild(badge);
box.appendChild(head);
function appendXrayBlock(color, label, textStr) {
var card = document.createElement('div');
card.className = 'xray-card';
card.style.borderLeftColor = color;
var st = document.createElement('strong');
st.style.cssText = 'display:block; margin-bottom:0.2rem; color:' + color + ';';
st.textContent = label;
var body = document.createElement('div');
body.style.whiteSpace = 'pre-wrap';
body.textContent = textStr;
card.appendChild(st);
card.appendChild(body);
box.appendChild(card);
}
appendXrayBlock('#38bdf8', '1. 🔍 Herramienta / Acción Actual (' + xrayLiveState.cmd + ')', xrayLiveState.what);
var al = getActiveAlert();
if ((state.activeModule === 'siem' || state.activeModule === 'career') && al) {
var isTp = al.expectedVerdict === 'True Positive';
appendXrayBlock('#a855f7', '2. 🧠 Diagnóstico Técnico del Incidente',
'Host: ' + al.host + ' (' + al.user + ') · Red: ' + al.srcIp + ' → ' + al.dstIp + '\n' + (al.xray || al.summary));
appendXrayBlock('#22c55e', '3. ⚡ Guía de Resolución SOAR',
isTp
? 'Amenaza Confirmada (True Positive): Ejecuta SOAR 1 (Aislar Host), SOAR 2 (Bloquear IP), SOAR 3 (Revocar MFA) o SOAR 4 (Escalar L2).'
: 'Actividad Legítima (False Positive): Guarda una excepción en Tuning y cierra con SOAR 5 / SOAR 6.');
} else {
appendXrayBlock('#22c55e', '2. ➡️ Siguiente Paso Recomendado', xrayLiveState.next);
}
var osintBar = document.createElement('div');
osintBar.style.cssText = 'display:flex; justify-content:space-between; align-items:center; background:#050811; border:1px solid #facc15; border-radius:6px; padding:0.45rem 0.65rem; font-size:0.75rem;';
var osintTxt = document.createElement('span');
osintTxt.style.color = '#fef08a';
osintTxt.textContent = '💡 Sugerencia OSINT: Valida el indicador ' + snap.ioc;
var osintBtn = document.createElement('button');
osintBtn.type = 'button';
osintBtn.className = 'btn btn-xs btn-amber';
osintBtn.textContent = '🧰 Abrir OSINT';
osintBtn.onclick = function () { if (typeof openOsintModal === 'function') openOsintModal(); };
osintBar.appendChild(osintTxt);
osintBar.appendChild(osintBtn);
box.appendChild(osintBar);
}
/* ==================== RENDERIZADOR DEL PANEL IZQUIERDO ==================== */
function renderActiveModuleUI() {
var pane = document.getElementById('leftPaneContent');
var topTitle = document.getElementById('activeRoomHeaderTitle');
if (!pane) return;
pane.innerHTML = '';
var mod = state.activeModule;
if (mod === 'siem' || mod === 'career') renderSiemOrCareerLeftPane(pane, topTitle);
else if (mod === 'hunting') renderThreatHuntingLeftPane(pane, topTitle);
else if (mod === 'academy') renderAcademyLeftPane(pane, topTitle);
else if (mod === 'pentest') renderPentestLeftPane(pane, topTitle);
else if (mod === 'purple') renderPurpleLeftPane(pane, topTitle);
else if (mod === 'thmgames') renderThmGamesLeftPane(pane, topTitle);
else if (mod === 'projects') renderProjectsLeftPane(pane, topTitle);
else if (mod === 'labs') renderSpecializedLabsLeftPane(pane, topTitle);
else if (mod === 'malware') renderMalwareLeftPane(pane, topTitle);
}
/* ==================== SIMULADOR THREAT HUNTING (ESTILO FOTO 2) ==================== */
function renderThreatHuntingLeftPane(pane, topTitle) {
var pool = state.huntingPool || BASE_HUNTING_SCENARIOS;
var h = pool.find(function (x) { return x.id === state.activeHuntId; }) || pool[0];
var sub = state.activeHuntSubTab || 'intel';
if (topTitle) topTitle.textContent = 'Threat Hunting Simulator · ' + h.id + ' (' + h.diff + ')';
var hero = document.createElement('div');
hero.className = 'hunt-hero';
var topRow = document.createElement('div');
topRow.style.cssText = 'display:flex; justify-content:space-between; align-items:center; gap:0.5rem; flex-wrap:wrap;';
var sel = document.createElement('select');
sel.style.flex = '1';
pool.forEach(function (item) {
var opt = document.createElement('option');
opt.value = item.id;
opt.textContent = (state.huntingCompleted[item.id] ? '✅ ' : '🏹 ') + item.id + ' · ' + item.title + ' (+' + item.xp + ' XP)';
if (item.id === h.id) opt.selected = true;
sel.appendChild(opt);
});
sel.onchange = function () { state.activeHuntId = sel.value; renderActiveModuleUI(); renderMasterXray(); };
var btnNew = document.createElement('button');
btnNew.type = 'button';
btnNew.className = 'btn btn-sm btn-green';
btnNew.textContent = '♾️ + Nueva Caza';
btnNew.onclick = function () { generateInfiniteHuntItem(); renderActiveModuleUI(); renderMasterXray(); };
topRow.appendChild(sel);
topRow.appendChild(btnNew);
hero.appendChild(topRow);
// Sub-pestañas estilo TryHackMe Threat Hunting Simulator
var tabsBar = document.createElement('div');
tabsBar.className = 'hunt-tabs-bar';
var tabs = [
{ id: 'intel', label: '🎯 Threat Intel' },
{ id: 'hypo', label: '💡 Hipótesis' },
{ id: 'timeline', label: '⏱️ Timeline' },
{ id: 'iocs', label: '🧬 IOCs' },
{ id: 'report', label: '📋 Reporte de Caza' }
];
tabs.forEach(function (t) {
var tb = document.createElement('button');
tb.type = 'button';
tb.className = 'hunt-tab' + (sub === t.id ? ' active' : '');
tb.textContent = t.label;
tb.onclick = function () { state.activeHuntSubTab = t.id; renderActiveModuleUI(); };
tabsBar.appendChild(tb);
});
hero.appendChild(tabsBar);
var contentBox = document.createElement('div');
contentBox.className = 'step-box';
if (sub === 'intel') {
var bTitle = document.createElement('strong');
bTitle.style.color = '#84cc16';
bTitle.textContent = 'Background & Misión de Caza:';
var bP = document.createElement('p');
bP.style.cssText = 'font-size:0.8rem; margin:0.4rem 0;';
bP.textContent = h.background;
var objT = document.createElement('strong');
objT.textContent = 'Objetivos:';
var ul = document.createElement('ul');
ul.style.cssText = 'margin:0.35rem 0 0 1.2rem; font-size:0.78rem;';
h.objectives.forEach(function (o) {
var li = document.createElement('li');
li.textContent = o;
ul.appendChild(li);
});
contentBox.appendChild(bTitle);
contentBox.appendChild(bP);
contentBox.appendChild(objT);
contentBox.appendChild(ul);
} else if (sub === 'hypo') {
contentBox.textContent = '💡 Hipótesis de Trabajo: ' + h.hypothesis + '\n\n▶ Ejecuta en la consola derecha: ' + h.huntCmd;
} else if (sub === 'timeline') {
contentBox.style.fontFamily = 'var(--font-mono)';
contentBox.style.fontSize = '0.75rem';
contentBox.textContent = h.timeline.join('\n\n');
} else if (sub === 'iocs') {
contentBox.style.fontFamily = 'var(--font-mono)';
contentBox.style.fontSize = '0.76rem';
contentBox.textContent = 'Indicadores identificados en esta operación:\n• ' + h.iocs.join('\n• ');
} else if (sub === 'report') {
var ran = !!state.huntCmdsRun[h.id];
if (state.huntingCompleted[h.id]) {
contentBox.style.borderColor = 'var(--green)';
contentBox.textContent = '🏆 ¡Caza completada! Bandera validada: ' + h.flag;
} else {
var msg = document.createElement('p');
msg.style.cssText = 'font-size:0.79rem; margin-bottom:0.45rem;';
msg.textContent = ran
? '🔓 Evidencia recolectada. Pega la bandera de caza obtenida en la terminal:'
: '🔒 Paso previo obligatorio: Ejecuta primero "' + h.huntCmd + '" en la consola derecha.';
contentBox.appendChild(msg);
var rRow = document.createElement('div');
rRow.style.cssText = 'display:flex; gap:0.4rem;';
var rInp = document.createElement('input');
rInp.type = 'text';
rInp.disabled = !ran;
rInp.placeholder = 'HUNT{...}';
var rBtn = document.createElement('button');
rBtn.type = 'button';
rBtn.className = 'btn btn-sm btn-green';
rBtn.disabled = !ran;
rBtn.textContent = 'Validar Caza';
rBtn.onclick = function () {
if ((rInp.value || '').trim().toLowerCase() === h.flag.toLowerCase()) {
state.huntingCompleted[h.id] = true;
state.xp += h.xp;
generateInfiniteHuntItem();
saveState();
updateTopHeaderUI();
renderActiveModuleUI();
playTone('success');
showToast('🏹 ¡Amenaza cazada! +' + h.xp + ' XP.');
} else {
playTone('critical');
showToast('❌ Bandera incorrecta.');
}
};
rRow.appendChild(rInp);
rRow.appendChild(rBtn);
contentBox.appendChild(rRow);
}
}
hero.appendChild(contentBox);
pane.appendChild(hero);
var hintsBar = document.getElementById('cliKitHints');
if (hintsBar) {
hintsBar.innerHTML = '';
var sp = document.createElement('span');
sp.className = 'hint-tag';
sp.textContent = h.huntCmd;
hintsBar.appendChild(sp);
}
}
/* ==================== 1. MÓDULO SIEM & CARRERA SOC RPG ==================== */
function renderSiemOrCareerLeftPane(pane, topTitle) {
var isCareer = state.siemMode === 'career';
var list = isCareer ? state.careerAlerts : state.alerts;
var activeList = (list || new Array()).filter(function (a) { return a.status !== 'Closed'; });
if (topTitle) {
topTitle.textContent = isCareer
? 'Carrera SOC RPG · ' + state.career.role + ' (' + formatCop(state.career.salaryCop) + '/mes)'
: 'Consola SIEM · Cola Operativa (' + activeList.length + ' activas)';
}
var banner = document.createElement('div');
banner.className = 'mission-card';
banner.style.borderColor = isCareer ? 'var(--green)' : 'var(--accent)';
var bHead = document.createElement('div');
bHead.className = 'mission-card-header';
var bTitle = document.createElement('h3');
bTitle.textContent = isCareer
? '🏢 Carrera MSSP · Clientes: ' + state.career.clients.length + ' · Saldo: ' + formatCop(state.career.bankCop)
: '🛡️ Cola de Alertas SIEM en Vivo';
var bBtns = document.createElement('div');
bBtns.style.cssText = 'display:flex; gap:0.35rem; flex-wrap:wrap;';
var btnAdd = document.createElement('button');
btnAdd.type = 'button';
btnAdd.className = 'btn btn-xs btn-primary';
btnAdd.textContent = '+ Alerta';
btnAdd.onclick = function () { spawnNewAlertNow(false); };
var btnCrit = document.createElement('button');
btnCrit.type = 'button';
btnCrit.className = 'btn btn-xs btn-red';
btnCrit.textContent = '🚨 Critical';
btnCrit.onclick = function () { spawnNewAlertNow(true); };
bBtns.appendChild(btnAdd);
bBtns.appendChild(btnCrit);
if (isCareer) {
var btnProf = document.createElement('button');
btnProf.type = 'button';
btnProf.className = 'btn btn-xs btn-green';
btnProf.textContent = '💼 Contratos B2B, Nómina & Certs';
btnProf.onclick = openCareerProfileModal;
bBtns.appendChild(btnProf);
}
bHead.appendChild(bTitle);
bHead.appendChild(bBtns);
banner.appendChild(bHead);
var bSub = document.createElement('p');
bSub.style.cssText = 'font-size:0.78rem; color:var(--text-muted);';
bSub.textContent = isCareer
? 'Reputación: ' + state.career.reputation + '/100 · Racha limpia: x' + state.career.cleanStreak + ' · Guardia: ' + (state.shiftRunning ? '🟢 Activa' : '⏸️ En espera (Pulsa ▶️ Iniciar Turno arriba)')
: 'Guardia: ' + (state.shiftRunning ? '🟢 Activa' : '⏸️ En espera') + ' · Toma una alerta para investigarla a la derecha.';
banner.appendChild(bSub);
pane.appendChild(banner);
var queueCard = document.createElement('div');
queueCard.className = 'mission-card';
var table = document.createElement('table');
table.className = 'data-table';
var thead = document.createElement('thead');
var trH = document.createElement('tr');
['ID', 'Sev', 'Alerta', 'Host', 'Acción'].forEach(function (col) {
var th = document.createElement('th');
th.textContent = col;
trH.appendChild(th);
});
thead.appendChild(trH);
table.appendChild(thead);
var tbody = document.createElement('tbody');
if (!activeList.length) {
var trE = document.createElement('tr');
var tdE = document.createElement('td');
tdE.colSpan = 5;
tdE.style.cssText = 'text-align:center; padding:1rem; color:#4ade80;';
tdE.textContent = '🎉 Bandeja limpia. Genera nuevas alertas o inicia turno.';
trE.appendChild(tdE);
tbody.appendChild(trE);
} else {
activeList.forEach(function (a) {
var isAssigned = a.id === state.assignedAlertId;
var tr = document.createElement('tr');
var td1 = document.createElement('td');
td1.textContent = a.id;
var td2 = document.createElement('td');
var sp = document.createElement('span');
sp.className = 'badge ' + (a.severity === 'Critical' ? 'badge-red' : (a.severity === 'High' ? 'badge-amber' : 'badge-blue'));
sp.textContent = a.severity;
td2.appendChild(sp);
var td3 = document.createElement('td');
td3.textContent = a.name;
var td4 = document.createElement('td');
td4.textContent = a.host;
var td5 = document.createElement('td');
var bTake = document.createElement('button');
bTake.type = 'button';
bTake.className = 'btn btn-xs ' + (isAssigned ? 'btn-green' : 'btn-primary');
bTake.textContent = isAssigned ? '🔍 Activa' : 'Tomar';
bTake.onclick = function () { takeAlertToDesk(a.id); };
td5.appendChild(bTake);
tr.appendChild(td1);
tr.appendChild(td2);
tr.appendChild(td3);
tr.appendChild(td4);
tr.appendChild(td5);
tbody.appendChild(tr);
});
}
table.appendChild(tbody);
queueCard.appendChild(table);
pane.appendChild(queueCard);
var al = getActiveAlert();
if (al && al.status !== 'Closed') {
var desk = document.createElement('div');
desk.className = 'mission-card';
desk.style.borderColor = 'var(--accent)';
var dHead = document.createElement('div');
dHead.className = 'mission-card-header';
var dTitle = document.createElement('h3');
dTitle.textContent = '🔎 Investigación: ' + al.id + ' · ' + al.name;
dHead.appendChild(dTitle);
desk.appendChild(dHead);
var ctxBox = document.createElement('div');
ctxBox.className = 'theory-box';
ctxBox.textContent = '📋 Evidencia: ' + al.summary + ' | Host: ' + al.host + ' (' + al.user + ') | ' + al.srcIp + ' → ' + al.dstIp;
desk.appendChild(ctxBox);
var soarBox = document.createElement('div');
soarBox.className = 'step-box';
var soarT = document.createElement('strong');
soarT.textContent = '⚡ Playbooks SOAR:';
var soarGrid = document.createElement('div');
soarGrid.style.cssText = 'display:grid; grid-template-columns:1fr 1fr; gap:0.4rem; margin-top:0.45rem;';
SOAR_PLAYBOOKS.forEach(function (pb) {
var b = document.createElement('button');
b.type = 'button';
b.className = 'btn btn-sm ' + pb.color;
b.textContent = pb.name;
b.onclick = function () { executeSoarAction(pb.id); };
soarGrid.appendChild(b);
});
soarBox.appendChild(soarT);
soarBox.appendChild(soarGrid);
desk.appendChild(soarBox);
var tunBox = document.createElement('div');
tunBox.className = 'step-box';
var tunRow = document.createElement('div');
tunRow.style.cssText = 'display:flex; gap:0.4rem;';
var tunInp = document.createElement('input');
tunInp.type = 'text';
tunInp.id = 'tuningInputBox';
tunInp.placeholder = 'Excepción Tuning acotada (solo False Positive)...';
var tunBtn = document.createElement('button');
tunBtn.type = 'button';
tunBtn.className = 'btn btn-sm btn-primary';
tunBtn.textContent = 'Guardar Tuning';
tunBtn.onclick = saveTuningRule;
tunRow.appendChild(tunInp);
tunRow.appendChild(tunBtn);
tunBox.appendChild(tunRow);
desk.appendChild(tunBox);
pane.appendChild(desk);
}
}
function spawnNewAlertNow(forceCrit) {
var list = state.siemMode === 'career' ? state.careerAlerts : state.alerts;
var al = generateProceduralAlert(forceCrit);
list.unshift(al);
saveState();
renderActiveModuleUI();
if (al.severity === 'Critical') showCriticalAlertPopup(al);
else showToast('⚡ Nueva alerta recibida: ' + al.id);
}
function takeAlertToDesk(id) {
state.assignedAlertId = id;
var al = getActiveAlert();
if (al) al.status = 'In Progress';
saveState();
renderActiveModuleUI();
renderMasterXray();
}
function saveTuningRule() {
var inp = document.getElementById('tuningInputBox');
var val = (inp ? inp.value : '').trim();
var al = getActiveAlert();
if (!val) { showToast('⚠️ Escribe la regla de excepción.'); return; }
if (al && al.expectedVerdict === 'True Positive') {
playTone('critical');
showToast('🚨 ¡Guardián SOC! No puedes excluir un ataque real (True Positive).');
return;
}
state.tuningRules.push({ id: 'TUN-' + (state.tuningRules.length + 1), rule: val });
if (inp) inp.value = '';
saveState();
showToast('✅ Regla de Tuning guardada.');
}
function executeSoarAction(pbId) {
var al = getActiveAlert();
var pb = SOAR_PLAYBOOKS.find(function (p) { return p.id === pbId; });
if (!al || !pb) return;
if (pb.verdict !== al.expectedVerdict) {
playTone('critical');
showToast(al.expectedVerdict === 'True Positive'
? '🚨 Error: Es un ataque real (True Positive). No lo cierres como Falso Positivo.'
: '🚨 Error: Es actividad legítima (False Positive). No aísles un servidor sano.');
if (state.siemMode === 'career') {
state.career.ticketsFailed++;
state.career.cleanStreak = 0;
state.career.reputation = Math.max(0, state.career.reputation - 5);
saveState();
renderActiveModuleUI();
}
return;
}
al.status = 'Closed';
al.verdict = pb.verdict;
var earnedXp = (al.severity === 'Critical' ? 120 : 80) * (state.hardcoreMode ? 2 : 1);
state.xp += earnedXp;
if (state.siemMode === 'career') {
state.career.ticketsSolved++;
state.career.shiftTicketsDone++;
state.career.cleanStreak++;
state.career.reputation = Math.min(100, state.career.reputation + 2);
}
state.solvedCases.unshift({
id: al.id,
date: new Date().toLocaleString('es-CO'),
title: al.name,
host: al.host,
verdict: pb.verdict,
soar: pb.name,
summary: al.summary
});
state.assignedAlertId = null;
saveState();
updateTopHeaderUI();
renderActiveModuleUI();
renderMasterXray();
playTone('success');
showToast('✅ Caso ' + al.id + ' resuelto (+' + earnedXp + ' XP).');
}
/* ============================================================================
   CYBERARENA THM — APP.JS (PARTE 2: TARJETAS THM, PASOS BLOQUEADOS & MODALES)
   ============================================================================ */

function renderCompletedArchiveSection(pane, titleText, items, onRepeatFn) {
  if (!items || !items.length) return;
  var box = document.createElement('div');
  box.className = 'mission-card';
  box.style.borderColor = 'var(--green)';

  var head = document.createElement('div');
  head.className = 'mission-card-header';
  var h3 = document.createElement('h3');
  h3.style.color = '#4ade80';
  h3.textContent = titleText + ' (' + items.length + ' · Repetición Libre)';
  head.appendChild(h3);
  box.appendChild(head);

  items.forEach(function (it) {
    var row = document.createElement('div');
    row.style.cssText = 'display:flex; justify-content:space-between; align-items:center; gap:0.5rem; padding:0.4rem 0.55rem; background:#050811; border:1px solid #166534; border-radius:6px; margin-bottom:0.35rem; font-size:0.77rem;';
    var lbl = document.createElement('span');
    lbl.textContent = '✅ ' + it.label;
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'btn btn-xs btn-primary';
    btn.textContent = '🔄 Repetir';
    btn.onclick = function () { onRepeatFn(it.id); };
    row.appendChild(lbl);
    row.appendChild(btn);
    box.appendChild(row);
  });
  pane.appendChild(box);
}

/* ==================== 2. MODO ACADEMIA (300 SALAS · 10 PILARES) ==================== */
function renderAcademyLeftPane(pane, topTitle) {
  var trk = ACADEMY_TRACKS[state.activeTrack] || ACADEMY_TRACKS.SOC1;
  var roomId = state.activeRoomId || (state.activeTrack + '-01');
  var rNum = parseInt(roomId.split('-')[1], 10) || 1;
  var topicName = trk.topics[(rNum - 1) % trk.topics.length];
  var tNum = state.activeTaskNum || 1;
  var ctx = getAcademyContext(roomId, tNum);
  var key = roomId + '-T' + tNum;
  var step1Done = !!state.taskStep1Done[key];
  var catDone = !!state.taskCatDone[key];
  var isDone = !!state.completedTasks[key];

  if (topTitle) topTitle.textContent = 'Academia · ' + roomId + ': ' + topicName + ' (Tarea ' + tNum + '/20)';

  var navCard = document.createElement('div');
  navCard.className = 'mission-card';

  var row1 = document.createElement('div');
  row1.style.cssText = 'display:flex; gap:0.4rem; flex-wrap:wrap; margin-bottom:0.45rem;';

  var selTrack = document.createElement('select');
  selTrack.style.flex = '1';
  Object.keys(ACADEMY_TRACKS).forEach(function (k) {
    var opt = document.createElement('option');
    opt.value = k;
    opt.textContent = ACADEMY_TRACKS[k].label;
    if (k === state.activeTrack) opt.selected = true;
    selTrack.appendChild(opt);
  });
  selTrack.onchange = function () {
    state.activeTrack = selTrack.value;
    state.activeRoomId = state.activeTrack + '-01';
    state.activeTaskNum = 1;
    saveState();
    renderActiveModuleUI();
    renderMasterXray();
  };

  var btnInter = document.createElement('button');
  btnInter.type = 'button';
  btnInter.className = 'btn btn-sm ' + (state.interleavedMode ? 'btn-green' : '');
  btnInter.textContent = state.interleavedMode ? '🔀 Intercalado: ON' : '🔀 Intercalado: OFF';
  btnInter.onclick = function () {
    state.interleavedMode = !state.interleavedMode;
    saveState();
    renderActiveModuleUI();
  };

  row1.appendChild(selTrack);
  row1.appendChild(btnInter);
  navCard.appendChild(row1);

  var row2 = document.createElement('div');
  row2.style.cssText = 'display:flex; gap:0.4rem; flex-wrap:wrap;';

  var selRoom = document.createElement('select');
  selRoom.style.flex = '1';
  for (var r = 1; r <= 30; r++) {
    var rid = state.activeTrack + '-' + String(r).padStart(2, '0');
    var ropt = document.createElement('option');
    ropt.value = rid;
    ropt.textContent = 'Sala ' + rid + ' · ' + trk.topics[(r - 1) % trk.topics.length];
    if (rid === roomId) ropt.selected = true;
    selRoom.appendChild(ropt);
  }
  selRoom.onchange = function () {
    state.activeRoomId = selRoom.value;
    state.activeTaskNum = 1;
    saveState();
    renderActiveModuleUI();
    renderMasterXray();
  };

  var selTask = document.createElement('select');
  selTask.style.width = '145px';
  for (var t = 1; t <= 20; t++) {
    var topt = document.createElement('option');
    topt.value = String(t);
    var tDone = !!state.completedTasks[roomId + '-T' + t];
    topt.textContent = (tDone ? '✅ ' : '📌 ') + 'Tarea ' + t + '/20';
    if (t === tNum) topt.selected = true;
    selTask.appendChild(topt);
  }
  selTask.onchange = function () {
    state.activeTaskNum = parseInt(selTask.value, 10) || 1;
    saveState();
    renderActiveModuleUI();
    renderMasterXray();
  };

  row2.appendChild(selRoom);
  row2.appendChild(selTask);
  navCard.appendChild(row2);
  pane.appendChild(navCard);

  var theoryCard = document.createElement('div');
  theoryCard.className = 'mission-card';
  var thBox = document.createElement('div');
  thBox.className = 'theory-box';
  thBox.textContent = '📘 Lección: ' + topicName + ' — Analiza la telemetría del activo ' + ctx.host + ' (' + ctx.ip + ') y verifica si corresponde a actividad legítima o amenaza real.';
  theoryCard.appendChild(thBox);

  var s1 = document.createElement('div');
  s1.className = 'step-box';
  s1.textContent = step1Done ? '✅ Paso 1: Análisis Técnico Completado' : '1️⃣ Paso 1: Ejecuta 2 comandos en la consola derecha (ej. ls -la, whois ' + ctx.ip + ')';
  theoryCard.appendChild(s1);

  var s2 = document.createElement('div');
  s2.className = 'step-box';
  s2.style.opacity = step1Done ? '1' : '0.45';
  var s2T = document.createElement('strong');
  s2T.style.display = 'block';
  s2T.style.marginBottom = '0.35rem';
  s2T.textContent = catDone ? '✅ Paso 2: Clasificación Validada' : '2️⃣ Paso 2: Clasifica el evento según la evidencia';
  s2.appendChild(s2T);

  var btnRow2 = document.createElement('div');
  btnRow2.style.cssText = 'display:flex; gap:0.4rem; flex-wrap:wrap;';
  var btnTp = document.createElement('button');
  btnTp.type = 'button';
  btnTp.className = 'btn btn-sm btn-red';
  btnTp.disabled = !step1Done;
  btnTp.textContent = '🚨 Amenaza Real (True Positive)';
  btnTp.onclick = function () { validateAcademyStep2(key, tNum, false); };

  var btnFp = document.createElement('button');
  btnFp.type = 'button';
  btnFp.className = 'btn btn-sm btn-green';
  btnFp.disabled = !step1Done;
  btnFp.textContent = '✅ Actividad Legítima (False Positive)';
  btnFp.onclick = function () { validateAcademyStep2(key, tNum, true); };

  btnRow2.appendChild(btnTp);
  btnRow2.appendChild(btnFp);
  s2.appendChild(btnRow2);
  theoryCard.appendChild(s2);

  var s3 = document.createElement('div');
  s3.className = 'step-box';
  s3.style.opacity = catDone ? '1' : '0.45';
  var s3T = document.createElement('strong');
  s3T.style.display = 'block';
  s3T.style.marginBottom = '0.3rem';
  s3T.textContent = isDone ? '🏆 Tarea Completada (+100 XP)' : '3️⃣ Paso 3: Escribe la IP o FLAG extraída de la consola';
  s3.appendChild(s3T);

  if (!isDone) {
    var row3 = document.createElement('div');
    row3.style.cssText = 'display:flex; gap:0.4rem;';
    var inp3 = document.createElement('input');
    inp3.type = 'text';
    inp3.id = 'acadAnswerInp';
    inp3.disabled = !catDone;
    inp3.placeholder = 'Escribe ' + ctx.ip + ' o ' + ctx.flag;
    var btn3 = document.createElement('button');
    btn3.type = 'button';
    btn3.className = 'btn btn-sm btn-primary';
    btn3.disabled = !catDone;
    btn3.textContent = 'Validar';
    btn3.onclick = function () { validateAcademyStep3(key, ctx); };
    row3.appendChild(inp3);
    row3.appendChild(btn3);
    s3.appendChild(row3);
  }
  theoryCard.appendChild(s3);
  pane.appendChild(theoryCard);

  var hintsBar = document.getElementById('cliKitHints');
  if (hintsBar) {
    hintsBar.innerHTML = '';
    ['ls -la', 'whois ' + ctx.ip, 'urlscan ' + ctx.url, 'cat evidencia_incidente.log'].forEach(function (c) {
      var sp = document.createElement('span');
      sp.className = 'hint-tag';
      sp.textContent = c;
      hintsBar.appendChild(sp);
    });
  }
}

function validateAcademyStep2(key, tNum, userChoseLegit) {
  var expectedLegit = (tNum % 3 === 0);
  if (userChoseLegit !== expectedLegit) {
    playTone('critical');
    showToast('❌ Clasificación incorrecta. Revisa la evidencia en consola.');
    return;
  }
  state.taskCatDone[key] = true;
  saveState();
  playTone('success');
  renderActiveModuleUI();
}

function validateAcademyStep3(key, ctx) {
  var inp = document.getElementById('acadAnswerInp');
  var val = (inp ? inp.value : '').trim().toLowerCase();
  if (val !== ctx.ip.toLowerCase() && val !== ctx.flag.toLowerCase()) {
    playTone('critical');
    showToast('❌ Respuesta incorrecta.');
    return;
  }
  state.completedTasks[key] = true;
  state.xp += 100 * (state.hardcoreMode ? 2 : 1);
  if (state.interleavedMode) {
    var tracks = Object.keys(ACADEMY_TRACKS);
    state.activeTrack = tracks[(tracks.indexOf(state.activeTrack) + 1) % tracks.length];
    state.activeRoomId = state.activeTrack + '-01';
  } else if (state.activeTaskNum < 20) {
    state.activeTaskNum++;
  }
  saveState();
  updateTopHeaderUI();
  renderActiveModuleUI();
  playTone('success');
  showToast('🏆 ¡Tarea superada! +100 XP.');
}

/* ==================== 3. PENTESTING ÉTICO (PASOS SECUENCIALES BLOQUEADOS) ==================== */
function renderPentestLeftPane(pane, topTitle) {
  var off = state.pentestOffers.find(function (o) { return o.id === state.activePentestId; }) || state.pentestOffers[0];
  if (topTitle) topTitle.textContent = 'Pentesting Ético · ' + (off ? off.client : 'Contratos');

  var listCard = document.createElement('div');
  listCard.className = 'mission-card';
  listCard.style.borderColor = 'var(--red)';

  var lHead = document.createElement('div');
  lHead.className = 'mission-card-header';
var lTitle = document.createElement('h3');
lTitle.style.color = '#f87171';
lTitle.textContent = '💼 Contratos de Auditoría (' + state.pentestOffers.length + ')';
var btnNewPt = document.createElement('button');
btnNewPt.type = 'button';
btnNewPt.className = 'btn btn-xs btn-red';
btnNewPt.textContent = '♾️ + Nueva Oferta';
btnNewPt.onclick = spawnNewPentestOffer;
lHead.appendChild(lTitle);
lHead.appendChild(btnNewPt);
listCard.appendChild(lHead);
state.pentestOffers.forEach(function (item) {
var row = document.createElement('div');
row.className = 'step-box';
row.style.cursor = 'pointer';
if (off && item.id === off.id) row.style.borderColor = 'var(--red)';
row.onclick = function () { state.activePentestId = item.id; saveState(); renderActiveModuleUI(); renderMasterXray(); };
var isDone = !!state.pentestCompleted[item.id];
var topR = document.createElement('div');
topR.style.cssText = 'display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:0.35rem;';
var nameEl = document.createElement('strong');
nameEl.textContent = '🏢 ' + item.client + ' · ' + formatCop(item.baseFeeCop);
var stBadge = document.createElement('span');
stBadge.className = 'badge ' + (isDone ? 'badge-green' : (item.accepted ? 'badge-blue' : 'badge-amber'));
stBadge.textContent = isDone ? '✅ Cobrado' : (item.accepted ? '🔥 En Curso' : '🆕 Oferta');
topR.appendChild(nameEl);
topR.appendChild(stBadge);
row.appendChild(topR);
if (!item.accepted && !isDone) {
var actRow = document.createElement('div');
actRow.style.cssText = 'display:flex; gap:0.4rem; margin-top:0.45rem;';
var btnAcc = document.createElement('button');
btnAcc.type = 'button';
btnAcc.className = 'btn btn-xs btn-green';
btnAcc.textContent = '🤝 Aceptar Oferta';
btnAcc.onclick = function (e) { e.stopPropagation(); item.accepted = true; state.activePentestId = item.id; saveState(); renderActiveModuleUI(); };
var btnNeg = document.createElement('button');
btnNeg.type = 'button';
btnNeg.className = 'btn btn-xs btn-amber';
btnNeg.textContent = '💼 Contraofertar (+Plus)';
btnNeg.onclick = function (e) { e.stopPropagation(); openPentestNegotiationModal(item.id); };
actRow.appendChild(btnAcc);
actRow.appendChild(btnNeg);
row.appendChild(actRow);
}
listCard.appendChild(row);
});
pane.appendChild(listCard);
if (off) {
var workCard = document.createElement('div');
workCard.className = 'mission-card';
var doneArr = state.pentestStepsDone[off.id] || new Array();
var allStepsDone = doneArr.length >= off.steps.length;
off.steps.forEach(function (st, idx) {
var stDiv = document.createElement('div');
stDiv.className = 'cmd-table-row';
var codeEl = document.createElement('code');
var isUnlocked = idx <= doneArr.length;
codeEl.textContent = doneArr.includes(idx) ? '✅ ' + st.cmd : (isUnlocked ? '▶ ' + st.cmd : '🔒 Paso ' + (idx + 1) + ' bloqueado');
var descEl = document.createElement('span');
descEl.textContent = st.desc;
stDiv.appendChild(codeEl);
stDiv.appendChild(descEl);
workCard.appendChild(stDiv);
});
var flagBox = document.createElement('div');
flagBox.className = 'step-box';
flagBox.style.opacity = allStepsDone ? '1' : '0.55';
if (state.pentestCompleted[off.id]) {
flagBox.style.borderColor = 'var(--green)';
flagBox.textContent = '✅ Auditoría pagada (' + formatCop(off.baseFeeCop) + ').';
} else {
var fRow = document.createElement('div');
fRow.style.cssText = 'display:flex; gap:0.4rem;';
var fInp = document.createElement('input');
fInp.type = 'text';
fInp.id = 'ptFlagInputBox';
fInp.disabled = !allStepsDone;
fInp.placeholder = allStepsDone ? 'Pega la FLAG obtenida (FLAG{...})' : '🔒 Ejecuta todos los pasos secuenciales arriba primero';
var fBtn = document.createElement('button');
fBtn.type = 'button';
fBtn.className = 'btn btn-sm btn-green';
fBtn.disabled = !allStepsDone;
fBtn.textContent = 'Entregar & Cobrar';
fBtn.onclick = function () { submitPentestFlag(off.id); };
fRow.appendChild(fInp);
fRow.appendChild(fBtn);
flagBox.appendChild(fRow);
}
workCard.appendChild(flagBox);
pane.appendChild(workCard);
var hintsBar = document.getElementById('cliKitHints');
if (hintsBar) {
hintsBar.innerHTML = '';
off.steps.forEach(function (s, i) {
if (i <= doneArr.length) {
var sp = document.createElement('span');
sp.className = 'hint-tag' + (doneArr.includes(i) ? ' done' : '');
sp.textContent = s.cmd;
hintsBar.appendChild(sp);
}
});
}
}
}
function spawnNewPentestOffer() {
var tpl = INITIAL_PENTEST_CONTRACTS[Math.floor(Math.random() * INITIAL_PENTEST_CONTRACTS.length)];
var copy = JSON.parse(JSON.stringify(tpl));
var newIp = makeUniqueIp(true);
var companies = ['Cooperativa Cafetera', 'Clínica del Eje', 'Transporte Andino', 'Constructora Nevado', 'AgroTech Caldas'];
copy.id = 'PT-' + Math.floor(200 + Math.random() * 799);
copy.client = companies[Math.floor(Math.random() * companies.length)] + ' S.A.';
copy.accepted = false;
copy.scope = copy.scope.replace(copy.targetIp, newIp);
copy.steps.forEach(function (s) { s.cmd = s.cmd.replace(copy.targetIp, newIp); });
copy.targetIp = newIp;
state.pentestOffers.unshift(copy);
state.activePentestId = copy.id;
saveState();
renderActiveModuleUI();
showToast('📩 Nueva oferta recibida: ' + copy.client);
}
function submitPentestFlag(offerId) {
var off = state.pentestOffers.find(function (o) { return o.id === offerId; });
var inp = document.getElementById('ptFlagInputBox');
var val = (inp ? inp.value : '').trim();
if (!off || val.toLowerCase() !== off.flag.toLowerCase()) {
playTone('critical');
showToast('❌ FLAG incorrecta.');
return;
}
state.pentestCompleted[off.id] = true;
state.xp += off.rewardXp;
state.career.bankCop += off.baseFeeCop;
spawnNewPentestOffer();
saveState();
updateTopHeaderUI();
renderActiveModuleUI();
playTone('success');
showToast('💰 ¡Contrato pagado! +' + formatCop(off.baseFeeCop));
}
function openPentestNegotiationModal(offerId) {
var off = state.pentestOffers.find(function (o) { return o.id === offerId; });
if (!off) return;
var safeMin = Math.round(off.baseFeeCop * 1.15);
var card = openUniversalModal();
makeModalHeader(card, '💼 Negociación de Contrato — ' + off.client);
PENTEST_PLUS_ADDONS.forEach(function (ad) {
var lbl = document.createElement('label');
lbl.style.cssText = 'display:flex; justify-content:space-between; align-items:center; background:var(--bg-card); padding:0.45rem; border-radius:6px; margin-bottom:0.35rem; font-size:0.78rem; cursor:pointer;';
var left = document.createElement('span');
var cb = document.createElement('input');
cb.type = 'checkbox';
cb.className = 'pt-plus-cb';
cb.dataset.cop = String(ad.cop);
cb.dataset.xp = String(ad.xp);
cb.style.marginRight = '0.45rem';
cb.onchange = function () {
var extra = 0;
document.querySelectorAll('.pt-plus-cb:checked').forEach(function (c) { extra += Number(c.dataset.cop || 0); });
document.getElementById('ptCounterInp').value = String(safeMin + extra);
};
left.appendChild(cb);
left.appendChild(document.createTextNode(ad.name));
var right = document.createElement('strong');
right.style.color = '#4ade80';
right.textContent = '+' + formatCop(ad.cop);
lbl.appendChild(left);
lbl.appendChild(right);
card.appendChild(lbl);
});
var inp = document.createElement('input');
inp.type = 'number';
inp.id = 'ptCounterInp';
inp.value = String(safeMin);
inp.style.margin = '0.5rem 0';
card.appendChild(inp);
var btnSend = document.createElement('button');
btnSend.type = 'button';
btnSend.className = 'btn btn-sm btn-amber';
btnSend.textContent = '📨 Enviar Contraoferta';
btnSend.onclick = function () {
var proposed = Number(inp.value) || off.baseFeeCop;
var plusCop = 0;
var plusXp = 0;
document.querySelectorAll('.pt-plus-cb:checked').forEach(function (c) { plusCop += Number(c.dataset.cop || 0); plusXp += Number(c.dataset.xp || 0); });
if (proposed <= Math.round(off.baseFeeCop * 1.35) + plusCop) {
off.baseFeeCop = proposed;
off.rewardXp += plusXp;
off.accepted = true;
state.activePentestId = off.id;
saveState();
closeUniversalModal();
renderActiveModuleUI();
playTone('success');
showToast('✅ ¡Contraoferta aceptada por ' + formatCop(proposed) + '!');
} else {
state.pentestOffers = state.pentestOffers.filter(function (o) { return o.id !== off.id; });
saveState();
closeUniversalModal();
renderActiveModuleUI();
playTone('critical');
showToast('❌ Contraoferta rechazada por exceder presupuesto.');
}
};
card.appendChild(btnSend);
}
/* ==================== 4. PURPLE TEAM ARENA ==================== */
function renderPurpleLeftPane(pane, topTitle) {
var pool = state.purplePool || BASE_PURPLE_10;
var sc = pool.find(function (x) { return x.id === state.activePurpleId; }) || pool[0];
if (topTitle) topTitle.textContent = 'Purple Team Arena · ' + sc.id + ' ' + sc.title;
var card = document.createElement('div');
card.className = 'mission-card';
card.style.borderColor = 'var(--purple)';
var head = document.createElement('div');
head.className = 'mission-card-header';
var h3 = document.createElement('h3');
h3.style.color = '#c084fc';
h3.textContent = '🟣 Escenarios Duales Red vs Blue (' + pool.length + ')';
var btnInf = document.createElement('button');
btnInf.type = 'button';
btnInf.className = 'btn btn-xs btn-primary';
btnInf.textContent = '♾️ + Nuevo Escenario';
btnInf.onclick = function () { generateInfinitePurpleItem(); renderActiveModuleUI(); };
head.appendChild(h3);
head.appendChild(btnInf);
card.appendChild(head);
var sel = document.createElement('select');
sel.style.marginBottom = '0.6rem';
pool.forEach(function (item) {
var opt = document.createElement('option');
opt.value = item.id;
opt.textContent = (state.purpleCompleted[item.id] ? '✅ ' : '🟣 ') + item.id + ' · ' + item.title + ' (+' + item.xp + ' XP)';
if (item.id === sc.id) opt.selected = true;
sel.appendChild(opt);
});
sel.onchange = function () { state.activePurpleId = sel.value; renderActiveModuleUI(); };
card.appendChild(sel);
var redBox = document.createElement('div');
redBox.className = 'step-box';
redBox.style.borderLeft = '3px solid var(--red)';
var rCode = document.createElement('code');
rCode.textContent = '🗡️ Red: ' + sc.redCmd;
var rBtn = document.createElement('button');
rBtn.type = 'button';
rBtn.className = 'btn btn-xs btn-red';
rBtn.style.marginLeft = '0.5rem';
rBtn.textContent = '▶ Simular Ataque';
rBtn.onclick = function () {
appendCliLine('root@redteam:~# ' + sc.redCmd + '\n' + sc.redOut);
xrayLiveState = { tool: '🟣 Purple Dual', cmd: sc.redCmd, what: 'Red: ' + sc.xrayRed + ' | Blue: ' + sc.xrayBlue, next: 'Audita el log azul y elige la contramedida.' };
renderMasterXray();
};
redBox.appendChild(rCode);
redBox.appendChild(rBtn);
card.appendChild(redBox);
var blueBox = document.createElement('div');
blueBox.className = 'step-box';
blueBox.style.borderLeft = '3px solid var(--accent)';
var bBtn = document.createElement('button');
bBtn.type = 'button';
bBtn.className = 'btn btn-xs btn-primary';
bBtn.textContent = '🛡️ Auditar Telemetría Blue Team';
bBtn.onclick = function () { appendCliLine('analyst@siem:~$ ' + sc.blueCmd + '\n' + sc.blueOut); };
blueBox.appendChild(bBtn);
card.appendChild(blueBox);
var qBox = document.createElement('div');
qBox.className = 'step-box';
var qTitle = document.createElement('strong');
qTitle.style.display = 'block';
qTitle.style.marginBottom = '0.4rem';
qTitle.textContent = '❓ ' + sc.q;
qBox.appendChild(qTitle);
sc.opts.forEach(function (optText, oIdx) {
var ob = document.createElement('button');
ob.type = 'button';
ob.className = 'btn btn-sm';
ob.style.cssText = 'width:100%; margin-bottom:0.3rem; justify-content:flex-start; text-align:left;';
ob.textContent = '🔹 ' + optText;
ob.onclick = function () {
if (oIdx === sc.ans) {
var first = !state.purpleCompleted[sc.id];
state.purpleCompleted[sc.id] = true;
if (first) { state.xp += sc.xp; generateInfinitePurpleItem(); }
saveState();
updateTopHeaderUI();
playTone('success');
showToast('🟣 ¡Escenario Purple superado! +' + sc.xp + ' XP.');
renderActiveModuleUI();
} else {
playTone('critical');
showToast('❌ Respuesta incorrecta.');
}
};
qBox.appendChild(ob);
});
card.appendChild(qBox);
pane.appendChild(card);
var doneItems = pool.filter(function (x) { return !!state.purpleCompleted[x.id]; })
.map(function (x) { return { id: x.id, label: x.id + ' · ' + x.title }; });
renderCompletedArchiveSection(pane, '🏆 Escenarios Purple Completados', doneItems, function (id) {
state.activePurpleId = id;
renderActiveModuleUI();
});
}
/* ==================== 5. JUEGOS THM (TARJETAS VISUALES COMO TU FOTO 1) ==================== */
function renderThmGamesLeftPane(pane, topTitle) {
var pool = state.thmGamesPool || new Array();
if (topTitle) topTitle.textContent = 'Juegos & Misiones (Estilo THM · ' + pool.length + ' salas)';
if (state.activeThmGameId) {
var g = pool.find(function (x) { return x.id === state.activeThmGameId; }) || pool[0];
var isBooted = !!state.thmGamesBooted[g.id];
var isSolved = !!state.thmGamesCompleted[g.id];
var gDone = state.thmStepsDone[g.id] || new Array();
var allStepsDone = gDone.length >= g.steps.length;
var card = document.createElement('div');
card.className = 'mission-card';
card.style.borderColor = 'var(--purple)';
var backBtn = document.createElement('button');
backBtn.type = 'button';
backBtn.className = 'btn btn-xs';
backBtn.textContent = '⬅️ Volver a Tarjetas THM';
backBtn.onclick = function () { state.activeThmGameId = null; renderActiveModuleUI(); };
card.appendChild(backBtn);
var h3 = document.createElement('h3');
h3.style.margin = '0.5rem 0';
h3.textContent = g.icon + ' ' + g.title + ' (+' + g.xp + ' XP)';
card.appendChild(h3);
var story = document.createElement('div');
story.className = 'theory-box';
story.style.marginBottom = '0.5rem';
story.textContent = g.story + ' (Objetivo: ' + g.ip + ')';
card.appendChild(story);
var machBox = document.createElement('div');
machBox.className = 'step-box';
machBox.style.cssText = 'display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:0.4rem;';
var mStatus = document.createElement('span');
mStatus.textContent = isBooted ? '🟢 Máquina Encendida · IP: ' + g.ip : '⚪ Máquina Detenida';
machBox.appendChild(mStatus);
if (!isBooted) {
var bootBtn = document.createElement('button');
bootBtn.type = 'button';
bootBtn.className = 'btn btn-xs btn-green';
bootBtn.textContent = '🟢 Iniciar Máquina de Laboratorio';
bootBtn.onclick = function () { state.thmGamesBooted[g.id] = true; saveState(); appendCliLine('[Lab Orchestrator] Máquina activa en IP: ' + g.ip); renderActiveModuleUI(); };
machBox.appendChild(bootBtn);
}
card.appendChild(machBox);
g.steps.forEach(function (st, idx) {
var r = document.createElement('div');
r.className = 'cmd-table-row';
var c = document.createElement('code');
var unlocked = idx <= gDone.length;
c.textContent = gDone.includes(idx) ? '✅ ' + st.cmd : (unlocked ? '▶ ' + st.cmd : '🔒 Paso ' + (idx + 1) + ' bloqueado');
var d = document.createElement('span');
d.textContent = st.hint;
r.appendChild(c);
r.appendChild(d);
card.appendChild(r);
});
var fBox = document.createElement('div');
fBox.className = 'step-box';
fBox.style.opacity = allStepsDone ? '1' : '0.5';
if (isSolved) {
fBox.style.borderColor = 'var(--green)';
fBox.textContent = '🏆 ¡Misión completada! Bandera: ' + g.flag;
} else {
var row = document.createElement('div');
row.style.cssText = 'display:flex; gap:0.4rem;';
var inp = document.createElement('input');
inp.type = 'text';
inp.disabled = !allStepsDone;
inp.placeholder = allStepsDone ? 'Pega THM{...}' : '🔒 Completa todos los pasos arriba primero';
var btn = document.createElement('button');
btn.type = 'button';
btn.className = 'btn btn-sm btn-green';
btn.disabled = !allStepsDone;
btn.textContent = 'Enviar';
btn.onclick = function () {
if ((inp.value || '').trim().toLowerCase() === g.flag.toLowerCase()) {
state.thmGamesCompleted[g.id] = true;
state.xp += g.xp;
generateInfiniteThmGameItem();
saveState();
updateTopHeaderUI();
renderActiveModuleUI();
playTone('success');
showToast('🏆 ¡Sala superada! +' + g.xp + ' XP.');
} else {
playTone('critical');
showToast('❌ Bandera incorrecta.');
}
};
row.appendChild(inp);
row.appendChild(btn);
fBox.appendChild(row);
}
card.appendChild(fBox);
pane.appendChild(card);
var hintsBar = document.getElementById('cliKitHints');
if (hintsBar) {
hintsBar.innerHTML = '';
g.steps.forEach(function (s, i) {
if (i <= gDone.length) {
var sp = document.createElement('span');
sp.className = 'hint-tag' + (gDone.includes(i) ? ' done' : '');
sp.textContent = s.cmd;
hintsBar.appendChild(sp);
}
});
}
return;
}
var headerBar = document.createElement('div');
headerBar.className = 'thm-lane-header';
var hTitle = document.createElement('h3');
hTitle.style.color = '#7dd3fc';
hTitle.textContent = '🎮 Salas Prácticas Activas';
var btnInf = document.createElement('button');
btnInf.type = 'button';
btnInf.className = 'btn btn-xs btn-primary';
btnInf.textContent = '♾️ + Generar Nueva Sala';
btnInf.onclick = function () { generateInfiniteThmGameItem(); renderActiveModuleUI(); };
headerBar.appendChild(hTitle);
headerBar.appendChild(btnInf);
pane.appendChild(headerBar);
var grid = document.createElement('div');
grid.className = 'thm-cards-grid';
pool.filter(function (g) { return !state.thmGamesCompleted[g.id]; }).forEach(function (g) {
var card = document.createElement('div');
card.className = 'thm-card';
card.onclick = function () { state.activeThmGameId = g.id; renderActiveModuleUI(); };
var top = document.createElement('div');
top.className = 'thm-card-top';
var spDiff = document.createElement('span');
spDiff.textContent = g.diff + ' · ' + g.time;
var spXp = document.createElement('strong');
spXp.style.color = '#fbbf24';
spXp.textContent = '+' + g.xp + ' XP';
top.appendChild(spDiff);
top.appendChild(spXp);
var iconBox = document.createElement('div');
iconBox.className = 'thm-card-icon';
iconBox.textContent = g.icon;
var titleBox = document.createElement('div');
titleBox.className = 'thm-card-title';
titleBox.textContent = g.title;
var foot = document.createElement('div');
foot.className = 'thm-card-footer';
var tag = document.createElement('span');
tag.style.color = '#94a3b8';
tag.textContent = g.tag;
var playLbl = document.createElement('strong');
playLbl.style.color = '#38bdf8';
playLbl.textContent = 'Jugar ▶';
foot.appendChild(tag);
foot.appendChild(playLbl);
card.appendChild(top);
card.appendChild(iconBox);
card.appendChild(titleBox);
card.appendChild(foot);
grid.appendChild(card);
});
pane.appendChild(grid);
var doneGames = pool.filter(function (g) { return !!state.thmGamesCompleted[g.id]; })
.map(function (g) { return { id: g.id, label: g.title + ' (' + g.diff + ')' }; });
renderCompletedArchiveSection(pane, '🏆 Salas THM Completadas', doneGames, function (id) {
state.activeThmGameId = id;
renderActiveModuleUI();
});
}
/* ==================== 6. PROYECTOS PRÁCTICOS (PASOS BLOQUEADOS + ARCHIVO) ==================== */
function renderProjectsLeftPane(pane, topTitle) {
var pool = state.projectsPool || BASE_PROJECTS_10;
if (topTitle) topTitle.textContent = 'Proyectos Prácticos de Portafolio (' + pool.length + ')';
if (state.activeProjectId) {
var p = pool.find(function (x) { return x.id === state.activeProjectId; }) || pool[0];
var isDone = !!state.projectsCompleted[p.id];
var pDone = state.projectStepsDone[p.id] || new Array();
var steps = p.steps || new Array();
var allDone = pDone.length >= steps.length;
var card = document.createElement('div');
card.className = 'mission-card';
card.style.borderColor = 'var(--green)';
var back = document.createElement('button');
back.type = 'button';
back.className = 'btn btn-xs';
back.textContent = '⬅️ Volver a Proyectos';
back.onclick = function () { state.activeProjectId = null; renderActiveModuleUI(); };
card.appendChild(back);
var h3 = document.createElement('h3');
h3.style.margin = '0.5rem 0';
h3.textContent = p.icon + ' ' + p.title + ' (+' + p.xp + ' XP)';
card.appendChild(h3);
var mot = document.createElement('div');
mot.className = 'theory-box';
mot.textContent = '🎯 Por qué se realiza: ' + p.motive + ' | Herramientas: ' + p.tools;
card.appendChild(mot);
steps.forEach(function (st, idx) {
var r = document.createElement('div');
r.className = 'cmd-table-row';
var c = document.createElement('code');
var unlocked = idx <= pDone.length;
c.textContent = pDone.includes(idx) ? '✅ ' + st.cmd : (unlocked ? '▶ ' + st.cmd : '🔒 Paso ' + (idx + 1) + ' bloqueado');
var d = document.createElement('span');
d.textContent = st.xray;
r.appendChild(c);
r.appendChild(d);
card.appendChild(r);
});
var evalBox = document.createElement('div');
evalBox.className = 'step-box';
evalBox.style.opacity = allDone ? '1' : '0.5';
if (isDone) {
evalBox.style.borderColor = 'var(--green)';
evalBox.textContent = '🏆 Proyecto aprobado en Portafolio / CV.';
} else {
var ta = document.createElement('textarea');
ta.rows = 3;
ta.disabled = !allDone;
ta.placeholder = allDone ? 'Escribe tus conclusiones técnicas (mín. 40 caracteres)...' : '🔒 Ejecuta todos los pasos del proyecto en consola primero';
ta.style.marginBottom = '0.4rem';
var btn = document.createElement('button');
btn.type = 'button';
btn.className = 'btn btn-sm btn-green';
btn.disabled = !allDone;
btn.textContent = '✅ Calificar y Guardar en Portafolio';
btn.onclick = function () {
var txt = (ta.value || '').trim();
if (txt.length < 40) { playTone('critical'); showToast('⚠️ Redacta al menos 40 caracteres.'); return; }
state.projectsCompleted[p.id] = true;
state.projectNotes[p.id] = txt;
state.xp += p.xp;
generateInfiniteProjectItem();
saveState();
updateTopHeaderUI();
renderActiveModuleUI();
playTone('success');
showToast('🏆 ¡Proyecto añadido a tu Portafolio!');
};
evalBox.appendChild(ta);
evalBox.appendChild(btn);
}
card.appendChild(evalBox);
pane.appendChild(card);
var hintsBar = document.getElementById('cliKitHints');
if (hintsBar) {
hintsBar.innerHTML = '';
steps.forEach(function (s, i) {
if (i <= pDone.length) {
var sp = document.createElement('span');
sp.className = 'hint-tag' + (pDone.includes(i) ? ' done' : '');
sp.textContent = s.cmd;
hintsBar.appendChild(sp);
}
});
}
return;
}
var listCard = document.createElement('div');
listCard.className = 'mission-card';
var head = document.createElement('div');
head.className = 'mission-card-header';
var title = document.createElement('h3');
title.textContent = '🛠️ Proyectos Activos (' + pool.length + ')';
var btnInf = document.createElement('button');
btnInf.type = 'button';
btnInf.className = 'btn btn-xs btn-green';
btnInf.textContent = '♾️ + Generar Proyecto';
btnInf.onclick = function () { generateInfiniteProjectItem(); renderActiveModuleUI(); };
head.appendChild(title);
head.appendChild(btnInf);
listCard.appendChild(head);
pool.filter(function (p) { return !state.projectsCompleted[p.id]; }).forEach(function (p) {
var box = document.createElement('div');
box.className = 'step-box';
box.style.cursor = 'pointer';
box.onclick = function () { state.activeProjectId = p.id; renderActiveModuleUI(); };
var top = document.createElement('div');
top.style.cssText = 'display:flex; justify-content:space-between; align-items:center;';
var t = document.createElement('strong');
t.textContent = p.icon + ' ' + p.title;
var b = document.createElement('span');
b.className = 'badge badge-green';
b.textContent = p.diff + ' · +' + p.xp + ' XP';
top.appendChild(t);
top.appendChild(b);
box.appendChild(top);
listCard.appendChild(box);
});
pane.appendChild(listCard);
var doneProj = pool.filter(function (p) { return !!state.projectsCompleted[p.id]; })
.map(function (p) { return { id: p.id, label: p.title }; });
renderCompletedArchiveSection(pane, '🏆 Proyectos Completados en Portafolio', doneProj, function (id) {
state.activeProjectId = id;
renderActiveModuleUI();
});
}
/* ==================== 7. 7 LABS ESPECIALIZADOS (TARJETAS ESTILO THM) ==================== */
function renderSpecializedLabsLeftPane(pane, topTitle) {
var curKey = state.activeSpecLab || 'honeypot';
var meta = SPEC_LABS_META[curKey] || SPEC_LABS_META.honeypot;
var list = state.specExercisesPool[curKey] || new Array();
if (topTitle) topTitle.textContent = '7 Labs Especializados · ' + meta.badge;
var navCard = document.createElement('div');
navCard.className = 'mission-card';
var topRow = document.createElement('div');
topRow.style.cssText = 'display:flex; gap:0.4rem; flex-wrap:wrap;';
var selLab = document.createElement('select');
selLab.style.flex = '1';
Object.keys(SPEC_LABS_META).forEach(function (k) {
var opt = document.createElement('option');
opt.value = k;
opt.textContent = SPEC_LABS_META[k].badge + ' — ' + SPEC_LABS_META[k].title;
if (k === curKey) opt.selected = true;
selLab.appendChild(opt);
});
selLab.onchange = function () { state.activeSpecLab = selLab.value; state.activeSpecExId = null; renderActiveModuleUI(); };
var btnInf = document.createElement('button');
btnInf.type = 'button';
btnInf.className = 'btn btn-sm btn-primary';
btnInf.textContent = '♾️ + Generar Ejercicio';
btnInf.onclick = function () { generateInfiniteSpecLabItem(curKey); renderActiveModuleUI(); };
topRow.appendChild(selLab);
topRow.appendChild(btnInf);
navCard.appendChild(topRow);
pane.appendChild(navCard);
if (state.activeSpecExId) {
var ex = list.find(function (x) { return x.id === state.activeSpecExId; }) || list[0];
var card = document.createElement('div');
card.className = 'mission-card';
card.style.borderColor = 'var(--accent)';
var back = document.createElement('button');
back.type = 'button';
back.className = 'btn btn-xs';
back.textContent = '⬅️ Volver a Tarjetas del Lab';
back.onclick = function () { state.activeSpecExId = null; renderActiveModuleUI(); };
card.appendChild(back);
var h3 = document.createElement('h3');
h3.style.margin = '0.5rem 0';
h3.textContent = meta.icon + ' ' + ex.title + ' (+' + ex.xp + ' XP)';
card.appendChild(h3);
var ctxBox = document.createElement('div');
ctxBox.className = 'theory-box';
ctxBox.style.marginBottom = '0.5rem';
ctxBox.textContent = '📋 Contexto (' + ex.diff + '): ' + ex.ctx;
card.appendChild(ctxBox);
var cmdBox = document.createElement('div');
cmdBox.className = 'step-box';
var cCode = document.createElement('code');
cCode.textContent = '$ ' + ex.cmd;
var cBtn = document.createElement('button');
cBtn.type = 'button';
cBtn.className = 'btn btn-xs btn-primary';
cBtn.style.marginLeft = '0.5rem';
cBtn.textContent = '▶ Ejecutar en Consola';
cBtn.onclick = function () { appendCliLine('lab@spec:~$ ' + ex.cmd + '\n' + ex.out); };
cmdBox.appendChild(cCode);
cmdBox.appendChild(cBtn);
card.appendChild(cmdBox);
var qBox = document.createElement('div');
qBox.className = 'step-box';
var qT = document.createElement('strong');
qT.style.display = 'block';
qT.style.marginBottom = '0.35rem';
qT.textContent = '❓ ' + ex.q;
qBox.appendChild(qT);
ex.opts.forEach(function (oTxt, idx) {
var b = document.createElement('button');
b.type = 'button';
b.className = 'btn btn-sm';
b.style.cssText = 'width:100%; margin-bottom:0.3rem; justify-content:flex-start; text-align:left;';
b.textContent = '🔹 ' + oTxt;
b.onclick = function () {
if (idx === ex.ans) {
var first = !state.specCompleted[ex.id];
state.specCompleted[ex.id] = true;
if (first) { state.xp += ex.xp; generateInfiniteSpecLabItem(curKey); }
state.activeSpecExId = null;
saveState();
updateTopHeaderUI();
playTone('success');
showToast('✅ ¡Ejercicio completado! +' + ex.xp + ' XP.');
renderActiveModuleUI();
} else {
playTone('critical');
showToast('❌ Respuesta incorrecta.');
}
};
qBox.appendChild(b);
});
card.appendChild(qBox);
pane.appendChild(card);
return;
}
// Grid de tarjetas estilo TryHackMe
var grid = document.createElement('div');
grid.className = 'thm-cards-grid';
list.filter(function (x) { return !state.specCompleted[x.id]; }).forEach(function (ex) {
var card = document.createElement('div');
card.className = 'thm-card';
card.onclick = function () { state.activeSpecExId = ex.id; renderActiveModuleUI(); };
var top = document.createElement('div');
top.className = 'thm-card-top';
var spD = document.createElement('span');
spD.textContent = ex.diff + ' · ' + (ex.time || '20 min');
var spX = document.createElement('strong');
spX.style.color = '#fbbf24';
spX.textContent = '+' + ex.xp + ' XP';
top.appendChild(spD);
top.appendChild(spX);
var ic = document.createElement('div');
ic.className = 'thm-card-icon';
ic.textContent = meta.icon;
var tt = document.createElement('div');
tt.className = 'thm-card-title';
tt.textContent = ex.title;
var ft = document.createElement('div');
ft.className = 'thm-card-footer';
var tg = document.createElement('span');
tg.style.color = '#94a3b8';
tg.textContent = ex.id;
var pl = document.createElement('strong');
pl.style.color = '#38bdf8';
pl.textContent = 'Entrar ▶';
ft.appendChild(tg);
ft.appendChild(pl);
card.appendChild(top);
card.appendChild(ic);
card.appendChild(tt);
card.appendChild(ft);
grid.appendChild(card);
});
pane.appendChild(grid);
var doneLabs = list.filter(function (x) { return !!state.specCompleted[x.id]; })
.map(function (x) { return { id: x.id, label: x.title + ' (' + x.diff + ')' }; });
renderCompletedArchiveSection(pane, '🏆 Ejercicios Completados en este Lab', doneLabs, function (id) {
state.activeSpecExId = id;
renderActiveModuleUI();
});
}
/* ==================== 8. LABORATORIO DE MALWARE ==================== */
function renderMalwareLeftPane(pane, topTitle) {
var pool = state.malwarePool || BASE_MALWARE_10;
var mw = pool.find(function (c) { return c.id === state.activeMalwareId; }) || pool[0];
if (topTitle) topTitle.textContent = 'Malware Lab · ' + mw.name + ' (' + pool.length + ' muestras)';
var card = document.createElement('div');
card.className = 'mission-card';
card.style.borderColor = 'var(--purple)';
var topRow = document.createElement('div');
topRow.style.cssText = 'display:flex; gap:0.4rem; margin-bottom:0.6rem; flex-wrap:wrap;';
var sel = document.createElement('select');
sel.style.flex = '1';
pool.forEach(function (m) {
var opt = document.createElement('option');
opt.value = m.id;
opt.textContent = (state.malwareVerified[m.id] ? '✅ ' : '🦠 ') + m.id + ' · ' + m.name + ' (' + m.diff + ')';
if (m.id === mw.id) opt.selected = true;
sel.appendChild(opt);
});
sel.onchange = function () { state.activeMalwareId = sel.value; renderActiveModuleUI(); renderMasterXray(); };
var btnInf = document.createElement('button');
btnInf.type = 'button';
btnInf.className = 'btn btn-sm btn-primary';
btnInf.textContent = '♾️ + Nueva Muestra';
btnInf.onclick = function () { generateInfiniteMalwareItem(); renderActiveModuleUI(); renderMasterXray(); };
topRow.appendChild(sel);
topRow.appendChild(btnInf);
card.appendChild(topRow);
var info = document.createElement('div');
info.className = 'theory-box';
info.textContent = '📋 Contexto Forense (' + mw.family + '): ' + mw.ctx;
card.appendChild(info);
var metaBox = document.createElement('div');
metaBox.className = 'step-box';
metaBox.style.fontFamily = 'var(--font-mono)';
metaBox.style.fontSize = '0.74rem';
metaBox.textContent = 'SHA256: ' + mw.sha256 + '\nMutex: ' + mw.mutex + ' | C2 Endpoint: ' + mw.c2;
card.appendChild(metaBox);
var vBox = document.createElement('div');
vBox.className = 'step-box';
if (state.malwareVerified[mw.id]) {
vBox.style.borderColor = 'var(--green)';
vBox.textContent = '✅ Informe técnico de malware verificado (+180 XP).';
} else {
var inp = document.createElement('input');
inp.type = 'text';
inp.placeholder = 'Escribe el Mutex o IP:Puerto C2 detectado...';
inp.style.marginBottom = '0.4rem';
var btn = document.createElement('button');
btn.type = 'button';
btn.className = 'btn btn-sm btn-green';
btn.textContent = '✅ Verificar Informe Malware';
btn.onclick = function () {
var v = (inp.value || '').trim().toLowerCase();
if (v && (mw.mutex.toLowerCase().includes(v) || mw.c2.toLowerCase().includes(v))) {
state.malwareVerified[mw.id] = true;
state.xp += 180;
generateInfiniteMalwareItem();
saveState();
updateTopHeaderUI();
renderActiveModuleUI();
playTone('success');
showToast('🦠 ¡Informe verificado! +180 XP.');
} else {
playTone('critical');
showToast('❌ Indicador incorrecto.');
}
};
vBox.appendChild(inp);
vBox.appendChild(btn);
}
card.appendChild(vBox);
pane.appendChild(card);
var doneMw = pool.filter(function (m) { return !!state.malwareVerified[m.id]; })
.map(function (m) { return { id: m.id, label: m.name + ' (' + m.family + ')' }; });
renderCompletedArchiveSection(pane, '🏆 Muestras de Malware Analizadas', doneMw, function (id) {
state.activeMalwareId = id;
renderActiveModuleUI();
});
}
/* ==================== MODALES TRANSVERSALES COMPLETOS ==================== */
function openUniversalModal() {
var back = document.getElementById('universalModalBackdrop');
var card = document.getElementById('universalModalCard');
if (!back || !card) return document.createElement('div');
card.innerHTML = '';
card.style.maxWidth = '860px';
card.style.borderColor = 'var(--accent)';
back.classList.add('open');
return card;
}
function closeUniversalModal() {
var back = document.getElementById('universalModalBackdrop');
if (back) back.classList.remove('open');
}
function makeModalHeader(card, titleText) {
var head = document.createElement('div');
head.className = 'mission-card-header';
var h3 = document.createElement('h3');
h3.textContent = titleText;
var closeB = document.createElement('button');
closeB.type = 'button';
closeB.className = 'btn btn-xs';
closeB.textContent = '✕';
closeB.onclick = closeUniversalModal;
head.appendChild(h3);
head.appendChild(closeB);
card.appendChild(head);
}
/* CHULETA TÁCTICA COMPLETA CON BUSCADOR */
function openCheatsheetModal() {
var card = openUniversalModal();
makeModalHeader(card, '📘 Chuleta Táctica Completa (Red Team, Blue Team, Cloud & IA)');
var searchInp = document.createElement('input');
searchInp.type = 'text';
searchInp.placeholder = '🔍 Buscar comando o técnica (ej. nmap, sqlmap, sysmon, kql, jwt)...';
searchInp.style.marginBottom = '0.65rem';
card.appendChild(searchInp);
var listWrap = document.createElement('div');
card.appendChild(listWrap);
function renderFilteredCheat(q) {
listWrap.innerHTML = '';
var term = (q || '').toLowerCase();
(CHEATSHEET_FULL_DB || new Array()).forEach(function (sec) {
var matches = sec.items.filter(function (it) {
return !term || it.cmd.toLowerCase().includes(term) || it.desc.toLowerCase().includes(term) || sec.cat.toLowerCase().includes(term);
});
if (!matches.length) return;
var box = document.createElement('div');
box.className = 'step-box';
var h = document.createElement('strong');
h.style.color = sec.color;
h.textContent = sec.cat;
box.appendChild(h);
matches.forEach(function (it) {
var r = document.createElement('div');
r.className = 'cmd-table-row';
var c = document.createElement('code');
c.textContent = it.cmd;
var d = document.createElement('span');
d.textContent = it.desc;
r.appendChild(c);
r.appendChild(d);
box.appendChild(r);
});
listWrap.appendChild(box);
});
}
searchInp.oninput = function () { renderFilteredCheat(searchInp.value); };
renderFilteredCheat('');
}
/* SIMULADOR DE ENTREVISTA TÉCNICA INTERACTIVO */
var activeInterviewIdx = 0;
function openInterviewModal() {
var card = openUniversalModal();
makeModalHeader(card, '🎤 Simulador de Entrevista Técnica (Puntuación: ' + (state.interviewScore || 0) + ' pts)');
var qObj = INTERVIEW_QUESTIONS_DB[activeInterviewIdx] || INTERVIEW_QUESTIONS_DB[0];
var sel = document.createElement('select');
sel.style.marginBottom = '0.55rem';
INTERVIEW_QUESTIONS_DB.forEach(function (item, idx) {
var opt = document.createElement('option');
opt.value = String(idx);
opt.textContent = (state.interviewAnswered[item.id] ? '✅ ' : '🎤 ') + '[' + item.role + '] Pregunta #' + (idx + 1);
if (idx === activeInterviewIdx) opt.selected = true;
sel.appendChild(opt);
});
sel.onchange = function () { activeInterviewIdx = parseInt(sel.value, 10) || 0; openInterviewModal(); };
card.appendChild(sel);
var qBox = document.createElement('div');
qBox.className = 'theory-box';
qBox.textContent = '👔 Reclutador (' + qObj.role + '): "' + qObj.q + '"';
card.appendChild(qBox);
var ta = document.createElement('textarea');
ta.rows = 3;
ta.placeholder = 'Escribe tu respuesta técnica detallada...';
ta.style.margin = '0.55rem 0';
card.appendChild(ta);
var fb = document.createElement('div');
fb.style.marginBottom = '0.5rem';
card.appendChild(fb);
var btn = document.createElement('button');
btn.type = 'button';
btn.className = 'btn btn-sm btn-green';
btn.textContent = '✅ Evaluar Respuesta Técnica';
btn.onclick = function () {
var ansLow = ta.value.trim().toLowerCase();
var hits = qObj.keys.filter(function (k) { return ansLow.includes(k); }).length;
if (ansLow.length >= 25 && hits >= 2) {
if (!state.interviewAnswered[qObj.id]) {
state.interviewAnswered[qObj.id] = true;
state.interviewScore += 20;
state.xp += 80;
saveState();
updateTopHeaderUI();
}
fb.style.color = '#4ade80';
fb.textContent = '✅ ¡Aprobado! Detectados ' + hits + ' conceptos clave. Respuesta modelo: ' + qObj.sample;
playTone('success');
} else {
fb.style.color = '#f87171';
fb.textContent = '❌ Respuesta incompleta. Incluye términos técnicos clave como: ' + qObj.keys.slice(0, 4).join(', ') + '.';
playTone('critical');
}
};
card.appendChild(btn);
}
/* PERFIL CARRERA SOC RPG (CONTRATOS ESCALABLES & CERTIFICACIONES DE ALTO VALOR) */
function openCareerProfileModal() {
var card = openUniversalModal();
var c = state.career;
var rank = getRankInfo();
makeModalHeader(card, '🏢 Carrera SOC RPG · ' + c.role + ' (' + formatCop(c.salaryCop) + '/mes)');
var stats = document.createElement('div');
stats.className = 'theory-box';
stats.textContent = 'Saldo Banco: ' + formatCop(c.bankCop) + ' · Reputación: ' + c.reputation + '/100 · Nivel Actual: ' + rank.level + ' · Turnos trabajados: ' + c.shiftsWorked;
card.appendChild(stats);
if (c.canCollectPay) {
var payBtn = document.createElement('button');
payBtn.type = 'button';
payBtn.className = 'btn btn-sm btn-green';
payBtn.style.marginTop = '0.5rem';
payBtn.textContent = '💵 Cobrar Nómina de Turno (+' + formatCop(c.salaryCop) + ')';
payBtn.onclick = function () { c.bankCop += c.salaryCop; c.canCollectPay = false; saveState(); openCareerProfileModal(); showToast('💵 Nómina abonada.'); };
card.appendChild(payBtn);
}
var b2bBox = document.createElement('div');
b2bBox.className = 'step-box';
var b2bT = document.createElement('strong');
b2bT.textContent = '🤝 Licitaciones Empresariales B2B (Se desbloquean al subir Nivel y Reputación):';
b2bBox.appendChild(b2bT);
(c.tenders || new Array()).forEach(function (t) {
var canSign = c.reputation >= t.minRep && rank.level >= (t.minLvl || 1);
var row = document.createElement('div');
row.style.cssText = 'display:flex; justify-content:space-between; align-items:center; margin-top:0.4rem; padding:0.45rem; background:#050811; border-radius:6px; gap:0.4rem;';
var info = document.createElement('span');
info.style.fontSize = '0.76rem';
info.textContent = '🏢 ' + t.company + ' (+' + formatCop(t.retainerCop) + '/mes · Req. Nivel ' + (t.minLvl || 1) + ' y Rep ' + t.minRep + ')';
var btn = document.createElement('button');
btn.type = 'button';
btn.className = 'btn btn-xs btn-green';
btn.disabled = !canSign;
btn.textContent = canSign ? '✍️ Firmar Contrato' : '🔒 Nvl ' + (t.minLvl || 1) + ' / Rep ' + t.minRep;
btn.onclick = function () {
c.clients.push({ name: t.company, sector: t.sector, tier: t.tier });
c.salaryCop += t.retainerCop;
c.bankCop += t.bonusCop;
c.tenders = c.tenders.filter(function (x) { return x.id !== t.id; });
saveState();
openCareerProfileModal();
renderActiveModuleUI();
showToast('🤝 ¡Contrato firmado con ' + t.company + '!');
};
row.appendChild(info);
row.appendChild(btn);
b2bBox.appendChild(row);
});
card.appendChild(b2bBox);
var certBox = document.createElement('div');
certBox.className = 'step-box';
var certT = document.createElement('strong');
certT.textContent = '🎓 Certificaciones Oficiales Élite (Exigen ahorro real, turnos y reputación):';
certBox.appendChild(certT);
CERTIFICATIONS_DB.forEach(function (cert) {
var owned = (c.certifications || new Array()).includes(cert.id);
var eligible = !owned && c.bankCop >= cert.price && c.shiftsWorked >= (cert.minShifts || 1);
var row = document.createElement('div');
row.style.cssText = 'display:flex; justify-content:space-between; align-items:center; margin-top:0.4rem; padding:0.4rem; background:#050811; border-radius:6px;';
var lbl = document.createElement('span');
lbl.style.fontSize = '0.76rem';
lbl.textContent = (owned ? '✅ ' : '') + cert.name + ' · Costo: ' + formatCop(cert.price) + ' (Req. ' + (cert.minShifts || 1) + ' turnos · +' + formatCop(cert.raise) + '/mes)';
var btn = document.createElement('button');
btn.type = 'button';
btn.className = 'btn btn-xs btn-primary';
btn.disabled = !eligible;
btn.textContent = owned ? 'Certificado' : (eligible ? 'Presentar Examen' : '🔒 Bloqueado');
btn.onclick = function () {
c.bankCop -= cert.price;
c.certifications.push(cert.id);
c.salaryCop += cert.raise;
saveState();
openCareerProfileModal();
playTone('success');
showToast('🏅 ¡Certificación ' + cert.name + ' aprobada!');
};
row.appendChild(lbl);
row.appendChild(btn);
certBox.appendChild(row);
});
card.appendChild(certBox);
}
/* RESTO DE MODALES (TALLER INFORMES, GUÍA, CUADERNO, PORTAFOLIO, RUTA, LOGROS, RADAR, RELEVO) */
function openWorkshopModal() {
var card = openUniversalModal();
makeModalHeader(card, '📝 Taller Guiado de Informes Ejecutivos (Rúbrica 0–10)');
var snap = getActiveIocSnapshot();
var rawBox = document.createElement('div');
rawBox.className = 'theory-box';
rawBox.style.marginBottom = '0.65rem';
rawBox.textContent = '📌 Datos Crudos del Caso (' + snap.source + '): IP=' + snap.ip + ' | Dominio=' + snap.domain;
card.appendChild(rawBox);
var secs = ['1️⃣ Resumen Ejecutivo', '2️⃣ Evidencia Técnica (IPs y Comandos)', '3️⃣ Impacto y Severidad', '4️⃣ Remediación SOAR'];
secs.forEach(function (lbl, idx) {
var st = document.createElement('strong');
st.style.cssText = 'font-size:0.78rem; color:#7dd3fc; display:block; margin-top:0.35rem;';
st.textContent = lbl;
var ta = document.createElement('textarea');
ta.id = 'wsRep' + idx;
ta.rows = 2;
card.appendChild(st);
card.appendChild(ta);
});
var fb = document.createElement('div');
fb.style.margin = '0.45rem 0';
card.appendChild(fb);
var btn = document.createElement('button');
btn.type = 'button';
btn.className = 'btn btn-sm btn-green';
btn.textContent = '✅ Calificar Informe (Mín. 7/10)';
btn.onclick = function () {
var score = 0;
for (var i = 0; i < 4; i++) {
var v = (document.getElementById('wsRep' + i)?.value || '').trim();
if (v.length >= 20) score += 2.5;
}
if (score >= 7) {
fb.style.color = '#4ade80';
fb.textContent = '✅ ¡Informe Aprobado (' + score + '/10)! +50 XP.';
state.xp += 50;
saveState();
updateTopHeaderUI();
playTone('success');
} else {
fb.style.color = '#f87171';
fb.textContent = '❌ Nota ' + score + '/10. Completa las 4 secciones con detalle técnico.';
}
};
card.appendChild(btn);
}
function openStudyGuideModal() {
var card = openUniversalModal();
makeModalHeader(card, '📖 Guía de Estudio Estructurada (Plan 4 Semanas)');
STUDY_GUIDE_4_WEEKS.forEach(function (w) {
var box = document.createElement('div');
box.className = 'step-box';
box.style.borderLeft = '4px solid ' + w.color;
var h = document.createElement('strong');
h.style.color = w.color;
h.textContent = w.week;
var p = document.createElement('p');
p.style.cssText = 'font-size:0.8rem; margin-top:0.25rem;';
p.textContent = w.desc;
box.appendChild(h);
box.appendChild(p);
card.appendChild(box);
});
}
function openSolvedBookModal() {
var card = openUniversalModal();
makeModalHeader(card, '📚 Cuaderno de Casos & Reglas Sigma');
var snap = getActiveIocSnapshot();
var pre = document.createElement('pre');
pre.className = 'terminal-screen';
pre.style.height = '120px';
pre.textContent = 'title: Deteccion_' + snap.ip.split('.').join('_') + '\ndetection:\n  selection:\n    DestinationIp: "' + snap.ip + '"\n  condition: selection';
card.appendChild(pre);
}
function openPortfolioModal() {
var card = openUniversalModal();
makeModalHeader(card, '📄 Generador de Portafolio & CV Técnico');
var rank = getRankInfo();
var box = document.createElement('div');
box.className = 'theory-box';
box.textContent = '👤 Perfil: ' + rank.title + ' (' + state.xp + ' XP) | Casos SOC: ' + (state.solvedCases || new Array()).length + ' | Proyectos: ' + Object.keys(state.projectsCompleted || {}).length;
card.appendChild(box);
}
function openOsintModal() {
var card = openUniversalModal();
makeModalHeader(card, '🧰 Arsenal OSINT & Threat Intelligence');
var snap = getActiveIocSnapshot();
var inp = document.createElement('input');
inp.type = 'text';
inp.value = snap.ioc;
inp.style.marginBottom = '0.5rem';
card.appendChild(inp);
var out = document.createElement('pre');
out.className = 'terminal-screen';
out.style.height = '85px';
out.style.marginBottom = '0.6rem';
out.textContent = 'Consulta cualquier plataforma OSINT abajo:';
card.appendChild(out);
OSINT_ARSENAL_DB.forEach(function (cat) {
var sec = document.createElement('div');
sec.className = 'step-box';
var st = document.createElement('strong');
st.style.color = cat.color;
st.textContent = cat.cat;
sec.appendChild(st);
cat.tools.forEach(function (t) {
var row = document.createElement('div');
row.style.cssText = 'display:flex; justify-content:space-between; align-items:center; margin-top:0.35rem;';
var desc = document.createElement('span');
desc.style.fontSize = '0.75rem';
desc.textContent = t.name + ': ' + t.use;
var btn = document.createElement('button');
btn.type = 'button';
btn.className = 'btn btn-xs btn-primary';
btn.textContent = '🔍 Consultar';
btn.onclick = function () {
var isPriv = /^(10.|192.168.|127.)/.test(inp.value.trim());
out.textContent = '[' + t.name + '] ' + (isPriv ? '🟢 LIMPIO / INTERNO' : '🔴 REPORTADO / MALICIOSO (94%)') + '\n' + t.ex;
};
row.appendChild(desc);
row.appendChild(btn);
sec.appendChild(row);
});
card.appendChild(sec);
});
}
function openRoadmapModal() {
var card = openUniversalModal();
makeModalHeader(card, '🗺️ Ruta de Estudio Guiada');
ROADMAP_STAGES_DB.forEach(function (st) {
var box = document.createElement('div');
box.className = 'step-box';
var t = document.createElement('strong');
t.style.color = st.color;
t.textContent = st.title;
box.appendChild(t);
st.items.forEach(function (it) {
var r = document.createElement('div');
r.style.cssText = 'display:flex; justify-content:space-between; align-items:center; margin-top:0.35rem;';
var lbl = document.createElement('span');
lbl.textContent = (state.roadmapChecks[it.id] ? '✅ ' : '📌 ') + it.text;
var go = document.createElement('button');
go.type = 'button';
go.className = 'btn btn-xs btn-primary';
go.textContent = '⏱️ Iniciar (' + it.mins + ' min)';
go.onclick = function () {
state.roadmapChecks[it.id] = true;
saveState();
closeUniversalModal();
if (it.mod === 'guide') openStudyGuideModal();
else switchModule(it.mod);
};
r.appendChild(lbl);
r.appendChild(go);
box.appendChild(r);
});
card.appendChild(box);
});
}
function openAdminModal() {
var card = openUniversalModal();
makeModalHeader(card, state.roadmapStrictLock ? '🔒 Candado de Disciplina Activo' : '🔓 Modo Libre Activado');
if (state.roadmapStrictLock) {
var inp = document.createElement('input');
inp.type = 'password';
inp.placeholder = 'Contraseña Admin (admin)';
inp.style.marginBottom = '0.5rem';
card.appendChild(inp);
var btn = document.createElement('button');
btn.type = 'button';
btn.className = 'btn btn-sm btn-green';
btn.textContent = '🔓 Desbloquear';
btn.onclick = function () {
if (inp.value === state.adminCreds.pass) {
state.roadmapStrictLock = false;
saveState();
updateTopHeaderUI();
closeUniversalModal();
showToast('🔓 Candado desbloqueado.');
} else showToast('❌ Contraseña incorrecta.');
};
card.appendChild(btn);
} else {
var btnL = document.createElement('button');
btnL.type = 'button';
btnL.className = 'btn btn-sm btn-red';
btnL.textContent = '🔒 Activar Bloqueo';
btnL.onclick = function () { state.roadmapStrictLock = true; saveState(); updateTopHeaderUI(); closeUniversalModal(); };
card.appendChild(btnL);
}
}
function openAchievementsModal() {
var card = openUniversalModal();
var unlocked = BADGES_28_DB.filter(function (b) { return b.ok(state); }).length;
makeModalHeader(card, '🏅 Muro de Logros (' + unlocked + '/' + BADGES_28_DB.length + ')');
BADGES_28_DB.forEach(function (b) {
var ok = b.ok(state);
var r = document.createElement('div');
r.className = 'step-box';
r.style.opacity = ok ? '1' : '0.45';
r.textContent = (ok ? '✅ ' : '🔒 ') + b.icon + ' [' + b.cat + '] ' + b.title + ' — ' + b.desc;
card.appendChild(r);
});
}
function openRadarModal() { openAchievementsModal(); }
function openHandoverModal() {
var card = openUniversalModal();
makeModalHeader(card, '📋 Historial de Actas de Entrega de Turno');
var hist = state.handoverHistory || new Array();
if (!hist.length) {
card.appendChild(document.createTextNode('Aún no has entregado turnos. Inicia una guardia arriba y pulsa "📋 Entregar Turno".'));
return;
}
hist.forEach(function (h) {
var box = document.createElement('div');
box.className = 'step-box';
box.textContent = '[' + h.date + '] Realizado: ' + h.done + ' | Pendiente: ' + h.pending;
card.appendChild(box);
});
}
function openCommandPalette() { toggleModulesDrawer(true); }
function openTimeUpModal() { showToast('⏱️ Bloque de estudio activo.'); }
/* ==================== NOTEPAD & CHAT FLOTANTES ==================== */
function toggleNotepadDrawer(force) {
var d = document.getElementById('notepadDrawer');
if (!d) return;
var show = typeof force === 'boolean' ? force : d.style.display === 'none';
d.style.display = show ? 'block' : 'none';
if (show) {
document.getElementById('padIocs').value = state.notepad.iocs || '';
document.getElementById('padCmds').value = state.notepad.cmds || '';
document.getElementById('padNotes').value = state.notepad.findings || '';
}
}
function saveNotepadFields() {
state.notepad.iocs = document.getElementById('padIocs')?.value || '';
state.notepad.cmds = document.getElementById('padCmds')?.value || '';
state.notepad.findings = document.getElementById('padNotes')?.value || '';
saveState();
}
function captureConsoleToNotepad() {
var txt = document.getElementById('cliOutputScreen')?.textContent || '';
state.notepad.cmds = (state.notepad.cmds ? state.notepad.cmds + '\n' : '') + txt.trim().split('\n').slice(-5).join('\n');
saveState();
toggleNotepadDrawer(true);
}
function toggleChatDrawer(force) {
var d = document.getElementById('chatDrawer');
if (!d) return;
var show = typeof force === 'boolean' ? force : d.style.display === 'none';
d.style.display = show ? 'block' : 'none';
if (show) renderChatMessages();
}
function renderChatMessages() {
var box = document.getElementById('chatMessagesBox');
if (!box) return;
box.innerHTML = '';
(state.chatHistory || new Array()).forEach(function (m) {
var div = document.createElement('div');
div.className = 'chat-msg';
div.textContent = '[' + m.time + '] ' + m.sender + ': ' + m.text;
box.appendChild(div);
});
box.scrollTop = box.scrollHeight;
}
function askTeamHint() {
var snap = getActiveIocSnapshot();
state.chatHistory.push({ sender: 'Valeria (Mentora L2)', time: 'Ahora', text: 'Para ' + snap.source + ', revisa el indicador ' + snap.ioc + ' en consola y contrasta en 🧰 OSINT.' });
saveState();
renderChatMessages();
}
function sendChatText() {
var inp = document.getElementById('chatTextInput');
var val = (inp ? inp.value : '').trim();
if (!val) return;
inp.value = '';
state.chatHistory.push({ sender: 'Tú', time: 'Ahora', text: val });
state.chatHistory.push({ sender: 'Carlos (Red Team)', time: 'Ahora', text: 'Recibido. Revisa el panel X-Ray inferior derecho.' });
saveState();
renderChatMessages();
}
/* ==================== ARRANQUE DE LA APLICACIÓN ==================== */
window.addEventListener('DOMContentLoaded', function () {
loadState();
setupPaneResizer();
setupTabAutocomplete();
updateTopHeaderUI();
switchModule(state.activeModule || 'siem');
var modalBack = document.getElementById('universalModalBackdrop');
if (modalBack) {
modalBack.addEventListener('click', function (e) {
if (e.target === modalBack) closeUniversalModal();
});
}
document.addEventListener('keydown', function (e) {
if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
e.preventDefault();
toggleModulesDrawer();
}
});
});