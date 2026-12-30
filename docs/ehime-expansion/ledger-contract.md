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
