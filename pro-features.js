/* ============================================================================
   CYBERARENA THM — PRO-FEATURES.JS (PARTE 1: KILL CHAIN CRISIS & COPILOTO IA)
   ============================================================================ */

var KILL_CHAIN_CAMPAIGNS = [
  {
    id: 'KC-01',
    title: 'Operación Eclipse · De Phishing a Intento de Ransomware',
    xp: 450,
    stages: [
      {
        stage: 'Fase 1 · Acceso Inicial (T1566 Phishing)',
        alert: 'Correo externo suplantando a Recursos Humanos con enlace malicioso hacia portal-nomina-sync.test.',
        evidence: 'SMTP: spf=fail; dmarc=fail | Usuario c.rodriguez hizo clic y otorgó permiso OAuth Mail.ReadWrite.',
        q: '¿Qué acción de contención inmediata frena el compromiso de identidad en esta Fase 1?',
        opts: [
          'Poner correo en cuarentena y revocar tokens OAuth / sesiones activas (SOAR 3)',
          'Reiniciar el servidor de impresión',
          'Cerrar como Falso Positivo'
        ],
        ans: 0,
        escalationNote: 'Si no se revoca el token, el atacante usa el correo interno para enviar macros a Finanzas.'
      },
      {
        stage: 'Fase 2 · Ejecución & Persistencia (T1059.001 PowerShell)',
        alert: 'El equipo WKS-FINANZAS-04 ejecutó powershell.exe -nop -w hidden -enc desde un documento adjunto.',
        evidence: 'Sysmon ID 1: Parent=winword.exe -> Child=powershell.exe | Conexión saliente a 185.220.101.44:443.',
        q: '¿Cómo detienes la ejecución del implante antes de que escale privilegios en la red?',
        opts: [
          'Aislar el endpoint WKS-FINANZAS-04 en el EDR y bloquear 185.220.101.44 en Firewall',
          'Desinstalar Microsoft Word en toda la empresa',
          'Cambiar la contraseña del Wi-Fi de invitados'
        ],
        ans: 0,
        escalationNote: 'Si el host no se aísla, el atacante extrae credenciales de memoria y busca cuentas de servicio.'
      },
      {
        stage: 'Fase 3 · Acceso a Credenciales (T1558.003 Kerberoasting)',
        alert: 'El controlador de dominio DC01 registró 45 solicitudes TGS RC4 (Event ID 4769) en 3 segundos.',
        evidence: 'Security Event 4769: ServiceName=MSSQLSvc | TicketEncryptionType=0x17 (RC4) desde WKS-FINANZAS-04.',
        q: '¿Qué medida técnica neutraliza el ticket robado y blinda las cuentas de servicio AD?',
        opts: [
          'Rotar clave de cuenta de servicio, migrar a gMSA y forzar cifrado AES256',
          'Apagar el Controlador de Dominio DC01',
          'Bloquear el puerto TCP/80'
        ],
        ans: 0,
        escalationNote: 'Con la cuenta de servicio comprometida, el atacante intenta borrar copias de seguridad.'
      },
      {
        stage: 'Fase 4 · Impacto Pre-Ransomware (T1490 vssadmin)',
        alert: 'Alerta crítica pre-ransomware: vssadmin.exe delete shadows /all /quiet en SRV-ARCHIVOS.',
        evidence: 'Sysmon ID 1: vssadmin.exe delete shadows /all | Tráfico SMB masivo hacia carpetas compartidas.',
        q: '¿Cuál es el protocolo de emergencia CSIRT para evitar el cifrado total de la empresa?',
        opts: [
          'Aislamiento inmediato de SRV-ARCHIVOS, bloqueo SMB lateral y activación de respaldo inmutable',
          'Enviar un correo preguntando si alguien está haciendo mantenimiento',
          'Ejecutar ping -t al servidor'
        ],
        ans: 0,
        escalationNote: '¡Contención total lograda! Has salvado la infraestructura corporativa.'
      }
    ]
  }
];

var activeKcIdx = 0;
var activeKcStage = 0;

