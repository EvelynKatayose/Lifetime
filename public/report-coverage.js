(()=>{'use strict';
 const en=document.documentElement.lang==='en',L=(zh,eng)=>en?eng:zh;
 const labels={sleep:L('睡眠评分','Sleep score'),readiness:L('恢复评分','Readiness score'),activity:L('步数','Steps'),meals:L('饮食记录','Meal log'),weight:L('体重','Weight')};
 function node(tag,text,cls){const el=document.createElement(tag);if(text)el.textContent=text;if(cls)el.className=cls;return el;}
 window.ReportCoverage={render(container,report){
  const days=report.dailyCoverage;if(!Array.isArray(days)||!days.length)return;
  const card=node('article',null,'card report-coverage');card.append(node('small',L('先看数据，再看结论','CONTEXT BEFORE CONCLUSIONS'),'eyebrow'),node('h2',L('这份报告记录了哪些天？','Which days are represented?')));
  card.append(node('p',L('点选日期查看已记录和缺失的项目。缺失不等于零，也不代表当天没有活动。','Choose a date to see available and missing records. Missing does not mean zero or no activity that day.'),'muted'));
  const summary=node('div',null,'coverage-totals');for(const [key,label] of Object.entries(labels))summary.append(node('span',`${label} · ${days.filter(d=>d[key]===true).length}/${days.length}`));card.append(summary);
  const grid=node('div',null,'coverage-days');grid.setAttribute('role','group');grid.setAttribute('aria-label',L('报告日期','Report dates'));
  const detail=node('div',null,'coverage-detail');detail.setAttribute('aria-live','polite');let selected=days.at(-1).day;
  function show(row){selected=row.day;for(const b of grid.children)b.setAttribute('aria-pressed',String(b.dataset.day===selected));detail.replaceChildren(node('h3',row.day));
   for(const [key,label] of Object.entries(labels)){const present=row[key]===true;detail.append(node('p',(present?'✓ ':'— ')+label+' · '+(present?L('已有记录','Recorded'):L('暂无记录','Not recorded')),present?'coverage-present':'muted'));}
   detail.append(node('p',L('这些标记只表示是否有记录，不代表当天的记录完整，也不评估身体状况。','These markers show whether a record exists. They do not indicate full-day coverage or health status.'),'muted'));
   const open=node('button',L('查看这一天的数据','View this day’s data'),'secondary');open.type='button';open.onclick=()=>{window.HealthCareBridge?.selectDate(row.day);window.HealthCareBridge?.view('data');};detail.append(open);
  }
  for(const row of days){const count=Object.keys(labels).filter(k=>row[k]===true).length,b=node('button',null,'coverage-day'+(count?' has-records':''));b.type='button';b.dataset.day=row.day;b.append(node('span',row.day.slice(5)),node('small',`${count}/5`));b.setAttribute('aria-label',row.day+' · '+count+'/5 '+L('项已记录','categories recorded'));b.onclick=()=>show(row);grid.append(b);}
  card.append(grid,detail,node('p',L('如果 Oura 数据没有出现，先在 Oura App 完成同步，再到设置中检查云端同步。刷新本 App 不能强制戒指上传。饮食和体重需由你记录；不需要为了填满日历而补写。','If Oura data is absent, sync in the Oura app, then check cloud sync in Settings. Refreshing this app cannot force a ring upload. Meals and weight are self-recorded; you do not need to fill every day.'),'muted'));
  if(report.generatedAt)card.append(node('small',L('报告生成于 ','Report generated ')+new Date(report.generatedAt).toLocaleString(en?'en-US':'zh-CN')));
  container.append(card);show(days.at(-1));
 }};
})();
