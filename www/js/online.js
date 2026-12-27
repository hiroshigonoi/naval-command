/* ==========================================================================
   NAVAL COMMAND — Online Multiplayer Client (4-digit Room Code)
   ========================================================================== */

(function (global) {
  'use strict';

  const PROD_API_URL = 'https://battleship.aizu-webplan.com/api/room.php';

  function resolveDefaultApiUrl() {
    if (global.NAVAL_ONLINE_API_URL) {
      return global.NAVAL_ONLINE_API_URL;
    }
    try {
      const loc = global.location;
      if (loc && (loc.hostname === 'battleship.aizu-webplan.com' || loc.hostname === '127.0.0.1' || loc.hostname === 'localhost')) {
        // Capacitor WebView の https://localhost は外部本番APIを使う
        if (loc.protocol === 'http:' && (loc.hostname === '127.0.0.1' || loc.hostname === 'localhost')) {
          return `${loc.origin}/api/room.php`;
        }
        if (loc.hostname === 'battleship.aizu-webplan.com') {
          return `${loc.origin}/api/room.php`;
        }
      }
    } catch (_) {
      // fallback to production API
    }
    return PROD_API_URL;
  }

  class NavalOnline {
    constructor() {
      this.apiUrl = resolveDefaultApiUrl();
      this.active = false;
      this.code = null;
      this.token = null;
      this.role = null; // 'p1' | 'p2'
      this.lastSeq = 0;
      this.pollTimer = null;
      this.polling = false;
      this.lastState = null;
    }

    async _post(payload) {
      const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
      const timer = controller ? setTimeout(() => controller.abort(), 8000) : null;
      try {
        const res = await fetch(this.apiUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
          cache: 'no-store',
          signal: controller ? controller.signal : undefined
        });
        const data = await res.json().catch(() => null);
        if (!data || typeof data !== 'object') {
          return { ok: false, error: `サーバー応答エラー (HTTP ${res.status})` };
        }
        return data;
      } catch (err) {
        return { ok: false, error: 'サーバーに接続できませんでした。通信環境を確認してください。' };
      } finally {
        if (timer) clearTimeout(timer);
      }
    }

    async createRoom(mode) {
      const data = await this._post({ action: 'create', mode });
      if (!data.ok) return data;
      this.active = true;
      this.code = data.code;
      this.token = data.token;
      this.role = data.role;
      this.lastSeq = data.seq || 0;
      this.lastState = data;
      return data;
    }

    async joinRoom(code) {
      const cleaned = String(code || '').replace(/[^0-9]/g, '');
      if (cleaned.length !== 4) {
        return { ok: false, error: '4桁の数字を入力してください。' };
      }
      const data = await this._post({ action: 'join', code: cleaned });
      if (!data.ok) return data;
      this.active = true;
      this.code = data.code;
      this.token = data.token;
      this.role = data.role;
      this.lastSeq = data.seq || 0;
      this.lastState = data;
      return data;
    }

    async sendReady(ships) {
      if (!this.active) return { ok: false, error: 'オンライン対戦中ではありません。' };
      const payloadShips = ships.map(s => ({
        id: s.id,
        cells: s.cells.map(pos => ({ r: pos.r, c: pos.c }))
      }));
      const data = await this._post({
        action: 'ready',
        code: this.code,
        token: this.token,
        ships: payloadShips
      });
      if (data.ok && this.active && data.code === this.code && (data.seq || 0) >= this.lastSeq) {
        this.lastState = data;
      }
      return data;
    }

    async fire(weapon, r, c) {
      if (!this.active) return { ok: false, error: 'オンライン対戦中ではありません。' };
      const data = await this._post({
        action: 'fire',
        code: this.code,
        token: this.token,
        weapon,
        r,
        c
      });
      if (data.ok && this.active && data.code === this.code && (data.seq || 0) >= this.lastSeq) {
        this.lastState = data;
      }
      return data;
    }

    async rematch() {
      if (!this.active) return { ok: false, error: 'オンライン対戦中ではありません。' };
      const data = await this._post({
        action: 'rematch',
        code: this.code,
        token: this.token
      });
      if (data.ok && this.active && data.code === this.code && (data.seq || 0) >= this.lastSeq) {
        this.lastState = data;
      }
      return data;
    }

    async fetchState() {
      if (!this.active) return { ok: false };
      const reqCode = this.code;
      const data = await this._post({
        action: 'state',
        code: reqCode,
        token: this.token
      });
      if (!this.active || this.code !== reqCode) {
        return { ok: false, stale: true };
      }
      if (data.ok) {
        if ((data.seq || 0) < this.lastSeq) {
          return { ok: false, stale: true };
        }
        this.lastState = data;
      }
      return data;
    }

    startPolling(onUpdate, onFatalError, intervalMs = 1200) {
      this.stopPolling();
      this.pollTimer = setInterval(async () => {
        if (!this.active || this.polling) return;
        this.polling = true;
        try {
          const data = await this.fetchState();
          if (data.stale) return;
          if (data.ok) {
            onUpdate(data);
          } else if (data.code_error === 'not_found' || data.code_error === 'auth') {
            this.stopPolling();
            if (typeof onFatalError === 'function') {
              onFatalError(data.error || 'ルームが終了しました。');
            }
          }
        } finally {
          this.polling = false;
        }
      }, intervalMs);
    }

    stopPolling() {
      if (this.pollTimer) {
        clearInterval(this.pollTimer);
        this.pollTimer = null;
      }
      this.polling = false;
    }

    leave() {
      const code = this.code;
      const token = this.token;
      const wasActive = this.active;
      this.stopPolling();
      this.active = false;
      this.code = null;
      this.token = null;
      this.role = null;
      this.lastSeq = 0;
      this.lastState = null;

      if (wasActive && code && token) {
        this._post({ action: 'leave', code, token }).catch(() => {});
      }
    }
  }

  global.NavalOnline = NavalOnline;
})(window);
