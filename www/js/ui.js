/* ==========================================================================
   NAVAL COMMAND — UI Controller & Responsive Interaction
   ========================================================================== */

(function () {
  'use strict';

  const STORAGE_KEY = 'naval_command_prefs_v1';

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

  // UI状態
  let selectedShipId = game.playerShips[0].id;
  let horizontal = true;
  let enemyTurnTimer = null;
  let toastTimer = null;
  let pendingDifficulty = game.difficulty;
  let pendingMode = game.mode;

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
    updateCheckStatus: document.getElementById('updateCheckStatus')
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
    } catch (_) {
      // ignore storage errors
    }
  }

  function savePrefs() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        difficulty: game.difficulty,
        mode: game.mode,
        sound: audio.enabled
      }));
    } catch (_) {
      // ignore storage errors
    }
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
    if (game.phase !== 'battle' || game.turn !== 'player') return;
    if (game.selectedWeapon === 'normal') return;

    if (game.selectedWeapon === 'sonar') {
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          const el = getCellEl(dom.enemyGrid, r + dr, c + dc);
          if (el) el.classList.add('sonar-preview');
        }
      }
    } else if (game.selectedWeapon === 'salvo') {
      const targets = [[r, c], [r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]];
      for (const [tr, tc] of targets) {
        const el = getCellEl(dom.enemyGrid, tr, tc);
        if (el) el.classList.add('weapon-preview');
      }
    }
  }

  function onPlayerCellClick(r, c) {
    if (game.phase !== 'deploy') return;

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
      setLog(`${ship.name}(${ship.size}マス) を ${window.NAVAL_COL_LABELS[c]}${r + 1} に配置しました。`);
      clearPlayerPreview();
      renderAll();
    } else {
      showToast('その位置には配置できません（枠外または他艦と重複）', true);
    }
  }

  function onEnemyCellClick(r, c) {
    if (game.phase !== 'battle' || game.turn !== 'player') return;

    if (game.selectedWeapon === 'sonar') {
      const res = game.playerUseSonar(r, c);
      if (!res.ok) return;
      audio.playSonar();
      clearEnemyPreview();
      const msg = `ソナー探査 [${res.coord}周辺3×3]：敵艦反応 ${res.count} マス！（ターン消費なし・続けて砲撃可能）`;
      setLog(msg);
      showToast(`📡 ソナー反応：${res.count} マス`, false);
      renderAll();
      return;
    }

    let action;
    if (game.selectedWeapon === 'salvo') {
      action = game.playerUseSalvo(r, c);
    } else {
      action = game.playerFireNormal(r, c);
    }

    if (!action.ok) return;
    clearEnemyPreview();

    const hits = action.results.filter(x => x.hit);
    const sunkShips = action.results.filter(x => x.sunk).map(x => x.ship);

    if (sunkShips.length > 0) {
      audio.playSunk();
      const names = sunkShips.map(s => s.name).join('・');
      setLog(`敵 ${names} を撃沈しました！`);
      showToast(`💥 敵 ${names} を撃沈！`, false);
    } else if (hits.length > 0) {
      audio.playHit();
      if (action.weapon === 'salvo') {
        setLog(`十字一斉射撃 [${action.coord}]：${action.results.length}発中 ${hits.length}発命中！`);
      } else {
        setLog(`主砲命中！ [${hits[0].coord}] 敵艦に損害を与えました。`);
      }
    } else {
      audio.playSplash();
      if (action.weapon === 'salvo') {
        setLog(`十字一斉射撃 [${action.coord}]：命中なし（すべて水柱）。`);
      } else {
        setLog(`着弾 [${action.results[0].coord}]：外れ（水柱）。`);
      }
    }

    renderAll();

    if (game.phase === 'gameover') {
      handleGameOver();
      return;
    }

    scheduleEnemyTurn();
  }

  function scheduleEnemyTurn() {
    if (enemyTurnTimer) clearTimeout(enemyTurnTimer);
    enemyTurnTimer = setTimeout(() => {
      const res = game.enemyFire();
      if (!res.ok) return;
      const shot = res.result;

      if (shot.sunk) {
        audio.playSunk();
        setLog(`警告！敵の砲撃 [${shot.coord}] により、自軍 ${shot.ship.name} が撃沈されました！`);
        showToast(`⚠ 自軍 ${shot.ship.name} が撃沈されました`, true);
      } else if (shot.hit) {
        audio.playHit();
        setLog(`被弾！敵の砲撃が [${shot.coord}] に命中！`);
      } else {
        audio.playSplash();
        setLog(`敵の砲撃 [${shot.coord}] は外れました。次は自軍の番です。`);
      }

      renderAll();

      if (game.phase === 'gameover') {
        handleGameOver();
      }
    }, 520);
  }

  function handleGameOver() {
    const isWin = game.winner === 'player';
    if (isWin) {
      audio.playVictory();
      dom.resultBadge.textContent = 'MISSION COMPLETE';
      dom.resultBadge.classList.remove('defeat');
      dom.resultTitle.textContent = '完全勝利！';
      dom.resultSub.textContent = '敵艦隊をすべて撃沈し、制海権を確保しました。';
    } else {
      audio.playDefeat();
      dom.resultBadge.textContent = 'FLEET LOST';
      dom.resultBadge.classList.add('defeat');
      dom.resultTitle.textContent = '作戦失敗…';
      dom.resultSub.textContent = '自軍艦隊が全滅しました。態勢を立て直して再挑戦しましょう。';
    }

    dom.resTurns.textContent = String(game.turnCount);
    dom.resAccuracy.textContent = `${game.getAccuracy()}%`;
    dom.resSurvived.textContent = `${game.getAliveCount(game.playerShips)}/5`;
    dom.resultModal.classList.remove('hidden');
  }

  function renderBoard(gridEl, board, ships, isEnemy) {
    const sunkIds = new Set(ships.filter(s => s.sunk).map(s => s.id));
    const sonarMap = new Map();
    if (isEnemy) {
      for (const m of game.sonarMarks) {
        sonarMap.set(`${m.r},${m.c}`, m.count);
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
          } else if (cell.hit) {
            el.classList.add('hit');
          } else if (cell.miss) {
            el.classList.add('miss');
          }
          if (game.lastEnemyShot && game.lastEnemyShot.r === r && game.lastEnemyShot.c === c) {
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
            const count = sonarMap.get(key);
            const badge = document.createElement('span');
            badge.className = `sonar-badge${count === 0 ? ' zero' : ''}`;
            badge.textContent = String(count);
            el.appendChild(badge);
          }
        }
      }
    }
  }

  function renderRoster(container, ships) {
    container.innerHTML = '';
    for (const ship of ships) {
      const item = document.createElement('div');
      item.className = `roster-item${ship.sunk ? ' sunk' : ''}`;

      const name = document.createElement('span');
      name.className = 'roster-name';
      name.textContent = ship.name;

      const pips = document.createElement('div');
      pips.className = 'roster-pips';
      for (let i = 0; i < ship.size; i++) {
        const pip = document.createElement('span');
        pip.className = 'pip';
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

      btn.innerHTML = `
        <span class="chip-check">${ship.placed ? '✓' : '▸'}</span>
        <span>${ship.name}</span>
        <small>(${ship.size})</small>
      `;
      btn.addEventListener('click', () => {
        selectedShipId = ship.id;
        renderShipSelector();
      });
      dom.shipSelector.appendChild(btn);
    }
  }

  function renderControls() {
    const isDeploy = game.phase === 'deploy';
    dom.deployControls.classList.toggle('hidden', !isDeploy);
    dom.battleControls.classList.toggle('hidden', isDeploy);

    dom.orientationText.textContent = horizontal ? '横' : '縦';
    dom.btnStartBattle.disabled = !game.allPlayerShipsPlaced();

    // 特殊兵装表示切替
    const isTactical = game.mode === 'tactical';
    dom.btnWeaponSonar.classList.toggle('hidden', !isTactical);
    dom.btnWeaponSalvo.classList.toggle('hidden', !isTactical);

    dom.sonarAmmo.textContent = String(game.sonarAmmo);
    dom.salvoAmmo.textContent = String(game.salvoAmmo);
    dom.btnWeaponSonar.disabled = game.sonarAmmo <= 0 || game.phase !== 'battle';
    dom.btnWeaponSalvo.disabled = game.salvoAmmo <= 0 || game.phase !== 'battle';

    dom.btnWeaponNormal.classList.toggle('active', game.selectedWeapon === 'normal');
    dom.btnWeaponSonar.classList.toggle('active', game.selectedWeapon === 'sonar');
    dom.btnWeaponSalvo.classList.toggle('active', game.selectedWeapon === 'salvo');

    // テレメトリ
    dom.statTurn.textContent = String(game.turnCount);
    dom.statAccuracy.textContent = `${game.getAccuracy()}%`;
    dom.statDifficulty.textContent = DIFF_INFO[game.difficulty].label;

    // サウンドボタン
    dom.soundIcon.textContent = audio.enabled ? '🔊' : '🔇';
    dom.soundLabel.textContent = audio.enabled ? '音声ON' : 'ミュート';
  }

  function renderStatus() {
    const pAlive = game.getAliveCount(game.playerShips);
    const eAlive = game.getAliveCount(game.enemyShips);

    dom.playerFleetCount.textContent = `残存 ${pAlive}/5 隻`;
    dom.enemyFleetCount.textContent = `残存 ${eAlive}/5 隻`;
    dom.tabPlayerLeft.textContent = String(pAlive);
    dom.tabEnemyLeft.textContent = String(eAlive);

    dom.phaseTag.className = 'status-tag';
    if (game.phase === 'deploy') {
      dom.phaseTag.textContent = 'DEPLOYMENT';
      dom.statusMessage.textContent = game.allPlayerShipsPlaced()
        ? '全艦配置完了！「作戦開始」を押して出撃してください'
        : '自軍海域に艦隊を配置してください（自動配置もOK）';
    } else if (game.phase === 'battle') {
      if (game.turn === 'player') {
        dom.phaseTag.textContent = 'YOUR TURN';
        if (game.selectedWeapon === 'sonar') {
          dom.statusMessage.textContent = '📡 ソナー探査：敵海域の探査中心マスを選んでください';
        } else if (game.selectedWeapon === 'salvo') {
          dom.statusMessage.textContent = '💥 十字一斉射撃：敵海域の着弾中心マスを選んでください';
        } else {
          dom.statusMessage.textContent = '敵海域のマスを選んで砲撃してください';
        }
      } else {
        dom.phaseTag.textContent = 'ENEMY TURN';
        dom.phaseTag.classList.add('enemy-turn');
        dom.statusMessage.textContent = '敵艦隊が照準を合わせています…';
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

  function renderAll() {
    renderBoard(dom.playerGrid, game.playerBoard, game.playerShips, false);
    renderBoard(dom.enemyGrid, game.enemyBoard, game.enemyShips, true);
    renderRoster(dom.playerRoster, game.playerShips);
    renderRoster(dom.enemyRoster, game.enemyShips);
    renderShipSelector();
    renderControls();
    renderStatus();
  }

  function startNewGame() {
    if (enemyTurnTimer) clearTimeout(enemyTurnTimer);
    game.reset();
    selectedShipId = game.playerShips[0].id;
    horizontal = true;
    dom.resultModal.classList.add('hidden');
    setMobileView('player');
    setLog('新規作戦を開始しました。艦隊を配置してください。');
    renderAll();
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

    dom.inputUpdateRepo.value = updater.repo;
  }

  function showUpdateBanner(info) {
    if (!info) return;
    if (updater.dismissedVersion === info.version) return;
    const summary = info.notes ? ` — ${info.notes.split(/\r?\n/)[0].slice(0, 48)}` : '';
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

    dom.btnStartBattle.addEventListener('click', () => {
      if (!game.startBattle()) return;
      audio.playSonar();
      setMobileView('enemy');
      setLog(`作戦開始！難易度「${DIFF_INFO[game.difficulty].label}」の敵艦隊を撃破せよ！`);
      showToast('⚔ 作戦開始！敵海域を砲撃せよ', false);
      renderAll();
    });

    // 兵装切替
    [dom.btnWeaponNormal, dom.btnWeaponSonar, dom.btnWeaponSalvo].forEach(btn => {
      btn.addEventListener('click', () => {
        if (btn.disabled) return;
        game.selectedWeapon = btn.dataset.weapon;
        renderControls();
        renderStatus();
      });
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
    dom.btnPlayAgain.addEventListener('click', startNewGame);
    dom.btnInspectBoard.addEventListener('click', () => {
      dom.resultModal.classList.add('hidden');
    });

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

    dom.btnApplySettings.addEventListener('click', () => {
      if (enemyTurnTimer) clearTimeout(enemyTurnTimer);
      const repoVal = dom.inputUpdateRepo.value.trim();
      if (repoVal) updater.setRepo(repoVal);
      game.setConfig({ difficulty: pendingDifficulty, mode: pendingMode });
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
  game.reset();
  dom.headerVersion.textContent = `v${updater.currentVersion}`;
  dom.settingsVersion.textContent = `現在 v${updater.currentVersion}`;
  buildGrid(dom.playerGrid, false);
  buildGrid(dom.enemyGrid, true);
  bindEvents();
  setMobileView('player');
  renderAll();

  // 起動時にバックグラウンドで GitHub Releases の更新を確認（オフライン時は無音スキップ）
  setTimeout(() => {
    runUpdateCheck(false);
  }, 1200);
})();
