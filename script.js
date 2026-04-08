/* ===========================
   PAINEL DO MESTRE RPG v4.0
   script.js
   =========================== */

// ===================== DADOS DE RAÇA =====================
const RACAS = {
  humano:     { nome: 'Humano',     buffs: { VIDA: 1, SORTE: 1 }, debuffs: {}, desc: '+1 Vida, +1 Sorte' },
  elfo:       { nome: 'Elfo',       buffs: { AGILIDADE: 2, PERCEPÇÃO: 1 }, debuffs: { FORÇA: 1 }, desc: '+2 Agilidade, +1 Percepção, -1 Força' },
  anao:       { nome: 'Anão',       buffs: { VIDA: 2, FORÇA: 1 }, debuffs: { AGILIDADE: 1 }, desc: '+2 Vida, +1 Força, -1 Agilidade' },
  dragonborn: { nome: 'Dragonborn', buffs: { FORÇA: 2, CARISMA: 1 }, debuffs: { SORTE: 1 }, desc: '+2 Força, +1 Carisma, -1 Sorte' },
  orc:        { nome: 'Orc',        buffs: { FORÇA: 3 }, debuffs: { INTELIGÊNCIA: 1, CARISMA: 1 }, desc: '+3 Força, -1 Inteligência, -1 Carisma' },
  goblin:     { nome: 'Goblin',     buffs: { AGILIDADE: 2, SORTE: 1 }, debuffs: { VIDA: 1, FORÇA: 1 }, desc: '+2 Agilidade, +1 Sorte, -1 Vida, -1 Força' },
  tiefling:   { nome: 'Tiefling',   buffs: { INTELIGÊNCIA: 2, CARISMA: 1 }, debuffs: { SORTE: 1 }, desc: '+2 Inteligência, +1 Carisma, -1 Sorte' },
  fada:       { nome: 'Fada',       buffs: { AGILIDADE: 1, CARISMA: 2 }, debuffs: { FORÇA: 2 }, desc: '+1 Agilidade, +2 Carisma, -2 Força' },
  triton:     { nome: 'Tritão',     buffs: { PERCEPÇÃO: 2, VIDA: 1 }, debuffs: { SORTE: 1 }, desc: '+2 Percepção, +1 Vida, -1 Sorte' },
  meifera:    { nome: 'Meio-fera',  buffs: { FORÇA: 1, AGILIDADE: 1, PERCEPÇÃO: 1 }, debuffs: { CARISMA: 1 }, desc: '+1 Força, +1 Agilidade, +1 Percepção, -1 Carisma' },
};

const ATRIBUTOS = ['VIDA', 'FORÇA', 'AGILIDADE', 'SORTE', 'CARISMA', 'INTELIGÊNCIA', 'PERCEPÇÃO'];
const BASE_PONTOS = 37;

// ===================== STATE =====================
let atqCounter = 0;
let bossAtqCounter = 0;
let pendingPin = null;
let diceHistory = [];

// ===================== TABS =====================
document.querySelectorAll('.tab-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
    document.querySelectorAll('.tab-pane').forEach(p => p.classList.remove('active'));
    btn.classList.add('active');
    document.getElementById('tab-' + btn.dataset.tab).classList.add('active');
  });
});

// ===================== PERSONAGENS =====================
function buildAtributosGrid() {
  const grid = document.getElementById('atributos-grid');
  grid.innerHTML = '';
  ATRIBUTOS.forEach(attr => {
    const div = document.createElement('div');
    div.className = 'attr-field';
    div.innerHTML = `
      <label>${attr}</label>
      <div class="attr-row">
        <button class="attr-btn" onclick="adjustAttr('${attr}', -1)">−</button>
        <input type="number" id="attr-${attr}" value="1" min="1" max="99" readonly />
        <button class="attr-btn" onclick="adjustAttr('${attr}', 1)">+</button>
      </div>`;
    grid.appendChild(div);
  });
  updatePontos();
}

