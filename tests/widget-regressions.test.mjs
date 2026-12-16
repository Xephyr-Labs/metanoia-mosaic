import {test} from 'node:test';
import assert from 'node:assert/strict';
import {JSDOM} from 'jsdom';
import React,{act} from 'react';
import {createRoot} from 'react-dom/client';
import {mount} from '../packages/widget/dist/index.js';
import {OmniChatbot} from '../packages/react/src/index.js';
const dom=new JSDOM('<html><body></body></html>',{url:'http://lan.test/'});
for(const name of ['window','document','location','HTMLElement'])globalThis[name]=dom.window[name];
Object.defineProperty(dom.window.HTMLElement.prototype,'part',{get(){return {add(){}};}});
globalThis.matchMedia=()=>({matches:false});globalThis.CSS={supports:()=>true};globalThis.IS_REACT_ACT_ENVIRONMENT=true;
const config={branding:{name:'Mira',greeting:'Hello',theme:'light',placement:'bottom-right',width:380,height:650},capabilities:{suggestions:true}};
let posted=0,streamController;
function setup({pending=false}={}){document.body.replaceChildren();posted=0;globalThis.fetch=async(input,init={})=>{const url=String(input);if(url.endsWith('/config'))return Response.json(config);if(url.endsWith('/conversations'))return Response.json({conversation:{id:'chat'},conversations:[{id:'chat',title:'Chat'}]});if(url.endsWith('/messages')){posted++;return new Response(new ReadableStream({start(c){streamController=c;if(!pending){c.enqueue(new TextEncoder().encode('event: delta\ndata: {"text":"Answer"}\n\nevent: suggestions\ndata: {"prompts":["Next step?"]}\n\nevent: done\ndata: {}\n\n'));c.close();}}}));}return Response.json({messages:[{id:'a',role:'assistant',content:'Answer',status:'complete',suggestions:['Next step?']}]});};const host=document.createElement('div');document.body.append(host);return host;}
const tick=()=>new Promise(r=>setTimeout(r,0));
function send(host,text='Help'){const root=host.shadowRoot;root.querySelector('textarea').value=text;root.querySelector('form').dispatchEvent(new dom.window.Event('submit',{cancelable:true}));}
test('LAN send works without randomUUID',async()=>{const crypto=globalThis.crypto;Object.defineProperty(globalThis,'crypto',{configurable:true,value:{getRandomValues:crypto.getRandomValues.bind(crypto)}});const host=setup();const widget=mount(host,{endpoint:'/api'});try{await widget.ready;send(host);await tick();assert.equal(posted,1);assert.equal(host.shadowRoot.querySelector('.status').textContent,'Assistant response complete.');}finally{widget.destroy();Object.defineProperty(globalThis,'crypto',{configurable:true,value:crypto});}});
test('updates preserve draft and stream elements',async()=>{const host=setup({pending:true});const widget=mount(host,{endpoint:'/api'});try{await widget.ready;const area=host.shadowRoot.querySelector('textarea');area.value='Draft';widget.update({name:'New name'});assert.equal(host.shadowRoot.querySelector('textarea').value,'Draft');send(host);await tick();widget.update({theme:'dark'});streamController.enqueue(new TextEncoder().encode('event: delta\ndata: {"text":"Visible reply"}\n\nevent: done\ndata: {}\n\n'));streamController.close();await tick();assert.match(host.shadowRoot.querySelector('.messages').textContent,/Visible reply/);}finally{widget.destroy();}});
test('React parent renders preserve drafts',async()=>{const target=setup();const root=createRoot(target);try{await act(async()=>root.render(React.createElement(OmniChatbot,{endpoint:'/api',name:'Mira'})));const host=target.firstElementChild;host.shadowRoot.querySelector('textarea').value='Keep this draft';await act(async()=>root.render(React.createElement(OmniChatbot,{endpoint:'/api',name:'Mira'})));assert.equal(host.shadowRoot.querySelector('textarea').value,'Keep this draft');}finally{await act(async()=>root.unmount());}});
test('history restores suggestion buttons',async()=>{const host=setup();const widget=mount(host,{endpoint:'/api'});try{await widget.ready;send(host);await tick();host.shadowRoot.querySelector('.toolbar button').click();await tick();host.shadowRoot.querySelector('.action').click();await tick();const pill=host.shadowRoot.querySelector('.followups button');assert.equal(pill?.textContent,'Next step?');pill.click();assert.equal(host.shadowRoot.querySelector('textarea').value,'Next step?');}finally{widget.destroy();}});
test('first send persists the conversation and a remount resumes it',async()=>{
 const host=setup();let saved,created=0;
 const fetcher=globalThis.fetch;
 globalThis.fetch=async(input,init)=>{if(String(input).endsWith('/conversations')&&init?.method==='POST')created++;return fetcher(input,init);};
 const conversationStore={load:()=>saved,save:id=>{saved=id;},clear:()=>{saved=undefined;}};
 let widget=mount(host,{endpoint:'/api',conversationStore});
 try{await widget.ready;send(host);await tick();assert.equal(saved,'chat');widget.destroy();widget=mount(host,{endpoint:'/api',conversationStore});await widget.ready;await tick();send(host,'Continue');await tick();assert.equal(created,1);}finally{widget.destroy();}
});
test('locale and labels updates translate the composer while preserving its draft',async()=>{
 const host=setup();const widget=mount(host,{endpoint:'/api'});
 try{await widget.ready;const area=host.shadowRoot.querySelector('textarea');area.value='Draft';widget.update({locale:'ar',labels:{send:'إرسال',message:'رسالة',messagePlaceholder:'اكتب رسالة',useSuggestion:'استخدم الاقتراح'}});assert.equal(host.shadowRoot.querySelector('.send-button').textContent,'إرسال');assert.equal(area.placeholder,'اكتب رسالة');assert.equal(area.getAttribute('aria-label'),'رسالة');assert.equal(area.value,'Draft');assert.equal(host.lang,'ar');assert.equal(host.shadowRoot.querySelector('.panel').dir,'rtl');}finally{widget.destroy();}
});
test('desktop placements match the CSS rules that anchor panel and launcher',async()=>{
 const host=setup();const widget=mount(host,{endpoint:'/api'});const style=document.createElement('style');
 try{await widget.ready;style.textContent=host.shadowRoot.querySelector('style').textContent;document.head.append(style);
  for(const [placement,edge] of [['bottom-right','right'],['bottom-left','left']]){
   widget.update({placement});
   for(const selector of ['.panel','.launcher']){
    const element=host.shadowRoot.querySelector(selector);
    const anchors=Array.from(style.sheet.cssRules).filter(rule=>rule.selectorText&&element.matches(rule.selectorText)).map(rule=>rule.style.getPropertyValue(edge)).filter(Boolean);
    assert.equal(anchors.at(-1),'24px',`${placement} must supply a ${edge} anchor for ${selector}`);
   }
  }
 }finally{style.remove();widget.destroy();}
});
test('welcome branding updates change greeting and prompts without losing the draft',async()=>{
 const host=setup();const widget=mount(host,{endpoint:'/api'});
 try{await widget.ready;const area=host.shadowRoot.querySelector('textarea');area.value='Draft';widget.update({greeting:'Welcome to the new product',suggestedPrompts:['Plan my week']});assert.match(host.shadowRoot.querySelector('.messages').textContent,/Welcome to the new product/);assert.equal(area.value,'Draft');const pill=host.shadowRoot.querySelector('.prompts button');assert.equal(pill.textContent,'Plan my week');pill.click();assert.equal(area.value,'Plan my week');}finally{widget.destroy();}
});
test('suggestion generation status uses the configured localized label',async()=>{
 const host=setup({pending:true});const widget=mount(host,{endpoint:'/api',labels:{nextSteps:'Buscando próximos pasos…'}});
 try{await widget.ready;send(host);await tick();streamController.enqueue(new TextEncoder().encode('event: status\ndata: {"code":"suggestions","message":"Finding useful next steps…"}\n\n'));await tick();assert.equal(host.shadowRoot.querySelector('.status').textContent,'Buscando próximos pasos…');}finally{streamController.close();await tick();widget.destroy();}
});
test('a rejected preference save is shown as failure rather than saved',async()=>{
 const host=setup();const fetcher=globalThis.fetch;
 globalThis.fetch=async(input,init)=>String(input).endsWith('/preferences')?Response.json(init?.method==='PUT'?{error:{message:'Expired token'}}:{preferences:{}},{status:init?.method==='PUT'?401:200}):fetcher(input,init);
 const widget=mount(host,{endpoint:'/api'});
 try{await widget.ready;host.shadowRoot.querySelectorAll('.toolbar button')[3].click();await tick();const save=host.shadowRoot.querySelectorAll('.settings .action')[0];save.click();await tick();assert.equal(host.shadowRoot.querySelector('.settings .field-error')?.textContent,'Unable to save. Try again.');assert.equal(save.textContent,'Save preferences');}finally{widget.destroy();}
});
test('a rejected memory deletion keeps the memory visible',async()=>{
 const host=setup();const fetcher=globalThis.fetch;
 globalThis.fetch=async(input,init)=>String(input).endsWith('/memories')?Response.json({memories:[{id:'memory',content:'Important detail'}]}):init?.method==='DELETE'?Response.json({error:{message:'Expired token'}},{status:401}):fetcher(input,init);
 const widget=mount(host,{endpoint:'/api'});
 try{await widget.ready;host.shadowRoot.querySelectorAll('.toolbar button')[3].click();await tick();const row=host.shadowRoot.querySelector('.memory');row.querySelectorAll('button')[1].click();await tick();assert.equal(row.isConnected,true);assert.equal(row.querySelector('.field-error')?.textContent,'Unable to remove. Try again.');}finally{widget.destroy();}
});
test('a stream that ends without done or error is reported as interrupted',async()=>{
 const host=setup({pending:true});const widget=mount(host,{endpoint:'/api'});
 try{await widget.ready;send(host);await tick();streamController.enqueue(new TextEncoder().encode('event: delta\ndata: {"text":"Partial"}\n\n'));streamController.close();await tick();await tick();assert.equal(host.shadowRoot.querySelector('.status').textContent,'The response was interrupted.');}finally{widget.destroy();}
});
test('history and settings views keep a close control',async()=>{
 const host=setup();const widget=mount(host,{endpoint:'/api'});
 try{await widget.ready;widget.open();host.shadowRoot.querySelector('.toolbar button').click();await tick();await tick();const close=host.shadowRoot.querySelector('.head button');assert.ok(close);close.click();assert.ok(host.shadowRoot.querySelector('.panel').classList.contains('hidden'));}finally{widget.destroy();}
});
test('assistant Markdown renders as safe DOM nodes',async()=>{
 const host=setup({pending:true});const widget=mount(host,{endpoint:'/api'});
 try{await widget.ready;send(host);await tick();
  const reply=JSON.stringify({text:'Steps:\n\n1. Open **Settings**\n2. Click `Invite`\n\nSee [docs](https://example.com) <img src=x onerror=alert(1)>'});
  streamController.enqueue(new TextEncoder().encode(`event: delta\ndata: ${reply}\n\nevent: done\ndata: {}\n\n`));streamController.close();await tick();await tick();
  const answer=host.shadowRoot.querySelector('.msg.rich');
  assert.equal(answer.querySelectorAll('ol li').length,2);assert.equal(answer.querySelector('strong').textContent,'Settings');assert.equal(answer.querySelector('code').textContent,'Invite');
  assert.equal(answer.querySelector('a').getAttribute('href'),'https://example.com');assert.equal(answer.querySelector('img'),null);assert.match(answer.textContent,/<img src=x/);
 }finally{widget.destroy();}
});
test('send becomes stop while streaming and stopping keeps the partial reply',async()=>{
 const host=setup({pending:true});const widget=mount(host,{endpoint:'/api'});
 try{await widget.ready;send(host);await tick();const button=host.shadowRoot.querySelector('.send-button');assert.equal(button.textContent,'Stop');
  streamController.enqueue(new TextEncoder().encode('event: delta\ndata: {"text":"Partial"}\n\n'));await tick();
  host.shadowRoot.querySelector('form').dispatchEvent(new dom.window.Event('submit',{cancelable:true}));await tick();await tick();
  assert.equal(host.shadowRoot.querySelector('.status').textContent,'Response stopped.');assert.match(host.shadowRoot.querySelector('.msg.rich:last-of-type')?.textContent??host.shadowRoot.querySelector('.messages').textContent,/Partial/);assert.equal(button.textContent,'Send');
 }finally{widget.destroy();}
});
test('a failed send restores the draft and offers retry',async()=>{
 const host=setup();const fetcher=globalThis.fetch;let fail=true;
 globalThis.fetch=async(input,init)=>String(input).endsWith('/messages')&&fail?Response.json({error:{message:'down'}},{status:502}):fetcher(input,init);
 const widget=mount(host,{endpoint:'/api'});
 try{await widget.ready;send(host,'Where are invoices?');await tick();await tick();const root=host.shadowRoot;
  assert.equal(root.querySelector('textarea').value,'Where are invoices?');assert.ok(root.querySelector('.msg.user.failed'));assert.equal(root.querySelectorAll('.msg.rich').length,0);assert.ok(root.querySelector('.status').classList.contains('error'));
  fail=false;root.querySelector('.failed-note button').click();await tick();await tick();
  assert.equal(root.querySelector('.msg.user.failed'),null);assert.equal(root.querySelectorAll('.msg.user').length,1);
 }finally{widget.destroy();}
});
test('accentText sets the text color on accent surfaces (dark themes need dark text on a light accent)',async()=>{
 const host=setup();const widget=mount(host,{endpoint:'/api',colors:{accent:'#a5b4fc',accentText:'#1e1b4b'}});
 try{
  await widget.ready;
  const hostEl=host.shadowRoot.host??host;
  const values=[...host.shadowRoot.querySelectorAll('*'),hostEl,host].map(e=>e.style?.getPropertyValue('--omni-on-accent')).filter(Boolean);
  assert.ok(values.includes('#1e1b4b'),`--omni-on-accent not set: ${values}`);
  const css=[...host.shadowRoot.querySelectorAll('style')].map(s=>s.textContent).join('');
  assert.doesNotMatch(css,/color:#fff[;}]/);
 }finally{widget.destroy();}
});
test('on a phone the panel is a full-screen sheet: page scroll locked while open, no keyboard pop, 16px fields',async()=>{
 const host=setup();const media=globalThis.matchMedia;globalThis.matchMedia=q=>({matches:/max-width:520px/.test(q)});
 const widget=mount(host,{endpoint:'/api'});
 try{await widget.ready;const root=host.shadowRoot;
  document.documentElement.style.overflow='auto';
  widget.open();
  assert.equal(document.documentElement.style.overflow,'hidden');
  assert.notEqual(root.activeElement,root.querySelector('textarea'),'focusing the field on open pops the keyboard over the sheet');
  widget.close();
  assert.equal(document.documentElement.style.overflow,'auto');
  const css=root.querySelector('style').textContent;const phone=css.slice(css.indexOf('@media(max-width:520px)'));
  assert.match(phone,/\.panel\{inset:0;/);
  assert.match(phone,/textarea[^{]*\{font-size:16px\}/,'under 16px iOS zooms the page on focus');
 }finally{widget.destroy();globalThis.matchMedia=media;document.documentElement.style.overflow='';}
});
test("on a phone, tapping a link in a reply closes the sheet so the page it opens is visible",async()=>{
 const host=setup();const media=globalThis.matchMedia;globalThis.matchMedia=q=>({matches:/max-width:520px/.test(q)});
 const fetcher=globalThis.fetch;globalThis.fetch=async(input,init)=>String(input).endsWith("/messages")?new Response(new ReadableStream({start(c){c.enqueue(new TextEncoder().encode("event: delta\ndata: {\"text\":\"[Go](https://app.test/x)\"}\n\nevent: done\ndata: {}\n\n"));c.close();}})):fetcher(input,init);
 const widget=mount(host,{endpoint:"/api"});
 try{await widget.ready;widget.open();send(host);await tick();await tick();
  const link=host.shadowRoot.querySelector(".msg a");link.addEventListener("click",e=>e.preventDefault());link.click();
  assert.ok(host.shadowRoot.querySelector(".panel").classList.contains("hidden"));
 }finally{widget.destroy();globalThis.matchMedia=media;}
});
test('React: onAction reaches the widget and a ref exposes send',async()=>{const target=setup();const root=createRoot(target);const ref=React.createRef();
 try{await act(async()=>root.render(React.createElement(OmniChatbot,{endpoint:'/api',ref,onAction:()=>{}})));await act(async()=>{await tick();await tick();});
  assert.equal(typeof ref.current?.send,'function');assert.equal(ref.current.send('from host'),true);await act(async()=>{await tick();await tick();});assert.ok(posted>=1);
 }finally{await act(async()=>root.unmount());}});
test('React: a ref opens and closes the panel',async()=>{const target=setup();const root=createRoot(target);const ref=React.createRef();
 try{await act(async()=>root.render(React.createElement(OmniChatbot,{endpoint:'/api',ref})));await act(async()=>{await tick();await tick();});
  const panel=()=>target.firstElementChild.shadowRoot.querySelector('.panel');
  await act(async()=>{ref.current.open();await tick();});assert.ok(!panel().classList.contains('hidden'));
  await act(async()=>{ref.current.close();await tick();});assert.ok(panel().classList.contains('hidden'));
 }finally{await act(async()=>root.unmount());}});
test('streaming follows the bottom only while the reader is there',async()=>{const host=setup({pending:true});const widget=mount(host,{endpoint:'/api'});
 try{await widget.ready;const list=host.shadowRoot.querySelector('.messages');let top=0;
  Object.defineProperty(list,'scrollHeight',{configurable:true,get:()=>1000});Object.defineProperty(list,'clientHeight',{configurable:true,get:()=>200});Object.defineProperty(list,'scrollTop',{configurable:true,get:()=>top,set:v=>{top=v;}});
  const chunk=text=>{streamController.enqueue(new TextEncoder().encode(`event: delta\ndata: {"text":"${text}"}\n\n`));return tick();};
  send(host);await tick();assert.equal(top,1000,'sending jumps to the bottom');
  top=300;await chunk('one');assert.equal(top,300,'scrolled up: a chunk leaves the view alone');
  top=770;await chunk('two');assert.equal(top,1000,'within 40px of the bottom: a chunk follows');
  streamController.close();await tick();
 }finally{widget.destroy();}});

test('starters fill a draft, Back preserves it, and only the latest suggestions remain',async()=>{
 const host=setup(),widget=mount(host,{endpoint:'/api',suggestedPrompts:['Start here']});
 try{
  await widget.ready;
  const root=host.shadowRoot;
  root.querySelector('.prompts button').click();
  assert.equal(posted,0);
  root.querySelector('.toolbar button').click();await tick();
  root.querySelector('.back').click();
  assert.equal(root.querySelector('textarea').value,'Start here');
  send(host);await tick();
  assert.doesNotMatch(root.querySelector('.messages').textContent,/Start here/);
  send(host,'Again');await tick();
  assert.equal(root.querySelectorAll('.prompts button').length,1);
  root.querySelector('.toolbar button').click();await tick();
  assert.equal(root.querySelector('.row button').getAttribute('aria-current'),'true');
 }finally{widget.destroy();}
});

test('an empty saved conversation offers starters again',async()=>{
 const host=setup(),base=globalThis.fetch;
 globalThis.fetch=(url,init)=>String(url).endsWith('/chat')?Response.json({messages:[]}):base(url,init);
 const widget=mount(host,{endpoint:'/api',suggestedPrompts:['Start here']});
 try{
  await widget.ready;
  host.shadowRoot.querySelectorAll('.toolbar button')[2].click();await tick();
  assert.equal(host.shadowRoot.querySelector('.prompts button')?.textContent,'Start here');
 }finally{widget.destroy();}
});

test('the open phone sheet follows keyboard height and stops listening on close',async()=>{
 const host=setup(),viewport=new window.EventTarget();
 Object.assign(viewport,{height:720,offsetTop:0,scale:1});
 const original=window.visualViewport;
 window.visualViewport=viewport;
 const widget=mount(host,{endpoint:'/api'});
 try{
  await widget.ready;widget.open();
  const panel=host.shadowRoot.querySelector('.panel');
  viewport.height=360;viewport.offsetTop=30;
  viewport.dispatchEvent(new window.Event('resize'));
  assert.equal(panel.style.getPropertyValue('--sheet-height'),'360px');
  assert.equal(panel.style.getPropertyValue('--sheet-top'),'30px');
  widget.close();viewport.height=720;viewport.dispatchEvent(new window.Event('resize'));
  assert.equal(panel.style.getPropertyValue('--sheet-height'),'360px');
 }finally{widget.destroy();window.visualViewport=original;}
});
