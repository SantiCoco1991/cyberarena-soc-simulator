/* ============================================================================
   CYBERARENA THM — ENGINES.JS (PARTE 1: GENERADORES INFINITOS & PERSISTENCIA)
   ============================================================================ */

var diskFileHandle = null;
var xrayLiveState = {
  tool: 'Terminal / CLI',
  cmd: 'Listo',
  what: 'Ejecuta cualquier comando sugerido o usa TAB para autocompletar.',
  next: 'Inspecciona la salida en consola y revisa Wireshark, Splunk, CyberChef o IOCs.'
};

function formatCop(val) {
  return '$' + Math.round(val || 0).toLocaleString('es-CO') + ' COP';
}

function getRankInfo() {
  var xp = state.xp || 0;
  var ranks = [
    { lvl: 1, min: 0, title: 'Nivel 1 · Trainee SOC / Recon' },
    { lvl: 2, min: 1000, title: 'Nivel 2 · Jr. Enumerator (PT1)' },
    { lvl: 3, min: 2200, title: 'Nivel 3 · Analista L1 / Web Auditor' },
    { lvl: 4, min: 3600, title: 'Nivel 4 · Penetration Tester Jr.' },
    { lvl: 5, min: 5200, title: 'Nivel 5 · Threat Hunter & WEB1' },
    { lvl: 6, min: 7000, title: 'Nivel 6 · Incident Responder L2' },
    { lvl: 7, min: 9000, title: 'Nivel 7 · Linux & AD Specialist' },
    { lvl: 8, min: 11300, title: 'Nivel 8 · Cloud & AI Defender' },
    { lvl: 9, min: 13900, title: 'Nivel 9 · Purple Team Lead' },
    { lvl: 10, min: 17000, title: 'Nivel 10 · Arquitecto & Red Team Élite' }
  ];
  var cur = ranks[0];
  var nxt = ranks[1];
  for (var i = 0; i < ranks.length; i++) {
    if (xp >= ranks[i].min) {
      cur = ranks[i];
      nxt = ranks[i + 1] || null;
    }
  }
  var pct = nxt ? Math.min(100, Math.round(((xp - cur.min) / (nxt.min - cur.min)) * 100)) : 100;
  return { level: cur.lvl, title: cur.title, nextMin: nxt ? nxt.min : null, pct: pct };
}

/* ==================== PERSISTENCIA TRIPLE ==================== */
function saveState() {
  var json = JSON.stringify(state);
  try { localStorage.setItem(STORAGE_KEY, json); } catch (e) {}
  try {
    var req = indexedDB.open('CyberArenaThmDB', 1);
    req.onupgradeneeded = function (e) { e.target.result.createObjectStore('store'); };
    req.onsuccess = function (e) {
      var tx = e.target.result.transaction('store', 'readwrite');
      tx.objectStore('store').put(json, 'backup');
    };
  } catch (e) {}
  if (diskFileHandle) {
    diskFileHandle.createWritable().then(function (w) {
      w.write(JSON.stringify(state, null, 2));
      return w.close();
    }).catch(function () {});
  }
}

function loadState() {
  try {
    var raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      var parsed = JSON.parse(raw);
      state = Object.assign({}, JSON.parse(JSON.stringify(DEFAULT_STATE)), parsed);
    }
  } catch (e) {}

  if (!state.alerts || !state.alerts.length) {
    state.alerts = JSON.parse(JSON.stringify(INITIAL_SIEM_ALERTS));
  }
  if (!state.pentestOffers || !state.pentestOffers.length) {
    state.pentestOffers = JSON.parse(JSON.stringify(INITIAL_PENTEST_CONTRACTS));
    state.activePentestId = state.pentestOffers[0].id;
  }
  if ((!state.purplePool || !state.purplePool.length) && typeof BASE_PURPLE_10 !== 'undefined') {
    state.purplePool = JSON.parse(JSON.stringify(BASE_PURPLE_10));
    state.activePurpleId = state.purplePool[0].id;
  }
  if ((!state.huntingPool || !state.huntingPool.length) && typeof BASE_HUNTING_SCENARIOS !== 'undefined') {
    state.huntingPool = JSON.parse(JSON.stringify(BASE_HUNTING_SCENARIOS));
    state.activeHuntId = state.huntingPool[0].id;
  }
  if ((!state.projectsPool || !state.projectsPool.length) && typeof BASE_PROJECTS_10 !== 'undefined') {
    state.projectsPool = JSON.parse(JSON.stringify(BASE_PROJECTS_10));
  }
  if ((!state.malwarePool || !state.malwarePool.length) && typeof BASE_MALWARE_10 !== 'undefined') {
    state.malwarePool = JSON.parse(JSON.stringify(BASE_MALWARE_10));
    state.activeMalwareId = state.malwarePool[0].id;
  }
  if (!state.thmGamesPool || !state.thmGamesPool.length) {
    state.thmGamesPool = [
      { id: 'THM-01', lane: 'tutoriales', icon: '🐧', diff: '🟢 Fácil', time: '15 min', tag: 'Linux', xp: 110, title: 'Hablando con Linux (Terminal Básica)', ip: '10.130.12.45', flag: 'THM{LINUX_BASICS_2026}', story: 'Navega por carpetas ocultas en Linux y extrae la credencial.', steps: [{ cmd: 'ls -la', hint: 'Lista archivos ocultos.', out: '-rw------- .secreto_admin.txt', xray: '-a revela archivos ocultos.' }, { cmd: 'cat .secreto_admin.txt', hint: 'Lee el archivo oculto.', out: 'THM{LINUX_BASICS_2026}', xray: 'cat muestra el contenido.' }] },
      { id: 'THM-02', lane: 'amenazas', icon: '🟩', diff: '🔴 Difícil', time: '35 min', tag: 'CVE-2026', xp: 220, title: 'nginx: HTTP Request Smuggling', ip: '10.130.44.19', flag: 'THM{NGINX_SMUGGLING_26}', story: 'Audita proxy Nginx vulnerable a desincronización de cabeceras.', steps: [{ cmd: 'curl -I http://10.130.44.19', hint: 'Verifica banner Nginx.', out: 'Server: nginx/1.25.3-vuln', xray: 'Identifica versión vulnerable.' }, { cmd: 'curl -s http://10.130.44', hint: 'Consulta panel contrabandeado.', out: 'THM{NGINX_SMUGGLING_26}', xray: 'Accede al endpoint interno.' }] },
      { id: 'THM-03', lane: 'desafios', icon: '🔺', diff: '🟡 Medio', time: '30 min', tag: 'YARA & TTPs', xp: 200, title: 'Cumbre: La Pirámide del Dolor', ip: '10.130.150.10', flag: 'THM{PYRAMID_PAIN_WIN}', story: 'Detecta TTPs en memoria RAM usando reglas YARA.', steps: [{ cmd: 'sha256sum muestra.bin', hint: 'Calcula hash SHA-256.', out: 'e3b0c442... muestra.bin', xray: 'Nivel base de pirámide.' }, { cmd: 'yara64 -r ttp.yar mem.dmp', hint: 'Escanea volcado RAM.', out: '[YARA Match] T1055 -> THM{PYRAMID_PAIN_WIN}', xray: 'Detecta inyección en memoria.' }] }
    ];
  }
  if (typeof SPEC_LABS_META !== 'undefined') {
    Object.keys(SPEC_LABS_META).forEach(function (k) {
      if (!state.specExercisesPool[k] || !state.specExercisesPool[k].length) {
        state.specExercisesPool[k] = buildInitialSpecExercises(k);
      }
    });
  }
  state.shiftRunning = false;
}

