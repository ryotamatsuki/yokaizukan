# RC2-3 T1 ブラウザ回帰・遅延画像対策（実装者検証）

正本: [独立査読 qa.md](https://github.com/ryotamatsuki/yokaizukan/blob/06c2d8a8b8f65e22001a0a32fd1f394895aea63e/docs/ehime-expansion/independent-review/qa.md) 。査読の29/32（更新時30/32）を合格とはしない。本稿は独立再査読の代替ではない。

## 固定環境・再現

- main 比較元: 77e19739f68951e6914e18bc76ac3cf141b2129c
- 改修前比較元: 7488ae804498dd35cee465b4c4bf3e901995bd1c
- Node v24.24.0 / Playwright 1.62.1 / Chromium 158.0.8127.0。この環境では配布Chromiumを外部取得できないため、同版のローカル実行バイナリ（@sparticuz/chromium 158.0.0）を指定。
- 同一条件（2 workers、0 retries、headless、--disable-gpu、--disable-dev-shm-usage）で、査読失敗の3件はmain 3/3、改修前HEAD 3/3。改修前HEAD全件32/32。通常条件では元の3件の失敗は再現せず。
- 遅延条件で実際の開幕地図のHTTP応答を5.2秒間保留し、スキップ可否を確認すると改修前は1/1失敗。通常の自動終了が画像未取得中にも走る不具合を特定。これは査読で観察された全3件の原因が同一だと証明するものではない。

## 対応

開幕レイヤー内の画像decodeを待機中は演出のアニメーションを停止し、準備後に開始。失敗は許容し、8秒で待機を打ち切る。スキップ・Escape・再生を既存通り操作可能にし、終了済み再生に遅延のコールバックが干渉しない世代番号を導入。通常演出の3.35秒・ダイブ0.76秒は変更しない。動き軽減設定では画像準備を待たない。最大待機時は通常設定の総所要が約12秒まで増える（スキップは可能）。

既存のスキップ操作試験はDOM読み込み後に操作を開始し、クリックや後続の地図・研究の検査は削除しない。追加4試験: 遅延中のスキップ、自然終了→再生→Escape、画像失敗かつ動き軽減、応答停止時の自動終了。強制クリック・再試行なし。Playwrightを1.62.1とlockfileに固定し、CIをnpm ciに変更。新規依存はPlaywright関連のみ。

## 再現手順

通常: `npm ci --ignore-scripts` → `npx playwright install --with-deps chromium` → `npx playwright test --workers=2 --retries=0`。
ローカル同版Chromiumを利用する場合は一時設定を作成し、base configのuse.launchOptionsにexecutablePathと上記argsを設定する。記録は[ログ](rc2-browser-regression.log)。

## 残存条件

T1の遅延・自然終了部分の実装者修正。未承認ID注入の全公開導線遮断・不明位置の中央ピン0・独立再査読は別途検証。現行公開データ11/50は変更していない。新規公開承認0、main統合禁止を維持。

実装者最終結果: 36/36（45.0秒、0 retries）、既存静的データ検証成功、npm ci 成功（308 packages）。
