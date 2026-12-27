/* ==========================================================================
   NAVAL COMMAND — UI Controller & Responsive Interaction
   ========================================================================== */

(function () {
  'use strict';

  const STORAGE_KEY = 'naval_command_prefs_v1';
  const SCENARIO_PROGRESS_KEY = 'naval_command_scenarios_v1';

  const DIFF_INFO = {
    easy: {
      label: '訓練',
      desc: 'ランダムに砲撃してくる訓練用AIです。まずは気軽に練習できます。'
    },
    normal: {
      label: '標準',
      desc: '命中後に周囲4方向を探索して撃沈を狙う標準AIです。'
    },
    hard: {
      label: '精鋭',
      desc: '残存艦のサイズから確率分布を計算して狙い撃つ本格戦術AIです。'
    }
  };

  const MODE_INFO = {
    tactical: '1戦につき各1回「ソナー探査(3×3)」と「十字一斉射撃(5マス)」が使えます。',
    classic: '特殊兵装なし。1発ずつの純粋な読み合いを楽しむクラシックルールです。'
  };

  const game = new window.NavalGame();
  const audio = new window.NavalAudio();
  const updater = new window.NavalUpdater();
  const online = new window.NavalOnline();

  // UI状態
  let selectedShipId = game.playerShips[0].id;
  let horizontal = true;
  let enemyTurnTimer = null;
  let toastTimer = null;
  let pendingDifficulty = game.difficulty;
  let pendingMode = game.mode;
  let onlineCreateMode = 'tactical';
  let onlineBusy = false;
  let onlineResultShown = false;
  let airAnimBusy = false;
  let viewingScenario = null;
  let scenarioProgress = {};

  // DOM参照
  const dom = {
    phaseTag: document.getElementById('phaseTag'),
    statusMessage: document.getElementById('statusMessage'),
    battleArena: document.getElementById('battleArena'),
    playerGrid: document.getElementById('playerGrid'),
    enemyGrid: document.getElementById('enemyGrid'),
    playerRoster: document.getElementById('playerRoster'),
    enemyRoster: document.getElementById('enemyRoster'),
    playerFleetCount: document.getElementById('playerFleetCount'),
    enemyFleetCount: document.getElementById('enemyFleetCount'),
    tabEnemy: document.getElementById('tabEnemy'),
    tabPlayer: document.getElementById('tabPlayer'),
    tabEnemyLeft: document.getElementById('tabEnemyLeft'),
    tabPlayerLeft: document.getElementById('tabPlayerLeft'),
    deployControls: document.getElementById('deployControls'),
    battleControls: document.getElementById('battleControls'),
    shipSelector: document.getElementById('shipSelector'),
    btnRotate: document.getElementById('btnRotate'),
    orientationText: document.getElementById('orientationText'),
    btnAutoPlace: document.getElementById('btnAutoPlace'),
    btnClearPlace: document.getElementById('btnClearPlace'),
    btnStartBattle: document.getElementById('btnStartBattle'),
    btnWeaponNormal: document.getElementById('btnWeaponNormal'),
    btnWeaponSonar: document.getElementById('btnWeaponSonar'),
    btnWeaponSalvo: document.getElementById('btnWeaponSalvo'),
    sonarAmmo: document.getElementById('sonarAmmo'),
    salvoAmmo: document.getElementById('salvoAmmo'),
    weaponRack: document.getElementById('weaponRack'),
    playerAirLayer: document.getElementById('playerAirLayer'),
    enemyAirLayer: document.getElementById('enemyAirLayer'),
    btnScenario: document.getElementById('btnScenario'),
    scenarioBar: document.getElementById('scenarioBar'),
    scenarioBarCode: document.getElementById('scenarioBarCode'),
    scenarioBarTitle: document.getElementById('scenarioBarTitle'),
    scenarioCarrierPill: document.getElementById('scenarioCarrierPill'),
    scenarioPhasePill: document.getElementById('scenarioPhasePill'),
    btnEmergencyReinforce: document.getElementById('btnEmergencyReinforce'),
    btnRetreat: document.getElementById('btnRetreat'),
    phaseModal: document.getElementById('phaseModal'),
    phaseModalBadge: document.getElementById('phaseModalBadge'),
    phaseModalTitle: document.getElementById('phaseModalTitle'),
    phaseModalSub: document.getElementById('phaseModalSub'),
    phaseSummaryBody: document.getElementById('phaseSummaryBody'),
    btnNextPhase: document.getElementById('btnNextPhase'),
    btnSwitchScenario: document.getElementById('btnSwitchScenario'),
    btnExitScenario: document.getElementById('btnExitScenario'),
    scenarioModal: document.getElementById('scenarioModal'),
    btnCloseScenario: document.getElementById('btnCloseScenario'),
    scenarioListView: document.getElementById('scenarioListView'),
    scenarioList: document.getElementById('scenarioList'),
    scenarioBriefView: document.getElementById('scenarioBriefView'),
    briefCode: document.getElementById('briefCode'),
    briefEra: document.getElementById('briefEra'),
    briefTitle: document.getElementById('briefTitle'),
    briefSubtitle: document.getElementById('briefSubtitle'),
    briefText: document.getElementById('briefText'),
    briefFleet: document.getElementById('briefFleet'),
    briefWeapons: document.getElementById('briefWeapons'),
    briefCarrierNote: document.getElementById('briefCarrierNote'),
    btnScenarioBack: document.getElementById('btnScenarioBack'),
    btnScenarioLaunch: document.getElementById('btnScenarioLaunch'),
    btnNextScenario: document.getElementById('btnNextScenario'),
    resultActions: document.querySelector('.result-actions'),
    statTurn: document.getElementById('statTurn'),
    statAccuracy: document.getElementById('statAccuracy'),
    statDifficulty: document.getElementById('statDifficulty'),
    logText: document.getElementById('logText'),
    btnSound: document.getElementById('btnSound'),
    soundIcon: document.getElementById('soundIcon'),
    soundLabel: document.getElementById('soundLabel'),
    btnNewGame: document.getElementById('btnNewGame'),
    btnSettings: document.getElementById('btnSettings'),
    btnManual: document.getElementById('btnManual'),
    manualModal: document.getElementById('manualModal'),
    btnCloseManual: document.getElementById('btnCloseManual'),
    btnManualOk: document.getElementById('btnManualOk'),
    settingsModal: document.getElementById('settingsModal'),
    btnCloseSettings: document.getElementById('btnCloseSettings'),
    difficultyGroup: document.getElementById('difficultyGroup'),
    difficultyDesc: document.getElementById('difficultyDesc'),
    modeGroup: document.getElementById('modeGroup'),
    modeDesc: document.getElementById('modeDesc'),
    bgmGroup: document.getElementById('bgmGroup'),
    btnApplySettings: document.getElementById('btnApplySettings'),
    resultModal: document.getElementById('resultModal'),
    resultBadge: document.getElementById('resultBadge'),
    resultTitle: document.getElementById('resultTitle'),
    resultSub: document.getElementById('resultSub'),
    resTurns: document.getElementById('resTurns'),
    resAccuracy: document.getElementById('resAccuracy'),
    resSurvived: document.getElementById('resSurvived'),
    btnInspectBoard: document.getElementById('btnInspectBoard'),
    btnPlayAgain: document.getElementById('btnPlayAgain'),
    toastBanner: document.getElementById('toastBanner'),
    headerVersion: document.getElementById('headerVersion'),
    settingsVersion: document.getElementById('settingsVersion'),
    updateBanner: document.getElementById('updateBanner'),
    updateBannerText: document.getElementById('updateBannerText'),
    btnUpdateDownload: document.getElementById('btnUpdateDownload'),
    btnDismissUpdate: document.getElementById('btnDismissUpdate'),
    inputUpdateRepo: document.getElementById('inputUpdateRepo'),
    btnCheckUpdate: document.getElementById('btnCheckUpdate'),
    updateCheckStatus: document.getElementById('updateCheckStatus'),
    updateSettingBlock: document.querySelector('.update-setting-block'),
    btnOnline: document.getElementById('btnOnline'),
    onlineBar: document.getElementById('onlineBar'),
    onlineRoomCode: document.getElementById('onlineRoomCode'),
    onlineRoleLabel: document.getElementById('onlineRoleLabel'),
    btnCopyRoomCode: document.getElementById('btnCopyRoomCode'),
    btnLeaveOnline: document.getElementById('btnLeaveOnline'),
    onlineModal: document.getElementById('onlineModal'),
    btnCloseOnline: document.getElementById('btnCloseOnline'),
    onlineLobbyView: document.getElementById('onlineLobbyView'),
    onlineWaitingView: document.getElementById('onlineWaitingView'),
    onlineModeGroup: document.getElementById('onlineModeGroup'),
    btnCreateRoom: document.getElementById('btnCreateRoom'),
    inputRoomCode: document.getElementById('inputRoomCode'),
    btnJoinRoom: document.getElementById('btnJoinRoom'),
    onlineError: document.getElementById('onlineError'),
    waitingRoomCode: document.getElementById('waitingRoomCode'),
    btnCopyWaitingCode: document.getElementById('btnCopyWaitingCode'),
    btnCancelWaiting: document.getElementById('btnCancelWaiting')
  };

  function loadPrefs() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const prefs = JSON.parse(raw);
      if (prefs.difficulty && DIFF_INFO[prefs.difficulty]) {
        game.difficulty = prefs.difficulty;
        pendingDifficulty = prefs.difficulty;
      }
      if (prefs.mode && MODE_INFO[prefs.mode]) {
        game.mode = prefs.mode;
        pendingMode = prefs.mode;
      }
      if (typeof prefs.sound === 'boolean') {
        audio.setEnabled(prefs.sound);
      }
      if (typeof prefs.bgm === 'boolean') {
        audio.setBgmEnabled(prefs.bgm);
      }
    } catch (_) {
      // ignore storage errors
    }
  }

  function savePrefs() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        difficulty: game.difficulty,
        mode: game.mode,
        sound: audio.enabled,
        bgm: audio.bgmEnabled
      }));
    } catch (_) {
      // ignore storage errors
    }
  }

  function loadScenarioProgress() {
    try {
      const raw = localStorage.getItem(SCENARIO_PROGRESS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          scenarioProgress = parsed;
        }
      }
    } catch (_) {
      scenarioProgress = {};
    }
  }

  function saveScenarioProgress() {
    try {
      localStorage.setItem(SCENARIO_PROGRESS_KEY, JSON.stringify(scenarioProgress));
    } catch (_) {
      // ignore storage errors
    }
  }

  function markScenarioCleared(scenarioId, turns) {
    if (!scenarioId) return;
    const prev = scenarioProgress[scenarioId];
    const bestTurns = prev && Number.isFinite(prev.bestTurns)
      ? Math.min(prev.bestTurns, turns)
      : turns;
    scenarioProgress[scenarioId] = { cleared: true, bestTurns };
    saveScenarioProgress();
  }

  function applyScenarioTheme() {
    const classes = ['theme-tsushima', 'theme-atlantic', 'theme-midway', 'theme-aegis'];
    document.body.classList.remove(...classes);
    if (game.activeScenario && game.activeScenario.themeClass) {
      document.body.classList.add(game.activeScenario.themeClass);
    }
  }

  function buildAircraftSvg(style, isRecon) {
    if (style === 'jet') {
      const jet = (x, y, s, fill) =>
        `<g transform="translate(${x},${y}) scale(${s})">
          <path d="M22,0 L28,16 L46,32 L46,38 L27,32 L25,44 L34,50 L34,54 L22,50 L10,54 L10,50 L19,44 L17,32 L-2,38 L-2,32 L16,16 Z" fill="${fill}" stroke="#7ef0ff" stroke-width="1.2"/>
          <path d="M22,8 L25,20 L22,22 L19,20 Z" fill="#0d2233"/>
        </g>`;
      if (isRecon) {
        return `<svg viewBox="0 0 60 64" xmlns="http://www.w3.org/2000/svg">${jet(8, 4, 0.96, '#d9f4ff')}</svg>`;
      }
      return `<svg viewBox="0 0 132 112" xmlns="http://www.w3.org/2000/svg">
        ${jet(44, 6, 0.85, '#d9f4ff')}
        ${jet(6, 48, 0.78, '#b6e6fa')}
        ${jet(80, 48, 0.78, '#b6e6fa')}
      </svg>`;
    }

    const prop = (x, y, s, fill, accent) =>
      `<g transform="translate(${x},${y}) scale(${s})">
        <path d="M22,2 L26,18 L48,22 L48,29 L26,29 L24,44 L33,47 L33,51 L22,49 L11,51 L11,47 L20,44 L18,29 L-4,29 L-4,22 L18,18 Z" fill="${fill}" stroke="#1a242b" stroke-width="1.3"/>
        <circle cx="22" cy="24" r="3.4" fill="${accent}"/>
        <line x1="15" y1="2" x2="29" y2="2" stroke="#ffe7a3" stroke-width="2" stroke-linecap="round"/>
      </g>`;

    if (isRecon) {
      return `<svg viewBox="0 0 60 64" xmlns="http://www.w3.org/2000/svg">${prop(8, 4, 0.96, '#d8e3e8', '#00d4ff')}</svg>`;
    }
    return `<svg viewBox="0 0 132 112" xmlns="http://www.w3.org/2000/svg">
      ${prop(44, 4, 0.9, '#e7ecef', '#ffb800')}
      ${prop(4, 48, 0.82, '#c5d1d8', '#ff6b52')}
      ${prop(80, 48, 0.82, '#c5d1d8', '#ff6b52')}
    </svg>`;
  }

  function cellCenterPercent(r, c) {
    // グリッドは先頭行・列が座標ラベル(20px)、残り10x10マス
    const xPct = 8 + ((c + 0.5) / game.size) * 89;
    const yPct = 8 + ((r + 0.5) / game.size) * 89;
    return { xPct, yPct };
  }

  function playAirAnimation(layerEl, { airStyle = 'prop', isRecon = false, isEnemy = false, targetCells = [], onImpact } = {}) {
    return new Promise(resolve => {
      if (!layerEl) {
        if (typeof onImpact === 'function') onImpact();
        resolve();
        return;
      }

      const rect = layerEl.getBoundingClientRect();
      const flyW = Math.max(240, rect.width || 380);
      const flyH = Math.max(240, rect.height || 380);

      const squad = document.createElement('div');
      squad.className = `air-squadron${isEnemy ? ' enemy-flight' : ''}${isRecon ? ' recon-flight' : ''}`;
      squad.style.setProperty('--fly-w', `${flyW}px`);
      squad.style.setProperty('--fly-h', `${flyH}px`);
      squad.innerHTML = buildAircraftSvg(airStyle, isRecon);
      layerEl.appendChild(squad);

      audio.playAircraftFlyby(airStyle);

      const flashDelay = isRecon ? 360 : 420;
      const impactTimer = setTimeout(() => {
        if (!isRecon && targetCells.length > 0) {
          audio.playBombDrop(targetCells.length);
        }
        targetCells.forEach((pos, idx) => {
          setTimeout(() => {
            const { xPct, yPct } = cellCenterPercent(pos.r, pos.c);
            const flash = document.createElement('div');
            flash.className = `air-flash${isRecon ? ' recon-ping' : ''}`;
            flash.style.left = `${xPct}%`;
            flash.style.top = `${yPct}%`;
            layerEl.appendChild(flash);
            setTimeout(() => flash.remove(), 680);
          }, idx * 110);
        });
        if (typeof onImpact === 'function') {
          onImpact();
        }
      }, flashDelay);

      const totalMs = isRecon ? 980 : 1120;
      setTimeout(() => {
        clearTimeout(impactTimer);
        squad.remove();
        resolve();
      }, totalMs);
    });
  }

  function renderScenarioList() {
    if (!window.NavalScenarios) return;
    const list = window.NavalScenarios.list();
    dom.scenarioList.innerHTML = '';

    for (const sc of list) {
      const prog = scenarioProgress[sc.id];
      const cleared = Boolean(prog && prog.cleared);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `scenario-item${cleared ? ' cleared' : ''}`;

      const tagsHtml = (sc.tags || [])
        .map(t => `<span class="scenario-tag">${t}</span>`)
        .join('');

      btn.innerHTML = `
        <div class="scenario-item-top">
          <div class="scenario-item-meta">
            <span class="scenario-pill">${sc.code}</span>
            <span class="scenario-era">${sc.era}</span>
          </div>
          ${cleared ? `<span class="clear-badge">★ CLEAR (${prog.bestTurns}T)</span>` : ''}
        </div>
        <div class="scenario-item-title">${sc.title}<small>${sc.subtitle}</small></div>
        <p class="scenario-item-desc">${sc.summary}</p>
        <div class="scenario-tags">${tagsHtml}</div>
      `;
      btn.addEventListener('click', () => openScenarioBrief(sc));
      dom.scenarioList.appendChild(btn);
    }
  }

  function openScenarioModal() {
    viewingScenario = null;
    renderScenarioList();
    dom.scenarioBriefView.classList.add('hidden');
    dom.scenarioListView.classList.remove('hidden');
    dom.scenarioModal.classList.remove('hidden');
  }

  function getShipTypeLabel(ship) {
    if (!ship) return '';
    if (ship.shipType) return ship.shipType;
    return window.NavalScenarios ? window.NavalScenarios.getShipType(ship) : '';
  }

  function getShipTypeClass(ship) {
    return window.NavalScenarios ? window.NavalScenarios.getShipTypeClass(ship) : 'cruiser';
  }

  function needsSeparateType(ship) {
    const t = getShipTypeLabel(ship);
    if (!t || !ship.name) return false;
    return ship.name !== t && !ship.name.includes(t);
  }

  function formatShipLabel(ship) {
    if (!ship) return '';
    const t = getShipTypeLabel(ship);
    if (needsSeparateType(ship)) {
      return `${t}「${ship.name}」`;
    }
    return ship.name;
  }

  function openScenarioBrief(sc) {
    viewingScenario = sc;
    dom.briefCode.textContent = sc.code;
    dom.briefEra.textContent = sc.era;
    dom.briefTitle.textContent = sc.title;
    dom.briefSubtitle.textContent = sc.subtitle;
    dom.briefText.textContent = sc.briefing;

    dom.briefFleet.innerHTML = sc.playerFleet
      .map(s => {
        const typeLabel = getShipTypeLabel(s);
        const typeClass = getShipTypeClass(s);
        const typeTag = needsSeparateType(s)
          ? `<span class="brief-type type-${typeClass}">${typeLabel}</span>`
          : '';
        return `<span class="brief-chip${s.isCarrier ? ' carrier' : ''}">${typeTag}${s.isCarrier ? '✈ ' : ''}${s.name} (${s.size})</span>`;
      })
      .join('');

    dom.briefWeapons.innerHTML = sc.weapons
      .map(w => `<div class="brief-weapon-row"><span>${w.icon}</span><strong>${w.name}</strong><small style="color:var(--text-muted);margin-left:auto;">${w.shortDesc}${w.requiresCarrier ? '・空母必須' : ''}${w.unlimited ? '' : `・${w.ammo}回`}</small></div>`)
      .join('');

    const hasCarrierWeapon = sc.weapons.some(w => w.requiresCarrier);
    dom.briefCarrierNote.classList.toggle('hidden', !hasCarrierWeapon);

    dom.scenarioListView.classList.add('hidden');
    dom.scenarioBriefView.classList.remove('hidden');
  }

  function launchScenario(sc) {
    if (!sc) return;
    if (enemyTurnTimer) clearTimeout(enemyTurnTimer);
    if (online.active) {
      leaveOnlineMode(false);
    }
    airAnimBusy = false;
    game.setScenario(sc);
    applyScenarioTheme();
    selectedShipId = game.playerShips[0].id;
    horizontal = true;
    dom.scenarioModal.classList.add('hidden');
    dom.resultModal.classList.add('hidden');
    if (dom.phaseModal) dom.phaseModal.classList.add('hidden');
    setMobileView('player');
    setLog(`【${sc.title}】艦隊を配置して出撃してください。`);
    showToast(`⚓ ${sc.code}「${sc.title}」開始！`, false);
    renderAll();
  }

  function exitScenarioMode() {
    if (enemyTurnTimer) clearTimeout(enemyTurnTimer);
    airAnimBusy = false;
    game.clearScenario();
    applyScenarioTheme();
    selectedShipId = game.playerShips[0].id;
    horizontal = true;
    dom.resultModal.classList.add('hidden');
    if (dom.phaseModal) dom.phaseModal.classList.add('hidden');
    setMobileView('player');
    setLog('フリー対戦モードに戻りました。艦隊を配置してください。');
    showToast('フリー対戦モードに戻りました', false);
    renderAll();
  }

  function showToast(message, isAlert = false) {
    if (toastTimer) clearTimeout(toastTimer);
    dom.toastBanner.textContent = message;
    dom.toastBanner.classList.toggle('alert', isAlert);
    dom.toastBanner.classList.remove('hidden');
    toastTimer = setTimeout(() => {
      dom.toastBanner.classList.add('hidden');
    }, 2400);
  }

  function setLog(message) {
    dom.logText.textContent = message;
  }

  function setMobileView(view) {
    dom.battleArena.setAttribute('data-mobile-view', view);
    dom.tabEnemy.classList.toggle('active', view === 'enemy');
    dom.tabPlayer.classList.toggle('active', view === 'player');
  }

  function buildGrid(container, isEnemy) {
    container.innerHTML = '';
    // 左上の空白角
    const corner = document.createElement('div');
    corner.className = 'coord-cell';
    container.appendChild(corner);

    // 列ラベル A-J
    for (let c = 0; c < game.size; c++) {
      const lbl = document.createElement('div');
      lbl.className = 'coord-cell';
      lbl.textContent = window.NAVAL_COL_LABELS[c];
      container.appendChild(lbl);
    }

    for (let r = 0; r < game.size; r++) {
      const rowLbl = document.createElement('div');
      rowLbl.className = 'coord-cell';
      rowLbl.textContent = String(r + 1);
      container.appendChild(rowLbl);

      for (let c = 0; c < game.size; c++) {
        const cell = document.createElement('button');
        cell.type = 'button';
        cell.className = 'cell';
        cell.dataset.r = String(r);
        cell.dataset.c = String(c);
        cell.setAttribute('aria-label', `${isEnemy ? '敵海域' : '自軍海域'} ${window.NAVAL_COL_LABELS[c]}${r + 1}`);

        if (isEnemy) {
          cell.addEventListener('click', () => onEnemyCellClick(r, c));
          cell.addEventListener('mouseenter', () => previewEnemyWeapon(r, c));
          cell.addEventListener('mouseleave', clearEnemyPreview);
        } else {
          cell.addEventListener('click', () => onPlayerCellClick(r, c));
          cell.addEventListener('mouseenter', () => previewPlayerPlacement(r, c));
          cell.addEventListener('mouseleave', clearPlayerPreview);
        }
        container.appendChild(cell);
      }
    }
  }

  function getCellEl(gridEl, r, c) {
    return gridEl.querySelector(`.cell[data-r="${r}"][data-c="${c}"]`);
  }

  function clearPlayerPreview() {
    dom.playerGrid.querySelectorAll('.preview-valid, .preview-invalid').forEach(el => {
      el.classList.remove('preview-valid', 'preview-invalid');
    });
  }

  function previewPlayerPlacement(r, c) {
    clearPlayerPreview();
    if (game.phase !== 'deploy' || !selectedShipId) return;
    const ship = game.getShip(game.playerShips, selectedShipId);
    if (!ship) return;

    const valid = game.canPlaceShip(game.playerBoard, ship.size, r, c, horizontal, ship.id);
    const cells = game.getShipCells(ship.size, r, c, horizontal);
    const cls = valid ? 'preview-valid' : 'preview-invalid';
    for (const pos of cells) {
      const el = getCellEl(dom.playerGrid, pos.r, pos.c);
      if (el) el.classList.add(cls);
    }
  }

  function clearEnemyPreview() {
    dom.enemyGrid.querySelectorAll('.weapon-preview, .sonar-preview').forEach(el => {
      el.classList.remove('weapon-preview', 'sonar-preview');
    });
  }

  function previewEnemyWeapon(r, c) {
    clearEnemyPreview();
    if (game.phase !== 'battle' || game.turn !== 'player' || airAnimBusy) return;
    const def = game.getWeaponDef(game.selectedWeapon);
    if (!def || def.previewType === 'single') return;

    if (def.previewType === 'area3x3') {
      const cls = (def.kind === 'sonar' || def.kind === 'air_recon') ? 'sonar-preview' : 'weapon-preview';
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          const el = getCellEl(dom.enemyGrid, r + dr, c + dc);
          if (el) el.classList.add(cls);
        }
      }
    } else if (def.previewType === 'cross5') {
      const targets = [[r, c], [r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]];
      for (const [tr, tc] of targets) {
        const el = getCellEl(dom.enemyGrid, tr, tc);
        if (el) el.classList.add('weapon-preview');
      }
    } else if (def.previewType === 'line3h') {
      for (let dc = -1; dc <= 1; dc++) {
        const el = getCellEl(dom.enemyGrid, r, c + dc);
        if (el) el.classList.add('weapon-preview');
      }
    } else if (def.previewType === 'line5h') {
      for (let dc = -2; dc <= 2; dc++) {
        const el = getCellEl(dom.enemyGrid, r, c + dc);
        if (el) el.classList.add('weapon-preview');
      }
    }
  }

  function onPlayerCellClick(r, c) {
    if (game.phase !== 'deploy') return;
    if (online.active && online.lastState && online.lastState.myReady) return;

    // 配置済みの艦をクリックしたらその艦を選択しやすくする（同じ艦でない場合）
    const existingId = game.playerBoard[r][c].shipId;
    if (!selectedShipId && existingId) {
      selectedShipId = existingId;
      renderAll();
      return;
    }

    if (!selectedShipId) return;
    const placed = game.placePlayerShip(selectedShipId, r, c, horizontal);
    if (placed) {
      audio.playPlace();
      // 次の未配置艦を自動選択
      const nextUnplaced = game.playerShips.find(s => !s.placed);
      selectedShipId = nextUnplaced ? nextUnplaced.id : selectedShipId;
      const ship = game.getShip(game.playerShips, game.playerBoard[r][c].shipId);
      setLog(`${formatShipLabel(ship)}(${ship.size}マス) を ${window.NAVAL_COL_LABELS[c]}${r + 1} に配置しました。`);
      clearPlayerPreview();
      renderAll();
    } else {
      showToast('その位置には配置できません（枠外または他艦と重複）', true);
    }
  }

  async function onEnemyCellClick(r, c) {
    if (game.phase !== 'battle' || game.turn !== 'player' || airAnimBusy) return;

    if (online.active) {
      if (onlineBusy) return;
      onlineBusy = true;
      try {
        const weapon = game.selectedWeapon;
        const res = await online.fire(weapon, r, c);
        if (!res.ok) {
          if (res.error) showToast(res.error, true);
          return;
        }
        clearEnemyPreview();
        if (weapon !== 'normal') {
          game.selectedWeapon = 'normal';
        }
        applyOnlineState(res, true);
      } finally {
        onlineBusy = false;
      }
      return;
    }

    const weaponId = game.selectedWeapon;
    const action = game.playerUseWeapon(weaponId, r, c);
    if (!action.ok) {
      if (action.reason === 'carrier_lost') {
        showToast('⚠ 空母がすべて撃沈されているため発艦できません', true);
      } else if (action.reason === 'no_target') {
        showToast('その範囲に未攻撃のマスがありません', true);
      }
      return;
    }
    clearEnemyPreview();

    // 索敵系（ソナー / 初期レーダー / 艦上偵察機）
    if (action.kind === 'sonar' || action.kind === 'air_recon') {
      if (action.kind === 'air_recon') {
        airAnimBusy = true;
        renderControls();
        await playAirAnimation(dom.enemyAirLayer, {
          airStyle: action.airStyle,
          isRecon: true,
          isEnemy: false,
          targetCells: [{ r: action.r, c: action.c }],
          onImpact: () => {
            audio.playSonar();
            renderAll();
          }
        });
        airAnimBusy = false;
        setLog(`${action.weaponName} [${action.coord}周辺3×3]：敵艦反応 ${action.count} マス！（ターン消費なし・続けて攻撃可能）`);
        showToast(`🛩 偵察報告：${action.count} マス`, false);
        renderAll();
        return;
      }

      audio.playSonar();
      setLog(`${action.weaponName} [${action.coord}周辺3×3]：敵艦反応 ${action.count} マス！（ターン消費なし・続けて砲撃可能）`);
      showToast(`📡 探査反応：${action.count} マス`, false);
      renderAll();
      return;
    }

    // 攻撃結果メッセージ構築関数
    const reportAttackResult = () => {
      const hits = action.results.filter(x => x.hit);
      const sunkShips = action.results.filter(x => x.sunk).map(x => x.ship);

      if (sunkShips.length > 0) {
        audio.playSunk();
        const names = sunkShips.map(s => formatShipLabel(s)).join('・');
        setLog(`${action.weaponName}により敵 ${names} を撃沈しました！`);
        showToast(`💥 敵 ${names} を撃沈！`, false);
      } else if (hits.length > 0) {
        audio.playHit();
        if (action.kind === 'normal') {
          setLog(`主砲命中！ [${hits[0].coord}] 敵艦に損害を与えました。`);
        } else {
          setLog(`${action.weaponName} [${action.coord}]：${action.results.length}発中 ${hits.length}発命中！`);
        }
      } else {
        audio.playSplash();
        if (action.kind === 'normal') {
          setLog(`着弾 [${action.results[0].coord}]：外れ（水柱）。`);
        } else {
          setLog(`${action.weaponName} [${action.coord}]：命中なし（すべて水柱）。`);
        }
      }
    };

    if (action.kind === 'air_strike') {
      airAnimBusy = true;
      renderControls();
      await playAirAnimation(dom.enemyAirLayer, {
        airStyle: action.airStyle,
        isRecon: false,
        isEnemy: false,
        targetCells: action.results.map(x => ({ r: x.r, c: x.c })),
        onImpact: () => {
          reportAttackResult();
          renderAll();
        }
      });
      airAnimBusy = false;
      renderAll();
    } else {
      reportAttackResult();
      renderAll();
    }

    if (game.phase === 'gameover') {
      handleGameOver();
      return;
    }

    if (game.phase === 'phase_end') {
      handlePhaseEnd();
      return;
    }

    scheduleEnemyTurn();
  }

  function scheduleEnemyTurn() {
    if (enemyTurnTimer) clearTimeout(enemyTurnTimer);
    enemyTurnTimer = setTimeout(async () => {
      const res = game.enemyFire();
      if (!res.ok) return;

      const reportEnemyResult = () => {
        const shots = res.results || [res.result];
        const sunkShips = shots.filter(s => s.sunk).map(s => s.ship);
        const hits = shots.filter(s => s.hit);

        if (sunkShips.length > 0) {
          audio.playSunk();
          const names = sunkShips.map(s => formatShipLabel(s)).join('・');
          setLog(res.isAirstrike
            ? `警告！${res.airLabel}の爆撃 [${res.centerCoord}周辺] により、自軍 ${names} が撃沈されました！`
            : `警告！敵の砲撃 [${shots[0].coord}] により、自軍 ${names} が撃沈されました！`);
          showToast(`⚠ 自軍 ${names} が撃沈されました`, true);
        } else if (hits.length > 0) {
          audio.playHit();
          setLog(res.isAirstrike
            ? `被弾！${res.airLabel} [${res.centerCoord}周辺]：${shots.length}発中 ${hits.length}発命中！`
            : `被弾！敵の砲撃が [${hits[0].coord}] に命中！`);
        } else {
          audio.playSplash();
          setLog(res.isAirstrike
            ? `${res.airLabel} [${res.centerCoord}周辺] は外れました。次は自軍の番です。`
            : `敵の砲撃 [${shots[0].coord}] は外れました。次は自軍の番です。`);
        }

        if (res.justLostAllCarriers) {
          setLog('🚨 全空母喪失！自軍の艦載機・偵察機は以降発艦不能になりました！');
          showToast('🚨 全空母喪失！艦載機が発艦不能！', true);
        }
      };

      if (res.isAirstrike) {
        airAnimBusy = true;
        renderControls();
        await playAirAnimation(dom.playerAirLayer, {
          airStyle: res.airStyle || 'prop',
          isRecon: false,
          isEnemy: true,
          targetCells: res.results.map(x => ({ r: x.r, c: x.c })),
          onImpact: () => {
            reportEnemyResult();
            renderAll();
          }
        });
        airAnimBusy = false;
        renderAll();
      } else {
        reportEnemyResult();
        renderAll();
      }

      if (game.phase === 'gameover') {
        handleGameOver();
      }
    }, 520);
  }

  function handlePhaseEnd() {
    const sum = game.lastPhaseSummary;
    if (!sum) return;

    if (sum.outcome === 'victory') {
      audio.playVictory();
      dom.phaseModalBadge.textContent = `PHASE ${sum.fromPhaseNumber} VICTORY`;
      dom.phaseModalBadge.classList.add('victory');
      dom.phaseModalTitle.textContent = 'フェーズ完全勝利！';
      dom.phaseModalSub.textContent = '敵部隊を全滅！応急修理強化ボーナス（損傷さらに-1）を獲得しました。';
    } else {
      audio.playSonar();
      dom.phaseModalBadge.textContent = `PHASE ${sum.fromPhaseNumber} RETREAT`;
      dom.phaseModalBadge.classList.remove('victory');
      dom.phaseModalTitle.textContent = '戦略退却完了（主力温存）';
      dom.phaseModalSub.textContent = '残存艦は応急修理で損傷を半減し（最低1残存）、次フェーズへ移行します。';
    }

    const chip = (s, extraCls, note) =>
      `<span class="phase-chip ${extraCls}">${s.isCarrier ? '✈' : ''}${s.shipType || ''}${s.shipType ? ' ' : ''}${s.name}${note ? `（${note}）` : ''}</span>`;

    const sections = [];
    if (sum.playerSurvivors.length > 0) {
      const items = sum.playerSurvivors
        .map(s => chip(s, s.carryDamage > 0 ? 'dmg' : '', s.carryDamage > 0 ? `損傷${s.carryDamage}/${s.size}` : '無傷'))
        .join('');
      sections.push(`<div class="phase-sum-box"><h4>🛡 次フェーズへ引き継ぐ自軍艦隊</h4><div class="phase-chip-list">${items}</div></div>`);
    }
    if (sum.playerSunk.length > 0) {
      const items = sum.playerSunk.map(s => chip(s, 'sunk', '喪失')).join('');
      sections.push(`<div class="phase-sum-box lost"><h4>✕ 喪失した自軍艦</h4><div class="phase-chip-list">${items}</div></div>`);
    }
    if (sum.playerReinforcements.length > 0) {
      const items = sum.playerReinforcements.map(s => chip(s, 'new', `増援・${s.size}マス`)).join('');
      sections.push(`<div class="phase-sum-box reinforce"><h4>🚢 合流する自軍増援部隊</h4><div class="phase-chip-list">${items}</div></div>`);
    }
    if (sum.enemySurvivors.length > 0 || sum.enemyReinforcements.length > 0) {
      const eItems = [
        ...sum.enemySurvivors.map(s => chip(s, s.carryDamage > 0 ? 'dmg' : '', s.carryDamage > 0 ? `残存・傷${s.carryDamage}` : '残存')),
        ...sum.enemyReinforcements.map(s => chip(s, 'new', '敵増援'))
      ].join('');
      sections.push(`<div class="phase-sum-box lost"><h4>🎯 次フェーズの予想敵戦力</h4><div class="phase-chip-list">${eItems}</div></div>`);
    }

    dom.phaseSummaryBody.innerHTML = sections.join('');
    dom.btnNextPhase.textContent = `➡ PHASE ${sum.nextPhaseNumber}「${sum.nextPhaseName || '次戦'}」へ出撃`;
    dom.phaseModal.classList.remove('hidden');
  }

  function handleGameOver() {
    const isWin = game.winner === 'player';
    const sc = game.activeScenario;
    const totalTurns = game.totalTurns > 0 ? game.totalTurns : game.turnCount;
    const nextSc = (isWin && sc && window.NavalScenarios) ? window.NavalScenarios.getNext(sc.id) : null;

    if (isWin) {
      audio.playVictory();
      dom.resultBadge.textContent = sc ? `${sc.code} CLEAR` : 'MISSION COMPLETE';
      dom.resultBadge.classList.remove('defeat');
      dom.resultTitle.textContent = sc ? `${sc.title} 勝利！` : '完全勝利！';
      dom.resultSub.textContent = '敵艦隊をすべて撃沈し、制海権を確保しました。';
      if (sc) {
        markScenarioCleared(sc.id, totalTurns);
      }
    } else {
      audio.playDefeat();
      dom.resultBadge.textContent = 'FLEET LOST';
      dom.resultBadge.classList.add('defeat');
      dom.resultTitle.textContent = '作戦失敗…';
      dom.resultSub.textContent = '自軍艦隊が全滅しました。態勢を立て直して再挑戦しましょう。';
    }

    if (dom.btnNextScenario && dom.resultActions) {
      dom.btnNextScenario.classList.toggle('hidden', !nextSc);
      dom.resultActions.classList.toggle('has-next', Boolean(nextSc));
      if (nextSc) {
        dom.btnNextScenario.textContent = `➡ ${nextSc.title}へ`;
      }
    }

    dom.resTurns.textContent = String(totalTurns);
    dom.resAccuracy.textContent = `${game.getAccuracy()}%`;
    dom.resSurvived.textContent = `${game.getAliveCount(game.playerShips)}/${game.playerShips.length}`;
    dom.resultModal.classList.remove('hidden');
  }

  function renderBoard(gridEl, board, ships, isEnemy) {
    const sunkIds = new Set(ships.filter(s => s.sunk).map(s => s.id));
    const sonarMap = new Map();
    if (isEnemy) {
      for (const m of game.sonarMarks) {
        sonarMap.set(`${m.r},${m.c}`, m);
      }
    }

    const lastShotSet = new Set();
    if (!isEnemy) {
      const list = Array.isArray(game.lastEnemyShots) && game.lastEnemyShots.length > 0
        ? game.lastEnemyShots
        : (game.lastEnemyShot ? [game.lastEnemyShot] : []);
      for (const s of list) {
        lastShotSet.add(`${s.r},${s.c}`);
      }
    }

    for (let r = 0; r < game.size; r++) {
      for (let c = 0; c < game.size; c++) {
        const el = getCellEl(gridEl, r, c);
        if (!el) continue;
        const cell = board[r][c];

        el.className = 'cell';
        el.innerHTML = '';

        const isSunkCell = cell.shipId && sunkIds.has(cell.shipId);

        if (!isEnemy) {
          if (cell.shipId) el.classList.add('ship');
          if (isSunkCell) {
            el.classList.add('sunk');
          } else if (cell.preDamaged) {
            el.classList.add('pre-damaged');
          } else if (cell.hit) {
            el.classList.add('hit');
          } else if (cell.miss) {
            el.classList.add('miss');
          }
          if (lastShotSet.has(`${r},${c}`)) {
            el.classList.add('last-shot');
          }
          if (game.phase !== 'deploy') el.classList.add('disabled');
        } else {
          if (isSunkCell) {
            el.classList.add('sunk', 'disabled');
          } else if (cell.hit) {
            el.classList.add('hit', 'disabled');
          } else if (cell.miss) {
            el.classList.add('miss', 'disabled');
          } else if (game.phase === 'gameover' && cell.shipId) {
            el.classList.add('revealed', 'disabled');
          }

          if (game.phase !== 'battle' || game.turn !== 'player') {
            el.classList.add('disabled');
          }

          const key = `${r},${c}`;
          if (sonarMap.has(key) && !cell.hit && !cell.miss) {
            const mark = sonarMap.get(key);
            const badge = document.createElement('span');
            badge.className = `sonar-badge${mark.count === 0 ? ' zero' : ''}${mark.source === 'air' ? ' air' : ''}`;
            badge.textContent = String(mark.count);
            el.appendChild(badge);
          }
        }
      }
    }
  }

  function renderRoster(container, ships) {
    container.innerHTML = '';
    const cols = Math.min(6, Math.max(4, ships.length));
    container.style.gridTemplateColumns = `repeat(${cols}, minmax(0, 1fr))`;
    for (const ship of ships) {
      const typeLabel = getShipTypeLabel(ship);
      const typeClass = getShipTypeClass(ship);
      const item = document.createElement('div');
      item.className = `roster-item type-${typeClass}${ship.sunk ? ' sunk' : ''}${ship.isCarrier ? ' is-carrier' : ''}`;
      if (typeLabel) {
        const dmgTxt = !ship.sunk && ship.hits > 0 ? ` / 損傷${ship.hits}` : '';
        item.title = `${typeLabel}・${ship.name}（${ship.size}マス${dmgTxt}）`;
      }

      if (typeLabel) {
        const typeEl = document.createElement('span');
        typeEl.className = `roster-type type-${typeClass}`;
        typeEl.textContent = typeLabel;
        item.appendChild(typeEl);
      }

      const name = document.createElement('span');
      name.className = 'roster-name';
      name.textContent = `${ship.isCarrier ? '✈' : ''}${ship.name}`;

      const pips = document.createElement('div');
      pips.className = 'roster-pips';
      for (let i = 0; i < ship.size; i++) {
        const pip = document.createElement('span');
        pip.className = 'pip';
        if (!ship.sunk && i < ship.hits) {
          pip.classList.add('damaged');
        }
        pips.appendChild(pip);
      }

      item.appendChild(name);
      item.appendChild(pips);
      container.appendChild(item);
    }
  }

  function renderShipSelector() {
    dom.shipSelector.innerHTML = '';
    for (const ship of game.playerShips) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'ship-chip';
      if (ship.id === selectedShipId) btn.classList.add('selected');
      if (ship.placed) btn.classList.add('placed');

      const typeLabel = getShipTypeLabel(ship);
      const typeClass = getShipTypeClass(ship);
      const typeHtml = needsSeparateType(ship)
        ? `<span class="chip-type type-${typeClass}">${typeLabel}</span>`
        : '';

      const dmgBadge = ship.carryDamage > 0
        ? `<span class="chip-badge dmg">傷${ship.carryDamage}</span>`
        : '';
      const newBadge = ship.isReinforcement
        ? `<span class="chip-badge new">増援</span>`
        : '';

      btn.innerHTML = `
        <span class="chip-check">${ship.placed ? '✓' : '▸'}</span>
        ${typeHtml}
        <span class="chip-name">${ship.isCarrier ? '✈' : ''}${ship.name}</span>
        ${dmgBadge}${newBadge}
        <small>(${ship.size})</small>
      `;
      btn.addEventListener('click', () => {
        selectedShipId = ship.id;
        renderShipSelector();
      });
      dom.shipSelector.appendChild(btn);
    }
  }

  function renderWeaponRack() {
    if (!dom.weaponRack) return;
    dom.weaponRack.innerHTML = '';

    let weapons;
    if (online.active) {
      weapons = window.NavalScenarios
        ? window.NavalScenarios.getFreeWeapons(game.mode)
        : [{ id: 'normal', kind: 'normal', name: '主砲単発', shortDesc: '通常砲撃', icon: '🎯', unlimited: true }];
    } else {
      weapons = game.getActiveWeapons();
    }

    for (const w of weapons) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'weapon-btn';
      btn.dataset.weapon = w.id;
      btn.dataset.kind = w.kind;

      let disabled = game.phase !== 'battle' || airAnimBusy;
      let subText = w.shortDesc;

      if (online.active) {
        if (w.id === 'sonar') {
          subText = `${w.shortDesc} (${game.sonarAmmo})`;
          if (game.sonarAmmo <= 0) disabled = true;
        } else if (w.id === 'salvo') {
          subText = `${w.shortDesc} (${game.salvoAmmo})`;
          if (game.salvoAmmo <= 0) disabled = true;
        }
      } else {
        const st = game.getWeaponStatus(w.id);
        if (!st.usable) {
          disabled = true;
          if (st.reason === 'carrier_lost') {
            btn.classList.add('locked-carrier');
            subText = '空母喪失（発艦不可）';
          } else if (st.reason === 'cooldown') {
            btn.classList.add('cooldown-wait');
            subText = `準備中（あと${st.cooldownLeft}T）`;
          } else if (st.reason === 'empty') {
            subText = `${w.shortDesc} (残0)`;
          }
        } else if (!w.unlimited) {
          subText = `${w.shortDesc} (残${st.ammo})`;
        }
      }

      btn.disabled = disabled;
      if (game.selectedWeapon === w.id && !disabled) {
        btn.classList.add('active');
      }

      btn.innerHTML = `
        <span class="weapon-icon">${w.icon}</span>
        <span class="weapon-info">
          <strong>${w.name}</strong>
          <small>${subText}</small>
        </span>
      `;
      btn.addEventListener('click', () => {
        if (btn.disabled) return;
        game.selectedWeapon = w.id;
        renderControls();
        renderStatus();
      });
      dom.weaponRack.appendChild(btn);
    }
  }

  function renderScenarioBar() {
    if (!dom.scenarioBar) return;
    const sc = game.activeScenario;
    const show = Boolean(sc && !online.active);
    dom.scenarioBar.classList.toggle('hidden', !show);
    if (!show) return;

    dom.scenarioBarCode.textContent = sc.code;
    dom.scenarioBarTitle.textContent = `${sc.title}（${sc.era}）`;

    const cStats = game.getCarrierStats(game.playerShips);
    if (cStats.total > 0) {
      dom.scenarioCarrierPill.classList.remove('hidden');
      dom.scenarioCarrierPill.classList.toggle('lost', cStats.alive === 0);
      dom.scenarioCarrierPill.textContent = cStats.alive === 0
        ? '✈ 空母全滅（航空不可）'
        : `✈ 空母 ${cStats.alive}/${cStats.total}`;
    } else {
      dom.scenarioCarrierPill.classList.add('hidden');
    }

    // 多段階フェーズ表示＆退却・緊急増援ボタン
    if (dom.scenarioPhasePill) {
      const isMulti = game.isMultiPhaseScenario();
      dom.scenarioPhasePill.classList.toggle('hidden', !isMulti);
      if (isMulti) {
        const pDef = game.getCurrentPhaseDef();
        dom.scenarioPhasePill.textContent = `PHASE ${game.phaseIndex + 1}/${game.getTotalPhases()}${pDef ? ` ${pDef.name}` : ''}`;
      }
    }

    if (dom.btnRetreat) {
      const rt = game.getRetreatStatus();
      const showRetreat = rt.allowed && game.phase === 'battle';
      dom.btnRetreat.classList.toggle('hidden', !showRetreat);
      if (showRetreat) {
        dom.btnRetreat.disabled = !rt.unlocked || airAnimBusy;
        dom.btnRetreat.textContent = rt.unlocked
          ? '🏳 戦略退却'
          : `🏳 退却(${rt.minTurn}T/敵${rt.minEnemySunk}隻)`;
      }
    }

    if (dom.btnEmergencyReinforce) {
      const er = game.getEmergencyReinforceStatus();
      const showEr = er.available && er.ready && game.phase === 'battle';
      dom.btnEmergencyReinforce.classList.toggle('hidden', !showEr);
      if (showEr) {
        dom.btnEmergencyReinforce.disabled = airAnimBusy;
        dom.btnEmergencyReinforce.textContent = `🚢 増援「${er.ship.name}」`;
      }
    }
  }

  function renderControls() {
    const isDeploy = game.phase === 'deploy';
    dom.deployControls.classList.toggle('hidden', !isDeploy);
    dom.battleControls.classList.toggle('hidden', isDeploy);

    dom.orientationText.textContent = horizontal ? '横' : '縦';
    if (online.active) {
      const myReady = Boolean(online.lastState && online.lastState.myReady);
      dom.btnStartBattle.textContent = myReady ? '⏳ 相手の配置待ち…' : '✅ 準備完了';
      dom.btnStartBattle.disabled = myReady || !game.allPlayerShipsPlaced();
      dom.btnAutoPlace.disabled = myReady;
      dom.btnClearPlace.disabled = myReady;
      dom.btnRotate.disabled = myReady;
    } else {
      dom.btnStartBattle.textContent = '⚔ 作戦開始';
      dom.btnStartBattle.disabled = !game.allPlayerShipsPlaced();
      dom.btnAutoPlace.disabled = false;
      dom.btnClearPlace.disabled = false;
      dom.btnRotate.disabled = false;
    }

    renderWeaponRack();
    renderScenarioBar();

    // テレメトリ
    dom.statTurn.textContent = String(game.turnCount);
    dom.statAccuracy.textContent = `${game.getAccuracy()}%`;
    dom.statDifficulty.textContent = online.active ? '対人戦' : DIFF_INFO[game.getEffectiveDifficulty()].label;

    // サウンドボタン
    dom.soundIcon.textContent = audio.enabled ? '🔊' : '🔇';
    dom.soundLabel.textContent = audio.enabled ? '音声ON' : 'ミュート';
  }

  function renderStatus() {
    const pAlive = game.getAliveCount(game.playerShips);
    const eAlive = game.getAliveCount(game.enemyShips);

    dom.playerFleetCount.textContent = `残存 ${pAlive}/${game.playerShips.length} 隻`;
    dom.enemyFleetCount.textContent = `残存 ${eAlive}/${game.enemyShips.length} 隻`;
    dom.tabPlayerLeft.textContent = String(pAlive);
    dom.tabEnemyLeft.textContent = String(eAlive);

    dom.phaseTag.className = 'status-tag';
    if (game.phase === 'deploy') {
      dom.phaseTag.textContent = 'DEPLOYMENT';
      if (online.active && online.lastState && online.lastState.myReady) {
        dom.statusMessage.textContent = '配置完了！対戦相手が「準備完了」を押すのを待っています…';
      } else {
        dom.statusMessage.textContent = game.allPlayerShipsPlaced()
          ? (online.active ? '全艦配置完了！「✅ 準備完了」を押してください' : '全艦配置完了！「作戦開始」を押して出撃してください')
          : '自軍海域に艦隊を配置してください（自動配置もOK）';
      }
    } else if (game.phase === 'battle') {
      if (game.turn === 'player') {
        dom.phaseTag.textContent = 'YOUR TURN';
        const selDef = game.getWeaponDef(game.selectedWeapon);
        if (selDef && selDef.kind !== 'normal') {
          dom.statusMessage.textContent = `${selDef.icon} ${selDef.name}：敵海域の目標中心マスを選んでください`;
        } else {
          dom.statusMessage.textContent = 'あなたの番です！敵海域のマスを選んで砲撃してください';
        }
      } else {
        dom.phaseTag.textContent = online.active ? 'OPPONENT TURN' : 'ENEMY TURN';
        dom.phaseTag.classList.add('enemy-turn');
        dom.statusMessage.textContent = online.active ? '対戦相手が照準を合わせています…' : '敵艦隊が照準を合わせています…';
      }
    } else {
      if (game.winner === 'player') {
        dom.phaseTag.textContent = 'VICTORY';
        dom.phaseTag.classList.add('victory');
        dom.statusMessage.textContent = '完全勝利！敵艦隊をすべて撃沈しました';
      } else {
        dom.phaseTag.textContent = 'DEFEAT';
        dom.phaseTag.classList.add('defeat');
        dom.statusMessage.textContent = '作戦失敗… 自軍艦隊が全滅しました';
      }
    }
  }

  function syncBgmToPhase() {
    if (game.phase === 'battle') {
      audio.setBgmMode('battle');
    } else if (game.phase === 'deploy') {
      audio.setBgmMode('deploy');
    } else {
      audio.setBgmMode('off');
    }
  }

  function renderAll() {
    renderBoard(dom.playerGrid, game.playerBoard, game.playerShips, false);
    renderBoard(dom.enemyGrid, game.enemyBoard, game.enemyShips, true);
    renderRoster(dom.playerRoster, game.playerShips);
    renderRoster(dom.enemyRoster, game.enemyShips);
    renderShipSelector();
    renderControls();
    renderStatus();
    syncBgmToPhase();
  }

  function startNewGame() {
    if (enemyTurnTimer) clearTimeout(enemyTurnTimer);
    if (online.active) {
      leaveOnlineMode(false);
    }
    game.reset();
    selectedShipId = game.playerShips[0].id;
    horizontal = true;
    dom.resultModal.classList.add('hidden');
    setMobileView('player');
    setLog('新規作戦を開始しました。艦隊を配置してください。');
    renderAll();
  }

  function showOnlineError(msg) {
    if (!msg) {
      dom.onlineError.classList.add('hidden');
      dom.onlineError.textContent = '';
      return;
    }
    dom.onlineError.textContent = msg;
    dom.onlineError.classList.remove('hidden');
  }

  function copyRoomCodeText(code) {
    if (!code) return;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(code).then(() => {
        showToast(`📋 ルーム番号 ${code} をコピーしました`, false);
      }).catch(() => {
        showToast(`ルーム番号: ${code}`, false);
      });
    } else {
      showToast(`ルーム番号: ${code}`, false);
    }
  }

  function leaveOnlineMode(showNotice = true) {
    online.leave();
    onlineResultShown = false;
    dom.onlineBar.classList.add('hidden');
    dom.onlineModal.classList.add('hidden');
    dom.onlineWaitingView.classList.add('hidden');
    dom.onlineLobbyView.classList.remove('hidden');
    game.reset();
    selectedShipId = game.playerShips[0].id;
    horizontal = true;
    setMobileView('player');
    if (showNotice) {
      setLog('オンライン対戦を終了し、オフラインAI戦へ戻りました。');
      showToast('AI戦モードに戻りました', false);
    }
    renderAll();
  }

  function applyOnlineState(state, fromLocalAction = false) {
    if (!state || !state.ok || !online.active || state.code !== online.code) return;
    if (!fromLocalAction && (state.seq || 0) < online.lastSeq) return;

    // 相手が退出した場合
    if (state.phase === 'abandoned') {
      online.leave();
      onlineResultShown = false;
      dom.onlineBar.classList.add('hidden');
      dom.onlineModal.classList.add('hidden');
      dom.onlineWaitingView.classList.add('hidden');
      dom.onlineLobbyView.classList.remove('hidden');
      game.reset();
      selectedShipId = game.playerShips[0].id;
      setMobileView('player');
      setLog('対戦相手がルームから退出しました。オフラインAI戦へ戻りました。');
      showToast('⚠ 対戦相手が退出しました（AI戦へ戻りました）', true);
      renderAll();
      return;
    }

    const prevPhase = game.phase;
    const isNewEvent = state.seq > online.lastSeq || fromLocalAction;
    if (state.seq > online.lastSeq) {
      online.lastSeq = state.seq;
    }

    game.mode = state.mode;
    game.turnCount = state.turnCount;
    game.playerShots = state.myShots;
    game.playerHits = state.myHits;
    game.sonarAmmo = state.sonarAmmo;
    game.salvoAmmo = state.salvoAmmo;
    if (game.mode !== 'tactical' || (game.selectedWeapon === 'sonar' && game.sonarAmmo <= 0) || (game.selectedWeapon === 'salvo' && game.salvoAmmo <= 0)) {
      game.selectedWeapon = 'normal';
    }
    game.sonarMarks = Array.isArray(state.sonarMarks) ? state.sonarMarks : [];
    game.lastEnemyShot = state.lastIncomingShot || null;
    game.enemyBoard = state.opponentBoard;
    game.enemyShips = state.opponentShips;

    // 待機モーダル制御（ポーリングで勝手に再表示しない）
    if (state.phase === 'waiting') {
      dom.waitingRoomCode.textContent = state.code;
      if (fromLocalAction) {
        dom.onlineLobbyView.classList.add('hidden');
        dom.onlineWaitingView.classList.remove('hidden');
        dom.onlineModal.classList.remove('hidden');
      }
    } else {
      if (!dom.onlineWaitingView.classList.contains('hidden')) {
        dom.onlineModal.classList.add('hidden');
        dom.onlineWaitingView.classList.add('hidden');
        dom.onlineLobbyView.classList.remove('hidden');
        audio.playSonar();
        showToast('🤝 対戦相手が参加しました！艦隊を配置してください', false);
      }
    }

    // ステータスバー更新
    dom.onlineRoomCode.textContent = state.code;
    dom.onlineRoleLabel.textContent = state.role === 'p1' ? 'あなた: 先攻（ホスト）' : 'あなた: 後攻（ゲスト）';
    dom.onlineBar.classList.remove('hidden');

    if (state.phase === 'deploy' || state.phase === 'waiting') {
      if (prevPhase !== 'deploy') {
        game.reset();
        game.mode = state.mode;
        game.sonarAmmo = state.sonarAmmo;
        game.salvoAmmo = state.salvoAmmo;
        selectedShipId = game.playerShips[0].id;
        onlineResultShown = false;
        dom.resultModal.classList.add('hidden');
        setMobileView('player');
      }
      if (state.myReady && Array.isArray(state.myShips) && state.myShips.length > 0) {
        game.playerBoard = state.myBoard;
        game.playerShips = state.myShips;
      }
      game.phase = 'deploy';
    } else if (state.phase === 'battle') {
      game.phase = 'battle';
      game.turn = state.isMyTurn ? 'player' : 'enemy';
      game.playerBoard = state.myBoard;
      game.playerShips = state.myShips;
      if (prevPhase !== 'battle') {
        audio.playSonar();
        setMobileView('enemy');
        showToast(state.isMyTurn ? '⚔ 作戦開始！あなたの先攻です' : '⚔ 作戦開始！相手の先攻です', false);
      }
    } else if (state.phase === 'gameover') {
      game.phase = 'gameover';
      game.turn = 'player';
      game.winner = state.winner === state.role ? 'player' : 'enemy';
      game.playerBoard = state.myBoard;
      game.playerShips = state.myShips;
    }

    // 新着イベントのログ・効果音・トースト処理
    const ev = state.lastEvent;
    if (isNewEvent && ev) {
      const isMine = ev.actor === state.role;
      if (ev.type === 'sonar') {
        if (isMine) {
          audio.playSonar();
          setLog(`ソナー探査 [${ev.coord}周辺3×3]：敵艦反応 ${ev.count} マス！（ターン消費なし）`);
          showToast(`📡 ソナー反応：${ev.count} マス`, false);
        } else {
          audio.playSonar();
          setLog('対戦相手がソナー探査を実行しました！');
        }
      } else if (ev.type === 'sunk') {
        audio.playSunk();
        const names = Array.isArray(ev.sunkNames) ? ev.sunkNames.join('・') : '';
        if (isMine) {
          setLog(`相手の ${names} を撃沈しました！`);
          showToast(`💥 相手の ${names} を撃沈！`, false);
        } else {
          setLog(`警告！相手の砲撃 [${ev.coord}] により、自軍 ${names} が撃沈されました！`);
          showToast(`⚠ 自軍 ${names} が撃沈されました`, true);
        }
      } else if (ev.type === 'hit') {
        audio.playHit();
        if (isMine) {
          setLog(ev.weapon === 'salvo'
            ? `十字一斉射撃 [${ev.coord}]：${ev.shotCount}発中 ${ev.hitCount}発命中！`
            : `主砲命中！ [${ev.coord}] 相手艦に損害を与えました。`);
        } else {
          setLog(`被弾！相手の砲撃が [${ev.coord}] に命中！`);
        }
      } else if (ev.type === 'miss') {
        audio.playSplash();
        if (isMine) {
          setLog(ev.weapon === 'salvo'
            ? `十字一斉射撃 [${ev.coord}]：命中なし（すべて水柱）。`
            : `着弾 [${ev.coord}]：外れ（水柱）。相手のターンです。`);
        } else {
          setLog(`相手の砲撃 [${ev.coord}] は外れました。あなたの番です！`);
        }
      } else if (ev.message) {
        setLog(ev.message);
      }
    }

    renderAll();

    if (game.phase === 'gameover' && !onlineResultShown) {
      onlineResultShown = true;
      handleGameOver();
    }
  }

  function syncSettingsModal() {
    dom.difficultyGroup.querySelectorAll('.seg-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.diff === pendingDifficulty);
    });
    dom.difficultyDesc.textContent = DIFF_INFO[pendingDifficulty].desc;

    dom.modeGroup.querySelectorAll('.seg-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.mode === pendingMode);
    });
    dom.modeDesc.textContent = MODE_INFO[pendingMode];

    if (dom.bgmGroup) {
      dom.bgmGroup.querySelectorAll('.seg-btn').forEach(btn => {
        btn.classList.toggle('active', (btn.dataset.bgm === 'on') === audio.bgmEnabled);
      });
    }

    dom.inputUpdateRepo.value = updater.repo;
  }

  function showUpdateBanner(info) {
    if (!info) return;
    if (updater.dismissedVersion === info.version) return;
    const cleaned = updater.formatSummary(info.notes);
    const summary = cleaned ? ` — ${cleaned}` : '';
    dom.updateBannerText.textContent = `新バージョン v${info.version} が公開されています${summary}`;
    dom.btnUpdateDownload.href = info.downloadUrl;
    dom.btnUpdateDownload.textContent = info.hasDirectApk ? '⬇ APKダウンロード' : '🔗 リリースを開く';
    dom.updateBanner.classList.remove('hidden');
  }

  async function runUpdateCheck(manual) {
    if (manual) {
      const repoVal = dom.inputUpdateRepo.value.trim();
      if (repoVal && !updater.setRepo(repoVal)) {
        dom.updateCheckStatus.className = 'setting-desc update-status-text';
        dom.updateCheckStatus.textContent = 'リポジトリ名は「ユーザー名/リポジトリ名」の形式で入力してください。';
        return;
      }
      dom.btnCheckUpdate.disabled = true;
      dom.updateCheckStatus.className = 'setting-desc update-status-text';
      dom.updateCheckStatus.textContent = '最新リリースを確認中…';
    }

    const res = await updater.checkForUpdate();

    if (manual) {
      dom.btnCheckUpdate.disabled = false;
      dom.updateCheckStatus.textContent = res.message;
      dom.updateCheckStatus.className = 'setting-desc update-status-text';
      if (res.status === 'up_to_date') {
        dom.updateCheckStatus.classList.add('ok');
      } else if (res.status === 'update_available') {
        dom.updateCheckStatus.classList.add('has-update');
      }
    }

    if (res.status === 'update_available') {
      if (manual) updater.dismissedVersion = null;
      showUpdateBanner(res.info);
    }
  }

  function bindEvents() {
    dom.btnRotate.addEventListener('click', () => {
      horizontal = !horizontal;
      renderControls();
    });

    document.addEventListener('keydown', e => {
      if (e.key.toLowerCase() === 'r' && game.phase === 'deploy') {
        horizontal = !horizontal;
        renderControls();
      } else if (e.key === 'Escape') {
        dom.manualModal.classList.add('hidden');
        dom.settingsModal.classList.add('hidden');
        dom.scenarioModal.classList.add('hidden');
      }
    });

    dom.btnAutoPlace.addEventListener('click', () => {
      game.autoPlacePlayerShips();
      audio.playPlace();
      setLog('艦隊を自動配置しました。「作戦開始」ですぐに出撃できます。');
      renderAll();
    });

    dom.btnClearPlace.addEventListener('click', () => {
      game.clearPlayerShips();
      selectedShipId = game.playerShips[0].id;
      setLog('艦隊配置をクリアしました。');
      renderAll();
    });

    dom.btnStartBattle.addEventListener('click', async () => {
      if (online.active) {
        if (!game.allPlayerShipsPlaced() || onlineBusy) return;
        onlineBusy = true;
        try {
          const res = await online.sendReady(game.playerShips);
          if (!res.ok) {
            showToast(res.error || '準備完了の送信に失敗しました', true);
            return;
          }
          audio.playPlace();
          applyOnlineState(res, true);
        } finally {
          onlineBusy = false;
        }
        return;
      }

      if (!game.startBattle()) return;
      audio.playSonar();
      setMobileView('enemy');
      const title = game.activeScenario
        ? `【${game.activeScenario.title}】作戦開始！敵艦隊を撃破せよ！`
        : `作戦開始！難易度「${DIFF_INFO[game.difficulty].label}」の敵艦隊を撃破せよ！`;
      setLog(title);
      showToast('⚔ 作戦開始！敵海域を砲撃せよ', false);
      renderAll();
    });

    // シナリオモーダル＆バー操作
    dom.btnScenario.addEventListener('click', openScenarioModal);
    dom.btnSwitchScenario.addEventListener('click', openScenarioModal);
    dom.btnExitScenario.addEventListener('click', exitScenarioMode);
    dom.btnCloseScenario.addEventListener('click', () => {
      dom.scenarioModal.classList.add('hidden');
    });
    dom.scenarioModal.addEventListener('click', e => {
      if (e.target === dom.scenarioModal) {
        dom.scenarioModal.classList.add('hidden');
      }
    });
    dom.btnScenarioBack.addEventListener('click', () => {
      dom.scenarioBriefView.classList.add('hidden');
      dom.scenarioListView.classList.remove('hidden');
    });
    dom.btnScenarioLaunch.addEventListener('click', () => {
      if (viewingScenario) launchScenario(viewingScenario);
    });
    if (dom.btnRetreat) {
      dom.btnRetreat.addEventListener('click', () => {
        if (airAnimBusy) return;
        const res = game.retreatPhase();
        if (!res.ok) return;
        if (enemyTurnTimer) clearTimeout(enemyTurnTimer);
        setLog('戦略退却を発令！残存艦を温存して次フェーズへ移行します。');
        renderAll();
        handlePhaseEnd();
      });
    }
    if (dom.btnEmergencyReinforce) {
      dom.btnEmergencyReinforce.addEventListener('click', () => {
        if (airAnimBusy) return;
        const res = game.callEmergencyReinforce();
        if (!res.ok) {
          showToast(res.reason === 'no_space' ? '増援を配置する空き海域がありません' : '現在は増援を呼べません', true);
          return;
        }
        audio.playSonar();
        setLog(`緊急増援到着！${formatShipLabel(res.ship)}（${res.ship.size}マス）が戦線に加わりました！`);
        showToast(`🚢 増援 ${formatShipLabel(res.ship)} が合流！`, false);
        renderAll();
      });
    }
    if (dom.btnNextPhase) {
      dom.btnNextPhase.addEventListener('click', () => {
        const res = game.advanceToNextPhase();
        if (!res.ok) return;
        dom.phaseModal.classList.add('hidden');
        selectedShipId = game.playerShips[0] ? game.playerShips[0].id : null;
        horizontal = true;
        setMobileView('player');
        const pDef = res.phaseDef;
        setLog(`【PHASE ${res.phaseIndex + 1}/${game.getTotalPhases()} ${pDef ? pDef.name : ''}】${pDef ? pDef.briefing : '艦隊を配置してください。'}`);
        showToast(`⚓ PHASE ${res.phaseIndex + 1} 開始！艦隊を配置`, false);
        renderAll();
      });
    }
    dom.btnNextScenario.addEventListener('click', () => {
      if (game.activeScenario && window.NavalScenarios) {
        const nextSc = window.NavalScenarios.getNext(game.activeScenario.id);
        if (nextSc) launchScenario(nextSc);
      }
    });

    // モバイルタブ切替
    dom.tabEnemy.addEventListener('click', () => setMobileView('enemy'));
    dom.tabPlayer.addEventListener('click', () => setMobileView('player'));

    // サウンド切替
    dom.btnSound.addEventListener('click', () => {
      audio.setEnabled(!audio.enabled);
      savePrefs();
      if (audio.enabled) audio.playPlace();
      renderControls();
    });

    // 新規作戦
    dom.btnNewGame.addEventListener('click', startNewGame);
    dom.btnPlayAgain.addEventListener('click', async () => {
      if (online.active) {
        if (onlineBusy) return;
        onlineBusy = true;
        dom.btnPlayAgain.disabled = true;
        try {
          const res = await online.rematch();
          if (!res.ok) {
            showToast(res.error || '再戦の開始に失敗しました', true);
            return;
          }
          dom.resultModal.classList.add('hidden');
          onlineResultShown = false;
          applyOnlineState(res, true);
        } finally {
          onlineBusy = false;
          dom.btnPlayAgain.disabled = false;
        }
        return;
      }
      startNewGame();
    });
    dom.btnInspectBoard.addEventListener('click', () => {
      dom.resultModal.classList.add('hidden');
    });

    // オンライン対戦モーダル＆操作
    dom.btnOnline.addEventListener('click', () => {
      showOnlineError('');
      if (online.active && online.lastState && online.lastState.phase === 'waiting') {
        dom.onlineLobbyView.classList.add('hidden');
        dom.onlineWaitingView.classList.remove('hidden');
      } else {
        dom.onlineWaitingView.classList.add('hidden');
        dom.onlineLobbyView.classList.remove('hidden');
      }
      dom.onlineModal.classList.remove('hidden');
    });

    dom.btnCloseOnline.addEventListener('click', () => {
      dom.onlineModal.classList.add('hidden');
    });

    dom.onlineModal.addEventListener('click', e => {
      if (e.target === dom.onlineModal) {
        dom.onlineModal.classList.add('hidden');
      }
    });

    dom.onlineModeGroup.addEventListener('click', e => {
      const btn = e.target.closest('.seg-btn');
      if (!btn) return;
      onlineCreateMode = btn.dataset.mode;
      dom.onlineModeGroup.querySelectorAll('.seg-btn').forEach(b => {
        b.classList.toggle('active', b.dataset.mode === onlineCreateMode);
      });
    });

    dom.btnCreateRoom.addEventListener('click', async () => {
      showOnlineError('');
      dom.btnCreateRoom.disabled = true;
      try {
        if (game.activeScenario) {
          game.clearScenario();
          applyScenarioTheme();
        }
        const res = await online.createRoom(onlineCreateMode);
        if (!res.ok) {
          showOnlineError(res.error || '部屋の作成に失敗しました。');
          return;
        }
        onlineResultShown = false;
        applyOnlineState(res, true);
        online.startPolling(
          state => applyOnlineState(state, false),
          errMsg => {
            leaveOnlineMode(false);
            showToast(`⚠ ${errMsg}`, true);
          },
          1200
        );
      } finally {
        dom.btnCreateRoom.disabled = false;
      }
    });

    dom.btnJoinRoom.addEventListener('click', async () => {
      showOnlineError('');
      const code = dom.inputRoomCode.value.trim();
      dom.btnJoinRoom.disabled = true;
      try {
        if (game.activeScenario) {
          game.clearScenario();
          applyScenarioTheme();
        }
        const res = await online.joinRoom(code);
        if (!res.ok) {
          showOnlineError(res.error || '部屋への参加に失敗しました。');
          return;
        }
        dom.onlineModal.classList.add('hidden');
        dom.inputRoomCode.value = '';
        onlineResultShown = false;
        audio.playSonar();
        applyOnlineState(res, true);
        online.startPolling(
          state => applyOnlineState(state, false),
          errMsg => {
            leaveOnlineMode(false);
            showToast(`⚠ ${errMsg}`, true);
          },
          1200
        );
        showToast(`🤝 ルーム ${res.code} に参加しました！`, false);
      } finally {
        dom.btnJoinRoom.disabled = false;
      }
    });

    dom.btnCopyWaitingCode.addEventListener('click', () => copyRoomCodeText(online.code));
    dom.btnCopyRoomCode.addEventListener('click', () => copyRoomCodeText(online.code));
    dom.btnCancelWaiting.addEventListener('click', () => leaveOnlineMode(true));
    dom.btnLeaveOnline.addEventListener('click', () => leaveOnlineMode(true));

    // 操作マニュアルモーダル
    dom.btnManual.addEventListener('click', () => {
      dom.manualModal.classList.remove('hidden');
    });

    dom.btnCloseManual.addEventListener('click', () => {
      dom.manualModal.classList.add('hidden');
    });

    dom.btnManualOk.addEventListener('click', () => {
      dom.manualModal.classList.add('hidden');
    });

    dom.manualModal.addEventListener('click', e => {
      if (e.target === dom.manualModal) {
        dom.manualModal.classList.add('hidden');
      }
    });

    // 設定モーダル
    dom.btnSettings.addEventListener('click', () => {
      pendingDifficulty = game.difficulty;
      pendingMode = game.mode;
      syncSettingsModal();
      dom.settingsModal.classList.remove('hidden');
    });

    dom.btnCloseSettings.addEventListener('click', () => {
      dom.settingsModal.classList.add('hidden');
    });

    dom.settingsModal.addEventListener('click', e => {
      if (e.target === dom.settingsModal) {
        dom.settingsModal.classList.add('hidden');
      }
    });

    dom.difficultyGroup.addEventListener('click', e => {
      const btn = e.target.closest('.seg-btn');
      if (!btn) return;
      pendingDifficulty = btn.dataset.diff;
      syncSettingsModal();
    });

    dom.modeGroup.addEventListener('click', e => {
      const btn = e.target.closest('.seg-btn');
      if (!btn) return;
      pendingMode = btn.dataset.mode;
      syncSettingsModal();
    });

    if (dom.bgmGroup) {
      dom.bgmGroup.addEventListener('click', e => {
        const btn = e.target.closest('.seg-btn');
        if (!btn) return;
        audio.setBgmEnabled(btn.dataset.bgm === 'on');
        savePrefs();
        syncSettingsModal();
      });
    }

    // 最初のユーザー操作で Web Audio BGM を安全にアンロック開始
    const unlockAudioOnce = () => {
      audio.unlock();
      document.removeEventListener('pointerdown', unlockAudioOnce);
      document.removeEventListener('keydown', unlockAudioOnce);
    };
    document.addEventListener('pointerdown', unlockAudioOnce, { passive: true });
    document.addEventListener('keydown', unlockAudioOnce, { passive: true });

    document.addEventListener('visibilitychange', () => {
      audio.setHidden(document.hidden);
    });

    dom.btnApplySettings.addEventListener('click', () => {
      if (enemyTurnTimer) clearTimeout(enemyTurnTimer);
      if (online.active) {
        leaveOnlineMode(false);
      }
      const repoVal = dom.inputUpdateRepo.value.trim();
      if (repoVal) updater.setRepo(repoVal);
      game.activeScenario = null;
      game.setConfig({ difficulty: pendingDifficulty, mode: pendingMode });
      applyScenarioTheme();
      savePrefs();
      dom.settingsModal.classList.add('hidden');
      selectedShipId = game.playerShips[0].id;
      horizontal = true;
      setMobileView('player');
      setLog(`設定を更新（AI: ${DIFF_INFO[game.difficulty].label} / ${game.mode === 'tactical' ? 'タクティカル' : 'クラシック'}）。艦隊を配置してください。`);
      renderAll();
    });

    dom.btnDismissUpdate.addEventListener('click', () => {
      if (updater.latestInfo) {
        updater.dismissedVersion = updater.latestInfo.version;
      }
      dom.updateBanner.classList.add('hidden');
    });

    dom.btnCheckUpdate.addEventListener('click', () => {
      runUpdateCheck(true);
    });
  }

  // 初期化
  loadPrefs();
  loadScenarioProgress();
  game.reset();
  dom.headerVersion.textContent = `v${updater.currentVersion}`;
  dom.settingsVersion.textContent = `現在 v${updater.currentVersion}`;
  if (dom.updateSettingBlock && !updater.isAndroidApp()) {
    dom.updateSettingBlock.classList.add('hidden');
  }
  buildGrid(dom.playerGrid, false);
  buildGrid(dom.enemyGrid, true);
  bindEvents();
  setMobileView('player');
  renderAll();

  // Androidアプリ（APK）で起動しているときだけバックグラウンドで更新を確認
  if (updater.isAndroidApp()) {
    setTimeout(() => {
      runUpdateCheck(false);
    }, 1200);
  }
})();
