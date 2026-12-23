import React, {useRef,useState,useEffect} from 'react';
import {createRoot} from 'react-dom/client';
import {decide} from './guard';
import './style.css';
type Row={kind:string; key:string; composing:string; code:string; action:string; source:string};
function App(){
 const [mode,setMode]=useState<'guarded'|'buggy'>('guarded');
 const [rows,setRows]=useState<Row[]>([]);
 const [draft,setDraft]=useState('');
 const [sent,setSent]=useState<string[]>([]);
 const [open,setOpen]=useState(true);
 const [mounted,setMounted]=useState(true);
 const [dismissed,setDismissed]=useState(0);
 const ref=useRef(false), input=useRef<HTMLTextAreaElement>(null), region=useRef<HTMLElement>(null);
 useEffect(()=>{if(!mounted)region.current?.focus()},[mounted]);
 function log(e:Event,action:string){
 const key=e instanceof KeyboardEvent?e:null;
 setRows(r=>[...r.slice(-59),{kind:e.type,key:key?.key||'—',composing:key?String(key.isComposing):'—',code:key?String(key.keyCode):'—',action,source:e.isTrusted?'Browser':'Dispatched'}]);
 }
 function onKey(e:React.KeyboardEvent){
 const k=e.nativeEvent, action=decide(k,mode,ref.current);
 log(k,action);
 if(action==='send'){e.preventDefault(); const text=input.current?.value||''; if(text.trim()){setSent(s=>[...s,text]);setDraft('');}}
 if(action==='dismiss'){e.preventDefault();setOpen(false);setDismissed(d=>d+1);}
 }
 function dispatch(type:string, init:CompositionEventInit|KeyboardEventInit={},legacy?:number){
 const target=input.current||region.current;if(!target)return;
 const e=type.startsWith('composition')?new CompositionEvent(type,{bubbles:true,...init}):new KeyboardEvent(type,{bubbles:true,cancelable:true,...init});
 if(legacy!==undefined)Object.defineProperty(e,'keyCode',{value:legacy});target.dispatchEvent(e);
 }
 function safari(){dispatch('compositionstart',{data:'あ'});dispatch('compositionend',{data:'あ'});dispatch('keydown',{key:'Enter',isComposing:false},229);}
 function reset(){setRows([]);setDraft('');setSent([]);setDismissed(0);setOpen(true);setMounted(true);ref.current=false;}
 return <main><header><span className="badge">INTERACTION LAB / 01</span><h1>IME Command Guard</h1><p>When Enter means “confirm a character”, it must not mean “send a message”.</p><div className="note">Standalone reproduction of event-order hazards. Not a test of assistant-ui, Base UI, Safari or a native OS IME.</div></header>
 <section className="switch"><div><strong>Handler under test</strong><p>Switch to the faulty comparison to expose the regression.</p></div><div className="seg"><button aria-pressed={mode==='guarded'} onClick={()=>{reset();setMode('guarded')}}>Guarded</button><button aria-pressed={mode==='buggy'} onClick={()=>{reset();setMode('buggy')}}>Buggy control</button></div></section>
 <div className="grid"><section ref={region} tabIndex={0} onKeyDown={onKey} className="card"><div className="title"><h2>01 / Composer</h2><span className={open?'pill':'pill closed'}>{open?'Overlay open':'Overlay dismissed'}</span></div>
 {open&&mounted&&<textarea ref={input} aria-label="Message" value={draft} onChange={e=>setDraft(e.target.value)} onCompositionStart={e=>{ref.current=true;log(e.nativeEvent,'composition started')}} onCompositionEnd={e=>{ref.current=false;log(e.nativeEvent,'composition ended')}} placeholder="Type a message… 日本語 / فارسی" rows={4}/>}
 <p className="small">Enter sends · Shift+Enter inserts a newline · Escape dismisses</p>
 <div className="actions"><button onMouseDown={e=>e.preventDefault()} onClick={()=>setMounted(false)}>Remove editor</button><button onClick={()=>{setOpen(true);setMounted(true)}}>Reopen editor</button><button onClick={reset}>Reset lab</button></div>
 <div className="metrics"><div><b data-testid="sent">{sent.length}</b><span>Messages sent</span></div><div><b data-testid="dismissed">{dismissed}</b><span>Dismissals</span></div></div>
 {sent.length>0&&<div className="messages"><h3>Sent messages</h3>{sent.map((m,i)=><div key={i}>{m}</div>)}</div>}
 </section><section className="card"><h2>02 / Event fixtures</h2><p>These controls dispatch synthetic DOM events, not native OS keyboard input.</p><button className="primary" onClick={safari}>Simulate Safari order · code 229</button><button className="primary alt" onClick={()=>dispatch('compositionstart',{data:'あ'})}>Simulate composition start</button><button className="primary alt" onClick={()=>dispatch('keydown',{key:'Escape',isComposing:false},27)}>Simulate ordinary Escape</button>
 <div className="note">For a real browser check, type using your OS IME in the composer. The automated test drives Chromium through its DevTools IME endpoint. A browser-generated event is not proof of Safari or OS IME behavior.</div></section></div>
 <section className="card timeline"><div className="title"><h2>03 / Event timeline</h2><span>{rows.length} events</span></div><div className="scroll"><table><thead><tr>{['Event','Key','isComposing','keyCode','Source','Decision'].map(x=><th key={x}>{x}</th>)}</tr></thead><tbody>{rows.map((r,i)=><tr key={i}>{[r.kind,r.key,r.composing,r.code,r.source,r.action].map((x,j)=><td key={j}>{x}</td>)}</tr>)}</tbody></table>{!rows.length&&<p>No events yet. Type a message or run a fixture.</p>}</div></section>
 <footer>Guard decisions use the key event’s composition flag and legacy 229 fallback, not a stale lifetime ref. No tracking, network calls or external assets.</footer></main>
}
createRoot(document.getElementById('root')!).render(<App/>);