async function linkDiskAutoSave() {
  if (!window.showSaveFilePicker) {
    showToast('⚠️ Usa Chrome o Edge para vincular auto-guardado en disco.');
    return;
  }
  try {
    diskFileHandle = await window.showSaveFilePicker({
      suggestedName: 'CyberArena_THM_Progreso.json',
      types: [{ description: 'JSON Backup', accept: { 'application/json': ['.json'] } }]
    });
    saveState();
    showToast('💾 ¡Archivo vinculado en tu disco duro!');
  } catch (e) {}
}

function exportBackupJson() {
  var blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
  var a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'CyberArena_Backup_' + new Date().toISOString().slice(0, 10) + '.json';
  a.click();
  showToast('💾 Copia JSON descargada.');
}

function importBackupJson() {
  var inp = document.createElement('input');
  inp.type = 'file';
  inp.accept = '.json';
  inp.onchange = function (e) {
    var file = e.target.files[0];
    if (!file) return;
    var reader = new FileReader();
    reader.onload = function (ev) {
      try {
        var data = JSON.parse(ev.target.result);
        state = Object.assign({}, JSON.parse(JSON.stringify(DEFAULT_STATE)), data);
        state.shiftRunning = false;
        saveState();
        location.reload();
      } catch (err) {
        showToast('⚠️ Archivo JSON inválido.');
      }
    };
    reader.readAsText(file);
  };
  inp.click();
}

/* ==================== GENERADORES PROCEDURALES ANTI-REPETICIÓN ==================== */
function makeUniqueIp(isInternal) {
  var ip = '';
  for (var tries = 0; tries < 25; tries++) {
    if (isInternal) {
      ip = '10.' + (10 + Math.floor(Math.random() * 40)) + '.' + (1 + Math.floor(Math.random() * 250)) + '.' + (10 + Math.floor(Math.random() * 230));
    } else {
      var prefixes = [185, 91, 45, 193, 77, 104, 198, 203];
      var p = prefixes[Math.floor(Math.random() * prefixes.length)];
      ip = p + '.' + (20 + Math.floor(Math.random() * 220)) + '.' + (10 + Math.floor(Math.random() * 230)) + '.' + (15 + Math.floor(Math.random() * 225));
    }
    if (!state.usedSignatures.includes(ip)) {
      state.usedSignatures.push(ip);
      if (state.usedSignatures.length > 300) state.usedSignatures.shift();
      return ip;
    }
  }
  return ip;
}

function makeUniqueHost() {
  var roles = ['WKS-FIN', 'SRV-DB', 'LAPTOP-GER', 'SRV-WEB', 'WKS-RH', 'SRV-AD', 'NODE-K8S', 'SRV-MAIL'];
  return roles[Math.floor(Math.random() * roles.length)] + '-' + Math.floor(10 + Math.random() * 89);
}

