import {test,after,before} from 'node:test';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
let browser;
before(async()=>{
 const options={headless:true};
 if(process.env.CHROMIUM_PATH)options.executablePath=process.env.CHROMIUM_PATH;
 else if(process.platform==='linux'){const binary=(await import('@sparticuz/chromium')).default;options.executablePath=await binary.executablePath();options.args=binary.args;}
 browser=await chromium.launch(options);console.log('Chromium',browser.version());
});
after(async()=>await browser?.close());
const url=pathToFileURL(resolve('dist/ime-command-guard.html')).href;
async function lab(mode='guarded', viewport={width:1280,height:900}){
 const page=await browser.newPage({viewport});
 await page.context().setOffline(true);
 await page.goto(url);
 if(mode==='buggy')await page.getByRole('button',{name:'Buggy control'}).click();
 const input=page.getByRole('textbox',{name:'Message'});
 await input.fill('draft');
 return {page,input};
}
async function count(page,id,n){ await page.waitForFunction(([id,n])=>document.querySelector('[data-testid="'+id+'"]').textContent===String(n),[id,n]);}
test('real keyboard plain Enter and Shift+Enter',async()=>{const {page,input}=await lab();try{await input.press('Shift+Enter');await count(page,'sent',0);assert.match(await input.inputValue(),/\n/);await input.press('Enter');await count(page,'sent',1);await input.press('Escape');await count(page,'dismissed',1);}finally{await page.close()}});
test('simulated Safari ordering guarded vs deliberately faulty control',async()=>{for(const mode of ['guarded','buggy']){const {page}=await lab(mode);try{await page.getByRole('button',{name:/Simulate Safari order/}).click();await count(page,'sent',mode==='guarded'?0:1);assert.match(await page.getByRole('table').innerText(),/229/);assert.match(await page.getByRole('table').innerText(),/Dispatched/);}finally{await page.close()}}});
test('synthetic stale composition followed by ordinary Escape guarded vs faulty',async()=>{for(const mode of ['guarded','buggy']){const {page}=await lab(mode);try{await page.getByRole('button',{name:'Simulate composition start'}).click();await page.getByRole('button',{name:'Remove editor'}).click();await page.getByRole('button',{name:'Simulate ordinary Escape'}).click();await count(page,'dismissed',mode==='guarded'?1:0);}finally{await page.close()}}});
test('Chromium CDP composition and browser keyboard Enter',async()=>{const {page,input}=await lab();try{await input.focus();const cdp=await page.context().newCDPSession(page);await cdp.send('Input.imeSetComposition',{text:'あ',selectionStart:1,selectionEnd:1});await page.keyboard.press('Enter');await count(page,'sent',0);const trace=await page.getByRole('table').innerText();console.log('CDP composition trace:',trace);assert.match(trace,/compositionstart/);assert.match(trace,/Enter\s+true/i);assert.match(trace,/IME owns key/);await cdp.send('Input.imeSetComposition',{text:'',selectionStart:0,selectionEnd:0});await input.fill('ordinary');await input.press('Enter');await count(page,'sent',1);}finally{await page.close()}});
test('Chromium CDP composition then removed editor; ordinary Escape still dismisses',async()=>{for(const mode of ['guarded','buggy']){const {page,input}=await lab(mode);try{await input.focus();const cdp=await page.context().newCDPSession(page);await cdp.send('Input.imeSetComposition',{text:'あ',selectionStart:1,selectionEnd:1});await page.getByRole('button',{name:'Remove editor'}).evaluate(el=>el.click());await page.keyboard.press('Escape');const trace=await page.getByRole('table').innerText();console.log(mode,'CDP removal trace:',trace);await count(page,'dismissed',mode==='guarded'?1:0);assert.match(trace,/Escape\s+false/i);assert.doesNotMatch(trace,/compositionend/);}finally{await page.close()}}});
test('offline file entry, desktop and mobile layouts',async()=>{for(const width of [1440,390,320]){const {page}=await lab('guarded',{width,height:900});try{assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);assert.equal(await page.title(),'IME Command Guard');assert.equal(await page.locator('textarea').count(),1);}finally{await page.close()}}});
