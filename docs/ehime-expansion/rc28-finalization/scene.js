// Bundled in memory only by preview.py. Both datasets are local constants.
function installPreview(state) {
  if (location.origin !== 'http://127.0.0.1:4174' || state.legends.length !== 11) throw Error('preview scope');
  const stops = [];
  for (const x of items) {
    const {articleId:id,body:b,research:r,title:name,image} = x;
    const g = r.location, municipality = g.municipalities.join('・');
    const sourceIds = r.sourceRecords.map(s => s.id);
    state.legends.push({preview:true,id,articleId:id,locationId:id,name,municipality,sourceIds,
      imagePath:image.url,region:municipality,type:'伝承',evidenceLevel:'審査中',evidenceLabel:'審査中',
      shortDescription:b.lead,areaTags:[g.historicalPlace],quiz:[b.quiz],
      scaryLabel:['P11','P13'].includes(x.number)?'命を落とす場面があります':''});
    state.locations.push({id,name:g.historicalPlace,summary:municipality+' ・ 地域のみ（地点未確定）'});
    state.articles.push({id,lead:b.lead,sections:[...b.story.map(s=>({heading:s.heading,body:[s.text]})),
      {heading:'土地と伝承',body:[b.background]},{heading:'やってみよう',body:[b.mission]}]});
    for (const s of r.sourceRecords) if(!state.sources.some(v=>v.id===s.id)) {
      state.sources.push({...s,organization:s.provider,publicationYear:s.year,pages:s.locators,type:s.sourceType});
    }
    stops.push({legendId:id,title:name,note:g.historicalPlace});
  }
  for(const [title,ids] of [['水の中から',['P01','P03','P06','P07','P13','P14']],
    ['化けくらべと道具',['P08','P09','P10','P11','P12']],
    ['道をたどる',['P02','P05','P15','P16','P17','P19']]]) {
    state.courses.push({region:'読みくらべ',title,summary:'本の中でめぐるコースです。',stops:stops.filter((s,i)=>ids.includes(items[i].number))});
  }
}
function element(tag,cls,text) {
  const el=document.createElement(tag);el.className=cls;
  if(text) el.textContent=text;
  return el;
}
function study(article,x) {
  const panel=element('details','detail-section rc-study');
  panel.append(element('summary','','Research　語りと資料を照らす'),element('p','',x.research.limits));
  const loc=x.research.location;
  panel.append(element('h3','','伝承地'),
    element('p','rc-location',loc.municipalities.join('・')+' ／ '+loc.historicalPlace),
    element('small','','地点精度：'+(loc.precision==='locality'?'地域レベル':loc.precision)+'。座標未確認のため地図上の新規ピンは表示しません。'),
    element('h3','','出典・記録'));
  const sources=element('ul','rc-sources');
  for(const s of x.research.sourceRecords){
    const li=element('li','');
    li.dataset.sourceId=s.id;
    const title=element('strong','',s.title);
    const url=new URL(s.url);
    if(url.protocol!=='https:')throw Error('invalid source URL '+s.id);
    const a=element('a','rc-source-link','資料を見る（'+s.title+'）');
    a.href=url.href;a.target='_blank';a.rel='noopener noreferrer';
    li.append(title,element('small','',[s.provider,s.year,s.dateMeaning,s.edition].filter(Boolean).join(' ／ ')),
      element('small','','確認箇所：'+s.locators.join('・')),element('small','',s.scope),a);
    sources.append(li);
  }
  panel.append(sources,element('h3','','語りと出典の対応'));
  const list=element('ol','rc-claims');
  for(const c of x.claims){
    const s=x.research.sourceRecords.find(v=>v.id===c.sourceId);
    const li=element('li','',c.claim);
    li.append(element('small','',s.title+' ・ '+c.locator));list.append(li);
  }
  panel.append(list);article.append(panel);
  const quiz=element('section','detail-section rc-tools');
  quiz.append(element('h3','',x.body.quiz.question));
  const answer=element('output','');
  for(const option of x.body.quiz.choices){
    const btn=element('button','',option);
    btn.onclick=()=>answer.textContent=option===x.body.quiz.answer?'正解！':'もう一度考えてみよう';
    quiz.append(btn);
  }
  quiz.append(answer);article.append(quiz);
}
const moves={
  stomp:['translateY(-28%)','translateY(8%)','translateY(-7%)','none'],
  crowd:['scale(.3)','scale(1.2)','scale(.9)','none'],
  wings:['scaleY(.2)','scaleY(1)','scaleY(.3)','scaleY(1)'],
  drift:['translateX(20%)','translateX(-16%)','none'],
  rise:['translateY(38%) scale(.65)','translateY(-12%)','none'],
  trace:['scale(.94)','none'],halt:['translateX(-60%)','translateX(3%)','none','none'],
  follow:['translateX(-25%)','translateX(0)','translateX(-12%)','none'],
  stretch:['scaleY(.2)','scaleY(1.15)','none'],glow:['scale(.6)','scale(1.14)','none'],
  echo:['scale(.45)','scale(1)','scale(.8)','scale(1)'],dive:['translateY(-18%)','translateY(24%)','none']
};
// Candidate-only modal keyboard handling; no production data or behavior is changed.
let detailReturn=null;
function rememberDetailFocus(id){
  const el=document.activeElement;
  detailReturn={id,el:el instanceof HTMLElement&&el.tabIndex>=0&&!el.closest('#legendModal')?el:null};
}
function restoreDetailFocus(){
  if(!detailReturn)return;
  const {id,el}=detailReturn;detailReturn=null;
  const visible=node=>node instanceof HTMLElement&&node.isConnected&&node.getClientRects().length>0;
  const fallback=Array.from(document.querySelectorAll('[data-open-detail="'+CSS.escape(id)+'"]')).find(visible);
  const target=visible(el)?el:fallback||document.querySelector('.ehime-tabs [data-target-view].is-active');
  target?.focus({preventScroll:true});
}
document.addEventListener('keydown',e=>{
  if(e.key!=='Tab')return;
  const modal=document.querySelector('#legendModal.is-open .legend-modal__panel');
  if(!modal)return;
  const nodes=Array.from(modal.querySelectorAll('button:not([disabled]),a[href],input:not([disabled]),select:not([disabled]),textarea:not([disabled]),summary,[tabindex]:not([tabindex="-1"])'))
    .filter(el=>el.getClientRects().length&&getComputedStyle(el).visibility!=='hidden'&&el.tabIndex>=0);
  if(!nodes.length)return;
  const first=nodes[0],last=nodes.at(-1),active=document.activeElement;
  if(!modal.contains(active)||(e.shiftKey&&active===first)||(!e.shiftKey&&active===last)){
    e.preventDefault();(e.shiftKey?last:first).focus();
  }
});
let endScene=()=>{};
document.addEventListener('ehime:detail-opened',({detail:{id}})=>{
  endScene();
  const p=profiles.find(v=>v.id===id), x=items.find(v=>v.articleId===id);
  const media=document.querySelector('#detailContent .detail-media');
  const article=document.querySelector('#detailContent .detail-layout > article');
  const img=media?.querySelector('img');
  if(!p || !img || !article)return;
  if(x){
    study(article,x);img.alt=x.image.alt;
    media.querySelector('.generated-image-note').textContent=x.image.caption;
  }
  const stage=element('button','rc-stage');
  stage.setAttribute('aria-label',p.motif+'を再生');stage.dataset.label=p.title;
  img.before(stage);stage.append(img);
  const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');
  svg.setAttribute('viewBox','0 0 80 48');svg.setAttribute('aria-hidden','true');
  const line=document.createElementNS(ns,'path');
  for(const [key,val] of Object.entries({d:p.path,stroke:p.color,'stroke-width':2.2,'stroke-linecap':'round','stroke-linejoin':'round',fill:'#092a3244',pathLength:100}))line.setAttribute(key,val);
  // Composited lightweight atmosphere. Shapes are original atmosphere, not additional folklore facts.
  const atmosphere=element('span','rc-atmosphere rc-'+p.atmosphere.kind);
  atmosphere.setAttribute('aria-hidden','true');
  atmosphere.dataset.kind=p.atmosphere.kind;
  const particles=Array.from({length:4},(_,i)=>{
    const dot=element('i','rc-atmosphere-particle');
    const centered=['ripple','echo','mist'].includes(p.atmosphere.kind);
    dot.style.left=(p.atmosphere.x+(centered?0:(i-1.5)*7))+'%';
    dot.style.top=(p.atmosphere.y+(centered?0:(i%2?5:-4)))+'%';
    atmosphere.append(dot);return dot;
  });
  stage.append(atmosphere);
  svg.append(line);stage.append(svg);
  const dots=Array.from({length:5},(_,i)=>{
    const dot=document.createElementNS(ns,'circle');
    dot.setAttribute('cx',5+i*17);dot.setAttribute('cy',i%2?8:37);dot.setAttribute('r',i%2?1.2:.8);
    dot.setAttribute('fill',p.color);svg.append(dot);return dot;
  });
  const tools=element('div','rc-tools'),play=element('button','','場面を再生'),stop=element('button','','停止');
  tools.append(play,stop);
  const baseNote='絵の演出 ・ '+p.motif+' ／ '+p.atmosphere.label+'（雰囲気の創作）';
  const note=element('div','rc-note',baseNote);
  note.setAttribute('role','status');note.setAttribute('aria-live','polite');
  stage.after(tools,note);
  const link=element('button','rc-link','この場面を見る　›　'+p.motif);
  const sections=article.querySelectorAll(':scope > section.detail-section');
  const section=Array.from(sections).find(s=>s.querySelector(':scope > h3')?.textContent===p.storyHeading);
  if(!section)throw Error('story heading not found: '+p.id+' / '+p.storyHeading);
  section.append(link);
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  let animations=[],paused=false;
  function clear(){
    for(const a of animations){a.onfinish=null;a.cancel()}
    animations=[];stage.dataset.state='static';
  }
  const atmosphereMoves={
    ripple:['translate(-50%,-50%) scale(.35)','translate(-50%,-50%) scale(1.1)','translate(-50%,-50%) scale(1.65)'],
    echo:['translate(-50%,-50%) scale(.4)','translate(-50%,-50%) scale(1.2)','translate(-50%,-50%) scale(1.8)'],
    mist:['translate(-85%,-50%) scale(.8)','translate(-50%,-50%) scale(1)','translate(-15%,-50%) scale(1.15)'],
    sparkle:['translate(-50%,0) scale(.4)','translate(-55%,-100%) scale(1.3)','translate(-65%,-210%) scale(.55)'],
    leaf:['translate(-100%,-80%) rotate(-20deg)','translate(-25%,85%) rotate(55deg)','translate(85%,230%) rotate(120deg)'],
    snow:['translate(-70%,-150%)','translate(-30%,65%)','translate(60%,200%)'],
    dust:['translate(-50%,35%) scale(.5)','translate(-45%,-20%) scale(1.1)','translate(-15%,-80%) scale(1.6)'],
    glint:['translate(-100%,-50%) scale(.4)','translate(-50%,-50%) scale(1.15)','translate(30%,-50%) scale(.4)'],
    trail:['translate(-50%,15%) scale(.3)','translate(-50%,-20%) scale(1)','translate(-50%,-60%) scale(.7)']
  };
  function atmosphereFrames(strength){
    const key=p.atmosphere.kind==='spark'?'sparkle':p.atmosphere.kind;
    const transforms=atmosphereMoves[key];
    return [{transform:transforms[0],opacity:0},{transform:transforms[1],opacity:strength,offset:.58},{transform:transforms[2],opacity:0}];
  }
  function idle(){
    clear();
    if(paused || document.hidden || reduce.matches || !line.animate)return;
    stage.dataset.state='idle';
    animations.push(line.animate([{opacity:.75},{opacity:1},{opacity:.75}],{duration:p.idleMs,iterations:Infinity}));
    animations.push(particles[0].animate(atmosphereFrames(.38),{duration:p.idleMs,iterations:Infinity,easing:'ease-in-out'}));
  }
  function run(tap=false){
    clear();paused=false;play.textContent='もう一度';
    const duration=tap?p.tapMs:p.durationMs;
    if(reduce.matches || !line.animate){
      note.textContent='静止画で見る ・ '+p.motif;stage.dataset.label=p.motif;return;
    }
    stage.dataset.state=tap?'tap':'playing';
    note.textContent='再生中 ・ '+baseNote;
    stage.dataset.label=p.motif;
    const draw=line.animate([{strokeDasharray:'0 100',opacity:.3},{strokeDasharray:'100 100',opacity:1,offset:.63},{strokeDasharray:'100 100',opacity:1}],{duration});
    animations.push(draw);
    for(const [i,particle] of particles.entries()){
      if(tap && i>0)break;
      animations.push(particle.animate(atmosphereFrames(tap ? .65 : .9),{
        duration:duration*.87,delay:i*duration*.035,easing:'ease-in-out'
      }));
    }
    if(!tap){
      animations.push(line.animate(moves[p.profile].map(transform=>({transform})),{duration,easing:'ease-in-out'}));
      dots.forEach((d,i)=>animations.push(d.animate([{opacity:0,transform:'translateY(6px)'},{opacity:1},{opacity:0,transform:'translateY(-8px)'}],{delay:i*duration*.07,duration:duration*.6})));
    }
    draw.onfinish=()=>{note.textContent=baseNote;idle()};
  }
  function halt(){paused=true;clear();stage.dataset.label=p.title;play.textContent='もう一度';note.textContent='停止 ・ '+baseNote}
  stage.onclick=()=>run(true);play.onclick=()=>run();stop.onclick=halt;
  link.onclick=()=>{stage.scrollIntoView({block:'center',behavior:'instant'});stage.focus({preventScroll:true});run()};
  // Policy changes are asynchronous. A late no-preference/visible event must
  // not cancel a replay already started with the current policy.
  const onChange=()=>{
    if(document.hidden || reduce.matches)halt();
    else if(stage.dataset.state==='static' && !paused)idle();
  };
  reduce.addEventListener('change',onChange);document.addEventListener('visibilitychange',onChange);
  const observer=new IntersectionObserver(([entry])=>{
    if(!entry.isIntersecting)clear();else if(stage.dataset.state==='static')idle();
  });
  observer.observe(stage);
  endScene=()=>{clear();observer.disconnect();reduce.removeEventListener('change',onChange);document.removeEventListener('visibilitychange',onChange)};
  idle();
});
