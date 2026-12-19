// The hosted booking page (/book/:slug), also shown inside workshops' own sites by embed.js.
// Plain HTML and script so it loads fast, and so each workshop's page can carry its own
// "who may embed me" header. Everything from the workshop or customer is set as text, never HTML.

const css = `
*{box-sizing:border-box}html,body{margin:0;padding:0;background:#fff;color:#1b1b1f}
body{--p:#d61500;--pt:#fff;--a:#150402;--r:12px;font-family:system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;font-size:16px;line-height:1.45}
body.serif{font-family:Georgia,'Times New Roman',serif}body.rounded-font{font-family:ui-rounded,'SF Pro Rounded',Nunito,system-ui,sans-serif}
main{max-width:560px;margin:0 auto;padding:20px 16px 28px}
header{text-align:center;margin-bottom:18px}header img{max-height:56px;max-width:200px;object-fit:contain}
h1{font-size:1.45rem;margin:10px 0 4px;color:var(--a)}h2{font-size:1.1rem;margin:0 0 12px;color:var(--a)}
p.sub{margin:0;color:#55555f}
.bar{display:flex;gap:4px;margin:0 0 18px}.bar i{flex:1;height:4px;border-radius:2px;background:#e4e4ea}.bar i.on{background:var(--p)}
label{display:block;font-size:.85rem;font-weight:600;margin:0 0 4px}
input,textarea{width:100%;font:inherit;padding:11px 12px;border:1px solid #8a8a94;border-radius:var(--r);margin:0 0 14px;background:#fff;color:inherit}
textarea{border-radius:min(var(--r),14px)}
:focus-visible{outline:3px solid var(--p);outline-offset:2px}
button{font:inherit;font-weight:700;cursor:pointer;border-radius:var(--r);padding:12px 18px;border:2px solid var(--p);background:var(--p);color:var(--pt)}
button.plain{background:#fff;color:#1b1b1f;border-color:#8a8a94}button:disabled{opacity:.45;cursor:default}
.row{display:flex;gap:10px;justify-content:space-between;margin-top:8px}.row button:only-child{margin-left:auto}
.choice{display:flex;gap:10px;align-items:flex-start;border:1px solid #c9c9d1;border-radius:min(var(--r),14px);padding:12px;margin:0 0 8px;font-weight:400;font-size:1rem;cursor:pointer}
.choice input{width:auto;margin:3px 0 0;accent-color:var(--p)}.choice span{flex:1}.choice b{white-space:nowrap}.choice small{display:block;color:#55555f}
.chips{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 16px}
.chips button{padding:9px 12px;font-weight:600;background:#fff;color:#1b1b1f;border-color:#c9c9d1}
.chips button[aria-pressed=true]{background:var(--p);color:var(--pt);border-color:var(--p)}
.note{background:#f4f4f7;border-radius:min(var(--r),14px);padding:12px;margin:0 0 14px;font-size:.92rem}
.error{color:#a40000;font-weight:600;margin:0 0 10px;min-height:1.2em}
.hp{position:absolute;left:-9999px}
footer{text-align:center;font-size:.78rem;color:#55555f;margin-top:20px}footer a{color:inherit}
`;