function openKillChainCrisisModal() {
  var card = openUniversalModal();
  card.style.borderColor = '#ef4444';
  var camp = KILL_CHAIN_CAMPAIGNS[activeKcIdx] || KILL_CHAIN_CAMPAIGNS[0];
  var st = camp.stages[activeKcStage];

  makeModalHeader(card, '🔥 Crisis Kill Chain Multi-Etapa · ' + camp.title);

  var prog = document.createElement('div');
  prog.className = 'theory-box';
  prog.style.marginBottom = '0.6rem';
  prog.textContent = '📊 Progreso de Contención: Etapa ' + (activeKcStage + 1) + ' de ' + camp.stages.length + ' (' + st.stage + ') · Recompensa Total: +' + camp.xp + ' XP';
  card.appendChild(prog);

  var evBox = document.createElement('div');
  evBox.className = 'step-box';
  evBox.style.borderLeft = '4px solid #ef4444';
  var t1 = document.createElement('strong');
  t1.style.color = '#fca5a5';
  t1.textContent = '🚨 Incidente Activo: ' + st.alert;
  var t2 = document.createElement('div');
  t2.style.cssText = 'font-family:var(--font-mono); font-size:0.75rem; color:#bae6fd; margin-top:0.35rem;';
  t2.textContent = st.evidence;
  evBox.appendChild(t1);
  evBox.appendChild(t2);
  card.appendChild(evBox);

  var qBox = document.createElement('div');
  qBox.className = 'step-box';
  var qT = document.createElement('strong');
  qT.style.cssText = 'display:block; margin-bottom:0.45rem; color:#fde047;';
  qT.textContent = '❓ ' + st.q;
  qBox.appendChild(qT);

  st.opts.forEach(function (optTxt, idx) {
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'btn btn-sm';
    btn.style.cssText = 'width:100%; margin-bottom:0.35rem; justify-content:flex-start; text-align:left;';
    btn.textContent = '⚡ ' + optTxt;
    btn.onclick = function () {
      if (idx === st.ans) {
        playTone('success');
        if (activeKcStage + 1 < camp.stages.length) {
          activeKcStage++;
          showToast('✅ ¡Fase contenida! El atacante intenta escalar a la siguiente etapa...');
          openKillChainCrisisModal();
        } else {
          state.xp += camp.xp;
          activeKcStage = 0;
          saveState();
          updateTopHeaderUI();
          closeUniversalModal();
          showToast('🏆 ¡Campaña Kill Chain neutralizada por completo! +' + camp.xp + ' XP.');
        }
      } else {
        playTone('critical');
        showToast('💥 ¡Contención fallida! ' + st.escalationNote);
      }
    };
    qBox.appendChild(btn);
  });
  card.appendChild(qBox);
}

/* ==================== COPILOTO IA CONTEXTUAL (MEJORA DE VALERIA L2) ==================== */
var originalAskTeamHint = typeof askTeamHint === 'function' ? askTeamHint : null;

askTeamHint = function () {
  var snap = getActiveIocSnapshot();
  var cliTxt = (document.getElementById('cliOutputScreen')?.textContent || '').toLowerCase();
  var advice = '';

  if (!cliTxt.includes('nmap') && (state.activeModule === 'pentest' || state.activeModule === 'thmgames')) {
    advice = 'Copiloto L2: Aún no has escaneado los puertos de ' + snap.ip + '. Empieza ejecutando "nmap -sV ' + snap.ip + '" en la terminal.';
  } else if (!cliTxt.includes('whois') && (state.activeModule === 'siem' || state.activeModule === 'career')) {
    advice = 'Copiloto L2: Para ' + snap.source + ', revisa primero los logs con "cat" y consulta reputación con "whois ' + snap.ip + '" o en 🧰 OSINT.';
  } else if (cliTxt.includes('-enc')) {
    advice = 'Copiloto L2: Detecté un parámetro "-enc" Base64 en tu consola. Copia esa cadena, abre la pestaña "🍳 CyberChef" y aplica "Base64 Decode".';
  } else {
    advice = 'Copiloto L2: Ya tienes telemetría clave de ' + snap.source + ' (' + snap.ioc + '). Verifica el panel 🩻 X-Ray inferior derecho para confirmar la acción final.';
  }

  state.chatHistory.push({
    sender: '🤖 Valeria (Copiloto IA L2)',
    time: new Date().toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' }),
    text: advice
  });
  saveState();
  renderChatMessages();
};
/* ============================================================================
   CYBERARENA THM — PRO-FEATURES.JS (PARTE 2: REPASO, MITRE HEATMAP & PDF)
   ============================================================================ */