function getAttrValues() {
  const vals = {};
  ATRIBUTOS.forEach(a => vals[a] = parseInt(document.getElementById('attr-' + a).value) || 1);
  return vals;
}

function getSumAttr() {
  return Object.values(getAttrValues()).reduce((s, v) => s + v, 0);
}

function updatePontos() {
  const used = getSumAttr() - ATRIBUTOS.length; // base 1 em cada
  const remaining = BASE_PONTOS - used;
  const el = document.getElementById('pontos-restantes');
  el.textContent = remaining;
  el.className = 'pontos-count' + (remaining < 0 ? ' danger' : '');
}

function adjustAttr(attr, delta) {
  const input = document.getElementById('attr-' + attr);
  const cur = parseInt(input.value) || 1;
  const newVal = Math.max(1, cur + delta);

  if (delta > 0) {
    const used = getSumAttr() - ATRIBUTOS.length;
    if (used >= BASE_PONTOS) return; // sem pontos
  }

  input.value = newVal;
  updatePontos();
}

function updateRacaInfo() {
  const raca = document.getElementById('char-raca').value;
  const r = RACAS[raca];
  document.getElementById('raca-info').innerHTML =
    `<strong style="color:var(--gold)">${r.nome}</strong> — ${r.desc}`;
}

document.getElementById('char-raca').addEventListener('change', updateRacaInfo);

function addAtaqueRow(container, prefix = 'atq', nome = '', dano = '') {
  const id = ++atqCounter;
  const row = document.createElement('div');
  row.className = 'ataque-row';
  row.dataset.id = id;
  row.innerHTML = `
    <input type="text" placeholder="Nome do ataque" value="${nome}" data-field="nome" />
    <input type="text" placeholder="Dano (ex: 2d6)" value="${dano}" data-field="dano" />
    <button class="ataque-del" onclick="removeAtaque(this, '${container}')">✕</button>`;
  document.getElementById(container).appendChild(row);
}

function removeAtaque(btn, containerId) {
  btn.closest('.ataque-row').remove();
}

function getAtaques(containerId) {
  const rows = document.querySelectorAll(`#${containerId} .ataque-row`);
  return Array.from(rows).map(r => ({
    nome: r.querySelector('[data-field="nome"]').value,
    dano: r.querySelector('[data-field="dano"]').value,
  })).filter(a => a.nome || a.dano);
}

// Inicia com 5 ataques
function initAtaques() {
  for (let i = 0; i < 5; i++) addAtaqueRow('ataques-list');
}

document.getElementById('add-ataque').addEventListener('click', () => addAtaqueRow('ataques-list'));

document.getElementById('salvar-personagem').addEventListener('click', () => {
  const nome = document.getElementById('char-nome').value.trim();
  const classe = document.getElementById('char-classe').value.trim();
  const raca = document.getElementById('char-raca').value;

  if (!nome) { alert('Digite o nome do personagem!'); return; }

  const attrs = getAttrValues();
  const racaData = RACAS[raca];

  // Aplica buffs/debuffs
  const final = { ...attrs };
  Object.entries(racaData.buffs).forEach(([k, v]) => final[k] = (final[k] || 0) + v);
  Object.entries(racaData.debuffs).forEach(([k, v]) => final[k] = (final[k] || 0) - v);

  const personagem = {
    id: Date.now(),
    nome, classe,
    raca: racaData.nome,
    attrs: final,
    ataques: getAtaques('ataques-list'),
  };

  const salvos = JSON.parse(localStorage.getItem('personagens') || '[]');
  salvos.push(personagem);
  localStorage.setItem('personagens', JSON.stringify(salvos));
  renderCards();
  limparPersonagem();
});

document.getElementById('limpar-personagem').addEventListener('click', limparPersonagem);

function limparPersonagem() {
  document.getElementById('char-nome').value = '';
  document.getElementById('char-classe').value = '';
  document.getElementById('char-raca').value = 'humano';
  updateRacaInfo();
  ATRIBUTOS.forEach(a => document.getElementById('attr-' + a).value = 1);
  updatePontos();
  document.getElementById('ataques-list').innerHTML = '';
  atqCounter = 0;
  initAtaques();
}

