# NAVAL COMMAND — 戦術ソナー海戦

近代ミリタリー＆ソナー風の本格バトルシップ海戦ゲームです。  
PCブラウザ・スマホ・Androidタブレット（APK）のいずれでも快適に遊べます。

## 主な機能
- **10×10 クラシック艦隊戦**：空母(5) / 戦艦(4) / 巡洋艦(3) / 潜水艦(3) / 駆逐艦(2)
- **3段階の対戦AI**：訓練（Easy）/ 標準（Normal：ハント＆ターゲット）/ 精鋭（Hard：確率密度ヒートマップ）
- **2つのゲームモード**（右上の「⚙ 設定」から切替可能）
  - **タクティカル**：1戦につき各1回「📡 ソナー探査（3×3・ターン消費なし）」「💥 十字一斉射撃（5マス同時砲撃）」が使用可能
  - **クラシック**：通常砲撃のみの純粋な読み合い
- **Web Audio API 効果音**：ソナー音・砲撃・水柱・爆発・撃沈アラーム（ミュート切替対応）
- **レスポンシブUI**：タブレット横画面・PCでは左右2面モニター表示、縦画面・スマホでは敵海域/自軍海域のワンタップ切替

---

## ブラウザですぐ遊ぶ（ローカル）
`www/index.html` を Chrome / Edge などのブラウザで直接開くだけで遊べます。

---

## GitHub Actions で APK をビルドしてタブレットに入れる手順

このプロジェクトは **GitHub Actions** を使ってクラウド上で Android 用 `.apk` を自動生成します（PCに Android SDK や Java を入れる必要はありません）。

1. GitHub で新しいリポジトリ（例：`naval-command`）を作成します（Private でも Public でもOK）。
2. このフォルダ（`projects/naval-command`）を GitHub にプッシュします：
   ```powershell
   cd i:\JIJI_Stusio_Antigravity\projects\naval-command
   git init
   git add .
   git commit -m "NAVAL COMMAND 初回作成"
   git branch -M main
   git remote add origin https://github.com/<あなたのユーザー名>/naval-command.git
   git push -u origin main
   ```
3. GitHub リポジトリの **「Actions」** タブを開き、**「Build Android APK」** ワークフローの完了（緑チェック・約2〜4分）を待ちます。
4. 完了したワークフローの下部にある **Artifacts → `naval-command-apk`** をクリックしてZIPをダウンロードし、中の `naval-command.apk` を取り出します。
5. `naval-command.apk` を Android タブレットに転送（USB・Google Drive等）し、タブレット側でタップしてインストールします。
   - 初回のみ「提供元不明のアプリのインストールを許可」画面が出たら許可してください。
