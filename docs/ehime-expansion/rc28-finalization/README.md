# RC28 最終化の検証入口

このディレクトリは非公開候補の審査・再現用であり、公開承認ではない。公開集合11件、全国版50件と30/50件の段階目標を維持する。P04/P18は保留。改稿前独立報告、改稿後原稿、改稿後編集採点、権利台帳はそれぞれ別ファイルとする。

## 最新の資格試験

`run-qualification.sh` は通常配信を変更せず、127.0.0.1の隔離プレビューだけを起動する。CIの RC28 isolated qualification は実候補を390px・1280pxの全記事操作、両幅の動き軽減、320/768/1024/1440pxの追加確認、および同一条件の11対28性能測定に掛ける。初回の失敗もログ・スクリーンショットに保存する。retryや強制クリックによる隠蔽はしない。

```sh
npm ci --ignore-scripts
npx playwright install --with-deps chromium
bash docs/ehime-expansion/rc28-finalization/run-qualification.sh browser 390-full
bash docs/ehime-expansion/rc28-finalization/run-qualification.sh browser 1280-full
bash docs/ehime-expansion/rc28-finalization/run-qualification.sh performance
```

旧統合試験のP17非表示タイムアウトは test-logs/integrated.log に残す。修正版の合格は同じ実候補での成功ログが得られてから判定する。追加試験は旧38試験を代替しない。CI成果物のコミットSHAを照合し、合格数と未実行を区別する。

## 公開停止条件

記事・演出の品質、全固有主張の意味照合、独立権利・地理審査、版を固定した承認、最新mainとの統合、全必須CI、実配信集合の回帰を個別に満たすこと。CI成功のみでは解除しない。

## 成果物と規約
- [最終判定](release-readiness.md)／[達成基準](acceptance-matrix.json)／[指摘対応表](issue-resolution-matrix.md)／[残事項](unresolved-items.md)
- [演出暫定評点](animation-quality-scores.json)・[性能](performance-comparison.json)・[回帰記録](regression-results.md) は固定SHAごとに判定。次版を根拠なしに合格にしない。
- [補足品質規約](../production-quality-standard.md) を次の拡張へ適用する。既存AGENTS.mdの公開固定11・全国版50とロードマップの承認条件を優先。