function renderCards() {
  const salvos = JSON.parse(localStorage.getItem('personagens') || '[]');
  const grid = document.getElementById('cards-grid');
  grid.innerHTML = '';

  if (!salvos.length) {
    grid.innerHTML = '<p style="color:var(--text-muted);font-style:italic">Nenhum personagem salvo.</p>';
    return;
  }

  salvos.forEach(p => {
    const card = document.createElement('div');
    card.className = 'char-card';
    const nivel = p.nivel || 1;
    const badges = ATRIBUTOS.map(a =>
      `<div class="attr-badge">${a.slice(0,3)}: <strong>${p.attrs[a] ?? 0}</strong></div>`
    ).join('');
    const ataques = p.ataques.map(a =>
      `<div class="char-ataque-item"><span>${a.nome}</span><span>${a.dano}</span></div>`
    ).join('') || '<p style="color:var(--text-muted);font-size:0.85rem">Sem ataques</p>';

    card.innerHTML = `
      <div class="char-card-header">
        <div>
          <div class="char-card-name">${p.nome}</div>
          <div class="char-card-sub">${p.classe} · ${p.raca}</div>
        </div>
        <button class="char-card-del" onclick="deletarPersonagem(${p.id})">✕</button>
      </div>
      <div class="attr-badges">${badges}</div>
      <div class="char-ataques-list">
        <h4>Ataques</h4>
        ${ataques}
      </div>
      <div class="char-card-footer">
        <div class="char-level-info">Nível <strong>${nivel}</strong></div>
        <button class="btn-levelup" onclick="abrirLevelUp(${p.id})">⬆ Ganhar Nível</button>
      </div>`;
    grid.appendChild(card);
  });

  // Atualiza select de dados também
  populateDiceCharSelect();
}

function deletarPersonagem(id) {
  if (!confirm('Remover este personagem?')) return;
  const salvos = JSON.parse(localStorage.getItem('personagens') || '[]').filter(p => p.id !== id);
  localStorage.setItem('personagens', JSON.stringify(salvos));
  renderCards();
}

// ===================== BOSS MODE =====================
function loadBoss() {
  const boss = JSON.parse(localStorage.getItem('boss') || 'null');
  if (!boss) return;
  document.getElementById('boss-nome').value = boss.nome || '';
  document.getElementById('boss-vida-max').value = boss.vidaMax || '';
  document.getElementById('boss-vida-atual').value = boss.vidaAtual || '';
  updateBossHPBar();

  // Ataques do boss
  document.getElementById('boss-ataques-list').innerHTML = '';
  bossAtqCounter = 0;
  (boss.ataques || []).forEach(a => addBossAtaque(a.nome, a.dano));
}

function saveBoss() {
  const boss = {
    nome: document.getElementById('boss-nome').value,
    vidaMax: parseInt(document.getElementById('boss-vida-max').value) || 0,
    vidaAtual: parseInt(document.getElementById('boss-vida-atual').value) || 0,
    ataques: getBossAtaques(),
  };
  localStorage.setItem('boss', JSON.stringify(boss));
}

function updateBossHPBar() {
  const max = parseInt(document.getElementById('boss-vida-max').value) || 0;
  const atual = parseInt(document.getElementById('boss-vida-atual').value) || 0;
  const nome = document.getElementById('boss-nome').value || '—';
  const pct = max > 0 ? Math.min(100, Math.max(0, (atual / max) * 100)) : 0;

  document.getElementById('boss-hp-nome').textContent = nome;
  document.getElementById('boss-hp-numbers').textContent = `${atual} / ${max}`;
  const fill = document.getElementById('boss-hp-fill');
  fill.style.width = pct + '%';

  if (pct > 60) fill.style.background = 'linear-gradient(90deg, #8b0000, #c1121f, #e02a37)';
  else if (pct > 30) fill.style.background = 'linear-gradient(90deg, #7a4100, #c17200, #e08e00)';
  else fill.style.background = 'linear-gradient(90deg, #2d0a0a, #6b0000, #a00000)';
}