const script = `
(function(){
var slug=document.body.dataset.slug, preview=/[?&]preview=1/.test(location.search), app=document.getElementById('app');
var cfg=null, step=0, st={rego:'',make:'',model:'',year:'',services:[],notes:'',date:'',time:'',name:'',phone:'',email:'',business:false,reference:'',website:'',turnstile:''};
function el(tag,attrs,kids){var n=document.createElement(tag);for(var k in attrs||{}){var v=attrs[k];if(v===false||v==null)continue;
  if(k==='text')n.textContent=v;else if(k.slice(0,2)==='on')n.addEventListener(k.slice(2),v);else n.setAttribute(k,v===true?'':v);}
  (kids||[]).forEach(function(c){if(c)n.appendChild(typeof c==='string'?document.createTextNode(c):c);});return n;}
var money=function(c){return '$'+(c/100).toLocaleString('en-NZ',{minimumFractionDigits:2,maximumFractionDigits:2});};
var height=function(){if(parent!==window)parent.postMessage({type:'torqued:height',height:Math.ceil(document.documentElement.getBoundingClientRect().height)},'*');};
function theme(){var b=document.body;b.style.setProperty('--p',cfg.primary);b.style.setProperty('--pt',cfg.primaryText);b.style.setProperty('--a',cfg.accent);
  b.style.setProperty('--r',{square:'2px',rounded:'12px',pill:'999px'}[cfg.corners]||'12px');
  b.className=cfg.font==='serif'?'serif':cfg.font==='rounded'?'rounded-font':'';}
function field(label,key,attrs){var id='f-'+key;var i=el(attrs&&attrs.area?'textarea':'input',Object.assign({id:id,oninput:function(){st[key]=i.value;}},attrs||{},{area:false}));i.value=st[key];return el('div',{},[el('label',{for:id,text:label}),i]);}
var err=el('p',{class:'error',role:'alert'});
function fail(m){err.textContent=m;height();}
function nav(next,label){return el('div',{class:'row'},[step>0&&el('button',{type:'button',class:'plain',onclick:function(){go(step-1);}},['Back']),
  el('button',{type:'submit'},[label||'Next'])]);}
function go(n){step=n;err.textContent='';draw();var h=app.querySelector('h2');if(h){h.setAttribute('tabindex','-1');h.focus({preventScroll:true});}}
var steps=[
 function(){return {title:'Your car',body:[field('Number plate','rego',{maxlength:8,autocomplete:'off',required:true,style:'text-transform:uppercase'}),
   field('Make','make',{maxlength:40,placeholder:'e.g. Toyota',required:true}),field('Model','model',{maxlength:40,required:true,placeholder:'e.g. Corolla'}),field('Year','year',{maxlength:4,inputmode:'numeric'})],
   next:function(){st.rego=st.rego.toUpperCase().replace(/[^A-Z0-9]/g,'');if(!/^[A-Z0-9]{1,6}$/.test(st.rego))return fail('Enter your number plate.');if(!st.make.trim()||!st.model.trim())return fail('Enter your car’s make and model.');go(1);}};},
 function(){var list=cfg.services.map(function(s){var box=el('input',{type:'checkbox',checked:st.services.indexOf(s.id)>=0,onchange:function(){
     st.services=box.checked?st.services.concat(s.id):st.services.filter(function(x){return x!==s.id;});total();}});
     return el('label',{class:'choice'},[box,el('span',{},[s.name,s.description&&el('small',{text:s.description})]),cfg.showPrices&&el('b',{text:s.priceCents!=null?money(s.priceCents):'Quote on inspection'})]);});
   var sum=el('p',{class:'note','aria-live':'polite'});
   function total(){var picked=cfg.services.filter(function(s){return st.services.indexOf(s.id)>=0;});
     var all=picked.length&&picked.every(function(s){return s.priceCents!=null;});
     sum.textContent=!picked.length?'Choose at least one service.':!cfg.showPrices?picked.length+' selected.':all?'Price: '+money(picked.reduce(function(t,s){return t+s.priceCents;},0))+' incl. GST':'The workshop will quote after looking at your car.';}
   total();
   return {title:'What do you need?',body:list.concat([sum,field('Anything else we should know?','notes',{area:true,rows:3,maxlength:600})]),
   next:function(){if(cfg.services.length&&!st.services.length)return fail('Choose at least one service.');if(!cfg.services.length&&!st.notes.trim())return fail('Tell us what you need.');go(2);}};},
 function(){var days=el('div',{class:'chips',role:'group','aria-label':'Day'},cfg.days.map(function(d){return el('button',{type:'button','aria-pressed':String(st.date===d.date),onclick:function(){st.date=d.date;st.time='';draw();}},[d.label]);}));
   var day=cfg.days.filter(function(d){return d.date===st.date;})[0];
   var times=day&&el('div',{class:'chips',role:'group','aria-label':'Drop-off time'},day.times.map(function(t){return el('button',{type:'button','aria-pressed':String(st.time===t),onclick:function(){st.time=t;draw();}},[t]);}));
   return {title:'When can you drop it off?',body:[cfg.days.length?days:el('p',{class:'note',text:'No online times are free right now. Please contact the workshop.'}),times],
   next:function(){if(!st.date||!st.time)return fail('Choose a day and a time.');go(3);}};},
 function(){var biz=el('input',{type:'checkbox',checked:st.business,onchange:function(){st.business=biz.checked;draw();}});
   return {title:'Your details',body:[field('Your name','name',{maxlength:80,autocomplete:'name',required:true}),field('Mobile','phone',{maxlength:30,type:'tel',autocomplete:'tel',required:true}),
     field('Email (for your confirmation)','email',{maxlength:120,type:'email',autocomplete:'email'}),
     el('label',{class:'choice'},[biz,el('span',{text:'Booking for a business'})]),st.business&&field('PO or reference (optional)','reference',{maxlength:60}),
     el('input',{class:'hp',tabindex:'-1','aria-hidden':'true',autocomplete:'off',name:'website',oninput:function(e){st.website=e.target.value;}}),cfg.turnstileKey&&el('div',{id:'ts'})],
   label:st.business?'Book':'Next',next:function(){if(!st.name.trim()||st.phone.replace(/\\D/g,'').length<7)return fail('Enter your name and mobile number.');if(st.business)return submit();go(4);}};},
 function(){return {title:'Payment',body:[el('p',{class:'note',text:'Pay at the workshop when you collect your car. Nothing to pay now.'})],label:'Confirm booking',next:submit};}
];
function submit(){if(preview)return fail('This is a preview, so nothing is booked.');var b=app.querySelector('button[type=submit]');b.disabled=true;
  fetch('/api/widget/'+slug+'/book',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(st)}).then(function(r){return r.json().then(function(d){return {ok:r.ok,d:d};});}).then(function(x){
    if(!x.ok){b.disabled=false;if(x.d.gone){st.time='';load(function(){go(2);fail(x.d.error);});return;}return fail(x.d.error||'Could not book. Please try again.');}
    app.replaceChildren(header(),el('h2',{tabindex:'-1',text:'Booking sent'}),el('p',{class:'note',text:x.d.message}),footer());app.querySelector('h2').focus({preventScroll:true});height();
  }).catch(function(){b.disabled=false;fail('Could not connect. Please try again.');});}
function header(){return el('header',{},[cfg.logo&&el('img',{src:cfg.logo,alt:cfg.name+' logo'}),el('h1',{text:cfg.headline}),el('p',{class:'sub',text:cfg.subheadline})]);}
function footer(){return el('footer',{},[cfg.badge&&el('a',{href:location.origin,target:'_blank',rel:'noopener'},['Powered by Torqued'])]);}
function draw(){theme();var s=steps[step]();
  var form=el('form',{novalidate:true,onsubmit:function(e){e.preventDefault();err.textContent='';s.next();}},[el('h2',{text:s.title})].concat(s.body,[err,nav(s.next,s.label)]));
  app.replaceChildren(header(),el('div',{class:'bar','aria-hidden':'true'},steps.map(function(_,i){return el('i',{class:i<=step?'on':''});})),form,footer());
  if(step===0){var r=app.querySelector('#f-rego');r.addEventListener('change',lookup);}
  if(step===3&&cfg.turnstileKey&&window.turnstile)window.turnstile.render('#ts',{sitekey:cfg.turnstileKey,callback:function(t){st.turnstile=t;}});
  height();}
function lookup(){var p=st.rego.toUpperCase().replace(/[^A-Z0-9]/g,'');if(!p||preview)return;
  fetch('/api/vehicles/'+p).then(function(r){return r.ok?r.json():null;}).then(function(v){if(!v||!v.make)return;['make','model','year'].forEach(function(k){if(!st[k]&&v[k]){st[k]=String(v[k]);var i=document.getElementById('f-'+k);if(i)i.value=st[k];}});}).catch(function(){});}
function load(then){fetch('/api/widget/'+slug).then(function(r){return r.ok?r.json():null;}).then(function(c){
    if(!c){app.replaceChildren(el('p',{class:'note',text:'Online booking isn’t available for this workshop right now.'}));height();return;}
    cfg=c;document.title='Book with '+c.name;then();}).catch(function(){app.replaceChildren(el('p',{class:'note',text:'Could not load. Please refresh.'}));});}
addEventListener('resize',height);
if(preview){addEventListener('message',function(e){if(e.origin!==location.origin||!e.data||e.data.type!=='torqued:preview')return;cfg=e.data.config;draw();});
  if(parent!==window)parent.postMessage({type:'torqued:preview-ready'},location.origin);}
else load(draw);
})();
`;

export function bookingPage(slug: string, nonce: string, turnstile: boolean): string {
  return `<!doctype html><html lang="en-NZ"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="description" content="Book your car in online."><title>Book online</title><style nonce="${nonce}">${css}</style>
${turnstile ? `<script src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit" async defer nonce="${nonce}"></script>` : ''}</head>
<body data-slug="${slug}"><main id="app" aria-live="off"><p class="note">Loading…</p></main><script nonce="${nonce}">${script}</script></body></html>`;
}
