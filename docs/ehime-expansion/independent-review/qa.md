# 試験記録と再現手順

対象はREADME記載のHEAD。リポジトリルートで実行。結果は[静的・合成](validation.log)、[ブラウザ抜粋](browser.log)、[追加試験の結果](probes.log)、[全記事導線](routes.log)、[計測生値](timings.json)。

## データ試験

次の順に各終了値0。既存の雪エフェクト容量警告・任意音源100件欠落は新規障害に含めない。

```sh
npm run validate:data
npm run validate:map
npm run validate:research
python scripts/validate_ehime_expansion_schema.py
node scripts/validate_ehime_expansion_ledger.mjs --self-test
node scripts/validate_ehime_expansion_drafts.mjs
node scripts/test_ehime_release_pack_prototype.mjs
```

既存11・全国50のID、本文・参照の検証とmainの保護blobを別々に確認。111/113一致、残りは地理デバッグ中のrenderMap抑止と遅延初期化テスト追記。公開データ差分0。schemaは2ファイル、状態×用途54、拒否28、草案の早期昇格拒否5＋14。試作は実コア11＋合成19、拒否41、破損コア返却なし、実草案一括拒否。陽性の19点は同じ河童画像を別パスに置いたメモリ上のテスト。30記事の画像品質・表示を保証しない。

## 独自反例

実装には触れず、既存試験で定義されたsynthetic関数を使い、毎回新しい入力に変更を一つ加えた。[追加する試験片](probes.txt)を次のように実行できる。検査対象のHEADに本フォルダを加えた作業ツリーで実行する。

```sh
tmp=$(mktemp scripts/review-XXXXXX.mjs)
sed '/^const valid=/,$d' scripts/test_ehime_release_pack_prototype.mjs > "$tmp"
cat docs/ehime-expansion/independent-review/probes.txt >> "$tmp"
node "$tmp"
rm "$tmp"
```

|入力差分|実測|再検査で求める結果|
|---|---|---|
|image要素のみfacts_only＋original_text|true、30|validateLedgerで拒否。結合はfalse、11。|
|審査済みstatementを変更|true、30|承認対象の版不一致で拒否。|
|locationsの市町コード変更|true、30|承認時と異なる地名・市町を拒否。|
|承認者を制作担当名に変更|true、30|真正な承認記録と不一致なら拒否。単純な氏名比較だけで承認しない。|

validate_ehime_expansion_ledger.mjs のallowedはstateとuseKindだけを照合。prototype_ehime_release_pack.mjs のownedは要素名が揃うことだけを確認。itemSnapshotには主張台帳・位置審査記録そのものがなく、公開payloadを変えない更新を検知できない。検出対象は試作の入力契約で、実ユーザー承認の改変や実配信は行っていない。WebPも先頭識別子だけでなく復号と寸法の検査をCI化する。

## ブラウザ

Linux、Node 24.24.0、Playwright 1.62.1。環境既定の/usr/bin/chromiumはラッパーのみで初回起動失敗。ローカルでPlaywrightのtestを再エクスポートし、既存playwright.config.mjsの複製にlaunchOptionsとしてChromium 158.0.8127.0の実体と --disable-gpu、--disable-dev-shm-usage を指定。テスト本文・タイムアウトは変更なし。playwright test -c check.config.mjs --workers=2 --retries=0 で全specを実行。補助的な単独workerの実行でも性能試験等にタイムアウトがあり、実行条件の影響を除外できない。各実行の成功分を合算しない。

- 愛媛の通常回帰7/10、全国21/21、11記事性能1/1、計29/32。通常地図、冒頭表示、地図経由の研究の3試験でスキップクリックが30秒以内に完了せず、背面の見出し・読了件数がクリックを受けるログ。地図や研究の本体不具合とまでは特定できない。
- 自然終了を待つ別の[検査コード](routes.cjs)をHTTP 4173で CHROME=/path/to/chromium node docs/ehime-expansion/independent-review/routes.cjs として実行。全名検索、対象ID、詳細見出し、HTTPS出典リンクの表示、位置説明、画像デコード、横幅、ページ例外とHTTP 400以上を検査。1280×800、390×844で11/11ずつ。外部リンクの遷移、実機Safari、360幅、200%拡大、全件手帳・クイズ、全画面の視覚検査は未確認。
- 再現時はmainとHEADを同一の固定環境で比較。スキップが有効な間の操作と自然終了後の操作をそれぞれ記録し、遷移直前のクリック競合・描画遅延を調べる。forceクリックやretryで隠さない。全既存試験の初回成功、未承認IDを注入した一覧・検索・今日・詳細・地図・内部リンク・手帳・コース・クイズ全経路の非表示、未知位置の中央ピン0を求める。

## K18　各5回の中央値（ms）

|幅|スキップ可|押下→準備|一覧|検索|地図|詳細・出典|
|---|---:|---:|---:|---:|---:|---:|
|1280|2611.03|2711.35|1267.69|414.06|472.76|1578.27|
|390|2574.23|1845.19|2084.06|479.35|869.81|2220.37|

毎回新規context、ローカルHTTP、帯域制限なし。他試験と時間帯が重なり無負荷ではない。保存済みbaseline-performance.jsonと環境が異なる。実30件が用意できた時点で11件版も同じ環境・負荷で取り直し、各操作1.20倍以内を比較する。