['boss-nome', 'boss-vida-max', 'boss-vida-atual'].forEach(id =>
  document.getElementById(id).addEventListener('input', updateBossHPBar)
);

document.getElementById('salvar-boss').addEventListener('click', () => {
  saveBoss();
  updateBossHPBar();
});

document.getElementById('boss-dmg-btn').addEventListener('click', () => {
  const dmg = parseInt(document.getElementById('boss-dmg-input').value) || 0;
  const atual = parseInt(document.getElementById('boss-vida-atual').value) || 0;
  document.getElementById('boss-vida-atual').value = Math.max(0, atual - dmg);
  updateBossHPBar();
  saveBoss();
  document.getElementById('boss-dmg-input').value = '';
});

document.getElementById('boss-heal-btn').addEventListener('click', () => {
  const heal = parseInt(document.getElementById('boss-dmg-input').value) || 0;
  const atual = parseInt(document.getElementById('boss-vida-atual').value) || 0;
  const max = parseInt(document.getElementById('boss-vida-max').value) || 0;
  document.getElementById('boss-vida-atual').value = Math.min(max, atual + heal);
  updateBossHPBar();
  saveBoss();
  document.getElementById('boss-dmg-input').value = '';
});

function addBossAtaque(nome = '', dano = '') {
  bossAtqCounter++;
  const row = document.createElement('div');
  row.className = 'ataque-row';
  row.innerHTML = `
    <input type="text" placeholder="Nome do ataque" value="${nome}" data-field="nome" />
    <input type="text" placeholder="Dano" value="${dano}" data-field="dano" />
    <button class="ataque-del" onclick="this.closest('.ataque-row').remove(); saveBoss()">✕</button>`;
  document.getElementById('boss-ataques-list').appendChild(row);
}

function getBossAtaques() {
  return Array.from(document.querySelectorAll('#boss-ataques-list .ataque-row')).map(r => ({
    nome: r.querySelector('[data-field="nome"]').value,
    dano: r.querySelector('[data-field="dano"]').value,
  }));
}

document.getElementById('boss-add-ataque').addEventListener('click', () => addBossAtaque());

// Boss Dice
document.querySelectorAll('#tab-boss .dice-btn').forEach(btn => {
  btn.addEventListener('click', function () {
    const sides = parseInt(this.dataset.sides);
    const result = Math.floor(Math.random() * sides) + 1;
    const el = document.getElementById('boss-dice-result');
    el.textContent = result;
    el.classList.remove('rolling');
    void el.offsetWidth;
    el.classList.add('rolling');
    document.getElementById('boss-dice-label').textContent = `D${sides}`;
  });
});

// ===================== LEVEL UP =====================
let levelUpState = { personagemId: null, pontosRestantes: 2, deltas: {} };

function abrirLevelUp(id) {
  const salvos = JSON.parse(localStorage.getItem('personagens') || '[]');
  const p = salvos.find(x => x.id === id);
  if (!p) return;

  levelUpState = { personagemId: id, pontosRestantes: 2, deltas: {} };
  ATRIBUTOS.forEach(a => levelUpState.deltas[a] = 0);

  document.getElementById('levelup-sub').textContent = `${p.nome} — Nível ${(p.nivel || 1) + 1}`;
  document.getElementById('levelup-pontos-count').textContent = 2;

  const container = document.getElementById('levelup-attrs');
  container.innerHTML = '';
  ATRIBUTOS.forEach(a => {
    const row = document.createElement('div');
    row.className = 'levelup-attr-row';
    row.innerHTML = `
      <label>${a}</label>
      <span class="levelup-current">Atual: <strong style="color:var(--gold)">${p.attrs[a] ?? 0}</strong></span>
      <div class="levelup-attr-controls">
        <button class="attr-btn" onclick="levelUpAdjust('${a}', -1)">−</button>
        <span id="lu-delta-${a}">+0</span>
        <button class="attr-btn" onclick="levelUpAdjust('${a}', 1)">+</button>
      </div>`;
    container.appendChild(row);
  });

  document.getElementById('levelup-modal').style.display = 'flex';
}

