# M0.1 — 現行基盤の固定記録（調査中）

- 調査日: 2026-12-30。対象 main: `77e19739f68951e6914e18bc76ac3cf141b2129c`。
- 作業ブランチ `feature/ehime-expansion-phase0` を同SHAから新設。既存ブランチ18、開いているドラフトPRは #15（愛媛地理精度モデル）と #11（全国文学編集）。どちらも変更・統合しない。
- [mainのデータ/地理/ブラウザ回帰CI](https://github.com/ryotamatsuki/yokaizukan/actions/runs/52719899638) は成功。実行ジョブの geographic 20/20、catalog data、browser regression ステップ成功を確認。[PR #15のCI](https://github.com/ryotamatsuki/yokaizukan/actions/runs/32988259866) は失敗。当該PRをgreenとみなさず、Phase 2の地理仕様移行を行う前に互換性・統合方針を確認する。
- mainの同一SHAの他3ワークフロー（Atomic security 52719899607, Shared-origin safety 52719899615, CodeQL 52719899690）も成功と確認。
- `baseline.json` は既存11・全国50・旧監査46のIDと保護対象のGit blob SHAを保存。現行位置データはPhase A契約であり、Phase Bを統合済みとみなさない。
- 同SHAローカル clone を取得し `npm run validate:data`、`npm run validate:map`、`npm run validate:research` は合格。警告：既存の雪エフェクト180KB、任意効果音100件のファイル未配置（既存警告）。
- 現行公開記事11・地理境界20市町・包含20/20。初期表示等の性能ベースラインとローカルブラウザ実測は未計測。既存CIはブラウザテスト合格だが、性能測定の代替ではない。M0.1の完全達成は保留。
- ローカルE2Eの起動失敗: Chromiumラッパーは存在したが実バイナリ欠落。Playwrightによるブラウザ取得も403。製品機能の失敗と区別し、未実行として記録。CIに固定ビューポート・各5回の冷キャッシュ測定と結果JSONの保存を追加。実測成功を確認するまではK18を未計測とする。

## 追加検証（2026-12-30）
- 11件版計測: [CI 52754525617](https://github.com/ryotamatsuki/yokaizukan/actions/runs/52754525617)、SHA `84dcfdaab164b673f83ac3a25c1d20bd09d2160e`。CI 4/4成功。artifact `18241304868` のZIP SHA256 `882591dbc65014bec1df6cc5a6263e05f592f70a9c455bca5328cc0b9d71055e` の一致を確認。元JSONを `baseline-performance.json` に保存、全中央値を再計算して一致。Chromium 161.0.8219.4、Linux、Node 22.24.0、ローカルHTTP、各ビューポート5回、キャッシュ分離。
- 後続SHA `66931c39e39d742a942aa92cc65983fc1fd59c9f` のCIは3/4成功、データ/地理は合格、E2Eは29/30（desktop geoDebugでアンカー数が20から0へ変化）。[CI 52754761266](https://github.com/ryotamatsuki/yokaizukan/actions/runs/52754761266)。地理デバッグSVGを通常のrenderMapがデータ読込・画面遷移・リサイズ時に再置換していた競合を確認。デバッグモードの描画所有権を専用スクリプトに限定する意図的な差分を `js/ehime.js` に追加し、遅延データ読込・画面切替・リサイズ後に同一SVGを保持する回帰試験を追加。通常表示と既存11データは無変更。従来のテストは削除・緩和しない。変更後のCI合格を確認するまでM0.1は未完了。
- ベースライン保護ハッシュのうち `js/ehime.js` の差分は上記のデバッグ競合修正として独立管理する。元SHA・保護ハッシュは書き換えない。

- 修正後SHA `398110f84f4a6da6b2eb12a12834e5f711b2fefb` の[CI 52755512096](https://github.com/ryotamatsuki/yokaizukan/actions/runs/52755512096) は4/4ワークフロー成功、browser regression 31/31（従来30＋競合再発防止1）、地理20/20、台帳テストと性能計測成功をログで確認した。再試行だけの成功として扱わず、修正を独立コミット化済み。
- 未統合PRとの競合調査：PR #15 はドラフト・mergeable=false。変更対象 `js/ehime.js`、`js/ehime-map-debug.js`、`locations.json`、地理精度検証・E2E等。PR #11 は全国版のJS・データ・検証が中心。両PRとも `.github/workflows/validate.yml` と package.json が競合する可能性。M0では統合しない。M0.5の方針承認後に既存Phase A基盤を維持しつつPhase Bの採否・移行・検証を明示する。未合格のPR #15 を合格済みとして扱わない。
- 全保護パス113件のうち111件は元blob SHA完全一致、2件は意図した差分（debug専用ガードのjs/ehime.js、従来の全文をバイト単位で保持し回帰試験1件だけ追記したtests/e2e/ehime-map.spec.mjs）。baseline-protection-audit.json 参照。既存公開11・全国50・旧46のデータと素材は全保全。