function generateProceduralAlert(forceCrit) {
  var isBenign = !forceCrit && Math.random() < 0.25;
  var host = makeUniqueHost();
  var srcIp = makeUniqueIp(true);
  var dstIp = makeUniqueIp(!isBenign);
  var users = ['m.gomez', 'c.rodriguez', 'l.perez', 'a.castellanos', 'j.mendoza', 's.torres'];
  var user = users[Math.floor(Math.random() * users.length)];
  var isCareer = state.siemMode === 'career';
  var client = isCareer ? state.career.clients[Math.floor(Math.random() * state.career.clients.length)] : null;
  var id = (isCareer ? 'MSSP-' : 'ALT-') + Math.floor(1000 + Math.random() * 8999);
  var nowStr = new Date().toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' });

  if (isBenign) {
    return {
      id: id, time: nowStr, category: 'UEBA_ANOMALY', severity: 'Medium', status: 'Awaiting action', verdict: 'None', expectedVerdict: 'False Positive', assignee: 'None',
      clientName: client ? client.name : null,
      name: (client ? '[' + client.name + '] ' : '') + '[Ticket Usuario] "Mi PC abrió una ventana negra y subió el consumo de red"',
      host: host, user: user, srcIp: srcIp, dstIp: dstIp, domain: 'wsus-internal.corp.local', url: '',
      sha256: 'c1d2e3f4a5b6c7d8e9f0a1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d6e7f8a9b0c1d2',
      logFile: 'sccm_task.log',
summary: 'El colaborador reporta ventana fugaz de comandos. La telemetría confirma que CcmExec.exe (agente firmado de TI) sincronizó parches con el servidor interno ' + dstIp + '.',
xray: 'Trampa de análisis (False Positive): Destino en red privada 10.x.x.x y proceso firmado por Microsoft. Cierra con SOAR 5 o SOAR 6.',
logs: [nowStr + ' [EDR] Parent=CcmExec.exe (Signed) -> wuauclt.exe /detectnow', nowStr + ' [NetFlow] ' + srcIp + ' -> ' + dstIp + ':8530 (Internal WSUS)']
};
}
var tpl = MITRE_12_SCENARIOS[Math.floor(Math.random() * MITRE_12_SCENARIOS.length)];
return {
id: id, time: nowStr, category: tpl.cat, severity: forceCrit ? 'Critical' : tpl.sev, status: 'Awaiting action', verdict: 'None', expectedVerdict: 'True Positive', assignee: 'None',
clientName: client ? client.name : null,
name: (client ? '[' + client.name + '] ' : '') + '[' + tpl.mitre + '] ' + tpl.title,
host: host, user: user, srcIp: srcIp, dstIp: dstIp, domain: 'sync-' + Math.floor(100 + Math.random() * 899) + '.example.net', url: '',
sha256: Array.from({ length: 64 }, function () { return Math.floor(Math.random() * 16).toString(16); }).join(''),
logFile: 'siem_' + id.toLowerCase() + '.log',
summary: tpl.summary + ' Activo afectado: ' + host + ' bajo sesión de ' + user + ' hacia ' + dstIp + '.',
xray: tpl.xray,
logs: [nowStr + ' [ALERT-' + tpl.mitre + '] Host=' + host + ' User=' + user + ' Src=' + srcIp + ' Dst=' + dstIp, nowStr + ' [DETAIL] ' + tpl.summary]
};
}
function generateInfinitePurpleItem() {
var num = state.purplePool.length + 1;
var tpl = BASE_PURPLE_10[Math.floor(Math.random() * BASE_PURPLE_10.length)];
var ip = makeUniqueIp(true);
var item = {
id: 'PT-INF-' + num,
cat: tpl.cat,
title: tpl.title + ' (Variante #' + num + ')',
mitre: tpl.mitre,
xp: tpl.xp + 20,
ip: ip,
redCmd: tpl.redCmd.replace(/\b\d{1,3}(.\d{1,3}){3}\b/g, ip),
redOut: tpl.redOut,
blueCmd: tpl.blueCmd,
blueOut: tpl.blueOut + ' | Target=' + ip,
xrayRed: tpl.xrayRed,
xrayBlue: tpl.xrayBlue,
q: tpl.q,
opts: tpl.opts,
ans: tpl.ans
};
state.purplePool.unshift(item);
state.activePurpleId = item.id;
saveState();
showToast('♾️ Nuevo escenario Purple Team generado: ' + item.id);
}
function generateInfiniteHuntItem() {
var num = state.huntingPool.length + 1;
var ip = makeUniqueIp(false);
var item = {
id: 'HUNT-' + String(num).padStart(2, '0'),
title: 'Operación Caza APT #' + num + ' · Exfiltración & C2 (' + ip + ')',
diff: '🔴 Difícil',
xp: 260,
background: 'Se detectaron consultas anómalas hacia el nodo externo ' + ip + ' fuera de horario laboral. Tu misión es confirmar el canal C2 y extraer el indicador.',
objectives: ['Validar balizaje periódico hacia ' + ip, 'Confirmar proceso inyectado', 'Extraer bandera de caza'],
hypothesis: 'Un proceso del sistema fue inyectado para mantener comunicación C2 cifrada con ' + ip + '.',
timeline: [
'02:14:05 UTC · Sysmon ID 8: CreateRemoteThread detectado en svchost.exe',
'02:15:00 UTC · NetFlow: Tráfico saliente cifrado hacia ' + ip + ':443'
],
huntCmd: 'hunt-query --ip ' + ip,
huntOut: '[ThreatHunt] Confirmed C2 Channel -> ' + ip + ':443 | Flag=HUNT{THREAT_CAUGHT_' + num + '}',
iocs: [ip + ':443 (C2 Server)', 'svchost.exe (Injected)'],
flag: 'HUNT{THREAT_CAUGHT_' + num + '}'
};
state.huntingPool.unshift(item);
state.activeHuntId = item.id;
saveState();
showToast('♾️ Nueva misión Threat Hunting generada: ' + item.id);
}
function generateInfiniteThmGameItem() {
var num = state.thmGamesPool.length + 1;
var ip = makeUniqueIp(true);
var diffs = ['🟢 Fácil', '🟡 Medio', '🔴 Difícil'];
var lanes = ['tutoriales', 'amenazas', 'desafios'];
var templates = [
{ icon: '💉', tag: 'Web · SQLi', title: 'Asalto SQL Vault #' + num, story: 'Explota inyección SQL en el catálogo ' + ip + ' y extrae la bandera.', flag: 'THM{SQL_VAULT_' + num + '}', steps: [{ cmd: 'nmap -sV ' + ip, hint: 'Escanea puertos.', out: '80/tcp open http PHP/8.2', xray: 'Confirma servidor web.' }, { cmd: 'sqlmap -u "http://' + ip + '/item.php?id=1" --dump', hint: 'Extrae tabla.', out: 'Flag: THM{SQL_VAULT_' + num + '}', xray: 'SQLMap extrae la tabla vulnerable.' }] },
{ icon: '🐳', tag: 'Docker Escape', title: 'Fuga de Contenedor #' + num, story: 'Audita un contenedor en ' + ip + ' con docker.sock montado.', flag: 'THM{DOCKER_ROOT_' + num + '}', steps: [{ cmd: 'ls -la /var/run/docker.sock', hint: 'Verifica socket Docker.', out: 'srw-rw---- root docker /var/run/docker.sock', xray: 'Socket expuesto permite acceso al host.' }, { cmd: 'docker ps -a', hint: 'Lista contenedores del host.', out: 'Host Flag: THM{DOCKER_ROOT_' + num + '}', xray: 'Control total del anfitrión.' }] },
{ icon: '🔑', tag: 'Kerberos AD', title: 'Bastión Kerberoast #' + num, story: 'Extrae el ticket TGS de una cuenta SPN en ' + ip + '.', flag: 'THM{KERBEROS_TGS_' + num + '}', steps: [{ cmd: 'impacket-GetUserSPNs corp.local/user:Pass26 -dc-ip ' + ip, hint: 'Solicita TGS RC4.', out: '$krb5tgs$23$svc -> THM{KERBEROS_TGS_' + num + '}', xray: 'Event ID 4769 con 0x17 delata el ataque.' }] }
];
var pick = templates[num % templates.length];
var game = {
id: 'THM-INF-' + num,
lane: lanes[num % lanes.length],
icon: pick.icon,
diff: diffs[num % 3],
time: '30 min',
tag: pick.tag,
xp: 180 + (num % 3) * 30,
title: pick.title,
ip: ip,
flag: pick.flag,
story: pick.story,
steps: pick.steps
};
state.thmGamesPool.unshift(game);
saveState();
showToast('♾️ Nueva sala THM generada: ' + game.title);
}
function generateInfiniteProjectItem() {
var num = state.projectsPool.length + 1;
var ip = makeUniqueIp(true);
var tpl = BASE_PROJECTS_10[num % BASE_PROJECTS_10.length];
var diffs = ['🟢 Fácil', '🟡 Medio', '🔴 Difícil'];
var proj = {
id: 'PRJ-INF-' + num,
icon: tpl.icon,
title: num + '. ' + tpl.title.replace(/^\d+.\s*/, '') + ' (' + ip + ')',
diff: diffs[num % 3],
xp: 220 + (num % 3) * 30,
tools: tpl.tools,
motive: tpl.motive,
steps: tpl.steps.map(function (s) {
return {
cmd: s.cmd.replace(/\b\d{1,3}(.\d{1,3}){3}\b/g, ip),
out: s.out + ' | Objetivo: ' + ip,
xray: s.xray
};
})
};
state.projectsPool.unshift(proj);
saveState();
showToast('♾️ Nuevo proyecto generado: ' + proj.title);
}
function generateInfiniteSpecLabItem(labKey) {
var list = state.specExercisesPool[labKey] || new Array();
var num = list.length + 1;
var ip = makeUniqueIp(false);
var tpl = list[num % list.length];
var diffs = ['🟢 Fácil', '🟡 Medio', '🔴 Difícil'];
var ex = {
id: labKey.toUpperCase() + '-INF-' + num,
title: 'Caso Procedural #' + num + ' (' + ip + ')',
diff: diffs[num % 3],
time: '20 min',
ctx: tpl.ctx.replace(/Caso Operativo #\d+/, '') + ' (Incidente Procedural #' + num + ' · IP: ' + ip + ')',
cmd: tpl.cmd + ' --ip ' + ip,
out: tpl.out + ' [Src/Dst: ' + ip + ']',
q: tpl.q,
opts: tpl.opts,
ans: tpl.ans,
xp: 150
};
list.unshift(ex);
state.specExercisesPool[labKey] = list;
saveState();
showToast('♾️ Nuevo ejercicio generado en ' + SPEC_LABS_META[labKey].badge);
}
function generateInfiniteMalwareItem() {
var num = state.malwarePool.length + 1;
var ip = makeUniqueIp(false);
var tpl = BASE_MALWARE_10[num % BASE_MALWARE_10.length];
var diffs = ['🟢 Fácil', '🟡 Medio', '🔴 Difícil'];
var mw = {
id: 'MW-INF-' + num,
diff: diffs[num % 3],
name: 'Sample_' + num + '' + tpl.name,
family: tpl.family + ' (Var.' + num + ')',
sha256: Array.from({ length: 64 }, function () { return Math.floor(Math.random() * 16).toString(16); }).join(''),
mutex: 'Global\Mutex_Var' + num + '_' + Math.floor(100 + Math.random() * 899),
c2: ip + ':443',
ctx: tpl.ctx + ' Muestra capturada en análisis dinámico conectando hacia ' + ip + ':443.'
};
state.malwarePool.unshift(mw);
state.activeMalwareId = mw.id;
saveState();
showToast('♾️ Nueva muestra de Malware generada: ' + mw.name);
}
/* ============================================================================
   CYBERARENA THM — ENGINES.JS (PARTE 2: TAB AUTOCOMPLETE, PASOS & MULTICONSOLA)
   ============================================================================ */

function playTone(type) {
  if (!state.soundOn) return;
  try {
    var Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    var ctx = new Ctx();
    var osc = ctx.createOscillator();
    var gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    var now = ctx.currentTime;
    if (type === 'critical') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.setValueAtTime(760, now + 0.12);
    } else if (type === 'success') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(587, now);
      osc.frequency.setValueAtTime(880, now + 0.1);
    } else {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(320, now);
    }
    gain.gain.setValueAtTime(0.05, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
    osc.start(now);
    osc.stop(now + 0.26);
  } catch (e) {}
}