function levelUpAdjust(attr, delta) {
  if (delta > 0 && levelUpState.pontosRestantes <= 0) return;
  if (delta < 0 && levelUpState.deltas[attr] <= 0) return;

  levelUpState.deltas[attr] += delta;
  levelUpState.pontosRestantes -= delta;

  document.getElementById(`lu-delta-${attr}`).textContent =
    (levelUpState.deltas[attr] >= 0 ? '+' : '') + levelUpState.deltas[attr];
  document.getElementById('levelup-pontos-count').textContent = levelUpState.pontosRestantes;
}

document.getElementById('levelup-confirmar').addEventListener('click', () => {
  const salvos = JSON.parse(localStorage.getItem('personagens') || '[]');
  const idx = salvos.findIndex(x => x.id === levelUpState.personagemId);
  if (idx === -1) return;

  ATRIBUTOS.forEach(a => {
    salvos[idx].attrs[a] = (salvos[idx].attrs[a] || 0) + levelUpState.deltas[a];
  });
  salvos[idx].nivel = (salvos[idx].nivel || 1) + 1;

  localStorage.setItem('personagens', JSON.stringify(salvos));
  document.getElementById('levelup-modal').style.display = 'none';
  renderCards();
});

document.getElementById('levelup-cancelar').addEventListener('click', () => {
  document.getElementById('levelup-modal').style.display = 'none';
});

// ===================== DADOS GERAIS =====================
function populateDiceCharSelect() {
  const select = document.getElementById('dice-char-select');
  const current = select.value;
  select.innerHTML = '<option value="">— Nenhum (sem bônus) —</option>';
  const salvos = JSON.parse(localStorage.getItem('personagens') || '[]');
  salvos.forEach(p => {
    const opt = document.createElement('option');
    opt.value = p.id;
    opt.textContent = `${p.nome} (Nv.${p.nivel || 1})`;
    select.appendChild(opt);
  });
  if (current) select.value = current;
  checkDiceBonus();
}

function getSelectedChar() {
  const id = parseInt(document.getElementById('dice-char-select').value);
  if (!id) return null;
  const salvos = JSON.parse(localStorage.getItem('personagens') || '[]');
  return salvos.find(p => p.id === id) || null;
}

function checkDiceBonus() {
  const p = getSelectedChar();
  const badge = document.getElementById('dice-bonus-badge');
  if (!p) { badge.style.display = 'none'; return; }
  const temBonus = hasAllAttrsAbove5(p);
  badge.style.display = temBonus ? 'block' : 'none';
}

function hasAllAttrsAbove5(p) {
  // Verifica todos os atributos EXCETO VIDA
  return ATRIBUTOS.filter(a => a !== 'VIDA').every(a => (p.attrs[a] || 0) > 5);
}

document.getElementById('dice-char-select').addEventListener('change', checkDiceBonus);

document.querySelectorAll('#tab-ferramentas .dice-btn-main').forEach(btn => {
  btn.addEventListener('click', function () {
    const sides = parseInt(this.dataset.sides);
    const raw = Math.floor(Math.random() * sides) + 1;
    const p = getSelectedChar();
    const bonus = p && hasAllAttrsAbove5(p) ? 1 : 0;
    const result = Math.min(sides, raw + bonus); // não ultrapassa o máximo do dado

    const el = document.getElementById('dice-result');
    el.textContent = result;
    el.classList.remove('rolling');
    void el.offsetWidth;
    el.classList.add('rolling');
    document.getElementById('dice-label').textContent = `D${sides}` + (p ? ` — ${p.nome}` : '');

    const bonusInfo = document.getElementById('dice-bonus-info');
    if (bonus) {
      bonusInfo.style.display = 'block';
      bonusInfo.textContent = `✦ Rolou ${raw} + 1 bônus (atributos > 5)`;
    } else {
      bonusInfo.style.display = 'none';
    }

    // Histórico
    diceHistory.unshift({ sides, result, raw, bonus, char: p?.nome || null });
    if (diceHistory.length > 20) diceHistory.pop();
    renderDiceHistory();
  });
});

