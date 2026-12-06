// Regenerate the complete brand family from the two editable reference drawings.
import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import { createCanvas, loadImage, registerFont } from 'canvas';
import { createHash } from 'node:crypto';
const root=process.cwd(),dir=path.join(root,'public/brand');
const markSvg=await fs.readFile(path.join(dir,'house-tools.svg'),'utf8');
const emblemSvg=await fs.readFile(path.join(dir,'craft-community.svg'),'utf8');
const usePng=process.argv.includes('--from-png');
const inputApp=usePng?await fs.readFile(path.join(dir,'source/app-icon.png')):Buffer.from(markSvg);
const inputEmblem=usePng?await fs.readFile(path.join(dir,'source/emblem.png')):Buffer.from(emblemSvg);
const signature=createHash('sha256').update(inputApp).update(inputEmblem).update(await fs.readFile(new URL(import.meta.url),'utf8')).digest('hex').slice(0,10);
const release='identity-'+signature, dest=path.join(dir,release);
await fs.mkdir(dest,{recursive:true});
async function write(name,bytes,legacy=true){await fs.writeFile(path.join(dest,name),bytes);if(legacy)await fs.writeFile(path.join(dir,name),bytes)}
const mark=await sharp(inputApp).resize(920,920).png().toBuffer();
const emblem=await sharp(inputEmblem).resize(500,500,{fit:'contain',background:'#0000'}).png().toBuffer();
await write('emblem.png',emblem);await write('mark.png',mark,false);
function tile(size,mode){
 const mask=mode==='maskable',apple=mode==='apple';
 // The inner artwork is within the 80%-diameter maskable safe circle.
 const box=mask?73:apple?86:90;const x=(100-box)/2;
 const body=markSvg.replace(/^<svg[^>]*>/,'').replace(/<\/svg>\s*$/,'');
 return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 100 100"><defs><linearGradient id="porcelain" x1=".15" y1="0" x2=".62" y2="1"><stop stop-color="#fff"/><stop offset=".73" stop-color="#fffdfd"/><stop offset="1" stop-color="#fbe9ed"/></linearGradient><linearGradient id="edge" x2=".5" y2="1"><stop stop-color="#fff"/><stop offset=".7" stop-color="#f6f1f3"/><stop offset="1" stop-color="#e5dbe0"/></linearGradient></defs><rect x="0" y="0" width="100" height="100" rx="${mask||apple?0:22}" fill="url(#edge)"/><rect x="1.25" y="1.15" width="97.5" height="96.8" rx="${mask||apple?0:21.5}" fill="url(#porcelain)"/><svg x="${x}" y="${x-.4}" width="${box}" height="${box}" viewBox="175 145 920 920">${body}</svg></svg>`);
}
const pngs={};for(const [name,size,mode] of [['favicon-16',16,'normal'],['favicon-32',32,'normal'],['favicon-48',48,'normal'],['apple-touch-icon',180,'apple'],['icon-192',192,'normal'],['icon-512',512,'normal'],['icon-maskable-192',192,'maskable'],['icon-maskable-512',512,'maskable']]){
 const supplied = usePng ? await sharp(inputApp).trim({background:'#fff',threshold:12}).resize(mode==='maskable'?680:958,mode==='maskable'?680:958,{fit:'contain',background:'#fff'}).extend({top:mode==='maskable'?172:33,bottom:mode==='maskable'?172:33,left:mode==='maskable'?172:33,right:mode==='maskable'?172:33,background:'#fff'}).png().toBuffer() : tile(1024,mode);
 const raster=sharp(supplied).resize(size,size,{kernel:'lanczos3'});
 if(mode==='apple'||mode==='maskable')raster.flatten({background:'#fff'}).removeAlpha();
 const image=await raster.png().toBuffer();await write(name+'.png',image);pngs[name]=image;
}
// A real multi-size ICO for browsers & crawlers that request the conventional URL.
const frames=[16,32,48].map(size=>({size,bytes:pngs['favicon-'+size]}));
const head=Buffer.alloc(6+frames.length*16);head.writeUInt16LE(1,2);head.writeUInt16LE(frames.length,4);let pos=head.length;
frames.forEach(({size,bytes},i)=>{const o=6+i*16;head[o]=size;head[o+1]=size;head.writeUInt16LE(1,o+4);head.writeUInt16LE(32,o+6);head.writeUInt32LE(bytes.length,o+8);head.writeUInt32LE(pos,o+12);pos+=bytes.length});
await fs.writeFile(path.join(root,'public/favicon.ico'),Buffer.concat([head,...frames.map(f=>f.bytes)]));
registerFont(path.join(root,'public/fonts/ReemKufi.ttf'),{family:'Hirfati Kufi'});registerFont(path.join(root,'public/fonts/Tajawal-Bold.ttf'),{family:'Hirfati Tajawal'});
const logo=await loadImage(pngs['icon-192']);
for(const [name,color] of [['logo','#202224'],['logo-light','#ffffff']]){
 const c=createCanvas(465,164),ctx=c.getContext('2d');ctx.drawImage(logo,298,12,140,140);ctx.direction='rtl';ctx.textAlign='right';ctx.fillStyle=color;ctx.font='700 88px "Hirfati Kufi"';ctx.fillText('حِرفتي',276,105);ctx.font='24px "Hirfati Tajawal"';ctx.fillText('دليل الحرفيين في مصر',276,143);await write(name+'.png',c.toBuffer());
}
// A typographic, bilingual sharing card. Use the actual team emblem, not a mock artisan.
const c=createCanvas(1200,630),ctx=c.getContext('2d');ctx.fillStyle='#f9f7f2';ctx.fillRect(0,0,1200,630);
ctx.save();ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(505,0);ctx.lineTo(435,630);ctx.lineTo(0,630);ctx.clip();ctx.fillStyle='#eee9e1';ctx.fillRect(0,0,520,630);
ctx.strokeStyle='#dfd8ce';ctx.lineWidth=1;for(let x=8;x<535;x+=26){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,630);ctx.stroke()}for(let y=8;y<645;y+=26){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(535,y);ctx.stroke()}
ctx.drawImage(await loadImage(emblem),15,86,450,450);ctx.restore();ctx.strokeStyle='#cc1e2a';ctx.lineWidth=6;ctx.beginPath();ctx.moveTo(508,0);ctx.lineTo(438,630);ctx.stroke();
ctx.drawImage(logo,1042,39,106,106);ctx.direction='rtl';ctx.textAlign='right';ctx.fillStyle='#242426';ctx.font='bold 58px "Hirfati Kufi"';ctx.fillText('حِرفتي',1020,121);
ctx.fillStyle='#b81b27';ctx.font='27px "Hirfati Tajawal"';ctx.fillText('دليل أصحاب الحرف في مصر',1143,225);
ctx.font='bold 78px "Hirfati Tajawal"';ctx.fillStyle='#242426';ctx.fillText('لكل شغلانة،',1143,325);ctx.fillStyle='#cf202c';ctx.fillText('حرفيّها الصح.',1143,426);
ctx.fillStyle='#615f5c';ctx.font='28px "Hirfati Tajawal"';ctx.fillText('اكتشف أهل الصنعة في منطقتك.',1143,495);
ctx.fillStyle='#dcd7ce';ctx.fillRect(545,536,598,1);ctx.font='bold 16px sans-serif';ctx.textAlign='left';ctx.direction='ltr';ctx.fillStyle='#484849';ctx.fillText('HIRFATI   /   CRAFT DIRECTORY',546,582);
await write('og-image.png',c.toBuffer('image/png'));
const contract={version:signature,base:'/brand/'+release,appIcon:'/brand/'+release+'/icon-192.png',emblem:'/brand/'+release+'/emblem.png',share:'/brand/'+release+'/og-image.png'};
await fs.writeFile(path.join(root,'src/config/brand.json'),JSON.stringify(contract,null,2)+'\n');
const manifestFile=path.join(root,'public/manifest.webmanifest');const m=JSON.parse(await fs.readFile(manifestFile,'utf8'));m.icons=[['icon-192',192,'any'],['icon-512',512,'any'],['icon-maskable-192',192,'maskable'],['icon-maskable-512',512,'maskable']].map(([name,z,purpose])=>({src:`${contract.base}/${name}.png`,sizes:`${z}x${z}`,type:'image/png',purpose}));for(const sc of m.shortcuts||[])sc.icons=[{src:contract.appIcon,sizes:'192x192',type:'image/png'}];m.orientation='any';await fs.writeFile(manifestFile,JSON.stringify(m,null,2)+'\n');
const swFile=path.join(root,'public/sw.js');const sw=await fs.readFile(swFile,'utf8');await fs.writeFile(swFile,sw.replace(/const VERSION = "[^"]+";/,`const VERSION = "hirfati-${signature}";`));
console.log('Built reference artwork, 8 icons, ICO, both wordmarks, OG and manifest:',release);