function getActiveAlert() {
  var list = state.siemMode === 'career' ? state.careerAlerts : state.alerts;
  return (list || new Array()).find(function (a) { return a.id === state.assignedAlertId; }) || null;
}

function getAcademyContext(roomId, tNum) {
  var parts = (roomId || 'SOC1-01').split('-');
  var trk = parts[0];
  var rNum = parseInt(parts[1], 10) || 1;
  var seed = rNum * 37 + tNum * 13;
  var isBenign = (tNum % 3 === 0);
  var ip = isBenign
    ? '10.20.' + ((seed % 40) + 1) + '.' + ((seed % 200) + 10)
    : (185 + (seed % 40)) + '.' + (40 + (seed % 180)) + '.' + (10 + (seed % 200)) + '.' + (15 + (seed % 210));
  var domain = isBenign ? 'corp-service-' + rNum + '.corp.local' : 'auth-sync-' + seed + '.example.net';
  var url = 'https://' + domain + '/v1/check?id=' + tNum;
  var port = [443, 22, 80, 3389, 53][seed % 5];
  var host = 'srv-' + trk.toLowerCase() + '-' + String(rNum).padStart(2, '0');
  var user = 'usr_' + rNum + '_' + tNum;
  var flag = 'FLAG{' + trk + '_' + String(rNum).padStart(2, '0') + '_T' + tNum + '_' + seed.toString(16).toUpperCase() + '}';
  return { track: trk, rNum: rNum, tNum: tNum, seed: seed, isBenign: isBenign, ip: ip, domain: domain, url: url, port: port, host: host, user: user, flag: flag };
}

function getActiveIocSnapshot() {
  var m = state.activeModule;
  if (m === 'siem' || m === 'career') {
    var al = getActiveAlert();
    if (al) {
      var isMal = al.expectedVerdict === 'True Positive';
      var type = 'ip';
      var ioc = al.dstIp || al.srcIp;
      if (al.url) { type = 'url'; ioc = al.url; }
      return { ioc: ioc, ip: al.dstIp || al.srcIp, domain: al.domain || 'N/A', url: al.url || '', type: type, isMal: isMal, source: al.id + ' (' + al.host + ')' };
    }
  }
  if (m === 'academy') {
    var ctx = getAcademyContext(state.activeRoomId, state.activeTaskNum);
    return { ioc: ctx.ip, ip: ctx.ip, domain: ctx.domain, url: ctx.url, type: 'ip', isMal: !ctx.isBenign, source: state.activeRoomId + ' · Tarea ' + state.activeTaskNum };
  }
  if (m === 'pentest') {
    var off = state.pentestOffers.find(function (o) { return o.id === state.activePentestId; });
    if (off) return { ioc: off.targetIp, ip: off.targetIp, domain: off.domain, url: 'http://' + off.domain, type: 'ip', isMal: true, source: off.client };
  }
  if (m === 'hunting') {
    var h = (state.huntingPool || new Array()).find(function (x) { return x.id === state.activeHuntId; });
    if (h) return { ioc: h.iocs[0], ip: '185.220.101.88', domain: 'aws-s3-audit.example', url: '', type: 'ip', isMal: true, source: h.id };
  }
  if (m === 'malware') {
    var mw = (state.malwarePool || new Array()).find(function (c) { return c.id === state.activeMalwareId; }) || BASE_MALWARE_10[0];
    return { ioc: mw.sha256, ip: mw.c2.split(':')[0], domain: mw.c2, url: '', type: 'hash', isMal: true, source: mw.name };
  }
  return { ioc: '185.220.101.44', ip: '185.220.101.44', domain: 'cdn-sync-update.net', url: '', type: 'ip', isMal: true, source: 'Laboratorio' };
}

