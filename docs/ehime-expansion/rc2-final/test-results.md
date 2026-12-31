# テスト実測（制作担当）
2026-12-31、ローカルHTTP localhost、Node 24.24.0、Playwright 1.62.1、Chromium 158.0.8127.0 (@sparticuz/chromium)、GPU無効、retries=0。CIは通常Chromium。ログから大量のWebServerアクセス行だけを除外しテスト結果・失敗は保存。
|試験|結果|証跡|
|---|---|---|
|validate:data / map / research|終了0、既存11と全国50検証。旧任意音声不足等の既存警告あり|test-logs/static.log|
|地理Hard Gate|20/20|同上|
|schema・progress self-test・草案|全成功、19/19公開拒否|同上|
|権利状態×用途×要素|594/594、既存否定28/28|同上|
|結合正常・拒否|合成30正常、55/55拒否、Critical4/4、信頼簿なし/空2/2、壊れたコアは空|同上|
|二署名|合成正常30、13/13否定、独立コアハッシュ偽造1/1拒否|同上|
|既存ブラウザ36|36/36（性能試験含む）|test-logs/browser.log|
|追加PC/390px（初回）|0/2。詳細表示による既存ID自動手帳記録をテスト期待値が考慮していなかった|同上、失敗内容を保存|
|追加PC/390px（修正後、retryなし）|2/2。11の詳細表示、未承認19IDの注入、検索・今日・地図・コース・手帳・クイズ・内部ボタン・直URL、未処理例外/console error 0|test-logs/browser-injection-retest.log、screenshots/|
|実画像|5/5 WebP実デコード、900×900、各300000 bytes以下、ハッシュ一致|rights-audit.json、agents-check.log|
|AGENTSコード・JSON・公衆データ保全|終了0|test-logs/agents-check.log|
|性能|11記事版5回×2画面、実測保存。30/50記事版は未承認・未計測|test-logs/performance.json|
|GitHub Actions|新コミットのCIはpush後に確認する。初期HEAD 490cbf1 の4/4と混同しない|PR #18 checks|
再現：npm ci --ignore-scripts; npx playwright install --with-deps chromium; npx playwright test --workers=2 --retries=0; npx playwright test tests/e2e/ehime-rc2-publication.spec.mjs --workers=1 --retries=0; static.log/agents-check.log記載コマンド。ローカルに配布Chromeがない場合はbase configのuse.launchOptionsに同版バイナリのパス・--disable-gpu・--disable-dev-shm-usageを設定。合成30件を実データにしない。

2026-12-31 追加再検証：追補HEAD 20b5fa6 のPR CI 4/4。ただしローカル全回帰で自然終了のtoBeHiddenが10秒以内に成立しないケースを検出したため再修正。修正後オープニング7/7、hidden属性およびdisplay:noneの追加確認成功、retryなし。旧失敗・修正後のログは [追補証跡](../phase0-closure/README.md)。新HEADの全CIはそのHEADで別途確認する。
