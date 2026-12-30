# M0.2 調査台帳・公開判定契約（草案）

事実の検証と権利の判断は別審査。候補台帳は調査メタデータだけを扱い、第三者本文・画像・データベースのコピーを保存しない。原文の長い引用や許諾交渉文面をGitHubへ置かない。公開リポジトリに置く下書きも権利を審査する。

## 契約
- candidate: id, title（独自仮題）, municipalityCodes[], historicalPlace, traditionType, discoveryUrls[], sourceHints[], duplicateStatus, disposition, dispositionReason, checkedAt。候補は常に非掲載、discovery は evidence にしない。
- source: id, role(discovery/evidence), sourceType, title, authorOrEditor, year, edition, locator, url, accessedAt, verified, verifiedScope。紙資料は所在を locator へ。出典が原資料か解説/抄録かを明示。
- claim: id, articleId, statement, sourceIds[], locatorBySource, verificationStatus, reviewNote。ページ/節を照合してから verified にする。引用元の要約だけを根拠に原本確認済みとしない。
- rights: id, articleId, elementId, useKind(facts, quotation, image, map, original_text, original_image), state, basis, basisUrl, checkedAt, reviewer, reviewed。利用単位を明示し、転載・翻案に該当する疑いがあれば保留。
- location: id, articleId, municipalityCodes[], historicalPlace, precision, sourceIds[], checkedAt, reviewNote。正確な位置を確認できない場合はregional/unknown、役場を伝承位置として使用しない。
- publication: articleId, candidateId, status(draft/approved/published), approvalRef, evidenceSourceIds[], claimIds[], rightsIds[], elementIds[], locationId。承認はユーザーの実在する承認記録のみ。ID付与だけでは内容の意味的評価にはならない。
- 四つの審査: 独立性・根拠・権利・地理 → 独立編集レビュー → ユーザー承認 → 機械整合確認。保留の候補・素材は公開用JSONへ渡さない。

## 権利決定表
| 状態 | 許容用途 | 条件 |
|---|---|---|
| pending / blocked | なし | 調査のみ・公開しない |
| facts_only | 非創作的な事実・独自文章 | 表現・構成を継承しない、転載不可 |
| public_domain_verified | 確認した版の利用許容範囲 | 国会図書館表示・版・第三者権利を個別確認 |
| licensed_verified / permission_verified | 明示条件内 | 利用・改変・公開・再配布範囲とクレジットを確認 |
| quotation_reviewed | 必要かつ適切な引用のみ | 出所、主従、区別、必要性をレビュー |
| original_verified | 自作または独自生成 | 由来・生成記録、既存創作の複製なし、公開条件を確認 |

確認先: [日本伝承マップ](https://j-folklore.com/about)、[えひめの記憶](https://www.i-manabi.jp/system/regionals/)、[NDL転載案内](https://www.ndl.go.jp/use/reproduction/)、[文化庁の考え方](https://www.bunka.go.jp/seisaku/chosakuken/seidokaisetsu/chosakukensha_fumei/)、[県立図書館利用規定](https://adeac.jp/ehime-pref-lib/kikan_fix_html/top_files/terms-of-use/index.html?m=tou)。資料閲覧の可否は転載の可否と異なる。サイト固有の文章・画像・配列を複製しない。

`scripts/validate_ehime_expansion_ledger.mjs` は機械整合と明白な拒否条件のみを検証する。個別資料の読解・独立審査・権利判断を自動化したものではない。負のテストは合成データだけを使い、本番公開データには混入させない。

## 利用規約の個別確認記録（2026-12-30）
- [西予市サイトポリシー](https://www.city.seiyo.ehime.jp/about_site/1932.html)：許諾なしの転載・法定範囲を超える利用を認めていない。写真や再話は使わない。
- [西条市リンク・著作権・免責事項](https://www.city.saijo.ehime.jp/site/userguide/link-policy.html)：引用等法定範囲外の文章・写真・イラスト・編集物の無断利用を禁止。リンクは独立ページとして扱う。
- [えひめの記憶](https://www.i-manabi.jp/system/regionals/)：掲載情報の無断転載を禁止。県史オンラインの閲覧許可と再配布許可は異なる。
- [日文研DBの概要](https://www.nichibun.ac.jp/YoukaiDB3/gaiyou.html)：研究・検索目的の説明は包括的二次利用許諾ではない。原資料や要約の転載をしない。
- [松前町リンク方針](https://www.town.masaki.ehime.jp/soshiki/3/web.html)：原則自由、トップリンクを推奨し深いリンクの変更可能性を告知。再配布ライセンスとは扱わない。
- 全資料の利用要素別の独立審査は未実施。現代の表現・画像・座標をコピーせず、資料に何が記録されているかの独自説明に限定する。全文再話が必要なら権利者に照会するか見送る。

## 実データに対する構造確認
`ledger.schema.json` は構造、`validate_ehime_expansion_ledger.mjs` は公開判定の参照と拒否条件、`pilot-ledger.json` は未公開の実例。5件とも権利pendingであり公開候補への昇格を拒否する。Python構造検証およびJS草案整合チェックをCIで実行する。独立レビューによる権利の実質判定はM0.4以降の必須作業。

### 追加の公開ゲート
草案の時点でも台帳参照を検証する。公開・承認状態では、6観点の採否レビュー、制作担当と別のレビュー担当・記録ID、編集5観点の各1点以上かつ8点以上、記事IDに結びつくユーザー承認記録、主張・権利・位置の別担当審査を必須とする。位置不明の座標は許さない。文字列の登録を実在の承認・審査の証明とみなさず、実記録を照合すること。合成拒否試験は28件に増補。


### RC2-1 追加の要素・承認版契約
公開判定は権利状態×用途に加え利用要素×用途を検査する。画像の許容用途は image/original_image のみ。審査済み画像の assetPath / assetSha256 を必須とする。地図・引用は本文や位置説明とは別要素で判断する。審査版は公開payloadと候補・資料・主張・権利・位置・公開判定・レビュー情報全体のハッシュで固定し、候補入力とは別の真正な信頼済み承認登録簿と突合する。現時点はテスト専用の信頼登録簿であり、実承認の真正性を自動検証する仕組みではない。詳細と未解決事項は rc2-critical-gates.md。