/* ==================== NMAP UNIVERSAL ==================== */
var NMAP_PORTS_KB = {
  21: { svc: 'FTP (vsftpd 3.0.3)', why: 'Transferencia de archivos heredada.', risk: 'Tráfico en texto claro y acceso Anonymous.' },
  22: { svc: 'SSH (OpenSSH 8.9)', why: 'Administración remota Linux.', risk: 'Fuerza bruta si permite contraseña en lugar de llaves SSH.' },
  80: { svc: 'HTTP (Nginx / Apache)', why: 'Servidor web público o panel interno.', risk: 'SQLi, XSS, SSRF y archivos de respaldo (.bak/.git).' },
  443: { svc: 'HTTPS (TLS 1.3)', why: 'Portal web cifrado o API corporativa.', risk: 'Fallos lógicos (IDOR, JWT, RCE).' },
  445: { svc: 'SMB (Microsoft-DS)', why: 'Carpetas compartidas en Windows/AD.', risk: 'Movimiento lateral (PsExec) y Pass-the-Hash.' },
  3306: { svc: 'MySQL 8.0', why: 'Base de datos expuesta fuera de localhost.', risk: 'Extracción masiva de tablas y fuerza bruta.' },
  3389: { svc: 'RDP (Escritorio Remoto)', why: 'Acceso gráfico remoto Windows.', risk: 'Fuerza bruta y robo de sesiones sin MFA/VPN.' }
};

function runUniversalNmap(ip) {
  var hash = ip.split('.').reduce(function (a, b) { return a + (parseInt(b, 10) || 5); }, 0);
  var sets = [[22, 80, 445], [21, 22, 80, 3306], [22, 443, 3389]];
  var ports = sets[hash % sets.length];
  var lines = [
    'Starting Nmap 7.95 ( https://nmap.org )',
    'Nmap scan report for ' + ip,
    'Host is up (0.011s latency).',
    'PORT     STATE SERVICE       VERSION'
  ];
  ports.forEach(function (p) { lines.push(String(p).padEnd(8) + ' open  ' + NMAP_PORTS_KB[p].svc); });
  var detailText = ports.map(function (p) {
    return '• Puerto ' + p + '/tcp (' + NMAP_PORTS_KB[p].svc + '): ' + NMAP_PORTS_KB[p].why + ' Riesgo: ' + NMAP_PORTS_KB[p].risk;
  }).join('\n');
  return { output: lines.join('\n'), xrayText: detailText };
}

/* ==================== CONSOLA CLI UNIFICADA + CONTROL SECUENCIAL ==================== */
function appendCliLine(text) {
  var screen = document.getElementById('cliOutputScreen');
  if (!screen) return;
  screen.textContent += '\n' + text;
  screen.scrollTop = screen.scrollHeight;
}

