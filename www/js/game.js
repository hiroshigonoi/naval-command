/* ==========================================================================
   NAVAL COMMAND — Core Game Engine
   ========================================================================== */

(function (global) {
  'use strict';

  const BOARD_SIZE = 10;
  const COL_LABELS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J'];

  const FLEET_TEMPLATE = [
    { id: 'carrier', name: '空母', code: 'CVN', shipType: '空母', size: 5, isCarrier: true },
    { id: 'battleship', name: '戦艦', code: 'BB', shipType: '戦艦', size: 4, isCarrier: false },
    { id: 'cruiser', name: '巡洋艦', code: 'CG', shipType: '巡洋艦', size: 3, isCarrier: false },
    { id: 'submarine', name: '潜水艦', code: 'SSN', shipType: '潜水艦', size: 3, isCarrier: false },
    { id: 'destroyer', name: '駆逐艦', code: 'DD', shipType: '駆逐艦', size: 2, isCarrier: false }
  ];

  function createEmptyBoard() {
    return Array.from({ length: BOARD_SIZE }, () =>
      Array.from({ length: BOARD_SIZE }, () => ({
        shipId: null,
        hit: false,
        miss: false
      }))
    );
  }

  function createFleet(template) {
    const src = Array.isArray(template) && template.length > 0 ? template : FLEET_TEMPLATE;
    return src.map(tpl => {
      const carryDamage = Math.max(0, Math.min((tpl.size || 2) - 1, tpl.carryDamage || 0));
      return {
        id: tpl.id,
        name: tpl.name,
        code: tpl.code,
        shipType: tpl.shipType || (global.NavalScenarios ? global.NavalScenarios.getShipType(tpl) : ''),
        size: tpl.size,
        isCarrier: Boolean(tpl.isCarrier),
        isReinforcement: Boolean(tpl.isReinforcement),
        placed: false,
        horizontal: true,
        cells: [],
        carryDamage,
        hits: carryDamage,
        sunk: false
      };
    });
  }

  function shuffleArray(list) {
    const arr = list.slice();
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = arr[i];
      arr[i] = arr[j];
      arr[j] = tmp;
    }
    return arr;
  }

  function coordLabel(r, c) {
    return `${COL_LABELS[c]}${r + 1}`;
  }

  class NavalGame {
    constructor() {
      this.size = BOARD_SIZE;
      this.ai = new global.NavalAI(BOARD_SIZE);
      this.difficulty = 'normal'; // 'easy' | 'normal' | 'hard'
      this.mode = 'tactical'; // 'tactical' | 'classic'
      this.activeScenario = null;
      this.weapons = [];
      this.weaponState = {};
      this.lastEnemyShots = [];
      this.reset();
    }

    _initWeapons() {
      if (this.activeScenario && Array.isArray(this.activeScenario.weapons)) {
        this.weapons = this.activeScenario.weapons.map(w => ({ ...w }));
      } else if (global.NavalScenarios && typeof global.NavalScenarios.getFreeWeapons === 'function') {
        this.weapons = global.NavalScenarios.getFreeWeapons(this.mode);
      } else {
        this.weapons = [
          {
            id: 'normal',
            kind: 'normal',
            name: '主砲単発',
            shortDesc: '通常砲撃',
            icon: '🎯',
            previewType: 'single',
            consumesTurn: true,
            unlimited: true,
            ammo: null,
            cooldown: 0,
            requiresCarrier: false
          }
        ];
      }

      this.weaponState = {};
      for (const w of this.weapons) {
        this.weaponState[w.id] = {
          ammo: w.unlimited ? null : (Number.isFinite(w.ammo) ? w.ammo : 0),
          cooldownLeft: 0
        };
      }
      this._syncLegacyAmmo();
    }

    _syncLegacyAmmo() {
      const sonarState = this.weaponState.sonar;
      const salvoState = this.weaponState.salvo;
      if (sonarState && Number.isFinite(sonarState.ammo)) {
        this.sonarAmmo = sonarState.ammo;
      } else {
        this.sonarAmmo = this.mode === 'tactical' && !this.activeScenario ? 1 : 0;
      }
      if (salvoState && Number.isFinite(salvoState.ammo)) {
        this.salvoAmmo = salvoState.ammo;
      } else {
        this.salvoAmmo = this.mode === 'tactical' && !this.activeScenario ? 1 : 0;
      }
    }

    reset() {
      this.phase = 'deploy'; // 'deploy' | 'battle' | 'phase_end' | 'gameover'
      this.turn = 'player'; // 'player' | 'enemy'
      this.winner = null;
      this.turnCount = 1;
      this.totalTurns = 0;
      this.playerShots = 0;
      this.playerHits = 0;
      this.phaseIndex = 0;
      this.emergencyReinforceUsed = false;
      this.lastPhaseSummary = null;

      this.playerBoard = createEmptyBoard();
      this.enemyBoard = createEmptyBoard();

      const pTpl = this.activeScenario ? this.activeScenario.playerFleet : FLEET_TEMPLATE;
      const eTpl = this.activeScenario ? this.activeScenario.enemyFleet : FLEET_TEMPLATE;
      this.playerShips = createFleet(pTpl);
      this.enemyShips = createFleet(eTpl);

      this.sonarAmmo = this.mode === 'tactical' ? 1 : 0;
      this.salvoAmmo = this.mode === 'tactical' ? 1 : 0;
      this._initWeapons();
      this.selectedWeapon = 'normal';
      this.sonarMarks = []; // { r, c, count, source? }
      this.lastEnemyShot = null;
      this.lastEnemyShots = [];
    }

    isMultiPhaseScenario() {
      return Boolean(
        this.activeScenario &&
        Array.isArray(this.activeScenario.phases) &&
        this.activeScenario.phases.length > 1
      );
    }

    getTotalPhases() {
      return this.isMultiPhaseScenario() ? this.activeScenario.phases.length : 1;
    }

    getCurrentPhaseDef() {
      if (!this.isMultiPhaseScenario()) return null;
      return this.activeScenario.phases[this.phaseIndex] || null;
    }

    hasNextPhase() {
      return this.isMultiPhaseScenario() && this.phaseIndex < this.activeScenario.phases.length - 1;
    }

    _computeCarryDamage(ship, victoryBonus = false) {
      if (!ship || ship.sunk) return 0;
      const rawHits = Math.max(0, ship.hits || 0);
      if (rawHits === 0) return 0;
      // 応急修理で半減、最低1は残る
      let dmg = Math.min(ship.size - 1, Math.max(1, Math.floor(rawHits / 2)));
      if (victoryBonus) {
        dmg = Math.max(0, dmg - 1);
      }
      return dmg;
    }

    _buildPhaseEndSummary(outcome) {
      const victoryBonus = outcome === 'victory';
      const nextPhase = this.hasNextPhase() ? this.activeScenario.phases[this.phaseIndex + 1] : null;

      const summarize = (ships, isPlayer) => {
        const survivors = [];
        const sunk = [];
        for (const s of ships) {
          if (s.sunk) {
            sunk.push({ id: s.id, name: s.name, shipType: s.shipType, size: s.size, isCarrier: s.isCarrier });
          } else {
            const carryDamage = this._computeCarryDamage(s, isPlayer && victoryBonus);
            survivors.push({
              id: s.id,
              name: s.name,
              code: s.code,
              shipType: s.shipType,
              size: s.size,
              isCarrier: s.isCarrier,
              prevHits: s.hits,
              carryDamage
            });
          }
        }
        return { survivors, sunk };
      };

      const pSum = summarize(this.playerShips, true);
      const eSum = victoryBonus
        ? { survivors: [], sunk: this.enemyShips.map(s => ({ id: s.id, name: s.name, shipType: s.shipType, size: s.size, isCarrier: s.isCarrier })) }
        : summarize(this.enemyShips, false);

      return {
        outcome, // 'retreat' | 'victory'
        fromPhaseIndex: this.phaseIndex,
        fromPhaseNumber: this.phaseIndex + 1,
        nextPhaseNumber: nextPhase ? nextPhase.number : null,
        nextPhaseName: nextPhase ? nextPhase.name : null,
        victoryBonus,
        turnsSpent: this.turnCount,
        playerSurvivors: pSum.survivors,
        playerSunk: pSum.sunk,
        enemySurvivors: eSum.survivors,
        enemySunk: eSum.sunk,
        playerReinforcements: nextPhase ? (nextPhase.playerReinforcements || []).map(x => ({ ...x, isReinforcement: true })) : [],
        enemyReinforcements: nextPhase ? (nextPhase.enemyReinforcements || []).map(x => ({ ...x, isReinforcement: true })) : []
      };
    }

    getRetreatStatus() {
      const pDef = this.getCurrentPhaseDef();
      if (!pDef || !pDef.retreat || !pDef.retreat.allowed || !this.hasNextPhase()) {
        return { allowed: false, unlocked: false, reason: 'unavailable' };
      }
      if (this.phase !== 'battle' || this.turn !== 'player') {
        return { allowed: true, unlocked: false, reason: 'not_turn' };
      }
      const enemySunk = this.enemyShips.filter(s => s.sunk).length;
      const minTurn = pDef.retreat.minTurn || 4;
      const minEnemySunk = pDef.retreat.minEnemySunk || 1;
      const unlocked = this.turnCount >= minTurn || enemySunk >= minEnemySunk;
      return {
        allowed: true,
        unlocked,
        minTurn,
        minEnemySunk,
        currentTurn: this.turnCount,
        enemySunk
      };
    }

    canRetreat() {
      return this.getRetreatStatus().unlocked;
    }

    retreatPhase() {
      if (!this.canRetreat()) return { ok: false };
      this.totalTurns += this.turnCount;
      this.lastPhaseSummary = this._buildPhaseEndSummary('retreat');
      this.phase = 'phase_end';
      this.selectedWeapon = 'normal';
      return { ok: true, summary: this.lastPhaseSummary };
    }

    advanceToNextPhase() {
      if (this.phase !== 'phase_end' || !this.lastPhaseSummary || !this.hasNextPhase()) {
        return { ok: false };
      }
      const summary = this.lastPhaseSummary;
      this.phaseIndex += 1;
      this.phase = 'deploy';
      this.turn = 'player';
      this.turnCount = 1;
      this.emergencyReinforceUsed = false;
      this.selectedWeapon = 'normal';
      this.sonarMarks = [];
      this.lastEnemyShot = null;
      this.lastEnemyShots = [];

      this.playerBoard = createEmptyBoard();
      this.enemyBoard = createEmptyBoard();

      const nextPlayerTpl = [
        ...summary.playerSurvivors.map(s => ({
          id: s.id,
          name: s.name,
          code: s.code,
          shipType: s.shipType,
          size: s.size,
          isCarrier: s.isCarrier,
          carryDamage: s.carryDamage,
          isReinforcement: false
        })),
        ...summary.playerReinforcements.map(s => ({ ...s, carryDamage: 0, isReinforcement: true }))
      ];

      const nextEnemyTpl = [
        ...summary.enemySurvivors.map(s => ({
          id: s.id,
          name: s.name,
          code: s.code,
          shipType: s.shipType,
          size: s.size,
          isCarrier: s.isCarrier,
          carryDamage: s.carryDamage,
          isReinforcement: false
        })),
        ...summary.enemyReinforcements.map(s => ({ ...s, carryDamage: 0, isReinforcement: true }))
      ];

      this.playerShips = createFleet(nextPlayerTpl);
      this.enemyShips = createFleet(nextEnemyTpl);
      this._initWeapons();
      this.lastPhaseSummary = null;
      return { ok: true, phaseIndex: this.phaseIndex, phaseDef: this.getCurrentPhaseDef() };
    }

    getEmergencyReinforceStatus() {
      const pDef = this.getCurrentPhaseDef();
      const cfg = pDef && pDef.emergencyReinforce;
      if (!cfg || !cfg.ship || this.emergencyReinforceUsed) {
        return { available: false, ready: false, ship: null };
      }
      if (this.phase !== 'battle' || this.turn !== 'player') {
        return { available: true, ready: false, ship: cfg.ship, triggerAliveMax: cfg.triggerAliveMax };
      }
      const alive = this.getAliveCount(this.playerShips);
      return {
        available: true,
        ready: alive <= (cfg.triggerAliveMax || 2),
        ship: cfg.ship,
        triggerAliveMax: cfg.triggerAliveMax || 2,
        alive
      };
    }

    canCallEmergencyReinforce() {
      return this.getEmergencyReinforceStatus().ready;
    }

    callEmergencyReinforce() {
      const st = this.getEmergencyReinforceStatus();
      if (!st.ready || !st.ship) return { ok: false };

      const tpl = st.ship;
      // 既にある空きマスへランダム配置
      let placedCells = null;
      let horiz = true;
      for (let attempt = 0; attempt < 500; attempt++) {
        const h = Math.random() < 0.5;
        const r = Math.floor(Math.random() * this.size);
        const c = Math.floor(Math.random() * this.size);
        if (this.canPlaceShip(this.playerBoard, tpl.size, r, c, h)) {
          placedCells = this.getShipCells(tpl.size, r, c, h);
          horiz = h;
          break;
        }
      }

      if (!placedCells) {
        return { ok: false, reason: 'no_space' };
      }

      const newShip = createFleet([{ ...tpl, carryDamage: 0, isReinforcement: true }])[0];
      newShip.cells = placedCells;
      newShip.horizontal = horiz;
      newShip.placed = true;
      for (const pos of placedCells) {
        this.playerBoard[pos.r][pos.c].shipId = newShip.id;
      }
      this.playerShips.push(newShip);
      this.emergencyReinforceUsed = true;
      return { ok: true, ship: newShip };
    }

    setScenario(scenario) {
      this.activeScenario = scenario || null;
      if (this.activeScenario && this.activeScenario.difficulty) {
        this.difficulty = this.activeScenario.difficulty;
      }
      this.reset();
    }

    clearScenario() {
      this.activeScenario = null;
      this.reset();
    }

    getEffectiveDifficulty() {
      if (this.activeScenario && this.activeScenario.difficulty) {
        return this.activeScenario.difficulty;
      }
      return this.difficulty;
    }

    getActiveWeapons() {
      return this.weapons;
    }

    getWeaponDef(weaponId) {
      return this.weapons.find(w => w.id === weaponId) || null;
    }

    getCarrierStats(ships) {
      const carriers = (ships || []).filter(s => s.isCarrier);
      return {
        total: carriers.length,
        alive: carriers.filter(s => !s.sunk).length
      };
    }

    getWeaponStatus(weaponId) {
      const def = this.getWeaponDef(weaponId);
      const st = this.weaponState[weaponId];
      if (!def || !st) {
        return { usable: false, reason: 'missing', ammo: 0, cooldownLeft: 0 };
      }

      if (def.requiresCarrier) {
        const stats = this.getCarrierStats(this.playerShips);
        if (stats.alive <= 0) {
          return { usable: false, reason: 'carrier_lost', ammo: st.ammo, cooldownLeft: st.cooldownLeft };
        }
      }

      if (!def.unlimited && st.ammo <= 0) {
        return { usable: false, reason: 'empty', ammo: 0, cooldownLeft: st.cooldownLeft };
      }

      if (st.cooldownLeft > 0) {
        return { usable: false, reason: 'cooldown', ammo: st.ammo, cooldownLeft: st.cooldownLeft };
      }

      return { usable: true, reason: 'ready', ammo: st.ammo, cooldownLeft: 0 };
    }

    setConfig({ difficulty, mode }) {
      if (difficulty) this.difficulty = difficulty;
      if (mode) this.mode = mode;
      this.reset();
    }

    getShip(fleet, shipId) {
      return fleet.find(s => s.id === shipId) || null;
    }

    getShipCells(size, r, c, horizontal) {
      const cells = [];
      for (let i = 0; i < size; i++) {
        cells.push({
          r: horizontal ? r : r + i,
          c: horizontal ? c + i : c
        });
      }
      return cells;
    }

    canPlaceShip(board, size, r, c, horizontal, ignoreShipId = null) {
      const cells = this.getShipCells(size, r, c, horizontal);
      for (const pos of cells) {
        if (pos.r < 0 || pos.r >= this.size || pos.c < 0 || pos.c >= this.size) {
          return false;
        }
        const existing = board[pos.r][pos.c].shipId;
        if (existing && existing !== ignoreShipId) {
          return false;
        }
      }
      return true;
    }

    _removeShipFromBoard(board, ship) {
      for (const pos of ship.cells) {
        if (board[pos.r][pos.c].shipId === ship.id) {
          board[pos.r][pos.c].shipId = null;
        }
      }
      ship.cells = [];
      ship.placed = false;
    }

    placePlayerShip(shipId, r, c, horizontal) {
      if (this.phase !== 'deploy') return false;
      const ship = this.getShip(this.playerShips, shipId);
      if (!ship) return false;

      if (!this.canPlaceShip(this.playerBoard, ship.size, r, c, horizontal, ship.id)) {
        return false;
      }

      this._removeShipFromBoard(this.playerBoard, ship);
      const cells = this.getShipCells(ship.size, r, c, horizontal);
      for (const pos of cells) {
        this.playerBoard[pos.r][pos.c].shipId = ship.id;
      }
      ship.cells = cells;
      ship.horizontal = horizontal;
      ship.placed = true;
      return true;
    }

    clearPlayerShips() {
      if (this.phase !== 'deploy') return;
      for (const ship of this.playerShips) {
        this._removeShipFromBoard(this.playerBoard, ship);
      }
    }

    _autoPlaceFleet(board, ships) {
      for (const ship of ships) {
        this._removeShipFromBoard(board, ship);
      }

      // 艦数が多い場合（最大8隻）でも確実に配置できるようサイズ降順で配置
      const ordered = ships.slice().sort((a, b) => b.size - a.size);
      for (const ship of ordered) {
        let placed = false;
        let attempts = 0;
        while (!placed && attempts < 1000) {
          attempts++;
          const horizontal = Math.random() < 0.5;
          const r = Math.floor(Math.random() * this.size);
          const c = Math.floor(Math.random() * this.size);
          if (this.canPlaceShip(board, ship.size, r, c, horizontal)) {
            const cells = this.getShipCells(ship.size, r, c, horizontal);
            for (const pos of cells) {
              board[pos.r][pos.c].shipId = ship.id;
            }
            ship.cells = cells;
            ship.horizontal = horizontal;
            ship.placed = true;
            placed = true;
          }
        }
      }
    }

    autoPlacePlayerShips() {
      if (this.phase !== 'deploy') return;
      this._autoPlaceFleet(this.playerBoard, this.playerShips);
    }

    allPlayerShipsPlaced() {
      return this.playerShips.every(s => s.placed);
    }

    startBattle() {
      if (!this.allPlayerShipsPlaced()) return false;
      this._autoPlaceFleet(this.enemyBoard, this.enemyShips);

      // 自軍の引き継ぎ損傷を盤面に反映（AI透視防止のため preDamaged フラグを付与）
      for (const ship of this.playerShips) {
        const dmg = Math.max(0, Math.min(ship.size - 1, ship.carryDamage || 0));
        ship.hits = dmg;
        for (let i = 0; i < dmg; i++) {
          const pos = ship.cells[i];
          if (pos) {
            this.playerBoard[pos.r][pos.c].hit = true;
            this.playerBoard[pos.r][pos.c].preDamaged = true;
          }
        }
      }

      // 敵軍の引き継ぎ損傷は位置バレ防止のため盤面には出さず耐久のみ減らす
      for (const ship of this.enemyShips) {
        const dmg = Math.max(0, Math.min(ship.size - 1, ship.carryDamage || 0));
        ship.hits = dmg;
      }

      this.phase = 'battle';
      this.turn = 'player';
      this.turnCount = 1;
      this.selectedWeapon = 'normal';
      return true;
    }

    _applyShot(board, ships, r, c) {
      if (r < 0 || r >= this.size || c < 0 || c >= this.size) {
        return { valid: false };
      }
      const cell = board[r][c];
      if (cell.hit || cell.miss) {
        return { valid: false };
      }

      if (cell.shipId) {
        cell.hit = true;
        const ship = this.getShip(ships, cell.shipId);
        ship.hits += 1;
        let sunk = false;
        if (ship.hits >= ship.size) {
          ship.sunk = true;
          sunk = true;
        }
        return { valid: true, hit: true, sunk, ship, r, c, coord: coordLabel(r, c) };
      }

      cell.miss = true;
      return { valid: true, hit: false, sunk: false, ship: null, r, c, coord: coordLabel(r, c) };
    }

    _checkAllSunk(ships) {
      return ships.every(s => s.sunk);
    }

    _tickCooldowns() {
      for (const id of Object.keys(this.weaponState)) {
        if (this.weaponState[id].cooldownLeft > 0) {
          this.weaponState[id].cooldownLeft -= 1;
        }
      }
    }

    _collectArea3x3(r, c) {
      const cells = [];
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          const nr = r + dr;
          const nc = c + dc;
          if (nr >= 0 && nr < this.size && nc >= 0 && nc < this.size) {
            cells.push({ r: nr, c: nc });
          }
        }
      }
      return cells;
    }

    _collectLineTargets(r, c, halfWidth) {
      const targets = [];
      for (let dc = -halfWidth; dc <= halfWidth; dc++) {
        const nc = c + dc;
        if (nc >= 0 && nc < this.size) {
          targets.push([r, nc]);
        }
      }
      return targets;
    }

    _pickRandomUntouchedIn3x3(board, r, c, minCount, maxCount) {
      const area = this._collectArea3x3(r, c);
      const untouched = area.filter(pos => !board[pos.r][pos.c].hit && !board[pos.r][pos.c].miss);
      if (untouched.length === 0) return [];
      const minC = Math.max(1, minCount || 2);
      const maxC = Math.max(minC, maxCount || 3);
      const desired = minC + Math.floor(Math.random() * (maxC - minC + 1));
      const count = Math.min(untouched.length, desired);
      return shuffleArray(untouched).slice(0, count);
    }

    /**
     * 汎用兵装実行（シナリオ＆フリー戦の両方に対応）
     */
    playerUseWeapon(weaponId, r, c) {
      if (this.phase !== 'battle' || this.turn !== 'player') {
        return { ok: false };
      }

      const def = this.getWeaponDef(weaponId);
      const st = this.weaponState[weaponId];
      if (!def || !st) return { ok: false };

      const status = this.getWeaponStatus(weaponId);
      if (!status.usable) {
        return { ok: false, reason: status.reason };
      }

      // 索敵系（ソナー / 初期レーダー / 艦上偵察機）
      if (def.kind === 'sonar' || def.kind === 'air_recon') {
        const scannedCells = this._collectArea3x3(r, c);
        let count = 0;
        for (const pos of scannedCells) {
          if (this.enemyBoard[pos.r][pos.c].shipId) count += 1;
        }

        if (!def.unlimited && Number.isFinite(st.ammo)) st.ammo -= 1;
        if (def.cooldown > 0) st.cooldownLeft = def.cooldown;
        this._syncLegacyAmmo();

        this.sonarMarks.push({
          r,
          c,
          count,
          source: def.kind === 'air_recon' ? 'air' : 'sonar'
        });
        this.selectedWeapon = 'normal';

        return {
          ok: true,
          weaponId: def.id,
          weaponName: def.name,
          kind: def.kind,
          weapon: def.kind === 'air_recon' ? 'air_recon' : 'sonar',
          airStyle: def.airStyle || 'prop',
          r,
          c,
          coord: coordLabel(r, c),
          count,
          scannedCells,
          consumesTurn: false
        };
      }

      // 攻撃系
      let targets = [];
      if (def.kind === 'normal') {
        targets = [[r, c]];
      } else if (def.kind === 'salvo') {
        targets = [
          [r, c],
          [r - 1, c],
          [r + 1, c],
          [r, c - 1],
          [r, c + 1]
        ];
      } else if (def.kind === 'line3') {
        targets = this._collectLineTargets(r, c, 1);
      } else if (def.kind === 'line5') {
        targets = this._collectLineTargets(r, c, 2);
      } else if (def.kind === 'air_strike') {
        const picks = this._pickRandomUntouchedIn3x3(
          this.enemyBoard,
          r,
          c,
          def.hitsMin || 2,
          def.hitsMax || 3
        );
        targets = picks.map(p => [p.r, p.c]);
      }

      const results = [];
      for (const [tr, tc] of targets) {
        const res = this._applyShot(this.enemyBoard, this.enemyShips, tr, tc);
        if (res.valid) {
          this.playerShots += 1;
          if (res.hit) this.playerHits += 1;
          results.push(res);
        }
      }

      if (results.length === 0) return { ok: false, reason: 'no_target' };

      if (!def.unlimited && Number.isFinite(st.ammo)) st.ammo -= 1;
      if (def.cooldown > 0) st.cooldownLeft = def.cooldown;
      this._syncLegacyAmmo();
      this.selectedWeapon = 'normal';

      if (this._checkAllSunk(this.enemyShips)) {
        this.totalTurns += this.turnCount;
        if (this.hasNextPhase()) {
          this.lastPhaseSummary = this._buildPhaseEndSummary('victory');
          this.phase = 'phase_end';
        } else {
          this.phase = 'gameover';
          this.winner = 'player';
        }
      } else {
        this.turn = 'enemy';
      }

      return {
        ok: true,
        weaponId: def.id,
        weaponName: def.name,
        kind: def.kind,
        weapon: def.id,
        airStyle: def.airStyle || 'prop',
        coord: coordLabel(r, c),
        center: { r, c },
        results,
        consumesTurn: true
      };
    }

    playerFireNormal(r, c) {
      const res = this.playerUseWeapon('normal', r, c);
      if (!res.ok) return { ok: false };
      return { ok: true, weapon: 'normal', results: res.results };
    }

    /**
     * ソナー探査（3×3範囲内の敵艦マス数を検知・ターン消費なし）
     */
    playerUseSonar(r, c) {
      return this.playerUseWeapon('sonar', r, c);
    }

    /**
     * 十字一斉射撃（中心＋上下左右の最大5マス同時砲撃）
     */
    playerUseSalvo(r, c) {
      const res = this.playerUseWeapon('salvo', r, c);
      if (!res.ok) return { ok: false };
      return { ok: true, weapon: 'salvo', coord: res.coord, results: res.results };
    }

    enemyFire() {
      if (this.phase !== 'battle' || this.turn !== 'enemy') {
        return { ok: false };
      }

      const carrierBefore = this.getCarrierStats(this.playerShips);
      const effDiff = this.getEffectiveDifficulty();
      const target = this.ai.chooseTarget(this.playerBoard, this.playerShips, effDiff);
      if (!target) return { ok: false };

      const enemyAirCfg = this.activeScenario && this.activeScenario.enemyAirstrike;
      const enemyCarriers = this.getCarrierStats(this.enemyShips);
      const canEnemyAirstrike = Boolean(
        enemyAirCfg &&
        enemyAirCfg.enabled &&
        enemyAirCfg.interval > 0 &&
        this.turnCount > 0 &&
        this.turnCount % enemyAirCfg.interval === 0 &&
        (!enemyAirCfg.requiresCarrier || enemyCarriers.alive > 0)
      );

      let results = [];
      let isAirstrike = false;
      if (canEnemyAirstrike) {
        const picks = this._pickRandomUntouchedIn3x3(
          this.playerBoard,
          target.r,
          target.c,
          enemyAirCfg.hitsMin || 2,
          enemyAirCfg.hitsMax || 2
        );
        for (const p of picks) {
          const shot = this._applyShot(this.playerBoard, this.playerShips, p.r, p.c);
          if (shot.valid) results.push(shot);
        }
        if (results.length > 0) {
          isAirstrike = true;
        }
      }

      if (!isAirstrike) {
        const single = this._applyShot(this.playerBoard, this.playerShips, target.r, target.c);
        if (!single.valid) return { ok: false };
        results = [single];
      }

      this.lastEnemyShots = results.map(s => ({ r: s.r, c: s.c }));
      this.lastEnemyShot = this.lastEnemyShots[this.lastEnemyShots.length - 1];

      const carrierAfter = this.getCarrierStats(this.playerShips);
      const justLostAllCarriers = carrierBefore.total > 0 && carrierBefore.alive > 0 && carrierAfter.alive === 0;

      if (this._checkAllSunk(this.playerShips)) {
        this.totalTurns += this.turnCount;
        this.phase = 'gameover';
        this.winner = 'enemy';
      } else {
        this.turn = 'player';
        this.turnCount += 1;
        this._tickCooldowns();
      }

      // 空母を全喪失したら航空兵装の選択を解除
      if (justLostAllCarriers) {
        const curDef = this.getWeaponDef(this.selectedWeapon);
        if (curDef && curDef.requiresCarrier) {
          this.selectedWeapon = 'normal';
        }
      }

      return {
        ok: true,
        result: results[0],
        results,
        isAirstrike,
        center: { r: target.r, c: target.c },
        centerCoord: coordLabel(target.r, target.c),
        airStyle: isAirstrike ? (enemyAirCfg.airStyle || 'prop') : null,
        airLabel: isAirstrike ? (enemyAirCfg.label || '敵艦載機編隊') : null,
        justLostAllCarriers
      };
    }

    getAccuracy() {
      if (this.playerShots === 0) return 0;
      return Math.round((this.playerHits / this.playerShots) * 100);
    }

    getAliveCount(ships) {
      return ships.filter(s => !s.sunk).length;
    }
  }

  global.NavalGame = NavalGame;
  global.NAVAL_COL_LABELS = COL_LABELS;
})(window);
