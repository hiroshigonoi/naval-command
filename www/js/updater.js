/* ==========================================================================
   NAVAL COMMAND — GitHub Releases Auto-Update Checker
   起動時に GitHub Releases API で最新バージョンを確認し、新バージョンがあれば
   案内バナーと APK ダウンロードリンクを表示します（オフライン時は静かにスキップ）。
   ========================================================================== */

(function (global) {
  'use strict';

  const APP_VERSION = '1.4.0';
  const DEFAULT_REPO = 'hiroshigonoi/naval-command';
  const REPO_STORAGE_KEY = 'naval_command_update_repo_v1';

  function parseSemver(verStr) {
    const cleaned = String(verStr || '').trim().replace(/^v/i, '');
    const parts = cleaned.split('-')[0].split('.').map(n => parseInt(n, 10));
    return [
      Number.isFinite(parts[0]) ? parts[0] : 0,
      Number.isFinite(parts[1]) ? parts[1] : 0,
      Number.isFinite(parts[2]) ? parts[2] : 0
    ];
  }

  /**
   * latest > current なら true を返す
   */
  function isNewerVersion(latest, current) {
    const a = parseSemver(latest);
    const b = parseSemver(current);
    for (let i = 0; i < 3; i++) {
      if (a[i] > b[i]) return true;
      if (a[i] < b[i]) return false;
    }
    return false;
  }

  function sanitizeRepo(input) {
    const trimmed = String(input || '').trim().replace(/^https?:\/\/github\.com\//i, '').replace(/\.git$/i, '').replace(/^\/+|\/+$/g, '');
    if (/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(trimmed)) {
      return trimmed;
    }
    return '';
  }

  function formatReleaseSummary(notes) {
    const lines = String(notes || '')
      .split(/\r?\n/)
      .map(l => l.trim())
      .filter(l => l && !/^\*\*Full Changelog\*\*/i.test(l) && !/^https?:\/\//i.test(l))
      .map(l => l.replace(/^#+\s*/, '').replace(/[*_`]/g, '').replace(/https?:\/\/\S+/g, '').trim())
      .filter(Boolean);
    if (lines.length === 0) return '';
    return lines[0].slice(0, 48);
  }

  class NavalUpdater {
    constructor() {
      this.currentVersion = APP_VERSION;
      this.repo = this._loadRepo();
      this.dismissedVersion = null;
      this.latestInfo = null;
    }

    isAndroidApp() {
      try {
        return Boolean(
          global.Capacitor &&
          typeof global.Capacitor.isNativePlatform === 'function' &&
          global.Capacitor.isNativePlatform()
        );
      } catch (_) {
        return false;
      }
    }

    formatSummary(notes) {
      return formatReleaseSummary(notes);
    }

    _loadRepo() {
      try {
        const saved = localStorage.getItem(REPO_STORAGE_KEY);
        const valid = sanitizeRepo(saved);
        if (valid) return valid;
      } catch (_) {
        // ignore storage errors
      }
      return DEFAULT_REPO;
    }

    setRepo(repoInput) {
      const valid = sanitizeRepo(repoInput);
      if (!valid) return false;
      this.repo = valid;
      try {
        localStorage.setItem(REPO_STORAGE_KEY, valid);
      } catch (_) {
        // ignore storage errors
      }
      return true;
    }

    getApiUrl() {
      return `https://api.github.com/repos/${this.repo}/releases/latest`;
    }

    async checkForUpdate() {
      if (typeof navigator !== 'undefined' && navigator.onLine === false) {
        return { status: 'offline', message: 'オフラインのため更新を確認できませんでした。' };
      }

      const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
      const timer = controller ? setTimeout(() => controller.abort(), 6000) : null;

      try {
        const res = await fetch(this.getApiUrl(), {
          method: 'GET',
          headers: { Accept: 'application/vnd.github+json' },
          cache: 'no-store',
          signal: controller ? controller.signal : undefined
        });

        if (res.status === 404) {
          return {
            status: 'no_release',
            message: `公開済みリリースが見つかりません（${this.repo}）`
          };
        }

        if (!res.ok) {
          return {
            status: 'error',
            message: `更新サーバー応答エラー (HTTP ${res.status})`
          };
        }

        const data = await res.json();
        const latestTag = String(data.tag_name || '').trim();
        if (!latestTag) {
          return { status: 'no_release', message: 'リリースバージョン情報がありません。' };
        }

        const assets = Array.isArray(data.assets) ? data.assets : [];
        const apkAsset = assets.find(a =>
          typeof a.name === 'string' && a.name.toLowerCase().endsWith('.apk') && a.browser_download_url
        );
        const downloadUrl = apkAsset ? apkAsset.browser_download_url : (data.html_url || `https://github.com/${this.repo}/releases/latest`);
        const notes = String(data.body || '').trim();

        const info = {
          version: latestTag.replace(/^v/i, ''),
          tag: latestTag,
          downloadUrl,
          hasDirectApk: Boolean(apkAsset),
          releaseUrl: data.html_url || `https://github.com/${this.repo}/releases/latest`,
          notes
        };
        this.latestInfo = info;

        if (isNewerVersion(info.version, this.currentVersion)) {
          return {
            status: 'update_available',
            info,
            message: `新バージョン v${info.version} が公開されています！`
          };
        }

        return {
          status: 'up_to_date',
          info,
          message: `最新バージョン (v${this.currentVersion}) です。`
        };
      } catch (err) {
        return {
          status: 'offline',
          message: '通信エラーのため更新を確認できませんでした。'
        };
      } finally {
        if (timer) clearTimeout(timer);
      }
    }
  }

  global.NavalUpdater = NavalUpdater;
  global.NAVAL_APP_VERSION = APP_VERSION;
})(window);
