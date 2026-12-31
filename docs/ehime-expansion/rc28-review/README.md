# RC28 独立再査読提出候補（非公開扱い・公開導線なし）

2026-12-31。利用者の指示で P04（原誌未取得）と P18（独立記事性）を保留し、既存11 + 新規17 = 28記事の中間公開版を検討する。正式目標30/50とロードマップの達成基準は変更しない。**今回は承認済みのリリースを作っていない。** このディレクトリは制作側の査読用素材。既存の公開カタログ、配信画像、M0.5承認、正本の過去査読文書は変更しない。GitHub上の閲覧可能性とアプリ内出版を区別する。

## 証拠と判定

| 項目 | 制作側結果 | 残るゲート |
|---|---|---|
| 原稿 | articles.json（17、45個の本文根拠記述、23資料参照） | 独立した本文・出典の意味照合、全固有主張の漏れの確認 |
| 引用条件 | 直接引用0、事実・資料に記録された伝承を独自の表現と構成で執筆、資料名・URL・確認箇所を併記 | 第三者表現との実質的類似性・翻案性・利用契約の独立判断。URLがあるだけでは承認しない |
| 画像 | 画像生成による新規創作。参照画像を提供していない。原版・変換版を隔離、各画像のalt/caption/sha256を記録 | 独立した類似性・図版の誤認・配信版の権利判定 |
| 地理 | 17記事の自治体コードを既存正本に照合、全件座標なし | 旧地名及び異伝の地理範囲の意味確認 |
| 実行テスト | 全38ブラウザ試験成功（標準ブラウザのダウンロード失敗により代替Chromium 158.0.8127.0、retries=0、1 worker）。既存11/全国50、公表導線へ19注入拒否を検証 | 実28記事統合後の実ブラウザ試験は未実施。GitHub Actionsの最新HEAD結果は別途確認 |
| 公開判定 | 全30契約を保持、28例外は外部信頼元の明示モードと署名必須。合成28の正負例のみ | 実際の独立査読・本人承認・外部信頼元公開鍵、承認された原稿を配信データに反映して再検証 |
| 承認 | 記事・権利・独立審査の承認は0 | 第三者の別チャット査読、本人の正式承認 |

日本伝承マップ等から本文・写真・挿絵を転載しない。文化庁の著作権制度解説（https://www.bunka.go.jp/seisaku/chosakuken/）とAIと著作権（https://www.bunka.go.jp/seisaku/chosakuken/aiandcopyright.html）を参照。著作権法上の引用要件（公表済、必要性、明瞭区分、主従、出所明示等）を単なるURL登録で満たしたとは扱わない。今回は直接引用を採用しないので、出典を明示する独自記述・事実利用方式を選択した。ただし民話の具体的表現、創作的選択・配列や翻案は独立査読で審査する。生成画像は利用者が権利を持ち得る契約（https://openai.com/policies/business-terms/）を参考にするが、第三者権利非侵害の保証ではない。

## 再現

- `npm ci --ignore-scripts`, `npm run validate:data`
- `node scripts/validate_ehime_rights_ready.mjs`
- `node scripts/test_ehime_release_pack_prototype.mjs`
- `python scripts/validate_ehime_geographic_base.py`
- `python scripts/build_ehime_rc2_final_audit.py --check`; `python scripts/build_ehime_phase0_closure.py --check`
- `python -m pip install Pillow`; `node scripts/validate_ehime_rc28_review.mjs`
- `npx playwright install --with-deps chromium`; `npx playwright test --workers=1 --retries=0`（本作業時は標準取得不可のため executablePath=/tmp/chromium、--no-zygote を追加。他の条件は既存設定）

test-logs/、screenshots/は既存公開版保全の実測。実28記事の試験とは混同しない。公開版への実統合・mainへのmerge・デプロイは停止中。独立査読の別チャットへは independent-review-prompt.md を使用する。
