# 査読全指摘対応表
正本（変更なし）：[独立査読報告書](https://github.com/ryotamatsuki/yokaizukan/blob/06c2d8a8b8f65e22001a0a32fd1f394895aea63e/docs/ehime-expansion/independent-review/README.md)。同コミットの articles/rights/inventory/qa、validation/browser/probes/routesログ、timings、再現コードを確認。指摘の解消判定は独立査読者に留保。
|指摘|達成条件|実装差分|正常・異常試験／証跡|独立再査読・残存|
|---|---|---|---|---|
|C1 Critical|594全件・不適切な権利付与、欠損・差替拒否|既存マトリクス維持、バンドル＋二署名チェック、実ブラウザ固定ハッシュ|静的ログ・既存55負例、署名13負例|実素材の権利根拠と本番配信の将来の承認パック結合は未完|
|C2 Critical|4反例拒否、独立信頼元、改変拒否、既存11復帰|Ed25519二署名、版・コミット・審査者・承認者・日時、固定コアのハッシュ。ブラウザの未承認データ排除|正常合成30、55/55、4反例、署名13/13、偽装コア拒否、19草案拒否|本人・独立審査者の鍵登録、運用環境の信頼元・配信結合は未実施（公開不可）。実データ承認0|
|G1 Major|20市町、54候補、19位置の整合|既存コード訂正を再照合、地理台帳出力|geographic-audit.json・地理Hard Gate|旧地名、伝承範囲、位置精度の意味審査未確定|
|R1 Major|全利用素材の実質審査|133要素の実利用、版、基礎資料・リスクを展開、地図予定19別記|rights-audit.json、5画像デコード|独立審査・正当な権利根拠・原版は未確認|
|F1 Major|全19の史料と主張・品質|19対応表、残り14改稿、75暫定主張に増補、原典・異伝保留|article-revision-matrix.md、claim-audit.json、台帳構造テスト|原誌P04、全固有主張網羅性、実質照合と独立性・選定未確定|
|T1 Major|全回帰・実導線0流出|既存開幕修正維持、固定データ検証、PC・390pxで全19を注入|browser.log、browser-injection-retest.log、画像|新規入力時の検証はRC2固定11のみ。30記事本番未承認、CI確認別|
|D1 Major|集計・達成基準の不一致0|台帳から監査JSON再生成、CIチェック、既存progress集計をrefresh|監査生成スクリプト、static.log|独立判断値は空欄、件数と率を混同しない|
|E1 Minor|alt/caption分離、難語説明|5図版実見、光の時刻の断定を削除、読み・短い語注を追加|manifest、rights-audit.json、画像デコード|専門語全抽出や表現の独立採点は未確認|