function renderDiceHistory() {
  const list = document.getElementById('dice-history-list');
  list.innerHTML = diceHistory.map(d => {
    const bonusTxt = d.bonus ? ` <span style="color:var(--gold);font-size:0.75em">(+1✦)</span>` : '';
    const charTxt = d.char ? ` <span style="color:var(--text-muted)">${d.char}</span>` : '';
    return `<li>D${d.sides}: <strong>${d.result}</strong>${bonusTxt}${charTxt}</li>`;
  }).join('');
}

// ===================== MAPA =====================
let mapPins = JSON.parse(localStorage.getItem('mapaPins') || '[]');
let pendingPinCoords = null;

document.getElementById('mapa-upload').addEventListener('change', function (e) {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = function (ev) {
    const imgSrc = ev.target.result;
    localStorage.setItem('mapaImagem', imgSrc);
    showMapImage(imgSrc);
  };
  reader.readAsDataURL(file);
});

function showMapImage(src) {
  const img = document.getElementById('mapa-img');
  img.src = src;
  img.style.display = 'block';
  document.getElementById('mapa-placeholder').style.display = 'none';
  renderPins();
}

document.getElementById('mapa-container').addEventListener('click', function (e) {
  if (e.target === document.getElementById('mapa-img') ||
      e.target === document.getElementById('mapa-container') ||
      e.target === document.getElementById('pins-layer')) {

    const rect = document.getElementById('mapa-container').getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    pendingPinCoords = { x, y };

    document.getElementById('pin-legenda').value = '';
    document.getElementById('pin-modal').style.display = 'flex';
    setTimeout(() => document.getElementById('pin-legenda').focus(), 50);
  }
});

document.getElementById('pin-confirmar').addEventListener('click', () => {
  const legenda = document.getElementById('pin-legenda').value.trim() || 'Pin';
  if (pendingPinCoords) {
    mapPins.push({ ...pendingPinCoords, legenda });
    savePins();
    renderPins();
  }
  document.getElementById('pin-modal').style.display = 'none';
  pendingPinCoords = null;
});

document.getElementById('pin-cancelar').addEventListener('click', () => {
  document.getElementById('pin-modal').style.display = 'none';
  pendingPinCoords = null;
});

document.getElementById('pin-legenda').addEventListener('keydown', e => {
  if (e.key === 'Enter') document.getElementById('pin-confirmar').click();
  if (e.key === 'Escape') document.getElementById('pin-cancelar').click();
});

document.getElementById('mapa-limpar-pins').addEventListener('click', () => {
  if (!confirm('Limpar todos os pins?')) return;
  mapPins = [];
  savePins();
  renderPins();
});

document.getElementById('mapa-limpar-tudo').addEventListener('click', () => {
  if (!confirm('Limpar mapa e todos os pins?')) return;
  mapPins = [];
  savePins();
  localStorage.removeItem('mapaImagem');
  document.getElementById('mapa-img').style.display = 'none';
  document.getElementById('mapa-placeholder').style.display = 'flex';
  document.getElementById('pins-layer').innerHTML = '';
});

function savePins() {
  localStorage.setItem('mapaPins', JSON.stringify(mapPins));
}

function renderPins() {
  const layer = document.getElementById('pins-layer');
  layer.innerHTML = '';
  mapPins.forEach((pin, i) => {
    const el = document.createElement('div');
    el.className = 'map-pin';
    el.style.left = pin.x + '%';
    el.style.top = pin.y + '%';
    el.innerHTML = `<div class="pin-label">${pin.legenda}</div><div class="pin-dot"></div>`;
    el.title = 'Clique duplo para remover';
    el.addEventListener('dblclick', (e) => {
      e.stopPropagation();
      mapPins.splice(i, 1);
      savePins();
      renderPins();
    });
    layer.appendChild(el);
  });
}

