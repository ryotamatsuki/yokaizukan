import fs from 'node:fs';
const dir='docs/ehime-expansion/rc28-review/';
const pack=JSON.parse(fs.readFileSync(dir+'articles.json','utf8'));
const out=['# 愛媛ふしぎ伝承図鑑 — 新規17記事・読み物プレビュー','','児童向けの改稿候補。独立査読・権利承認前の原稿であり、公開版ではありません。P04・P18は保留。図版は今回の改稿対象外です。',''];
for(const a of pack.articles){
 const b=a.body;out.push('## '+a.number+' '+a.title,'',b.lead,'');
 for(const s of b.story)out.push('### '+s.heading,'',s.text,'');
 out.push('**もっと知ろう**','',b.editorial,'','**ふしぎクイズ**','',b.quiz.question,'',...b.quiz.choices.map((c,i)=>'- '+(i+1)+'. '+c),'','答え：'+b.quiz.answer,'','**調べるミッション**','',b.mission,'','**参考資料**','',...a.sourceRecords.map(s=>'- ['+s.title+']('+s.url+')'),'','---','');
}
const result=out.join('\n');const file=dir+'reading-preview.md';
if(process.argv.includes('--check')){if(fs.readFileSync(file,'utf8')!==result)throw Error('reading-preview.md is stale');console.log('PASS reading preview matches all 17 draft articles');}else fs.writeFileSync(file,result);
