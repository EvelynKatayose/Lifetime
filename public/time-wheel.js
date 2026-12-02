/* Inline mobile wheels for editable dates, times, and durations. The original inputs remain the form's source of truth. */
(()=>{
'use strict';
const en=document.documentElement.lang==='en', L=(zh,english)=>en?english:zh;
const pad=x=>String(x).padStart(2,'0');
const days=(y,m)=>new Date(y,m,0).getDate();
const local=()=>{const now=new Date();return new Date(now-now.getTimezoneOffset()*60000).toISOString().slice(0,16)};
const clamp=(x,min,max)=>Math.min(max,Math.max(min,x));
const selector='input[type="date"],input[type="time"],input[type="datetime-local"],input[data-lt-duration],input[data-lt-duration-text]';
const H=38, memo=new WeakMap();
const el=(tag,cls,txt)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;return e;};
const button=(cls,txt)=>{const x=el('button',cls,txt);x.type='button';return x;};
let open=null;
function parseDate(s){return s.slice(0,10).split('-').map(Number);}
function read(input){
  const value=input.value, duration=input.hasAttribute('data-lt-duration'), durationText=input.hasAttribute('data-lt-duration-text');
  const kind=duration||durationText?'duration':input.type;
  if(kind==='duration'){
    const match=value.match(/^(\d+)\s*:\s*([0-5]\d)$/);
    const cap=Number(input.getAttribute('max')||3600);
    const seconds=clamp(duration?Number(value)||0:match?Number(match[1])*60+Number(match[2]):30,0,cap);
    return {kind,durationText,cap,m:Math.floor(seconds/60),s:seconds%60};
  }
  const now=local(), date=kind==='time'?now.slice(0,10):value.slice(0,10)||now.slice(0,10);
  const clock=kind==='time'?value:value.slice(11);
  const [y,mo,d]=parseDate(date), [h,m]= (clock||now.slice(11)).split(':').map(Number);
  return {kind,y,mo,d,h,m,cap:0};
}
const dateValue=v=>[String(v.y).padStart(4,'0'),pad(v.mo),pad(v.d)].join('-');
const timeValue=v=>pad(v.h)+':'+pad(v.m);
function asValue(v){
  if(v.kind==='duration')return v.durationText?String(v.m)+':'+pad(v.s):String(60*v.m+v.s);
  if(v.kind==='date')return dateValue(v);
  if(v.kind==='time')return timeValue(v);
  return dateValue(v)+'T'+timeValue(v);
}
function display(input){
  if(input.hasAttribute('data-lt-duration-text'))return L('选时长','Set duration');
  if(!input.value)return L('请选择','Choose');
  const v=read(input);
  if(v.kind==='duration')return v.m?String(v.m)+':'+pad(v.s):v.s+(en?' sec':' 秒');
  if(v.kind==='time')return timeValue(v);
  const date=new Intl.DateTimeFormat(en?'en-US':'zh-CN',{year:'numeric',month:'short',day:'numeric'}).format(new Date(dateValue(v)+'T12:00:00'));
  return v.kind==='date'?date:date+' · '+timeValue(v);
}
function options(part,state,input){
  const low=parseDate(input.min||'1900-01-01'), high=parseDate(input.max||(new Date().getFullYear()+25)+'-12-31');
  const [y,m,d]=low,[Y,M,D]=high;
  if(part==='y')return [y,Y];
  if(part==='mo')return [state.y===y?m:1,state.y===Y?M:12];
  if(part==='d')return [state.y===y&&state.mo===m?d:1,Math.min(days(state.y,state.mo),state.y===Y&&state.mo===M?D:31)];
  if(part==='h')return [0,23];
  if(part==='m')return [0,state.kind==='duration'?Math.floor(state.cap/60):59];
  return [0,state.m*60>=state.cap?0:Math.min(59,state.cap-state.m*60)];
}
function close(refocus=false){if(!open)return;const old=open;open=null;old.panel.remove();old.trigger.setAttribute('aria-expanded','false');if(refocus)old.trigger.focus();}
function launch(input,trigger,name,host,mode){
  if(open?.trigger===trigger){close(true);return;}
  close();
  const state=read(input), initial=input.value, panel=el('div','lt-time-panel'), bar=el('div','lt-time-bar'), title=el('strong','',name), cancel=button('lt-time-cancel',L('取消','Cancel')), apply=button('lt-time-apply',L('完成','Done'));
  panel.setAttribute('role','group');panel.setAttribute('aria-label',name);bar.append(cancel,title,apply);panel.append(bar);host.append(panel);
  const row=el('div','lt-time-wheels');panel.append(row);trigger.setAttribute('aria-expanded','true');open={input,panel,trigger};
  const parts=mode==='date'?['y','mo','d']:mode==='time'?['h','m']:state.kind==='duration'?['m','s']:state.kind==='time'?['h','m']:state.kind==='date'?['y','mo','d']:['y','mo','d','h','m'];
  const labels={y:L('年','Year'),mo:L('月','Month'),d:L('日','Day'),h:L('小时','Hours'),m:L('分钟','Minutes'),s:L('秒','Seconds')};
  const names={};
  function redraw(){
    for(const part of parts){
      const [min,max]=options(part,state,input);
      state[part]=clamp(state[part],min,max);
      const {list}=names[part];
      if(list.dataset.range!==min+':'+max){
        list.dataset.range=min+':'+max;
        const frag=document.createDocumentFragment();
        for(let n=min;n<=max;n++){const item=el('span','lt-time-number',part==='h'||part==='m'||part==='s'?pad(n):String(n));item.dataset.value=String(n);item.setAttribute('aria-hidden','true');frag.append(item);}
        list.replaceChildren(frag);
      }
      list.setAttribute('aria-valuemin',String(min));list.setAttribute('aria-valuemax',String(max));list.setAttribute('aria-valuenow',String(state[part]));
      for(const item of list.children)item.classList.toggle('is-selected',Number(item.dataset.value)===state[part]);
      const offset=(state[part]-min)*H;
      if(Math.abs((list.scrollTop||0)-offset)>1)list.scrollTop=offset;
    }
  }
  for(const part of parts){
    const col=el('div','lt-time-column'), label=el('small','',labels[part]), list=el('div','lt-time-track');
    list.tabIndex=0;list.setAttribute('role','spinbutton');list.setAttribute('aria-label',labels[part]);list.dataset.part=part;
    col.append(label,list);row.append(col);names[part]={list};
    let timer;
    const sample=()=>{const [min,max]=options(part,state,input);state[part]=clamp(min+Math.round((list.scrollTop||0)/H),min,max);};
    list.addEventListener('scroll',()=>{clearTimeout(timer);timer=setTimeout(()=>{if(!panel.isConnected)return;for(const p of parts)names[p].flush();redraw();},110);});
    names[part].flush=()=>{if(timer!==undefined){clearTimeout(timer);timer=undefined;sample();}};
    list.addEventListener('click',e=>{const item=e.target.closest('[data-value]');if(item){clearTimeout(timer);timer=undefined;state[part]=Number(item.dataset.value);redraw();}});
    list.addEventListener('keydown',e=>{
      if(!['ArrowUp','ArrowDown','PageUp','PageDown','Home','End'].includes(e.key))return;
      e.preventDefault();clearTimeout(timer);timer=undefined;
      const [min,max]=options(part,state,input);
      state[part]=clamp({ArrowUp:state[part]+1,ArrowDown:state[part]-1,PageUp:state[part]+10,PageDown:state[part]-10,Home:min,End:max}[e.key],min,max);
      redraw();
    });
  }
  panel.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();close(true);}});
  cancel.onclick=()=>close(true);
  apply.onclick=()=>{
    for(const part of parts)names[part].flush();
    redraw();
    let value=asValue(state);
    if(state.kind==='datetime-local'||state.kind==='date'||state.kind==='time') {
      if(input.min&&value<input.min)value=input.min;
      if(input.max&&value>input.max)value=input.max;
    }
    close(true);
    if(initial!==value){input.value=value;input.dispatchEvent(new Event('input',{bubbles:true}));input.dispatchEvent(new Event('change',{bubbles:true}));}
    if(input.isConnected)refresh();
  };
  redraw();
  // Move focus without scrolling the surrounding form to a selected option.
  cancel.focus({preventScroll:true});
}
function attach(input){
  if(memo.has(input)||input.hidden)return;
  const label=input.closest('label'), name=label?.textContent.trim()||input.getAttribute('aria-label')||L('时间','Time');
  const host=el('div','lt-time-field');
  const dateTime=input.type==='datetime-local';
  const chips=el('div','lt-time-chips');
  const trigger=button('lt-time-trigger',display(input)), clock=dateTime?button('lt-time-trigger',''):null;
  if(clock){clock.setAttribute('aria-expanded','false');clock.setAttribute('aria-label',name+' · '+L('时间','Time'));}
  const labelChips=()=>{trigger.textContent=clock?display(input).split(' · ')[0]:display(input);if(clock)clock.textContent=timeValue(read(input));};
  trigger.setAttribute('aria-expanded','false');
  trigger.setAttribute('aria-label',name+(input.hasAttribute('data-lt-duration-text')?' · '+L('选时长','Set duration'):dateTime?' · '+L('日期','Date'):''));
  const source=label||input;
  if(!source.parentNode)return;
  source.before(host);chips.append(trigger);if(clock)chips.append(clock);host.append(source,chips);
  if(!input.hasAttribute('data-lt-duration-text')){
    input.classList.add('lt-time-original');input.tabIndex=-1;input.setAttribute('aria-hidden','true');
    if(label){label.classList.add('lt-time-caption');label.addEventListener('click',e=>{if(e.target===input||input.disabled)return;e.preventDefault();trigger.click();});}
  }
  memo.set(input,{trigger,clock,labelChips});
  trigger.onclick=()=>{if(!input.disabled)launch(input,trigger,name,host,clock?'date':null);};
  if(clock)clock.onclick=()=>{if(!input.disabled)launch(input,clock,name,host,'time');};
  input.addEventListener('change',labelChips);labelChips();
}
function refresh(){
  if(open&&(!open.input.isConnected||open.input.closest('dialog:not([open])')))close();
  for(const input of document.querySelectorAll(selector)){
    attach(input);const item=memo.get(input);
    if(item){item.trigger.disabled=input.disabled;if(item.clock)item.clock.disabled=input.disabled;item.labelChips();}
  }
}
let queued=false;
function request(){if(queued)return;queued=true;requestAnimationFrame(()=>{queued=false;refresh();});}
refresh();
new MutationObserver(records=>{if(records.some(r=>r.type==='attributes'?r.target.matches(selector)||r.target.tagName==='DIALOG':Array.from(r.addedNodes).some(n=>n.nodeType===1&&(n.matches(selector)||n.querySelector(selector)))||Array.from(r.removedNodes).some(n=>n.nodeType===1&&n.contains(open?.input))))request();}).observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['value','min','max','disabled','open']});
document.addEventListener('click',e=>{if(open&&!e.target.closest('.lt-time-chips')&&!open.panel.contains(e.target)&&!open.trigger.contains(e.target)&&!e.target.closest('.lt-time-caption'))close();});
document.addEventListener('focusin',e=>{const item=memo.get(e.target);if(item&&e.target.classList.contains('lt-time-original'))item.trigger.focus();});
window.LifetimeTimeWheel={refresh};
})();
