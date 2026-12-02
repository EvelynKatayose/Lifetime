/* Local exploration of already-authorized records. No requests or persistence. */
(()=>{'use strict';
 const DAY=86400000,NS='http://www.w3.org/2000/svg';
 const validDay=day=>typeof day==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(day)&&Number.isFinite(Date.parse(day))&&new Date(Date.parse(day)).toISOString().slice(0,10)===day;
 const shift=(day,n)=>new Date(Date.parse(day)+n*DAY).toISOString().slice(0,10);
 const metrics=[
  {id:'sleep',type:'sleep',key:'total_sleep_duration',en:'Sleep duration',zh:'睡眠时长',unit:'h',scale:3600,color:'#8068e8',icon:'moon'},
  {id:'readiness',type:'daily_readiness',key:'score',en:'Readiness',zh:'恢复评分',unit:'pts',color:'#d36e99',icon:'spark'},
  {id:'hrv',type:'sleep',key:'average_hrv',en:'Nightly HRV',zh:'夜间平均 HRV',unit:'ms',color:'#537fdd',icon:'pulse'},
  {id:'heart',type:'sleep',key:'average_heart_rate',en:'Nightly heart rate',zh:'夜间平均心率',unit:'bpm',color:'#dc6f7e',icon:'heart'},
  {id:'steps',type:'daily_activity',key:'steps',en:'Steps',zh:'步数',unit:'steps',color:'#398d80',icon:'steps'},
  {id:'stress',type:'daily_stress',key:'stress_high',en:'High-stress time',zh:'高压力时长',unit:'h',scale:3600,color:'#b28039',icon:'sun'}
 ];
 function series(data,metric,today){
  const byDay=new Map();
  for(const row of data[metric.type]||[]){
   const day=row.day,value=row[metric.key];
   if(!validDay(day)||day>today||!Number.isFinite(value)||value<0||metric.type==='sleep'&&row.type!=='long_sleep'||byDay.has(day))continue;
   byDay.set(day,{day,value:value/(metric.scale||1)});
  }
  return [...byDay.values()].sort((a,b)=>a.day.localeCompare(b.day));
 }
 function windowRows(points,end,days){const start=shift(end,1-days),map=new Map(points.map(p=>[p.day,p.value]));return Array.from({length:days},(_,i)=>{const day=shift(start,i);return {day,value:map.get(day)??null};});}
 function statistics(rows){const values=rows.filter(r=>Number.isFinite(r.value)).map(r=>r.value);return {count:values.length,mean:values.length?values.reduce((a,b)=>a+b,0)/values.length:null};}
 function baseline(points,day){return statistics(points.filter(p=>p.day<day&&p.day>=shift(day,-7)));}
 const icons={moon:'M18 15A7 7 0 0 1 9 6a7 7 0 1 0 9 9Z',spark:'m12 3 2 6 6 3-6 2-2 7-2-7-6-2 6-3Z',pulse:'M3 12h4l3-7 4 14 3-7h4',heart:'M12 20 4 12C-1 4 8 1 12 7c4-6 13-3 8 5Z',steps:'m8 3 2 6-4 5M14 10l3 4 3 1M6 14l-2 6M12 14l2 6',sun:'M12 3v2M12 19v2M3 12h2M19 12h2M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0'};
 function mount(bridge){
  const page=document.getElementById('data');if(!page||document.getElementById('patterns-explorer'))return;
  const english=document.documentElement.lang==='en',L=(zh,en)=>english?en:zh,locale=english?'en-US':'zh-CN';
  let snapshot=bridge.snapshot(),metric=metrics[0],days=7,anchor=snapshot.today,selected=snapshot.day||anchor,rows=[],points=[],compare=false,loading=false,error='';
  if(validDay(selected)&&(selected<shift(anchor,-6)||selected>anchor))anchor=selected;
  const $=id=>document.getElementById(id),label=m=>english?m.en:m.zh;
  function date(day,full=false){return validDay(day)?new Date(day+'T12:00:00').toLocaleDateString(locale,{month:'short',day:'numeric',...(full?{year:'numeric'}:{})}):'—';}
  function number(value,m=metric){if(!Number.isFinite(value))return '—';return value.toLocaleString(locale,{maximumFractionDigits:m.unit==='steps'||m.unit==='pts'?0:1});}
  const unit=m=>m.unit==='h'?L('小时','h'):m.unit==='pts'?L('分','pts'):m.unit==='steps'?L('步','steps'):m.unit==='bpm'?L('次/分','bpm'):m.unit;
  function el(tag,cls,text){const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;}
  function svg(tag,attrs){const n=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs||{}))n.setAttribute(k,String(v));return n;}
  function button(text,cls,click){const b=el('button',cls,text);b.type='button';b.onclick=click;return b;}
  page.classList.add('patterns-page');
  const intro=page.querySelector(':scope > p.muted');if(intro)intro.textContent=L('轻点指标，拖动日期。把每一天放回自己的节奏里。','Tap a metric. Scrub through your days. Find your own rhythm.');
  const panel=el('article','patterns-explorer');panel.id='patterns-explorer';
  const top=el('div','patterns-top'),heading=el('div');heading.append(el('small','patterns-eyebrow','YOUR RHYTHM, OVER TIME'),el('h2','',L('探索你的节奏','A little more in tune.')));
  const periods=el('div','patterns-periods');periods.setAttribute('role','group');periods.setAttribute('aria-label',L('趋势时间范围','Trend time window'));
  for(const d of [7,30,90]){const b=button(d+L(' 天','D'),'',()=>changeRange(d));b.dataset.patternRange=d;periods.append(b);}top.append(heading,periods);
  const cards=el('div','patterns-metrics');cards.setAttribute('role','group');cards.setAttribute('aria-label',L('选择趋势指标','Choose a trend metric'));
  for(const m of metrics){const b=button('','patterns-metric',()=>{metric=m;render();});b.dataset.patternMetric=m.id;b.style.setProperty('--metric-color',m.color);const icon=svg('svg',{viewBox:'0 0 24 24','aria-hidden':'true'});icon.append(svg('path',{d:icons[m.icon]}));const name=el('span','patterns-metric-name',label(m)),value=el('strong','patterns-metric-value','—');b.append(icon,name,value);cards.append(b);}
  const body=el('div','patterns-body'),plot=el('div','patterns-plot'),focus=el('aside','patterns-focus');
  const plotHead=el('div','patterns-plot-heading'),plotName=el('div');plotName.append(el('small','',L('所选时间范围','SELECTED WINDOW')));const rangeText=el('strong');rangeText.id='patterns-window';plotName.append(rangeText);
  const comparison=button(L('显示个人参考线','Show my baseline'),'patterns-compare',()=>{compare=!compare;render();});comparison.id='patterns-compare';comparison.setAttribute('aria-pressed','false');plotHead.append(plotName,comparison);
  const graph=el('div','patterns-graph');graph.id='patterns-graph';
  const nav=el('div','patterns-scrub');nav.append(button('‹','patterns-step',()=>select(shift(selected,-1))));const slider=document.createElement('input');slider.type='range';slider.id='patterns-scrubber';slider.min='0';slider.step='1';slider.setAttribute('aria-label',L('拖动查看每日数据','Scrub through daily records'));slider.oninput=()=>select(rows[Number(slider.value)]?.day);nav.append(slider,button('›','patterns-step',()=>select(shift(selected,1))));nav.firstChild.setAttribute('aria-label',L('前一天','Previous day'));nav.lastChild.setAttribute('aria-label',L('后一天','Next day'));
  const foot=el('p','patterns-graph-note',L('空白表示缺失记录，不是 0。拖动滑块，或轻点曲线查看某一天。','Gaps are missing records, not zero. Drag the slider or tap the chart to explore a day.'));
  plot.append(plotHead,graph,nav,foot);
  const badge=el('span','patterns-focus-label',L('这一天','DAY IN FOCUS')),dateText=el('strong','patterns-focus-date');dateText.id='patterns-focus-date';const metricName=el('span','patterns-focus-metric');metricName.id='patterns-focus-metric';const valueText=el('div','patterns-focus-value');valueText.id='patterns-focus-value';const delta=el('p','patterns-delta');delta.id='patterns-delta';delta.setAttribute('role','status');
  const pickerLabel=el('label','patterns-date-label',L('选择日期','Choose date')),picker=document.createElement('input');picker.type='date';picker.id='patterns-date';picker.max=snapshot.today;picker.onchange=()=>select(picker.value);pickerLabel.append(picker);
  const latest=button(L('最近一次记录 ↗','Latest recorded day ↗'),'patterns-latest',()=>{const last=points.at(-1);if(last)select(last.day);});latest.id='patterns-latest';
  const ask=button(L('聊聊这一天 ↗','Talk about this day ↗'),'patterns-ask',()=>{const value=rows.find(p=>p.day===selected)?.value;if(!Number.isFinite(value))return;bridge.prompt(english?`I'm looking at ${selected}. My ${label(metric)} is ${number(value)} ${unit(metric)}. Please compare it with my dated records from ${rows[0].day} to ${rows.at(-1).day}. What stands out, and what is one practical next step? Be clear about missing data; do not infer a diagnosis.`:`我在看 ${selected}，${label(metric)}是 ${number(value)} ${unit(metric)}。请结合 ${rows[0].day} 到 ${rows.at(-1).day} 的实际记录，简短解释一个值得注意的变化和一个可行的小行动。请说明缺失数据，不做诊断。`);});ask.id='patterns-ask';
  const dateRow=el('div','patterns-date-row');dateRow.append(pickerLabel);
  focus.append(badge,dateText,metricName,valueText,delta,latest,ask,dateRow);body.append(plot,focus);
  const stats=el('div','patterns-stats');for(const [id,title] of [['mean',L('期间均值','WINDOW AVERAGE')],['coverage',L('有效记录','RECORDED DAYS')],['source',L('数据口径','DATA SOURCE')]]){const card=el('div');card.append(el('small','',title));const value=el('strong');value.id='patterns-'+id;card.append(value);stats.append(card);}
  const status=el('p','patterns-status');status.id='patterns-status';status.setAttribute('role','status');panel.append(top,cards,body,stats,status);
  const filters=page.querySelector('.chips');page.insertBefore(panel,filters||$('data-panels'));
  const detail=el('div','patterns-detail-heading');const detailCopy=el('div');detailCopy.append(el('small','patterns-eyebrow',L('从趋势，到细节','FROM PATTERNS TO DETAILS')));const detailDate=el('h2');detailDate.id='patterns-detail-date';detailCopy.append(detailDate);detail.append(detailCopy,button(L('查看当天原始记录 ↓','Explore this day ↓'),'patterns-detail-link',()=>{const first=$('data-panels')?.querySelector('details');if(first){first.open=true;first.querySelector('summary')?.focus();first.scrollIntoView?.({behavior:'smooth',block:'start'});}}));page.insertBefore(detail,filters||$('data-panels'));
  function select(day){if(!validDay(day)||day>snapshot.today)return;selected=day;if(day<rows[0]?.day||day>anchor){anchor=day;render();}else renderSelection();bridge.selectDate(day);}
  async function changeRange(next){if(loading)return;const previous=days;loading=true;error='';renderStatus();try{if(next>snapshot.rangeDays)await bridge.ensureRange(next);days=next;render();}catch{days=previous;error=L('没有读到更长范围的数据，请检查连接后重试。','The longer window could not be loaded. Check your connection and retry.');}finally{loading=false;renderStatus();}}
  function renderStatus(){for(const b of periods.children){b.disabled=loading;b.setAttribute('aria-pressed',String(Number(b.dataset.patternRange)===days));}status.textContent=error||(loading?L('正在读取更长范围的已保存记录……','Loading a longer window of saved records…'):L('只比较已提供的记录；变化不等于原因或诊断。','Based on available records only. A change is not a cause or a diagnosis.'));}
  let chartSvg=null,coordinates=[],yFor=()=>0;
  function render(){
   panel.style.setProperty('--pattern-color',metric.color);points=series(snapshot.data,metric,snapshot.today);rows=windowRows(points,anchor,days);slider.max=days-1;
   for(const b of cards.children)b.setAttribute('aria-pressed',String(b.dataset.patternMetric===metric.id));
   rangeText.textContent=date(rows[0].day)+' – '+date(anchor,true);graph.replaceChildren();chartSvg=null;coordinates=[];
   const available=rows.filter(p=>p.value!==null),summary=statistics(rows);
   $('patterns-mean').textContent=number(summary.mean)+' '+(summary.count?unit(metric):'');$('patterns-coverage').textContent=summary.count+' / '+days;
   $('patterns-source').textContent=metric.type==='sleep'?L('Oura · 主要睡眠','Oura · main sleep'):L('Oura · 每日汇总','Oura · daily aggregate');
   if(!available.length){const empty=el('div','patterns-empty');empty.append(el('span','',L('还没有这段时间的记录','No records in this window')),el('p','',L('可以换一个指标或日期。未提供的数据会保持为空。','Try another metric or date. Missing data stays missing.')));graph.append(empty);}
   else{
    const values=available.map(p=>p.value);if(compare)for(const p of rows){const b=baseline(points,p.day);if(b.count>=3)values.push(b.mean);}
    const low=Math.min(...values),high=Math.max(...values),pad=Math.max((high-low)*.23,metric.unit==='steps'?100:metric.unit==='pts'?3:.5),min=Math.max(0,low-pad),max=high+pad;
    yFor=value=>174-(value-min)/(max-min)*144;
    chartSvg=svg('svg',{viewBox:'0 0 640 218',role:'img','aria-label':label(metric)+' · '+rows[0].day+' – '+anchor});
    const defs=svg('defs'),gradient=svg('linearGradient',{id:'patterns-fill',x1:0,y1:0,x2:0,y2:1});gradient.append(svg('stop',{offset:'0%','stop-color':metric.color,'stop-opacity':'.28'}),svg('stop',{offset:'100%','stop-color':metric.color,'stop-opacity':'.01'}));defs.append(gradient);chartSvg.append(defs);
    for(let i=0;i<3;i++){const value=min+(max-min)*i/2,y=yFor(value);chartSvg.append(svg('line',{x1:46,x2:620,y1:y,y2:y,class:'patterns-grid-line'}));const text=svg('text',{x:38,y:y+4,'text-anchor':'end',class:'patterns-axis'});text.textContent=number(value);chartSvg.append(text);}
    coordinates=rows.map((p,i)=>({x:48+i/(days-1)*568,y:p.value===null?null:yFor(p.value)}));let group=[];
    function segment(){if(group.length>1){const line=group.map((p,i)=>(i?'L':'M')+p.x+' '+p.y).join(' ');chartSvg.append(svg('path',{d:line+' L'+group.at(-1).x+' 174 L'+group[0].x+' 174 Z',fill:'url(#patterns-fill)'}),svg('path',{d:line,class:'patterns-line',stroke:metric.color}));}group=[];}
    for(const c of coordinates){if(c.y===null){segment();continue;}group.push(c);}segment();
    for(const c of coordinates)if(c.y!==null)chartSvg.append(svg('circle',{cx:c.x,cy:c.y,r:3.5,fill:metric.color,class:'patterns-point'}));
    for(const i of [0,Math.floor((days-1)/2),days-1]){const t=svg('text',{x:coordinates[i].x,y:207,'text-anchor':i===0?'start':i===days-1?'end':'middle',class:'patterns-axis'});t.textContent=date(rows[i].day);chartSvg.append(t);}
    chartSvg.append(svg('line',{id:'patterns-baseline',x1:46,x2:620,class:'patterns-baseline',visibility:'hidden'}),svg('line',{id:'patterns-cursor',y1:20,y2:180,class:'patterns-cursor'}),svg('circle',{id:'patterns-selected-point',r:6.5,fill:metric.color,class:'patterns-selected-point'}));
    function seek(event){const rect=chartSvg.getBoundingClientRect();if(!rect.width)return;const x=(event.clientX-rect.left)/rect.width*640,index=Math.max(0,Math.min(days-1,Math.round((x-48)/568*(days-1))));select(rows[index].day);}
    chartSvg.onpointerdown=event=>{if(event.button&&event.button!==0)return;chartSvg.setPointerCapture?.(event.pointerId);seek(event);};chartSvg.onpointermove=event=>{if(event.buttons===1)seek(event);};graph.append(chartSvg);
   }
   renderSelection();renderStatus();
  }
  function renderSelection(){
   const index=rows.findIndex(p=>p.day===selected),value=rows[index]?.value??null,base=baseline(points,selected),canCompare=base.count>=3&&value!==null;
   dateText.textContent=date(selected,true);metricName.textContent=label(metric);valueText.replaceChildren(el('strong','',number(value)),el('span','',value===null?'':unit(metric)));
   if(value===null)delta.textContent=L('这一天没有记录。不会用其他日期代替。','No record on this day. Another day is never substituted.');
   else if(canCompare){const change=value-base.mean;delta.textContent=(change>0?'+':'')+number(change)+' '+unit(metric)+L(' · 相比此前 7 天内 ',' · vs ')+base.count+L(' 天有效记录的均值',' recorded days in the prior 7 days');}
   else delta.textContent=L('需要此前 7 天内至少 3 天记录，才能显示个人参考。','A baseline needs at least 3 recorded days in the prior 7 days.');
   picker.value=selected;slider.value=index>=0?index:days-1;slider.setAttribute('aria-valuetext',date(selected,true)+' · '+(value===null?L('没有记录','No record'):number(value)+' '+unit(metric)));
   nav.firstChild.disabled=index<=0;nav.lastChild.disabled=index>=days-1||selected>=snapshot.today;ask.disabled=value===null;latest.disabled=!points.length;
   comparison.disabled=!canCompare;comparison.setAttribute('aria-pressed',String(compare));comparison.textContent=compare?L('隐藏个人参考线','Hide my baseline'):L('显示个人参考线','Show my baseline');
   $('patterns-detail-date').textContent=date(selected,true)+L(' · 当天数据',' · Day in detail');
   for(const m of metrics){const val=series(snapshot.data,m,snapshot.today).find(p=>p.day===selected)?.value;cards.querySelector('[data-pattern-metric="'+m.id+'"] .patterns-metric-value').textContent=number(val,m)+(val===undefined?'':' '+unit(m));}
   if(chartSvg&&index>=0){const c=coordinates[index],cursor=$('patterns-cursor'),dot=$('patterns-selected-point'),baseLine=$('patterns-baseline');cursor.setAttribute('x1',c.x);cursor.setAttribute('x2',c.x);dot.setAttribute('cx',c.x);dot.setAttribute('cy',c.y??0);dot.setAttribute('visibility',c.y===null?'hidden':'visible');const baseY=yFor(base.mean);baseLine.setAttribute('visibility',compare&&canCompare&&baseY>=20&&baseY<=180?'visible':'hidden');baseLine.setAttribute('y1',baseY);baseLine.setAttribute('y2',baseY);}
  }
  const controller={update(next){const changed=next.data!==snapshot.data||next.today!==snapshot.today;snapshot=next;selected=validDay(next.day)?next.day:next.today;picker.max=next.today;if(!validDay(anchor)||selected>anchor||selected<shift(anchor,1-days)){anchor=selected;render();}else if(changed)render();else renderSelection();}};
  window.HealthPatternsController=controller;render();return controller;
 }
 window.HealthPatterns={mount,series,windowRows,statistics,baseline,validDay,metrics};
})();
