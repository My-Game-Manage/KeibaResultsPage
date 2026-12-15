# 競馬予想 実績ページ（GitHub Pages）

競馬プログラム側が出力する検証JSON（`data/verification/*.json`、スキーマv1）を
表示するだけの静的サイトです。集計はプログラム側で行い、ここでは計算しません。

## セットアップ（初回のみ）

1. このフォルダの中身を、新しい公開リポジトリ（例: `keiba-results`）にpushする
2. リポジトリの Settings > Pages > Build and deployment > Source を
   **GitHub Actions** にする
3. Settings > Secrets and variables > Actions > Variables に以下を設定する
   - `SOURCE_REPO`: 競馬プログラムのリポジトリ（例: `your-name/NKScraper2`）
   - `SOURCE_BRANCH`: 任意（既定 `main`）
4. Actions タブから「Sync verification data and deploy Pages」を手動実行する
5. `config.js` の `noteUrl` にnoteのURLを入れるとヘッダーにリンクが出る

## 運用

- ワークフローが毎日23:30 JSTに、プログラム側リポジトリの
  `data/verification/` を同期してPagesへデプロイします（scheduleは削除可）
- プログラム側では、検証生成のたびにJSONが `data/verification/` に出力され、
  それをpushしておけば実績ページに反映されます
- 手動で反映したい場合は、プログラム側の `data/verification/` の中身を
  このリポジトリの `data/verification/` にコピーしてpushしても構いません

## 表示内容

期間切替（週次・日次・任意期間）、◎勝率・複勝率、Aプラン回収率、
推移グラフ、中央・地方別、印別、会場別、軸信頼度ランク別、券種別、
集計条件（Aプラン定義・1点単価・集計外の日）、ロジックバージョン。