/* ==================== 3. REPASO ESPACIADO DE 60 SEGUNDOS ==================== */
var SPACED_FLASHCARDS_DB = [
  { q: '¿Qué puerto utiliza el protocolo SMB en redes Windows / Active Directory?', a: '445', hint: 'Puerto TCP usado para carpetas compartidas y movimiento lateral PsExec.' },
  { q: '¿Qué Event ID de Windows indica un ataque de Kerberoasting con cifrado RC4 (0x17)?', a: '4769', hint: 'Solicitud de ticket de servicio TGS en el Controlador de Dominio.' },
  { q: '¿Qué Event ID de Sysmon detecta la lectura de memoria sobre lsass.exe (Mimikatz)?', a: '10', hint: 'ProcessAccess sobre lsass.exe.' },
  { q: '¿Qué mecanismo de AWS exige un token PUT previo para frenar SSRF hacia 169.254.169.254?', a: 'imdsv2', hint: 'Segunda versión del servicio de metadatos de instancias EC2.' },
  { q: '¿Qué directiva DMARC ordena rechazar por completo correos que fallan SPF y DKIM?', a: 'reject', hint: 'p=reject en el registro TXT _dmarc.' }
];

function openSpacedReviewModal() {
  var card = openUniversalModal();
  card.style.borderColor = '#38bdf8';
  makeModalHeader(card, '🔁 Repaso Espaciado Inteligente (Reto de Retención 60s)');

  var fc = SPACED_FLASHCARDS_DB[Math.floor(Math.random() * SPACED_FLASHCARDS_DB.length)];
  var qBox = document.createElement('div');
  qBox.className = 'theory-box';
  qBox.style.marginBottom = '0.6rem';
  var qT = document.createElement('strong');
  qT.style.display = 'block';
  qT.style.color = '#7dd3fc';
  qT.textContent = '🧠 Pregunta de Retención Rápida:';
  var qP = document.createElement('p');
  qP.style.marginTop = '0.35rem';
  qP.textContent = fc.q;
  var qH = document.createElement('small');
  qH.style.color = 'var(--text-muted)';
  qH.textContent = 'Pista: ' + fc.hint;
  qBox.appendChild(qT);
  qBox.appendChild(qP);
  qBox.appendChild(qH);
  card.appendChild(qBox);

  var row = document.createElement('div');
  row.style.cssText = 'display:flex; gap:0.45rem;';
  var inp = document.createElement('input');
  inp.type = 'text';
  inp.placeholder = 'Escribe tu respuesta corta...';
  var btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'btn btn-sm btn-green';
  btn.textContent = 'Verificar (+40 XP)';
  btn.onclick = function () {
    if (inp.value.trim().toLowerCase().includes(fc.a)) {
      state.xp += 40;
      saveState();
      updateTopHeaderUI();
      closeUniversalModal();
      playTone('success');
      showToast('🔁 ¡Memoria reforzada! +40 XP.');
    } else {
      playTone('critical');
      showToast('❌ Respuesta esperada: ' + fc.a.toUpperCase());
    }
  };
  row.appendChild(inp);
  row.appendChild(btn);
  card.appendChild(row);
}

/* ==================== 4. MAPA VISUAL MITRE ATT&CK (HEATMAP) ==================== */
function openMitreHeatmapModal() {
  var card = openUniversalModal();
  makeModalHeader(card, '🗺️ Mapa Visual MITRE ATT&CK · Cobertura Operativa');

  var solvedCount = (state.solvedCases || new Array()).length;
  var purpleCount = Object.keys(state.purpleCompleted || {}).length;
  var huntCount = Object.keys(state.huntingCompleted || {}).length;

  var summary = document.createElement('div');
  summary.className = 'theory-box';
  summary.style.marginBottom = '0.65rem';
  summary.textContent = '📊 Cobertura Actual: ' + solvedCount + ' casos SIEM resueltos · ' + purpleCount + ' escenarios Purple · ' + huntCount + ' operaciones Threat Hunting.';
  card.appendChild(summary);

  var grid = document.createElement('div');
  grid.style.cssText = 'display:grid; grid-template-columns:repeat(auto-fill, minmax(180px, 1fr)); gap:0.5rem;';

  (MITRE_12_SCENARIOS || new Array()).forEach(function (sc, idx) {
    var covered = solvedCount > idx || purpleCount > (idx % 5) || huntCount > 0;
    var cell = document.createElement('div');
    cell.style.cssText = 'padding:0.55rem; border-radius:8px; border:1px solid ' + (covered ? '#22c55e' : '#1e2d4a') + '; background:' + (covered ? 'rgba(34,197,94,0.14)' : '#050811') + ';';

    var top = document.createElement('div');
    top.style.cssText = 'display:flex; justify-content:space-between; font-size:0.7rem; color:#94a3b8;';
    top.textContent = sc.tactic + ' · ' + sc.mitre;

    var name = document.createElement('strong');
    name.style.cssText = 'display:block; font-size:0.78rem; margin-top:0.25rem; color:' + (covered ? '#4ade80' : '#cbd5e1') + ';';
    name.textContent = (covered ? '✅ ' : '⬜ ') + sc.title;

    cell.appendChild(top);
    cell.appendChild(name);
    grid.appendChild(cell);
  });
  card.appendChild(grid);
}

