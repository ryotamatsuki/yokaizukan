"""Reproducible producer preflight; never a source of approval."""
import argparse
import hashlib
import json
from pathlib import Path
from urllib.parse import urlparse

ROOT = Path(__file__).resolve().parent.parent
P = ROOT / 'docs/ehime-expansion'
OUT = P / 'phase0-closure'
DATE = '2026-12-31'
# These are human-read web page locators, not downloaded originals.
LOCATORS = {
    'source-seiyo-enko-komainu': ('online_body', '市指定 河童の狛犬：本文（所在地・指定年月日・恩返し・呼称）'),
    'source-seiyo-enko-komainu-cultural-heritage': ('online_body', '文化遺産オンライン：所蔵品解説（複製・原資料・1881年・造形）'),
    'source-kumakogen-yamanba': ('online_body', '県史・山姥の節、事例15（旧美川村高山、正月三日間）'),
    'source-tobe-donko': ('online_body', '県史・田ノ浦のドンコの段落。異なる記録を区別'),
    'source-kihoku-tanukiiwa': ('index_only', 'カードID 0200072の検索表示。直接再取得失敗、原誌16号31頁未読'),
    'source-masaki-takihime': ('online_body', '四ツ黒大権現本文（渡航、おたた）'),
    'source-masaki-takihime-town-variant': ('online_body', '瀧姫伝説本文（流刑）。別系統と混同しない'),
    'source-matsuyama-yugafuchi-1': ('online_body', '観光案内：紹介本文・備考（通行禁止記述）'),
    'source-imabari-taizakihana-1': ('online_body', '県史・鯛崎鼻の石地蔵の段落'),
    'source-imabari-taizakihana-2': ('online_body', '今治市・現代アニメ紹介、伝承史料ではない'),
    'source-niihama-kojoro-1': ('online_body', '県史・小女郎狸の段落'),
    'source-niihama-kojoro-2': ('online_body', '観光案内・一宮神社、一番楠と祠の紹介'),
    'source-saijo-kizaemon-1': ('online_body', '県史・喜左衛門、旧東予市北条、屋島の狸'),
    'source-saijo-kizaemon-2': ('online_body', '市民話・大喜味神社と喜左衛門の段落'),
    'source-saijo-ikigi-1': ('online_body', '市民話・生木のお地蔵さん本文：楠'),
    'source-saijo-ikigi-2': ('pdf_visual', 'PDF第5頁（印刷80頁）第10項：紙面画像で楠と読める。前回の檜は誤読'),
    'source-saijo-yagedani-1': ('online_body', '市民話・峯と千原、茶釜のふたの段落'),
    'source-saijo-ema-1': ('online_body', '市民話・桑村の畑、絵馬堂の段落'),
    'source-saijo-hyotan-1': ('online_body', '市民話・ひょうたん池、大蛙・大蛇・用水の段落'),
    'source-kumakogen-nue-1': ('online_body', '観光案内・鵺の造形と京都との関係の伝承'),
    'source-kumakogen-nue-2': ('online_body', '町観光協会・池の位置説明のみ'),
    'source-tobe-omori-oni-1': ('online_body', '県史・大森彦七の段落、太平記巻23と芸能'),
    'source-tobe-omori-oni-2': ('index_only', '陶街道第4番。検索表示のみ、今回PDF直接再取得失敗。重地/重光・猟楽/猿楽は原表示再照合'),
    'source-ehime-headless-horse-1': ('online_body', '県史・御幸寺山、大洲春賀の例と異説の段落'),
    'source-ehime-nureonago-1': ('online_body', '県史・ヌレオナゴ節（冨野川、大洲、鬼北、三間、旧御荘・城辺）'),
    'source-ehime-azukiarai-1': ('online_body', '県史・小豆洗い節（広見と丹原の別例）'),
    'source-ainan-notsugo-1': ('online_body', '県史・ノツゴ節（油袋、平碆、松山地方の祭）'),
}
LIMITS = {
    'pilot-tobe-donko-claim-3': '現代の池名・現況・生物種の同定なし',
    'pilot-kihoku-tanukiiwa-claim-3': '原誌と現位置の確認なし',
    'pilot-masaki-takihime-claim-3': '実在と語源の独立史料確認なし',
}
# Link policies are NOT reproduction permission; absent policies stay absent.
POLICIES = {
    'city.seiyo.ehime.jp': ('https://www.city.seiyo.ehime.jp/about_site/1932.html', '著作権・利用条件：法定範囲外の利用には手続が必要'),
    'i-manabi.jp': ('https://www.i-manabi.jp/system/regionals/', '地域資料案内の著作権表示：無断転載不可'),
    'nichibun.ac.jp': ('https://www.nichibun.ac.jp/ja/information/policy/', 'サイトポリシー著作権。DB利用案内と転載許諾は別'),
    'online.bunka.go.jp': ('https://online.bunka.go.jp/about', 'サイト利用条件：リンクと複製・改変を区別'),
    'iyokannet.jp': ('https://www.iyokannet.jp/site', 'サイト利用案内・著作権：保護対象の無断複製不可'),
    'city.saijo.ehime.jp': ('https://www.city.saijo.ehime.jp/site/userguide/link-policy.html', 'リンク・著作権：リンク許容と転載許諾を区別'),
    'town.masaki.ehime.jp': (None, 'リンク案内は確認したが本文の利用に適用する条件は未特定'),
    'city.imabari.ehime.jp': (None, 'SNS規約は本文利用の根拠としない。適用条件未特定'),
    'kuma-kanko.com': (None, '通販規約は観光記事利用に適用しない。適用条件未特定'),
    'town.tobe.ehime.jp': (None, '当該PDF・文化財解説への適用条件未特定'),
}