function executeCliInput() {
  var inp = document.getElementById('cliCommandInput');
  if (!inp) return;
  var raw = inp.value.trim();
  if (!raw) return;
  inp.value = '';

  var promptEl = document.getElementById('cliPromptLabel');
  var prompt = (promptEl && promptEl.textContent) ? promptEl.textContent : 'analyst@soc:~$';
  appendCliLine(prompt + ' ' + raw);

  var low = raw.toLowerCase();
  var snap = getActiveIocSnapshot();

  if (low === 'clear') {
    document.getElementById('cliOutputScreen').textContent = '[Terminal limpiada]';
    return;
  }
  if (low === 'help') {
    appendCliLine('Herramientas: ls -la, cat, nmap, whois, urlscan, eml-headers, hunt-query, aws, snort, tshark, splunk, ps aux, volatility3, yara64, sqlmap, gobuster, clear');
    return;
  }

  // 1. Pentesting: validación secuencial estricta
  if (state.activeModule === 'pentest') {
    var off = state.pentestOffers.find(function (o) { return o.id === state.activePentestId; });
    if (off) {
      var doneArr = state.pentestStepsDone[off.id] || new Array();
      var nextExpectedIdx = doneArr.length;
      if (nextExpectedIdx < off.steps.length) {
        var expectedStep = off.steps[nextExpectedIdx];
        var mainCmd = expectedStep.cmd.split(' ')[0].toLowerCase();
        if (low.includes(mainCmd)) {
          appendCliLine(expectedStep.out);
          doneArr.push(nextExpectedIdx);
          state.pentestStepsDone[off.id] = doneArr;
          xrayLiveState = {
            tool: '🗡️ Pentest Kali',
            cmd: raw,
            what: expectedStep.xray,
            next: doneArr.length < off.steps.length ? 'Ejecuta el siguiente paso: ' + off.steps[doneArr.length].cmd : '🔓 Todos los pasos completados. Pega la FLAG a la izquierda.'
          };
          saveState();
          if (typeof renderActiveModuleUI === 'function') renderActiveModuleUI();
          if (typeof renderMasterXray === 'function') renderMasterXray();
          playTone('success');
          return;
        }
      }
    }
  }

  // 2. Threat Hunting: validación de comando de caza
  if (state.activeModule === 'hunting') {
    var h = (state.huntingPool || new Array()).find(function (x) { return x.id === state.activeHuntId; });
    if (h && low.includes(h.huntCmd.split(' ')[0].toLowerCase())) {
      appendCliLine(h.huntOut);
      state.huntCmdsRun[h.id] = true;
      xrayLiveState = { tool: '🏹 Threat Hunter', cmd: raw, what: 'Evidencia de caza extraída del repositorio de telemetría.', next: 'Ve a la pestaña Reporte de Caza a la izquierda y pega la bandera.' };
      saveState();
      if (typeof renderActiveModuleUI === 'function') renderActiveModuleUI();
      if (typeof renderMasterXray === 'function') renderMasterXray();
      playTone('success');
      return;
    }
  }

  // 3. Juegos THM: pasos secuenciales obligatorios
  if (state.activeModule === 'thmgames' && state.activeThmGameId) {
    var g = (state.thmGamesPool || new Array()).find(function (x) { return x.id === state.activeThmGameId; });
    if (g) {
      if (!state.thmGamesBooted[g.id]) {
        appendCliLine('[!] La máquina está apagada. Pulsa "🟢 Iniciar Máquina de Laboratorio" a la izquierda.');
        return;
      }
      var gDone = state.thmStepsDone[g.id] || new Array();
      var gNext = gDone.length;
      if (gNext < g.steps.length) {
        var gst = g.steps[gNext];
        if (low.includes(gst.cmd.split(' ')[0].toLowerCase())) {
          appendCliLine(gst.out);
          gDone.push(gNext);
          state.thmStepsDone[g.id] = gDone;
xrayLiveState = { tool: '🎮 AttackBox THM', cmd: raw, what: gst.xray, next: gDone.length < g.steps.length ? 'Siguiente comando: ' + g.steps[gDone.length].cmd : '🔓 Bandera desbloqueada. Valídala a la izquierda.' };
saveState();
if (typeof renderActiveModuleUI === 'function') renderActiveModuleUI();
if (typeof renderMasterXray === 'function') renderMasterXray();
playTone('success');
return;
}
}
}
}
// 4. Proyectos Prácticos: pasos secuenciales obligatorios
if (state.activeModule === 'projects' && state.activeProjectId) {
var p = (state.projectsPool || new Array()).find(function (x) { return x.id === state.activeProjectId; });
if (p && p.steps) {
var pDone = state.projectStepsDone[p.id] || new Array();
var pNext = pDone.length;
if (pNext < p.steps.length) {
var pst = p.steps[pNext];
if (low.includes(pst.cmd.split(' ')[0].toLowerCase())) {
appendCliLine(pst.out);
pDone.push(pNext);
state.projectStepsDone[p.id] = pDone;
xrayLiveState = { tool: '🛠️ Proyecto Lab', cmd: raw, what: pst.xray, next: pDone.length < p.steps.length ? 'Siguiente paso: ' + p.steps[pDone.length].cmd : '🔓 Formulario de conclusiones desbloqueado a la izquierda.' };
saveState();
if (typeof renderActiveModuleUI === 'function') renderActiveModuleUI();
if (typeof renderMasterXray === 'function') renderMasterXray();
playTone('success');
return;
}
}
}
}
// 5. Comandos universales
if (low.startsWith('nmap')) {
var ipMatch = raw.match(/\b\d{1,3}(.\d{1,3}){3}\b/);
var targetIp = ipMatch ? ipMatch[0] : snap.ip;
var res = runUniversalNmap(targetIp);
appendCliLine(res.output);
xrayLiveState = { tool: '📡 Nmap Scanner', cmd: raw, what: res.xrayText, next: 'Analiza los puertos abiertos y continúa.' };
} else if (low.startsWith('whois')) {
var target = raw.split(/\s+/)[1] || snap.ip;
appendCliLine('[WHOIS ' + target + ']\nOrgName: ' + (snap.isMal ? 'Bulletproof-Hosting-AS9009' : 'Corporacion-Interna-AS64512') + '\nAbuseScore: ' + (snap.isMal ? '94% (Reportado)' : '0% (Limpio)'));
xrayLiveState = { tool: '🌐 WHOIS Lookup', cmd: raw, what: snap.isMal ? 'Infraestructura externa con reportes previos de abuso.' : 'Pertenece a red interna o proveedor verificado.', next: 'Contrasta en 🧰 OSINT.' };
} else if (low.startsWith('urlscan')) {
var uTarget = raw.split(/\s+/)[1] || snap.url || snap.domain;
appendCliLine('[URLScan Sandbox] ' + uTarget + ' -> ' + (snap.isMal ? 'MALICIOUS (Phishing / Redirect)' : 'CLEAN'));
xrayLiveState = { tool: '🔗 URLScan Sandbox', cmd: raw, what: 'Detona la URL en entorno aislado.', next: 'Revisa los IOCs.' };
} else if (low.startsWith('eml-headers')) {
appendCliLine('[SMTP Headers] From: soporte@' + snap.domain + ' | Auth: ' + (snap.isMal ? 'spf=fail; dkim=none; dmarc=fail' : 'spf=pass; dkim=pass; dmarc=pass'));
xrayLiveState = { tool: '📧 EML Audit', cmd: raw, what: snap.isMal ? 'SPF y DMARC fallan: remitente suplantado.' : 'Autenticación válida.', next: 'Aplica contención SOAR.' };
} else if (low.startsWith('ls')) {
appendCliLine('drwxr-xr-x 2 analyst soc 4096 .\n-rw-r--r-- 1 analyst soc 1420 evidencia_incidente.log\n-rw-r--r-- 1 analyst soc 4096 captura_red.pcap');
xrayLiveState = { tool: '📂 Listado Archivos', cmd: raw, what: 'Muestra las evidencias montadas.', next: 'Ejecuta: cat evidencia_incidente.log' };
} else if (low.startsWith('cat')) {
var al = getActiveAlert();
if (al && al.logs) {
appendCliLine(al.logs.join('\n'));
} else {
var ctx = getAcademyContext(state.activeRoomId, state.activeTaskNum);
appendCliLine('[2026-12-13] Host=' + ctx.host + ' User=' + ctx.user + ' Src=10.20.10.5 Dst=' + ctx.ip + ' Port=' + ctx.port + '\n[CUSTODIA] Evidencia -> ' + ctx.flag);
}
xrayLiveState = { tool: '📄 Visor de Logs', cmd: raw, what: 'Muestra los registros crudos.', next: 'Abre 🍳 CyberChef si ves texto codificado.' };
} else {
appendCliLine('[OK] Comando "' + raw + '" ejecutado sobre ' + snap.source + ' (' + snap.ioc + ').');
xrayLiveState = { tool: '🖥️ Terminal CLI', cmd: raw, what: 'Comando ejecutado correctamente.', next: 'Alterna entre las pestañas superiores de la consola.' };
}
if (state.activeModule === 'academy') {
var key = state.activeRoomId + '-T' + state.activeTaskNum;
state.taskConsoleSteps[key] = (state.taskConsoleSteps[key] || 0) + 1;
if (state.taskConsoleSteps[key] >= 2 && !state.taskStep1Done[key]) {
state.taskStep1Done[key] = true;
showToast('🔓 ¡Paso 2 desbloqueado en Tarea ' + state.activeTaskNum + '!');
}
saveState();
if (typeof renderActiveModuleUI === 'function') renderActiveModuleUI();
}
if (typeof renderMasterXray === 'function') renderMasterXray();
playTone('success');
}
/* ==================== AUTOCOMPLETADO TAB INTELIGENTE ==================== */
var TAB_COMMANDS_DICT = [
'ls -la', 'cat evidencia_incidente.log', 'nmap -sC -sV', 'nmap -sV -F', 'nmap -sn 192.168.1.0/24',
'whois', 'urlscan', 'eml-headers correo_urgente.eml', 'hunt-query --ip', 'aws cloudtrail lookup-events --event-name CreateAccessKey',
'ps aux', 'netstat -ano', 'splunk "search * | stats count by severity"', 'tshark -r captura_red.pcap',
'gobuster dir -u', 'sqlmap -u', 'curl -s', 'curl -I', 'ping -c 2', 'sha256sum', 'yara64 -r',
'volatility3 -f captura_ram.dmp windows.pslist', 'impacket-GetUserSPNs', 'sudo -l', 'clear', 'help'
];
function setupTabAutocomplete() {
var inp = document.getElementById('cliCommandInput');
if (!inp) return;
inp.addEventListener('keydown', function (e) {
if (e.key === 'Enter') {
executeCliInput();
return;
}
if (e.key === 'Tab') {
e.preventDefault();
var val = inp.value.trim();
var hints = Array.from(document.querySelectorAll('#cliKitHints .hint-tag')).map(function (el) {
return el.textContent.replace(/^[▶✅🔒]\s*/, '').trim();
});
var pool = Array.from(new Set(hints.concat(TAB_COMMANDS_DICT)));
if (!val && hints.length) {
inp.value = hints[0];
return;
}
var matches = pool.filter(function (c) { return c.toLowerCase().startsWith(val.toLowerCase()); });
if (matches.length === 1) {
inp.value = matches[0];
} else if (matches.length > 1) {
inp.value = matches[0];
appendCliLine('[TAB Sugerencias]: ' + matches.slice(0, 5).join('  |  '));
}
}
});
}
/* ==================== PESTAÑAS DE MULTICONSOLA ==================== */
function switchConsoleTab(tab) {
state.activeConsoleTab = tab;
['cli', 'ws', 'splunk', 'py', 'chef', 'iocs'].forEach(function (t) {
var btn = document.getElementById('cTab_' + t);
var view = document.getElementById('cView_' + t);
if (btn) btn.classList.toggle('active', t === tab);
if (view) view.style.display = t === tab ? 'block' : 'none';
});
if (tab === 'ws') renderWiresharkTable();
if (tab === 'splunk') runSplunkQuery();
if (tab === 'py') preparePythonEditor();
if (tab === 'iocs') renderIocsAndCorrelationTab();
if (typeof renderMasterXray === 'function') renderMasterXray();
}
function renderWiresharkTable() {
var tbody = document.getElementById('wsPacketsTbody');
if (!tbody) return;
var snap = getActiveIocSnapshot();
var filterEl = document.getElementById('wsFilterInput');
var filter = (filterEl ? filterEl.value : '').toLowerCase();
var packets = [
{ no: 1, time: '0.001', src: '10.20.14.38', dst: '10.20.1.53', proto: 'DNS', info: 'Standard query A ' + snap.domain },
{ no: 2, time: '0.004', src: '10.20.1.53', dst: '10.20.14.38', proto: 'DNS', info: 'Standard query response A ' + snap.ip },
{ no: 3, time: '0.015', src: '10.20.14.38', dst: snap.ip, proto: 'TCP/443', info: 'SYN -> ACK Session Established Indicator=' + snap.ip },
{ no: 4, time: '0.092', src: snap.ip, dst: '10.20.14.38', proto: 'HTTP/TLS', info: 'Payload Data (' + snap.source + ')' }
];
var filtered = packets.filter(function (p) { return !filter || JSON.stringify(p).toLowerCase().includes(filter); });
tbody.innerHTML = '';
filtered.forEach(function (p) {
var tr = document.createElement('tr');
tr.style.cursor = 'pointer';
tr.onclick = function () { inspectWsPacket(p.no, p.src, p.dst, p.proto, p.info); };
[String(p.no), p.time + 's', p.src, p.dst, p.proto, p.info].forEach(function (val) {
var td = document.createElement('td');
td.textContent = val;
tr.appendChild(td);
});
tbody.appendChild(tr);
});
}
function inspectWsPacket(no, src, dst, proto, info) {
var tree = document.getElementById('wsProtoTree');
var hex = document.getElementById('wsHexDump');
if (tree) tree.textContent = 'Frame ' + no + ' (' + proto + ')\n• Origen: ' + src + '\n• Destino: ' + dst + '\n• Detalle: ' + info;
if (hex) {
var bytes = Array.from(info.slice(0, 32)).map(function (c) { return c.charCodeAt(0).toString(16).padStart(2, '0'); }).join(' ');
hex.textContent = '0000  ' + bytes + '\n0010  ' + info.slice(0, 32);
}
}
function runSplunkQuery() {
var inp = document.getElementById('splunkQueryInput');
var q = (inp && inp.value.trim()) ? inp.value.trim() : 'search * | stats count by severity';
var out = document.getElementById('splunkOutputScreen');
if (!out) return;
var al = getActiveAlert();
var list = state.siemMode === 'career' ? state.careerAlerts : state.alerts;
var counts = { Critical: 0, High: 0, Medium: 0, Low: 0 };
(list || new Array()).forEach(function (a) { if (counts[a.severity] !== undefined) counts[a.severity]++; });
out.textContent = [
'SPL > ' + q,
'Caso Activo: ' + (al ? al.id + ' (' + al.severity + ') · Host: ' + al.host : 'Vista General'),
'------------------------------------------------------------',
'severity  | count | estado',
'----------|-------|-----------------------------------------',
'Critical  | ' + String(counts.Critical).padEnd(5) + ' | ' + (al && al.severity === 'Critical' ? '<<< CASO ACTUAL (SLA 15 min)' : 'Monitoreo activo'),
'High      | ' + String(counts.High).padEnd(5) + ' | ' + (al && al.severity === 'High' ? '<<< CASO ACTUAL (SLA 30 min)' : 'Monitoreo activo'),
'Medium    | ' + String(counts.Medium).padEnd(5) + ' | ' + (al && al.severity === 'Medium' ? '<<< CASO ACTUAL (SLA 60 min)' : 'Monitoreo activo'),
'Low       | ' + String(counts.Low).padEnd(5) + ' | ' + (al && al.severity === 'Low' ? '<<< CASO ACTUAL (Informativa)' : 'Monitoreo activo')
].join('\n');
}
function runSplunkActiveHost() {
var al = getActiveAlert();
var host = al ? al.host : 'WKS-FINANZAS-04';
document.getElementById('splunkQueryInput').value = 'search host=' + host + ' | table _time host user src_ip dst_ip';
runSplunkQuery();
}
function preparePythonEditor() {
var ed = document.getElementById('pythonCodeEditor');
if (!ed) return;
var snap = getActiveIocSnapshot();
ed.value = '# Extractor Forense Python 3\nevents = ["[ALERT] Source=' + snap.source + ' Indicator=' + snap.ip + ' Domain=' + snap.domain + '"]\nfor e in events:\n    if "Indicator=" in e:\n        print("[IOC HALLADO]", e)';
}
function runPythonForensics() {
var out = document.getElementById('pythonOutputScreen');
var snap = getActiveIocSnapshot();
if (out) out.textContent = '>>> python3 forensic_parser.py\n[IOC HALLADO] Source=' + snap.source + ' | IP=' + snap.ip + ' | Domain=' + snap.domain + '\n>>> Ejecución finalizada sin errores.';
playTone('success');
}
function loadCasePayloadToChef() {
var inp = document.getElementById('chefInputArea');
if (!inp) return;
var al = getActiveAlert();
var full = al ? JSON.stringify(al.logs || new Array()) : '';
var b64 = full.match(/-enc\s+([A-Za-z0-9+/=]{12,})/i);
if (b64) {
inp.value = b64[1];
showToast('⚡ Payload Base64 PowerShell cargado.');
} else {
var snap = getActiveIocSnapshot();
inp.value = snap.url || snap.ip;
showToast('⚡ Indicador del caso cargado.');
}
}
function applyChefRecipe(op) {
var inp = document.getElementById('chefInputArea');
var out = document.getElementById('chefOutputScreen');
if (!inp || !out) return;
var val = inp.value.trim();
if (!val) { out.textContent = '⚠️ Pega un texto arriba primero.'; return; }
try {
if (op === 'b64') {
var bin = atob(val.replace(/.*-enc\s+/i, '').trim());
out.textContent = bin.includes('\u0000') ? bin.replace(/\u0000/g, '') : bin;
} else if (op === 'url') {
out.textContent = decodeURIComponent(val.split('+').join(' '));
} else if (op === 'hex') {
var clean = val.replace(/0x|\x|\s+/gi, '');
var res = '';
for (var i = 0; i < clean.length; i += 2) res += String.fromCharCode(parseInt(clean.substr(i, 2), 16));
out.textContent = res || 'Hex inválido';
} else if (op === 'rot13') {
out.textContent = val.replace(/[a-zA-Z]/g, function (c) {
var base = c <= 'Z' ? 90 : 122;
var code = c.charCodeAt(0) + 13;
return String.fromCharCode(base >= code ? code : code - 26);
});
} else if (op === 'defang') {
out.textContent = val.split('http://').join('hxxp://').split('https://').join('hxxps://').split('.').join('[.]');
} else if (op === 'refang') {
out.textContent = val.split('hxxp://').join('http://').split('hxxps://').join('https://').split('[.]').join('.');
}
playTone('success');
} catch (e) {
out.textContent = '⚠️ Formato no compatible con esta operación.';
}
}
function renderIocsAndCorrelationTab() {
var box = document.getElementById('iocsAndCorrelationContainer');
if (!box) return;
box.innerHTML = '';
var snap = getActiveIocSnapshot();
var defangIp = snap.ip.split('.').join('[.]');
var defangDom = snap.domain.split('.').join('[.]');
var card1 = document.createElement('div');
card1.style.cssText = 'background:#050811; border:1px solid #22c55e; border-radius:8px; padding:0.65rem; margin-bottom:0.6rem;';
var head1 = document.createElement('div');
head1.style.cssText = 'display:flex; justify-content:space-between; align-items:center; margin-bottom:0.35rem;';
var t1 = document.createElement('strong');
t1.style.cssText = 'color:#4ade80; font-size:0.8rem;';
t1.textContent = '🎯 IOCs Aislados y Neutralizados (' + snap.source + ')';
var btnSave = document.createElement('button');
btnSave.type = 'button';
btnSave.className = 'btn btn-xs btn-amber';
btnSave.textContent = '🗒️ Guardar en Notas';
btnSave.onclick = saveCurrentIocToNotepad;
head1.appendChild(t1);
head1.appendChild(btnSave);
card1.appendChild(head1);
var body1 = document.createElement('div');
body1.style.cssText = 'font-family:var(--font-mono); font-size:0.74rem; color:#bae6fd; line-height:1.5;';
[
'• IP Indicador (Defang): ' + defangIp,
'• Dominio (Defang): ' + defangDom,
'• SHA-256: ' + (snap.type === 'hash' ? snap.ioc : 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855')
].forEach(function (line) {
var d = document.createElement('div');
d.textContent = line;
body1.appendChild(d);
});
card1.appendChild(body1);
box.appendChild(card1);
}
function saveCurrentIocToNotepad() {
var snap = getActiveIocSnapshot();
var line = '[' + snap.source + '] IP: ' + snap.ip.split('.').join('[.]') + ' | Dom: ' + snap.domain.split('.').join('[.]');
state.notepad.iocs = (state.notepad.iocs ? state.notepad.iocs + '\n' : '') + line;
saveState();
if (typeof toggleNotepadDrawer === 'function') toggleNotepadDrawer(true);
showToast('🗒️ IOCs guardados en tu Cuaderno.');
}
function copyActiveConsoleLogs() {
var el = document.getElementById('cliOutputScreen');
var txt = el ? el.textContent : '';
if (navigator.clipboard) navigator.clipboard.writeText(txt);
showToast('📋 Salida de consola copiada.');
}
function clearActiveConsole() {
var screen = document.getElementById('cliOutputScreen');
if (screen) screen.textContent = '[Consola limpiada]';
}