/* ==================== 5. EXPORTADOR DE INFORME EJECUTIVO PDF / HTML ==================== */
function exportPrintableExecutivePdf() {
  var rank = getRankInfo();
  var snap = getActiveIocSnapshot();
  var cases = (state.solvedCases || new Array()).slice(0, 8);
  var projects = (state.projectsPool || new Array()).filter(function (p) { return !!state.projectsCompleted[p.id]; });

  var w = window.open('', '_blank', 'width=900,height=750');
  if (!w) {
    showToast('⚠️ Permite las ventanas emergentes en tu navegador para generar el PDF.');
    return;
  }

  var doc = w.document;
  doc.open();
  doc.write('<!DOCTYPE html><html lang="es"><head><meta charset="UTF-8"><title>Informe Ejecutivo SOC & Pentesting</title>');
  doc.write('<style>body{font-family:Segoe UI,Arial,sans-serif;color:#0f172a;padding:32px;line-height:1.5;}h1{color:#0284c7;border-bottom:2px solid #0284c7;padding-bottom:8px;}h2{color:#1e293b;margin-top:24px;border-left:4px solid #0284c7;padding-left:10px;}.card{background:#f8fafc;border:1px solid #cbd5e1;border-radius:8px;padding:14px;margin:10px 0;}table{width:100%;border-collapse:collapse;margin-top:10px;}th,td{border:1px solid #cbd5e1;padding:8px;text-align:left;font-size:13px;}th{background:#e2e8f0;}@media print{.no-print{display:none;}}</style>');
  doc.write('</head><body>');
  doc.write('<div class="no-print" style="margin-bottom:16px;"><button onclick="window.print()" style="background:#0284c7;color:#fff;border:none;padding:10px 18px;border-radius:6px;font-weight:bold;cursor:pointer;">🖨️ Imprimir o Guardar como PDF</button></div>');
  doc.write('<h1>🛡️ Informe Ejecutivo de Operaciones de Ciberseguridad</h1>');
  doc.write('<div class="card"><strong>Analista:</strong> ' + rank.title + ' (' + state.xp + ' XP)<br><strong>Fecha de Emisión:</strong> ' + new Date().toLocaleString('es-CO') + '<br><strong>Objetivo / Caso Activo:</strong> ' + snap.source + ' (' + snap.ioc + ')</div>');

  doc.write('<h2>1. Resumen de Incidentes Contenidos (SOC / CSIRT)</h2>');
  if (!cases.length) {
    doc.write('<p>No hay incidentes cerrados registrados aún en esta sesión.</p>');
  } else {
    doc.write('<table><thead><tr><th>ID</th><th>Incidente</th><th>Activo</th><th>Veredicto</th><th>Playbook SOAR</th></tr></thead><tbody>');
    cases.forEach(function (c) {
      doc.write('<tr><td>' + c.id + '</td><td>' + c.title + '</td><td>' + c.host + '</td><td>' + c.verdict + '</td><td>' + c.soar + '</td></tr>');
    });
    doc.write('</tbody></table>');
  }

  doc.write('<h2>2. Auditorías & Proyectos Técnicos Validados</h2>');
  if (!projects.length) {
    doc.write('<p>Completa proyectos prácticos en el simulador para incluirlos automáticamente en este reporte.</p>');
  } else {
    projects.forEach(function (p) {
      doc.write('<div class="card"><strong>' + p.title + '</strong> (' + p.tools + ')<br><em>Conclusiones del Analista:</em> ' + (state.projectNotes[p.id] || 'Validado en laboratorio.') + '</div>');
    });
  }

  doc.write('<h2>3. Recomendaciones Estratégicas</h2>');
  doc.write('<ul><li>Aplicar principio de mínimo privilegio, autenticación multifactor (MFA) y segmentación Zero-Trust.</li><li>Mantener reglas de correlación SIEM actualizadas y políticas DMARC en modo p=reject.</li></ul>');
  doc.write('</body></html>');
  doc.close();
}