def load(f):
    return json.loads(f.read_text())

def digest(f):
    return hashlib.sha256(f.read_bytes()).hexdigest()

def domain(url):
    return urlparse(url).hostname.removeprefix('www.')

def construct():
    claims = load(P / 'rc2-final/claim-audit.json')['claims']
    elements = load(P / 'rc2-final/rights-audit.json')['elements']
    assert len(claims) == len({c['id'] for c in claims}) == 75
    assert len(elements) == len({e['id'] for e in elements}) == 133
    # Explicitly bind the human observations to the exact reviewed statements
    # and URLs. Merely regenerating the JSON must not bless revised claims.
    observed = [(r['id'], r['statement'], [(s['id'], s['url']) for s in r['sourceRecords']]) for r in claims]
    observed_hash = hashlib.sha256(json.dumps(observed, ensure_ascii=False, separators=(',', ':')).encode()).hexdigest()
    assert observed_hash == 'edc483a231bece9d5a5eb45c12e0447d1ce98292d4371eb52c2b933c64e9bff0', 'claim/source changed: re-observe before updating evidence'
    assert set(LIMITS) <= {c['id'] for c in claims}
    rows, sources = [], {}
    for c in claims:
        evidence = []
        for s in c['sourceRecords']:
            kind, locator = LOCATORS[s['id']]
            record = dict(id=s['id'], url=s['url'], observation=kind, locator=locator,
                          originalEditionVerified=False)
            evidence.append(record)
            sources[s['id']] = s
        kinds = {e['observation'] for e in evidence}
        # Observation does not assert entailment. Conservatively retain all as pending.
        status = ('limitation' if c['id'] in LIMITS else 'index_only' if 'index_only' in kinds
                  else 'text_or_visual_observed')
        assert c['verificationStatus'] == 'pending'
        rows.append(dict(id=c['id'], articleId=c['articleId'], statement=c['statement'],
                         draftSha256=c['draftSha256'], evidence=evidence, status=status,
                         limitation=LIMITS.get(c['id']), semanticReview='pending', independentReview='pending'))
    rights = []
    for e in elements:
        assert e['state'] == 'pending' and not e['reviewed']
        image = e['elementId'] == 'image'
        caption = e['elementId'] == 'image-caption'
        source_policies = []
        if not (image or caption):
            for s in e['sourceRecords']:
                url, detail = POLICIES[domain(s['url'])]
                source_policies.append(dict(sourceId=s['id'], sourceUrl=s['url'], policyUrl=url,
                                            observation=detail, grantConfirmed=False))
        rights.append(dict(id=e['id'], articleId=e['articleId'], elementId=e['elementId'],
                           useKind=e['useKind'], sourcePolicyResearch=source_policies,
                           purpose=('画像原版・配信版・生成記録・類似性の独立確認' if image else
                                    '図版現物との創作表示照合' if caption else
                                    '保護表現・翻案類似性と出典の個別比較'),
                           status='pending', approval=False, reviewer=None))
    bindings = {f: digest(P / f) for f in ('pilot-drafts.md', 'priority-drafts.md', 'pilot-ledger.json',
                'priority-draft-ledger.json', 'rc2-final/claim-audit.json', 'rc2-final/rights-audit.json')}
    return {
        'source-preflight.json': dict(date=DATE, role='制作担当・独立審査でない', bindings=bindings,
            counts={s: sum(r['status']==s for r in rows) for s in ('text_or_visual_observed','index_only','limitation')},
            claims=rows, additionalResearch=[
                dict(article='P05', url='https://www.town.masaki.ehime.jp/uploaded/attachment/19233.pdf#page=58',
                     observation='印刷50頁の抽出本文に大念寺蔵の記念文の記載。紙面画像取得失敗。原文現物未確認、年次差を合成しない。'),
                dict(article='P15', url='https://www.town.tobe.ehime.jp/gyoseijoho/tobechonoshokai/7/3859.html',
                     observation='町の文化財情報の追加調査入口。元の陶街道資料・異伝の全文確認を代替しない。'),
                dict(article='P15', url='https://www.town.tobe.ehime.jp/material/files/group/16/23336.pdf#page=53',
                     observation='検索表示で重光・猿楽を確認。陶街道資料の表記と原表示対照が必要。'),
            ]),
        'rights-policy-preflight.json': dict(date=DATE, role='制作担当・許諾または権利審査ではない',
             bindings=bindings, counts=dict(elements=len(rights), approvals=0),
             discoveryOnly='https://j-folklore.com/about',
             elements=rights),
    }

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--check', action='store_true')
    args = ap.parse_args()
    for name, obj in construct().items():
        data = json.dumps(obj, ensure_ascii=False, indent=2) + '\n'
        path = OUT / name
        if args.check:
            assert path.read_text() == data, f'drift: {path}'
        else:
            path.write_text(data)
        print(name, obj['counts'])
    print('PASS: producer preflight bindings and coverage; independent approvals 0')

if __name__ == '__main__':
    main()