function loadMapa() {
  const imgSrc = localStorage.getItem('mapaImagem');
  if (imgSrc) showMapImage(imgSrc);
  else renderPins();
}

// ===================== IA ASSISTENTE =====================
let iaHistory = [];

const IA_SYSTEM = `Você é um assistente especializado em RPG de Mesa, trabalhando como ajudante do Mestre. 
Sua personalidade é épica, criativa e imersiva — fala com um leve tom medieval/fantástico mas de forma clara.
Você ajuda a criar NPCs, encontros, histórias, dungeons, armadilhas, descrições de ambientes, ganchos de aventura, balanceamento de combate, magias, itens mágicos e qualquer coisa relacionada a RPG de mesa.
Respostas devem ser ricas, detalhadas e prontas para usar na mesa. Use formatação quando ajudar (negrito para nomes, listas para habilidades etc).
Responda SEMPRE em português do Brasil.`;

async function enviarMensagemIA(mensagem) {
  if (!mensagem.trim()) return;

  // Adiciona mensagem do usuário
  iaHistory.push({ role: 'user', content: mensagem });
  renderIAMessage('user', mensagem);

  // Mostra loading
  const loadingId = 'ia-loading-' + Date.now();
  renderIAMessage('assistant', '...', loadingId, true);

  const input = document.getElementById('ia-input');
  const btn = document.getElementById('ia-send-btn');
  input.disabled = true;
  btn.disabled = true;

  try {
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: 'claude-sonnet-4-20250514',
        max_tokens: 1000,
        system: IA_SYSTEM,
        messages: iaHistory,
      }),
    });

    const data = await response.json();
    const texto = data.content?.map(c => c.text || '').join('') || 'Erro na resposta.';

    // Remove loading e mostra resposta
    document.getElementById(loadingId)?.closest('.ia-message')?.remove();
    iaHistory.push({ role: 'assistant', content: texto });
    renderIAMessage('assistant', texto);

  } catch (err) {
    document.getElementById(loadingId)?.closest('.ia-message')?.remove();
    renderIAMessage('assistant', '⚠ Erro ao conectar com a IA. Verifique sua conexão.');
  }

  input.disabled = false;
  btn.disabled = false;
  input.focus();
}

function renderIAMessage(role, texto, id = null, loading = false) {
  const container = document.getElementById('ia-chat-container');
  const div = document.createElement('div');
  div.className = `ia-message ia-${role}`;

  const avatar = role === 'assistant' ? '⚔' : '👤';
  const bubble = document.createElement('div');
  bubble.className = 'ia-bubble' + (loading ? ' loading' : '');
  if (id) bubble.id = id;

  // Formata markdown simples
  if (!loading) {
    bubble.innerHTML = formatIAText(texto);
  } else {
    bubble.textContent = '';
  }

  div.innerHTML = `<div class="ia-avatar">${avatar}</div>`;
  div.appendChild(bubble);
  container.appendChild(div);
  container.scrollTop = container.scrollHeight;
}

function formatIAText(text) {
  return text
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.*?)\*/g, '<em>$1</em>')
    .replace(/^• /gm, '&bull; ')
    .replace(/\n/g, '<br>');
}

function iaQuickPrompt(text) {
  document.getElementById('ia-input').value = text;
  enviarMensagemIA(text);
  document.getElementById('ia-input').value = '';
}

document.getElementById('ia-send-btn').addEventListener('click', () => {
  const input = document.getElementById('ia-input');
  const msg = input.value.trim();
  if (!msg) return;
  input.value = '';
  enviarMensagemIA(msg);
});

document.getElementById('ia-input').addEventListener('keydown', e => {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault();
    document.getElementById('ia-send-btn').click();
  }
});

// ===================== INIT =====================
function init() {
  buildAtributosGrid();
  updateRacaInfo();
  initAtaques();
  renderCards();
  loadBoss();
  loadMapa();
  renderDiceHistory();
  populateDiceCharSelect();
}

init();