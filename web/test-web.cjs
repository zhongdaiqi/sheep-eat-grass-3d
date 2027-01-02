const { chromium } = require('playwright');
const fs = require('fs');
const http = require('http');
const path = require('path');
const root = path.resolve(__dirname, '..');
const server = http.createServer((req,res)=>{const p=path.join(root,decodeURIComponent(req.url.split('?')[0]));if(!p.startsWith(root)){res.writeHead(403).end();return;}fs.readFile(p,(e,b)=>{if(e){res.writeHead(404).end(String(e));return;}res.setHeader('Content-Type',p.endsWith('.js')?'text/javascript':p.endsWith('.html')?'text/html':'application/octet-stream');res.end(b);});});
(async()=>{await new Promise(r=>server.listen(4173,'127.0.0.1',r));let browser;try{
 browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-webgl','--ignore-gpu-blocklist']});
 const page=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:1});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 await page.goto('http://127.0.0.1:4173/web/index.html');await page.waitForTimeout(1800);
 const state=await page.evaluate(()=>{const c=document.querySelector('#game'),gl=c.getContext('webgl');if(!gl)return {webgl:false};const pixels=new Uint8Array(c.width*c.height*4);gl.readPixels(0,0,c.width,c.height,gl.RGBA,gl.UNSIGNED_BYTE,pixels);let nonClear=0;for(let i=0;i<pixels.length;i+=4){if(!(pixels[i]===148&&pixels[i+1]===207&&pixels[i+2]===230))nonClear++;}return {webgl:true,version:gl.getParameter(gl.VERSION),width:c.width,height:c.height,nonClear,modal:getComputedStyle(document.querySelector('#error')).display};});
 await page.screenshot({path:'web-preview.png',fullPage:true});
 if(!state.webgl||state.nonClear<100||state.modal!=='none'||errors.length)throw new Error('WebGL acceptance failed: '+JSON.stringify({state,errors}));
 await page.locator('[data-sheep="1"]').click();await page.waitForTimeout(300);
 console.log('PASS webgl render',JSON.stringify(state),'pointer selection dispatched');
 }finally{if(browser)await browser.close();server.close();}})().catch(e=>{console.error(e);process.exit(1)});
