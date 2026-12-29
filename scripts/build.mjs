import fs from 'node:fs'
const read=p=>fs.readFileSync(p,'utf8')
const write=(p,s)=>fs.writeFileSync(p,s)
const base='https://github.com/Anan-up',blog='https://anan666.cn'
const old=read('README.md')
async function get(url,options={}){
 const r=await fetch(url,{signal:AbortSignal.timeout(20000),...options})
 if(!r.ok)throw Error(url+' '+r.status)
 return r
}
const headers=process.env.GH_TOKEN?{Authorization:'Bearer '+process.env.GH_TOKEN}:{}
const repos=(await (await get('https://api.github.com/users/Anan-up/repos?type=owner&per_page=100',{headers})).json()).filter(r=>!r.private&&!r.fork&&r.name!=='Anan-up')
const stars=repos.reduce((n,r)=>n+r.stargazers_count,0)
const langs={}
for(const r of repos)if(r.language)langs[r.language]=(langs[r.language]||0)+1
const languages=Object.entries(langs).sort((a,b)=>b[1]-a[1])
const now=new Date(process.env.PREVIEW_DATE||Date.now()),today=now.toISOString().slice(0,10),day=Math.floor(Date.parse(today)/86400000)
const joined='2025-08-03',age=day-Date.parse(joined)/86400000
const history=new Map()
function parseCalendar(html){
 const counts=Object.fromEntries([...html.matchAll(/for="(contribution-day-component-[\d-]+)"[^>]*>(No|[\d,]+) contributions? on/gi)].map(m=>[m[1],Number(m[2].replaceAll(',',''))||0]))
 for(const m of html.matchAll(/data-date="([\d-]+)" id="(contribution-day-component-[\d-]+)"/g)){
 if(m[1]>=joined&&m[1]<=today&&counts[m[2]]!=null)history.set(m[1],counts[m[2]])
 }
}
const url='https://github.com/users/Anan-up/contributions'
for(let y=2025;y<=now.getUTCFullYear();y++){
 try{parseCalendar(await (await get(url+'?from='+y+'-01-01&to='+y+'-12-31',{headers:{'Accept-Language':'en'}})).text())}catch{console.warn('Missing year',y)}
}
parseCalendar(await (await get(url,{headers:{'Accept-Language':'en'}})).text())
const all=[...history].sort(),days=all.slice(-30)
if(days.length!==30)throw Error('Calendar unavailable')
let run=0,longest=0,prev=0
for(const [date,n] of all){
 const time=Date.parse(date)
 if(date===today&&!n)break
 run=n?(time-prev===86400000?run+1:1):0
 longest=Math.max(run,longest)
 prev=time
}
const complete=all.length===age+1
console.log(today,age,all.length,run,longest)

let commits
if(process.env.GH_TOKEN){
 try{
 const query='{user(login:"Anan-up"){contributionsCollection{totalCommitContributions}}}'
 const result=await (await get('https://api.github.com/graphql',{method:'POST',headers,body:JSON.stringify({query})})).json()
 commits=result.data.user.contributionsCollection.totalCommitContributions
 }catch{console.warn('Using contribution totals')}
}
const total=days.reduce((s,d)=>s+d[1],0),peak=Math.max(1,...days.map(d=>d[1]))
const escape=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;')
const txt=(x,y,t,size=17,c='#cfe6ff',bold=500)=>`<text x="${x}" y="${y}" font-family="Verdana,sans-serif" font-weight="${bold}" font-size="${size}" fill="${c}">${t}</text>`
let svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 880 354"><defs><linearGradient id="sea" x2="1" y2="1"><stop stop-color="#152942"/><stop offset="1" stop-color="#254b72"/></linearGradient><linearGradient id="tide" x2="0" y2="1"><stop stop-color="#79d5ff" stop-opacity=".45"/><stop offset="1" stop-color="#79d5ff" stop-opacity="0"/></linearGradient></defs><rect width="880" height="354" rx="22" fill="url(#sea)"/><path d="M430 26V144M30 166H850" stroke="#507094"/>'
svg+=txt(32,39,'GITHUB   /   PUBLIC WORK',14,'#ffda96',700)+txt(460,39,'PRIMARY LANGUAGES   /   REPOS',14,'#ffda96',700)
;[[repos.length,'Projects'],[stars,'Stars'],[commits??total,commits==null?'Activity · 30d':'Commits · 1y']].forEach(([n,l],i)=>svg+=txt(32+i*124,103,n,35,'#fff',700)+txt(32+i*124,132,l,15))
languages.slice(0,3).forEach(([name,n],i)=>{
 const y=72+i*30
 svg+=txt(460,y,escape(name),15)+`<rect x="585" y="${y-11}" width="220" height="10" rx="5" fill="#132b48"/><rect x="585" y="${y-11}" width="${220*n/repos.length}" height="10" rx="5" fill="${['#8ed8ff','#ffda96','#b6afff'][i]}"/>`+txt(821,y,n,15)
})
svg+=txt(32,201,'CONTRIBUTIONS   /   30 DAYS',14,'#ffda96',700)+txt(745,201,total+' total',17,'#fff')
const points=days.map(([,n],i)=>[34+28*i,303-78*n/peak])
const line='M'+points.map(p=>p.join(',')).join(' L')
svg+=`<path d="${line} V314 H34 Z" fill="url(#tide)"/><path d="${line}" fill="none" stroke="#92ddff" stroke-width="3" stroke-linejoin="round"/>`
points.forEach(([x,y],i)=>{if(days[i][1])svg+=`<circle cx="${x}" cy="${y}" r="4" fill="#ffda96"/>`;if([0,7,14,21,29].includes(i))svg+=txt(x-15,334,days[i][0].slice(5),13)})
fs.mkdirSync('profile',{recursive:true})


let posts=old.split('<!-- posts -->')[1]?.trim()||"- `2026-12-21`  [NIT University Life Simulator](https://anan666.cn/post/nit-university-life-simulator)\n- `2026-11-21`  [Gomoku](https://anan666.cn/post/gomoku)\n- `2026-10-28`  [Audio Instructions](https://anan666.cn/post/instruction-audio)\n- `2026-10-11`  [Audio Test](https://anan666.cn/post/tset-music)\n- `2026-10-11`  [Music Video Test](https://anan666.cn/post/test-mv)"
try{
 const page=await (await get(blog+'/posts')).text()
 const articles=JSON.parse(page.match(/id="postsData">([\s\S]*?)<\/script>/)[1])
 const titles={'nit-university-life-simulator':'NIT University Life Simulator',gomoku:'Gomoku','instruction-audio':'Audio Instructions','tset-music':'Audio Test','test-mv':'Music Video Test'}
 const list=articles.filter(a=>/^[\w-]+$/.test(a.slug)&&/^\d{4}-\d\d-\d\d$/.test(a.date)).sort((a,b)=>b.date.localeCompare(a.date)).slice(0,5)
 if(list.length===5)posts=list.map(({date,slug},i)=>'- `'+date+'`  ['+(titles[slug]||(/^[a-z][\w-]*$/i.test(slug)&&!slug.startsWith('draft-')?slug.replace(/[-_]/g,' ').replace(/\b\w/g,s=>s.toUpperCase()):'Blog post '+(i+1)))+']('+blog+'/post/'+slug+')').join('\n')
}catch{console.warn('Keeping previous posts')}
if(!posts)posts='[Read the blog]('+blog+'/posts)'
const local=new Date(now.getTime()+28800000).toISOString().slice(0,10)
const lunar=new Intl.DateTimeFormat('en-u-ca-chinese',{month:'numeric',day:'numeric',timeZone:'Asia/Shanghai'}).formatToParts(now)
const part=k=>Number(lunar.find(x=>x.type===k)?.value)
const festive=(part('month')===1&&part('day')<=7)||(part('month')===12&&part('day')>=29)?'Lunar New Year':/^12-2[4-6]/.test(local.slice(5))?'Christmas':local.endsWith('01-01')?'New Year':''
const colors={"0":["243248","596c7d","dee2de"],"2":["203855","4e799f","d5eefb"],"3":["17314c","386988","c1e0e7"],"6":["1b3251","436994","cbe0f1"],"7":["242e3f","596065","ded8c8"],"40":["112a4b","2a5686","b5d0e5"],"43":["0d2547","1e487b","aac3dc"],"65":["242d48","5a5f7d","dfd7dd"]}
import {execFileSync} from 'node:child_process'
const artDay=Math.floor((now.getTime()+8*3600000)/86400000)
const hour=(now.getUTCHours()+8)%24
const dayTime=hour>=6&&hour<18
const greeting=dayTime?'Good day':'Good evening'
const light=[0,2,7,43,65][artDay%5],dark=[3,6,40][artDay%3]
const wall=[0,3,7,40,2,6,65,43][artDay%8]
const portraitDay=light===2?7:2,portraitNight=dark===40?6:40
const extras=[0,2,3,6,7,40,43,65].filter(id=>![light,dark,portraitDay,portraitNight,wall].includes(id))
const secret=extras[artDay%extras.length]
const pick=[0,2,7,3,6,40,43,65].filter(x=>x!==light&&x!==dark&&x!==wall&&x!==secret).sort((a,b)=>Math.sin(artDay*31+a*73)-Math.sin(artDay*31+b*73)).slice(0,4)
function palette(id){
 const path='assets/gallery/sky'+id+'.webp'
 let pixels
 try{
   pixels=execFileSync('python3',['-c','import sys; from PIL import Image; sys.stdout.buffer.write(Image.open(sys.argv[1]).convert("RGB").resize((36,24)).tobytes())',path],{timeout:4500,stdio:['ignore','pipe','ignore']})
 }catch{
   try{pixels=execFileSync('convert',[path,'-resize','36x24!','-depth','8','rgb:-'],{timeout:4500,stdio:['ignore','pipe','ignore']})}
   catch{return colors[id]}
 }
 const groups=new Map()
 for(let i=0;i<pixels.length-2;i+=3){
   const v=[...pixels.subarray(i,i+3)],hi=Math.max(...v),lo=Math.min(...v)
   if(hi<75||hi-lo<18)continue
   const key=v.map(n=>n>>5).join('')
   const t=groups.get(key)||[0,0,0,0]
   v.forEach((n,k)=>t[k]+=n);t[3]++;groups.set(key,t)
 }
 const score=t=>Math.sqrt(t[3])*(Math.max(...t.slice(0,3))-Math.min(...t.slice(0,3)))/t[3]
 const top=[...groups.values()].sort((a,b)=>score(b)-score(a))[0]
 if(!top)return colors[id]
 const mix=(base,f)=>base.map((n,k)=>Math.round(n*(1-f)+f*top[k]/top[3]).toString(16).padStart(2,'0')).join('')
 return [mix([8,30,59],.14),mix([23,69,111],.36),mix([230,250,255],.32)]
}
const groups=[
 ['Tools',['Keyboard-Test','Lan-Drop','screencast-lite','Image-Viewer','Minimal-Player','24-hour-clock','message-board']],
 ['Games',['Gomoku','NIT-University-Life-Simulator']],
 ['Creative',['Small-fan','Portable-mini-air-conditioner','Minimalist-Drawing-Board','Mac-desktop-web','Windows-Blue-Screen-Update-Webpage']]
]
const grouped=new Set(groups.flatMap(g=>g[1]))
const other=repos.filter(r=>!grouped.has(r.name)).map(r=>r.name)
if(other.length)groups.push(['More',other])
const pretty={'24-hour-clock':'24-Hour Clock','Mac-desktop-web':'Mac Desktop','message-board':'Message Board','Portable-mini-air-conditioner':'Mini AC','Small-fan':'Desk Fan','NIT-University-Life-Simulator':'NIT Life','Minimalist-Drawing-Board':'Drawing Board','Windows-Blue-Screen-Update-Webpage':'Windows Simulator','screencast-lite':'Screencast Lite'}
const catalog=groups.map(([group,items])=>{
 const links=items.filter(n=>repos.some(r=>r.name===n)).map(n=>'['+(pretty[n]||n.replaceAll('-',' '))+']('+base+'/'+n+')')
 return '**'+group+'  ·  '+links.length+'**  \n'+links.join(' · ')
}).join('\n\n')
const data={}
let sampled=0
for(const repo of repos){
 try{
 const response=await(await get(repo.languages_url,{headers})).json()
 for(const lang of Object.keys(response))data[lang]=(data[lang]||0)+1
 sampled++
 }catch{console.warn('Skipped language data for',repo.name)}
}
const dimensions=Object.entries(data).sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0])).slice(0,6)
const round=n=>Math.round(n*10)/10
const textAt=(x,y,value,size=22,color='#ecf8ff',anchor='middle',weight=600)=>`<text x="${x}" y="${y}" text-anchor="${anchor}" fill="${color}" font-family="Arial,sans-serif" font-size="${size}" font-weight="${weight}">${value}</text>`
const defs=`<defs><linearGradient id="ocean" x2="1" y2="1"><stop stop-color="#081c38"/><stop offset=".6" stop-color="#153f62"/><stop offset="1" stop-color="#135771"/></linearGradient><linearGradient id="gem" x2=".6" y2="1"><stop stop-color="#f9fdff"/><stop offset=".55" stop-color="#6ce5ff"/><stop offset="1" stop-color="#287abf"/></linearGradient></defs>`
// Shared card palette and motion. Each SVG is self-contained for GitHub's image proxy.
const gold='#ffdb96',ice='#a0eaff'
const svgRoot='<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink"'
const reduced='<style>@media (prefers-reduced-motion: reduce){.motion{display:none}}</style>'
const colorsDay={
 '#081c38':'#f8fcff','#153f62':'#e0f5ff','#135771':'#d9e9ff','#ffdb96':'#955008',
 '#a0eaff':'#04628a','#ecf8ff':'#143558','#e4f3ff':'#214868','#ffffff':'#0b3055',
 '#7cc9ec':'#4286b3','#9adaff':'#4682a2','#99f3ff':'#026da3','#6adfff':'#42bfee',
 '#f7c5ff':'#87418d','#b3f2dc':'#0f7868','#ffecba':'#854414'
}
function daylight(s){
 return s.replace(/#[0-9a-f]{6}\b/gi,k=>colorsDay[k]||k)
}
function themes(name,draw){
 for(const night of [false,true])write('profile/'+name+(night?'-night':'')+'.svg',draw(night))
}
function pair(name,alt){
 return picture('profile/'+name+'.svg','profile/'+name+'-night.svg',alt)
}
function panel(name,w,h,body,foil=true){
 themes(name,night=>{
  const content=typeof body==='function'?body(night):body
  const art=night?content:daylight(content)
  const fill=night?'#b6d8ff':'#ffffff'
  const edge=night?['#74e6ef','#e9c6ff','#ffdc9e']:['#50adc6','#a495e9','#efb56c']
  return `${svgRoot} viewBox="0 0 ${w} ${h}">${reduced}${night?defs:daylight(defs)}
  <defs>
   <clipPath id="frame"><rect x="2" y="2" width="${w-4}" height="${h-4}" rx="24"/></clipPath>
   <linearGradient id="glass" x2=".45" y2="1"><stop stop-color="${fill}" stop-opacity=".18"/><stop offset=".48" stop-color="${fill}" stop-opacity=".01"/><stop offset="1" stop-color="#65b9ff" stop-opacity=".1"/></linearGradient>
   <linearGradient id="rim" x2="1" y2=".32"><stop stop-color="${edge[0]}"/><stop offset=".5" stop-color="${edge[1]}"/><stop offset="1" stop-color="${edge[2]}"/></linearGradient>
   <linearGradient id="sheen"><stop stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity="${night ? .12 : .43}"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
  </defs>
  <g clip-path="url(#frame)"><rect width="${w}" height="${h}" fill="url(#ocean)"/><rect width="${w}" height="${h}" fill="url(#glass)"/>
   ${art}
   ${foil?`<path class="motion" d="M-170 0H-10l-${h/2} ${h}h-160Z" fill="url(#sheen)"><animateTransform attributeName="transform" type="translate" values="0 0;${w+190+h/2} 0;${w+190+h/2} 0" keyTimes="0;.26;1" dur="16s" begin="-${h%14}s" repeatCount="indefinite"/></path>`:''}
   <rect x="3" y="3" width="${w-6}" height="${h-6}" rx="23" fill="none" stroke="url(#rim)" opacity=".74" stroke-width="3"/>
   ${foil?`<rect class="motion" x="3" y="3" width="${w-6}" height="${h-6}" rx="23" pathLength="100" fill="none" stroke="${night?'white':'#057caa'}" stroke-width="3" stroke-dasharray="4 46" opacity=".57"><animate attributeName="stroke-dashoffset" from="0" to="-100" dur="18s" repeatCount="indefinite"/></rect>`:''}
  </g></svg>`
 })
}
function aurora(){
 const bands=[['#4fe9ff','M-40 129Q220 2 460 93T1040 20','M-40 72Q230 146 460 64T1040 136'],['#a689ff','M-40 55Q220 170 460 90T1040 69','M-40 97Q230 8 460 118T1040 39']]
 return '<defs>'+bands.map(([c],i)=>`<linearGradient id="n${i}" x2="0" y2="1"><stop stop-color="${c}" stop-opacity="0"/><stop offset=".86" stop-color="${c}" stop-opacity=".34"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></linearGradient>`).join('')+'</defs><g class="motion" opacity=".82">'+bands.map(([,d,e],i)=>{
  const cap='V-110H-40Z'
  return `<path fill="url(#n${i})" d="${d+cap}"><animate attributeName="d" values="${d+cap};${e+cap};${d+cap}" dur="${15+i*6}s" repeatCount="indefinite"/></path>`
 }).join('')+'</g>'
}
// Droplets gather around the A and the little wave is drawn across it.
function gather(logo){
 const droplets=Array.from({length:7},(_,i)=>{
  const t=i*Math.PI*2/7,x=round(50+46*Math.cos(t)),y=round(53+49*Math.sin(t))
  return `<circle class="motion" fill="#89eaff" opacity="0" cx="${x}" cy="${y}" r="${2+i%3}">
  <animate attributeName="cx" values="${x};50;50" keyTimes="0;.16;1" dur="11s" begin="-3s" repeatCount="indefinite"/>
  <animate attributeName="cy" values="${y};61;61" keyTimes="0;.16;1" dur="11s" begin="-3s" repeatCount="indefinite"/>
  <animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;.03;.12;.16;1" dur="11s" begin="-3s" repeatCount="indefinite"/></circle>`
 }).join('')
 const stroke=logo.replace('stroke-width="6"/>','stroke-width="6" pathLength="100" stroke-dasharray="100"><animate attributeName="stroke-dashoffset" values="100;100;0;0" keyTimes="0;.16;.27;1" dur="11s" begin="-3s" repeatCount="indefinite"/></path>')
 return `<g transform="translate(50 55)"><g><animateTransform attributeName="transform" type="scale" values=".22;.22;1.04;1;1;.22" keyTimes="0;.11;.19;.23;.97;1" dur="11s" begin="-3s" repeatCount="indefinite"/><g transform="translate(-50 -55)">${stroke}</g></g></g>${droplets}`
}

const bubbles=(count,w,h)=>Array.from({length:count},(_,i)=>`<g transform="translate(${(i*131+11)%w} ${(i*59+28)%h})"><g opacity=".5"><circle r="${4+i%7}" stroke="white" stroke-width="1.5" fill="#70ddff" fill-opacity=".13"/><circle cx="-2" cy="-2" r="1.4" fill="white"/><animateTransform attributeName="transform" type="translate" from="0 45" to="8 -84" dur="${6+i%6}s" begin="-${i*2.3}s" repeatCount="indefinite"/><animate attributeName="opacity" values="0;.75;.5;0" dur="${6+i%6}s" begin="-${i*2.3}s" repeatCount="indefinite"/></g></g>`).join('')
const ripples=(x,y)=>[0,2,4].map(i=>`<ellipse cx="${x}" cy="${y}" rx="8" ry="2" fill="none" stroke="#aeeeff" stroke-width="1.5"><animate attributeName="rx" values="5;110" dur="6s" begin="-${i}s" repeatCount="indefinite"/><animate attributeName="ry" values="1;14" dur="6s" begin="-${i}s" repeatCount="indefinite"/><animate attributeName="opacity" values=".8;0" dur="6s" begin="-${i}s" repeatCount="indefinite"/></ellipse>`).join('')

const quotes=['A little motion makes a button feel alive.','Start with one useful button.','Leave room for a little play.','Every quiet detail gets its turn.','A good tool feels familiar on the first click.','Build the tiny thing you wish existed.','The best part of a prototype is pressing play.']
const quote=quotes[artDay%quotes.length]
const season=Math.floor((Number(local.slice(5,7))%12)/3)
const [label,accent]=[['Winter','a7e6ff'],['Spring','ffcada'],['Summer','83f1de'],['Autumn','ffcc89']][season]
const sourceLogo=`<g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M50 7C42 23 15 48 15 65a35 35 0 1 0 70 0C85 48 58 23 50 7Z" fill="#0a2a4d" stroke="#8cdefd" stroke-width="3"/><path d="M28 76L50 29l22 47" stroke="#fff" stroke-width="7"/><path d="M20 65Q36 54 50 64T80 63" stroke="#53e0f7" stroke-width="6"/><path d="M78 8Q78 20 68 20Q78 20 78 32Q78 20 88 20Q78 20 78 8" fill="#ffe2aa"/></g>`
const mark=gather(sourceLogo).replaceAll('begin="-3s"','begin="0s"')
write('assets/logo.svg',`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 106">${mark}</svg>`)
const year=now.getUTCFullYear()
const report=y=>{
 const entries=all.filter(([date])=>date.startsWith(y+'-'))
 if(!entries.length)return ''
 const active=entries.filter(([,n])=>n>0)
 const peak=active.slice().sort((a,b)=>b[1]-a[1])[0]
 const expected=(Date.parse(y===year?today:y+'-12-31')-Date.parse(y===2025?joined:y+'-01-01'))/86400000+1
 const count=entries.reduce((v,d)=>v+d[1],0)
 const when=peak?new Date(peak[0]).toLocaleDateString('en-US',{month:'short',day:'numeric',timeZone:'UTC'}):''
 return '- **'+y+(y===year?' YTD':'')+(entries.length===expected?'':' (partial)')+'** · '+count+' contribution'+(count===1?'':'s')+' across '+active.length+' active day'+(active.length===1?'':'s')+(peak?'. Peak on '+when+' ('+peak[1]+').':'.')
}
const years=Array.from({length:year-2024},(_,i)=>report(year-i)).filter(Boolean).join('\n')

const anniversary=local.endsWith('08-03')
const event=anniversary?'GitHub Day':festive
const recentWeek=days.slice(-7).reduce((n,d)=>n+d[1],0)
const pet=recentWeek>=10?'Sprinting':recentWeek?'Exploring':'Resting'
const xp=all.reduce((s,d)=>s+d[1],0)
const level=1+Math.floor(xp/100)
const ordered=[...repos].sort((a,b)=>a.created_at.localeCompare(b.created_at))
const archive=repos.filter(r=>!['Keyboard-Test','24-hour-clock','Small-fan','Portable-mini-air-conditioner'].includes(r.name)).sort((a,b)=>a.name.localeCompare(b.name))
const discovery=archive[artDay%archive.length]||repos[0]
const trail=[[joined,'Joined GitHub'],...[ordered[0],ordered[Math.floor(ordered.length/2)],ordered.at(-1)].filter((r,i,a)=>r&&a.indexOf(r)===i).map(r=>[r.created_at.slice(0,10),r.name.replaceAll('-',' ')])]
panel('journey',800,284,textAt(40,46,'ADVENTURE LOG   /   PUBLIC PROJECTS',20,gold,'start')+'<path stroke="#91eaff" stroke-width="2" d="M48 90V'+(90+48*(trail.length-1))+'"/>'+trail.map(([date,name],i)=>`<g transform="translate(48 ${90+i*48})"><path d="M0-10L9 0 0 10-9 0Z" fill="url(#gem)"/>${textAt(28,7,date,21,ice,'start')}${textAt(213,7,escape(name),Math.min(23,735/name.length),'#ffffff','start')}</g>`).join(''))
write('profile/divider.svg',`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 880 32">${[0,1].map(i=>`<path d="M0 16${'q55 -19 110 0t110 0'.repeat(5)}" fill="none" stroke="${i?'#79b3da':'#80dcd4'}" stroke-width="2" opacity=".72"><animateTransform attributeName="transform" type="translate" from="-220 0" to="0 0" dur="${8+i*5}s" repeatCount="indefinite"/></path>`).join('')}<path d="M440 1l10 15-10 15-10-15Z" fill="#efbb77"/></svg>`)
const divider='<img width="100%" alt="" src="./profile/divider.svg">'
function weather(mode){
 const night=mode==='dusk'
 const shape=night?'<path d="M0 0L122-60L3 4Z" fill="white"/><circle r="3" fill="white"/>':'<path d="M0 0Q-14-8-6-17L-2-14L0-19Q11-10 0 0" fill="#ffd4e3"><animateTransform attributeName="transform" type="rotate" from="0" to="360" dur="7s" repeatCount="indefinite"/></path>'
 return Array.from({length:night?3:12},(_,i)=>`<g transform="translate(${night?510+i*214:50+i*76} 0)"><g opacity=".84">${shape}<animateTransform attributeName="transform" type="translate" values="${night?'0 -20;-540 260;-540 260':'0 -30;35 155;-20 362'}" keyTimes="${night?'0;.15;1':'0;.5;1'}" begin="-${i*3}s" dur="${night?10:11+i%5}s" repeatCount="indefinite"/><animate attributeName="opacity" values="0;.9;0;0" keyTimes="${night?'0;.05;.15;1':'0;.25;.99;1'}" dur="${night?10:11+i%5}s" begin="-${i*3}s" repeatCount="indefinite"/></g></g>`).join('')+(event?[0,1,2].map(i=>`<g transform="translate(${145+i*330} ${110-i%2*47})" stroke="#ffdc97" stroke-width="4">${Array.from({length:12},(_,j)=>`<path transform="rotate(${30*j})" d="M0-22V-44"/>`).join('')}<animate attributeName="opacity" values="0;1;0;0" begin="-${i}s" dur="4s" repeatCount="indefinite"/></g>`).join(''):'')
}

// A small original 5x7 alphabet keeps pixel labels consistent in GitHub's image viewer.
const alphabet={
 A:'0e11111f111111',B:'1e11111e11111e',C:'0f10101010100f',D:'1e11111111111e',
 E:'1f10101e10101f',F:'1f10101e101010',G:'0f10101711110f',H:'1111111f111111',
 I:'0e04040404040e',J:'0702020212120c',K:'11121418141211',L:'1010101010101f',
 M:'111b1515111111',N:'11191513111111',O:'0e11111111110e',P:'1e11111e101010',
 Q:'0e11111115120d',R:'1e11111e141211',S:'0f10100e01011e',T:'1f040404040404',
 U:'1111111111110e',V:'11111111110a04',W:'1111111515150a',X:'11110a040a1111',
 Y:'11110a04040404',Z:'1f01020408101f','0':'0e11131519110e','1':'040c040404040e',
 '2':'1e01010e10101f','3':'1e01010e01011e','4':'02060a121f0202','5':'1f10101e01011e',
 '6':'0e10101e11110e','7':'1f010204080808','8':'0e11110e11110e','9':'0e11110f01010e',
 '-':'0000001f000000','!':'04040404040004','.':'00000000000606','/':'01010204081010'
}
function pixel(str,x,y,size,fill,center=false){
 let d=''
 for(const [i,ch] of [...str.toUpperCase()].entries()){
  const bits=alphabet[ch]
  if(!bits)continue
  for(let row=0;row<7;row++){
   const b=parseInt(bits.slice(row*2,row*2+2),16)
   for(let col=0;col<5;col++)if(b&(16>>col))d+='M'+(i*6+col)+' '+row+'h1v1h-1Z'
  }
 }
 return `<path d="${d}" transform="translate(${x-(center?(6*str.length-1)*size/2:0)} ${y}) scale(${size})" fill="${fill}" shape-rendering="crispEdges"/>`
}
function section(title,d,i){
 const w=110+18*title.length,number='0'+(i+1),key=number+'-'+title.toLowerCase()
 const tone=['#86ede5','#ffce91','#d1b5fa','#ffb6cc'][i]
 write('profile/icon-'+i+'.svg',`${svgRoot} width="${w}" height="42" viewBox="0 0 ${w} 42">
 <title>${number} ${title}</title><path fill="#152a4b" stroke="#6091b7" stroke-width="2" d="M7 2H${w-7}V6H${w-2}V36H${w-7}V40H7V36H2V6H7Z"/>
 <path fill="${tone}" d="M7 6H49V36H7Z"/>${pixel(number,12,11,3,'#152a4b')}
 <path transform="translate(57 9)" d="${d}" fill="none" stroke="${tone}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
 ${pixel(title,91,11,3,'#ffffff')}</svg>`)
 return `<a name="${key}"></a>\n\n<img width="${Math.round(w*.86)}" alt="${number} ${title}" src="./profile/icon-${i}.svg">`
}
// A gold knot and a pair of blue ribbons echo the existing profile portrait.
function opening(mark,hue){
 const stars=Array.from({length:16},(_,i)=>{
  const x=18+(i*157)%925,y=23+(i*99)%301
  return `<g class="motion" opacity="0"><animateTransform attributeName="transform" type="translate" values="${x} ${y};90 381" begin="${(i%5)*.08}s" dur="1.5s" fill="freeze"/><animate attributeName="opacity" values="0;1;.85;0" dur="1.5s" begin="${(i%5)*.08}s" fill="freeze"/><path d="M0-8L2-2L7 0L2 2L0 8L-2 2L-7 0L-2-2Z" fill="${i%2?'#fbe8a8':'#bbecff'}"/></g>`
 }).join('')
 const pen='M-5 63Q14 42 36 1Q44 -9 43 10L39 60M4 39Q25 31 60 34M55 54Q71 27 67 33L59 55Q106 1 87 46Q79 66 110 37Q131 15 131 33Q109 64 104 51Q99 38 126 29M131 33Q112 74 157 32L147 54Q188 12 173 43Q165 63 201 40M12 75Q107 59 200 68'
 return `${reduced}${stars}<g transform="translate(42 333) scale(.94)">${mark}</g>
 <g transform="translate(156 317)"><path d="${pen}" pathLength="100" stroke="white" stroke-linecap="round" stroke-linejoin="round" stroke-width="6" fill="none"><animate attributeName="stroke-dasharray" values="0 100;100 100" begin="0s" dur="2.8s" fill="freeze"/></path></g>
 <g opacity="1"><animate attributeName="opacity" values="0;0;1" keyTimes="0;.56;1" dur="3.4s" fill="freeze"/>
 ${textAt(160,433,'Tiny tools, playful web experiments.',26,'#e5f6ff','start',500)}</g>
 <g transform="translate(821 366)"><path d="M-87 -22L-12 0L-49 24L-98 6L-76 1ZM87 -22L12 0L49 24L98 6L76 1Z" fill="#426688" stroke="#97c6de" stroke-width="2"/><path d="M0 0Q-58 -39 -45 2Q-37 27 0 0Q61-39 45 2Q37 27 0 0Z" fill="#254769" stroke="#bddffc" stroke-width="3"/><path d="M0 -16L12 0L0 16L-12 0Z" fill="#ffe2a0" stroke="#b99149" stroke-width="3"/></g>
 ${pixel(seasonNote,820,415,seasonNote.length>9?3:4,'#'+hue,true)}`
}
function studioRoom(night,focus,season=0,weather='Clear'){
  // Two screen pixels per tile. Keep the skyline, furniture and screen in separate layers.
  const ink=night?'#121430':'#302c56', pl=night?'#242952':'#625b94', mid=night?'#474378':'#9484ba'
  const rim=night?'#8a89bd':'#eee4fb', light=night?'#abd8e7':'#fffff5', pink='#ff90bb',gold='#ffdc8d',mint='#7ceadf'
  const each=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
  const path=(color,d,attr='')=>`<path fill="${color}" d="${d}" ${attr}/>`
  const rect=(x,y,w,h,c)=>path(c,`M${x} ${y}h${w}v${h}h-${w}Z`)
  const group=(x,y,body,attr='')=>`<g transform="translate(${x} ${y})" ${attr}>${body}</g>`
  const round=(x,y,w,h,c)=>path(c,`M${x+2} ${y}h${w-4}v1h1v1h1v${h-4}h-1v1h-1v1h-${w-4}v-1h-1v-1h-1v-${h-4}h1v-1h1Z`)
  const grad=(id,...colors)=>`<linearGradient id="${id}" x2="0" y2="1">${colors.map((c,i)=>`<stop offset="${i/(colors.length-1)}" stop-color="${c}"/>`).join('')}</linearGradient>`
  const move=(values,dur)=>`<animateTransform attributeName="transform" type="translate" values="${values}" dur="${dur}s" repeatCount="indefinite"/>`
  const blink=(i)=>`<animate attributeName="opacity" values=".28;1;.28" dur="${2+i%4}s" begin="-${i%5}s" repeatCount="indefinite"/>`
  const star=(x,y,col,i)=>group(x,y,blink(i)+path(col,'M-1-3H1V-1H3V1H1V3H-1V1H-3V-1H-1Z'))
  const sky=weather==='Storm'?(night?['#171746','#464182','#8171b6']:['#455a97','#93b6dc','#c1e0f8']):night?
     [['#172765','#466fb2','#a5ceff'],['#352777','#9964ba','#f497ca'],['#152f70','#3569bf','#d08bdd'],['#271864','#ad536b','#edaa75']][season]:
     [['#5591d4','#a0daff','#fff6ef'],['#79b9ed','#ffd0e6','#fff2ec'],['#309ee1','#9be8ff','#fde5b1'],['#ef8666','#ffce77','#ffded4']][season]
  const frame=night?'#292651':'#70679c',cloud=night?'#9984d2':'#fffffb'
  const wall=night?[['#2d2b60','#556b91','#41446e'],['#47275c','#94648e','#562669'],['#2a3866','#46658b','#3d3e70'],['#3a2456','#98617a','#4c2e59']][season]:
    [['#9caee1','#e4f3fe','#b1c4eb'],['#ac91d3','#ffe1e7','#de9ac6'],['#7fb6d1','#fff3d2','#85cdce'],['#b08193','#ffdfb9','#e59782']][season]
  let art=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 360" width="800" height="360" role="img">
  <title>Anan’s studio · ${['Winter','Spring','Summer','Autumn'][season]} · ${weather} · ${['Keyboard Test','24-Hour Clock','Small Fan','Mini Air Conditioner'][focus]}</title>
  <defs>${grad('sky',...sky)}${grad('wall',...wall)}
  ${grad('wood',...(night?['#805988','#483963']:['#fac8b3','#df8fa4']))}${grad('screen','#202c63','#19548a','#3fbbcc')}
  <clipPath id="edge"><rect width="400" height="180" rx="10"/></clipPath><clipPath id="glass"><rect x="19" y="10" width="203" height="101"/></clipPath></defs>
  <g transform="scale(2)" shape-rendering="crispEdges" clip-path="url(#edge)">`
  art+=rect(0,0,400,180,'url(#wall)')+path(frame,each(14,i=>'M'+(i*31)+' 0v134h1V0Z'),'opacity=".13"')
  art+=rect(10,4,219,117,pl)+rect(12,5,215,112,rim)+rect(15,7,209,108,ink)
  art+='<g clip-path="url(#glass)">'+rect(19,10,203,101,'url(#sky)')
  art+=group(70,32,round(-15,-15,30,30,'#fff9c1')+round(-19,-12,38,24,'#fff9c1')+round(-12,-19,24,38,'#fff9c1'),'opacity=".14"')
  const moon='M-3-13H3V-12H6V-11H8V-9H10V-7H12V-4H13V4H12V7H10V9H8V11H6V12H3V13H-3V12H-6V11H-8V9H-10V7H-12V4H-13V-4H-12V-7H-10V-9H-8V-11H-6V-12H-3Z'
  art+=group(70,32,path(night?'#fff4d9':'#fff6b6',moon)+(night?path('#e5cde8','M-9-5h4v3h-4ZM2 6h4v2H2ZM-6 3h3v3h-3Z'):''))
  art+=path(light,each(42,i=>'M'+(24+i*73%203)+' '+(12+i*29%62)+'h1v1h-1Z'))
  art+=star(39,27,light,1)+star(146,40,light,3)+star(99,45,light,2)+star(183,18,gold,4)
  const puff='M0 0v-3h9v-3h4v-4h5v-3h9v3h5v4h7v-2h11v3h5v3h11v2Z'
  art+=`<g opacity="${night?.35:.85}">${move('0 0;9 0;0 0',19)}`+[[4,54],[75,67],[147,34],[183,58]].map(([x,y])=>group(x,y,path(cloud,puff)+rect(12,3,18,1,cloud)+rect(42,2,16,1,cloud))).join('')+'</g>'
  // Seasonal landmarks. The sky, skyline and ground can change independently of precipitation.
  if(season===2){
    art+=path(night?'#2d487b':'#628ccd','M19 57h16v-6h11v-4h6v-3h7v5h9v6h8v3h12v6H19Z M160 66v-8h8v-4h9v-8h5v-2h7v-4h10v8h8v2h6v4h18v17Z')
    art+=rect(19,60,203,51,night?'#31518a':'#249fce')+rect(19,82,203,29,night?'#356894':'#37cbd9')
    art+=rect(19,60,203,1,light)+rect(19,103,203,8,night?'#736d8b':'#ffd8a1')+rect(19,101,203,2,light)
    art+='<g opacity=".63">'+move('0 0;4 0;0 0',5)+path(light,each(22,i=>'M'+(17+i*37%203)+' '+(61+i*11%38)+'h'+(4+i%9)+'v1h-11Z'))+'</g>'
    art+='<g opacity=".67">'+move('0 0;-2 1;0 0',4)+path(gold,each(9,i=>'M'+(60+i*7%13)+' '+(62+i*4)+'h'+(2+i*3)+'v1h-5Z'))+'</g>'
    art+=group(89,66,'<g>'+move('0 0;2 -1;0 0',4)+path(ink,'M-13 0H12L8 5H-9Z M-1-22H0V0H-1Z')+path('#fff8e7','M-3-23V-2H-13ZM1-19L10-2H1Z')+path(pink,'M0-23H7L0-20Z')+'</g>')
    art+=path(ink,'M25 94H20L30 47H34Z')+group(32,46,path(night?'#155972':'#007664','M-1 1L-14-6H-19V-10H-8L0-2L-9-19H-4L6-8L18-11H28L14-5L4 1H18L24 11L10 4L5 6L10 23L1 14L-1 6L-9 15L-13 29L-16 14L-9 3Z'))
  }else{
    for(let j=0;j<2;j++){
      const c=night?['#585189','#302e61'][j]:['#8599d1','#57639d'][j]
      art+=each(16,i=>{
        const x=12+i*14+j*6,y=61+(i*13+j*9)%20+j*17
        return path(c,'M'+x+' '+y+'h4v-3h6v3h5v45h-15Z')+(i%4===1?rect(x+5,y-13,1,12,c)+rect(x+5,y-14,1,1,pink):'')+
        path(night?gold:'#a4d4fa',each(8,k=>(k*11+i)%5<2?'':'M'+(x+3+k%2*5)+' '+(y+4+(k>>1)*5)+'h3v2h-3Z'),'opacity=".68"')+
        (season===0?path('#e1faff','M'+x+' '+y+'v-2h3v-3h8v3h4v3h-5v2h-8v-2Z'):'')
      })
    }
    if(season===0){
      art+=each(3,i=>group(29+23*i,98+i%2*11,'<g transform="scale('+[1.2,.85,.71][i]+')">'+rect(-2,-8,4,16,ink)+each(3,j=>group(0,-15-j*11,'<g transform="scale('+(1-j*.2)+')">'+path(night?'#115174':'#36839c','M0-23L17 10H-17Z')+path('#e3faff','M0-24L12-1H5V-4H0V-2H-11Z')+'</g>'))+'</g>'))
      art+=rect(19,108,203,4,'#effbff')+path('#e9fbff','M19 14H222V17H217V25H214V16H210V21H208V16H27V26H25V30H23V18H19Z')
    }else{
      const spring=season===1
      const foliage=spring?['#bb6597','#f599bb','#ffd4df']:['#bb4151','#f78038','#ffd563']
      const branches='M15 87L34 39L68 18H51L35 28L41 9H35L23 37L10 49Z M31 37L59 43L81 34L62 40Z M23 52L19 9H12V62Z M222 25L203 15L193 12L200 17L222 33Z'
      art+=path(night?'#301f55':'#754053',branches)
      art+=[[15,32],[17,16],[28,18],[43,10],[54,16],[64,15],[78,10],[39,38],[53,42],[70,39],[83,33],[94,35],[20,60],[213,22],[204,14],[196,17]].map(([x,y],i)=>group(x,y,round(-8,-6,15,12,foliage[0])+round(-11,-5,14,10,foliage[1])+round(-4,-9,11,12,foliage[2])+path(spring?'#fff8f6':'#ffb062',each(4,j=>'M'+(-8+(i*11+j*7)%18)+' '+(-5+(i*5+j*7)%11)+'h3v2h-3Z')))).join('')
      const fall=spring?'M0-2h2v4h-4v-2h2Z':'M0-4L1-1L4-3L3 0H5L1 3V5H0V3L-4 0H-2L-3-3L-1-1Z'
      art+=each(9,i=>'<g><animateTransform attributeName="transform" type="translate" values="0 0;12 34;5 65;21 95" dur="'+(8+i%4)+'s" begin="-'+(i*2.3)+'s" repeatCount="indefinite"/>'+group(19+i*23%191,11,path(foliage[1+i%2],fall))+'</g>')
    }
  }
  if(weather!=='Clear'){
    const storm=weather==='Storm',snow=weather==='Snow'
    art+=rect(19,10,203,101,storm?'#22346744':'#5479af22')
    art+='<g opacity=".72">'+move('0 0;-12 0;0 0',24)+each(4,i=>group(15+57*i,28+(i%2)*7,path(snow?'#dbf5ff':night?'#343966':'#6078aa',puff)))+'</g>'
    if(storm)art+='<g opacity=".21"><animate attributeName="opacity" values=".12;.55;.12;.12" keyTimes="0;.19;.4;1" dur="9s" repeatCount="indefinite"/>'+path('#ffeba9','M177 18L164 40H173L163 59L184 34H175L186 18Z M169 32L160 33L156 43L162 36H171Z')+'</g>'
    // Each layer repeats after exactly one tile. No full-screen lightning or strobe.
    art+=each(2,l=>{
      const s=snow?4:storm?-17:-8, d=s+' 30'
      return '<g opacity="'+(l?'.84':'.53')+'">'+move('0 0;'+d,snow?4+l*2:storm ? .42+l*.3:.8+l*.5)+
      path(snow?'#fff':'#caf6ff',each(6,t=>each(snow?9:14,i=>{
        const x=(i*(snow?27:17)+l*11)%222+11+t*s,y=t*30-27+(i*13+l*7)%29
        return 'M'+((x-6+250)%250+6)+' '+y+(snow?(i%4?'h2v2h-2Z':'h1v2h2v1h-2v2h-1v-2h-2v-1h2Z'):storm?'l-4 8h1l4-8Z':'l-2 7h1l2-7Z')
      })))+'</g>'
    })
  }
  art+=path('#fff','M75 10H86L38 111H27ZM89 10H93L45 111H41ZM198 10H221L173 111H150Z','opacity=".12"')+'</g>'
  art+=rect(112,8,7,105,ink)+rect(113,8,4,105,frame)+rect(18,72,204,4,pl)+rect(18,72,204,1,rim)
  art+=rect(5,111,228,6,ink)+rect(5,111,228,2,rim)+rect(5,113,228,2,mid)
  // A row of fairy lights loops from the window to the clock.
  art+='<path d="M122 6Q179 47 230 6Q264 26 300 0" stroke="'+ink+'" fill="none"/>'
  art+=[[132,13],[151,22],[173,26],[195,24],[214,17],[242,12],[263,15],[283,10]].map(([x,y],i)=>group(x,y,rect(-1,0,2,4,ink)+group(0,5,blink(i)+round(-5,-4,10,10,'#ffe3be'),'opacity=".16"')+round(-2,3,4,5,i%3?gold:pink))).join('')
  // Analog clock and the wall-mounted AC.
  const face='M-7-21H7V-20H10V-18H13V-16H16V-13H18V-10H20V-7H21V7H20V10H18V13H16V16H13V18H10V20H7V21H-7V20H-10V18H-13V16H-16V13H-18V10H-20V7H-21V-7H-20V-10H-18V-13H-16V-16H-13V-18H-10V-20H-7Z'
  art+=group(265,46,group(2,3,path(pl,face))+path(ink,face)+path(gold,face,'transform="scale(.92)"')+path('#fff0e2',face,'transform="scale(.82)"')+
    path(ink,each(12,i=>`M${Math.round(14*Math.cos(i*Math.PI/6))-1} ${Math.round(14*Math.sin(i*Math.PI/6))-1}h2v2h-2Z`))+
    '<path d="M-6-5L0 0L9-8" stroke="'+ink+'" stroke-width="2.4" fill="none"/><g><animateTransform attributeName="transform" type="rotate" from="0" to="360" dur="60s" repeatCount="indefinite"/>'+rect(0,-12,1,15,'#ea6177')+'</g>'+rect(-1,-1,3,3,ink))
  art+=round(302,19,87,34,pl)+round(300,15,87,34,ink)+round(302,17,83,30,rim)+round(302,17,83,18,light)+rect(305,35,78,1,mid)
  art+=rect(307,39,73,7,ink)+rect(308,41,71,2,mid)+rect(310,46,68,1,pl)+rect(373,28,7,3,pl)+rect(374,29,4,1,mint)
  art+='<g>'+move('0 0;-3 5;0 0',3)+path(light,'M315 51v7h-3v3h-6v-2h4v-3h3v-5ZM330 51v9h-2v4h-5v-2h3v-4h2v-7ZM345 51v10h-2v-10Z','opacity=".8"')+'</g>'
  // Desk, drawer fronts and stitching on the desk mat.
  art+=rect(0,130,400,50,ink)+rect(0,132,400,32,'url(#wood)')+rect(0,164,400,2,rim)+rect(0,166,400,4,mid)
  art+=rect(8,172,94,8,mid)+rect(298,172,94,8,mid)+rect(43,174,24,3,ink)+rect(333,174,24,3,ink)
  art+=round(109,136,163,26,pl)+round(111,137,159,23,ink)+rect(114,159,152,1,'#6faaba')
  // A sleepy calico balances on two books.
  art+=round(56,130,54,10,ink)+rect(58,131,50,7,pink)+rect(63,133,45,3,'#ffebdd')+round(62,122,51,9,ink)+rect(64,123,47,6,mint)+rect(64,124,42,3,light)
  art+=group(66,122,path(ink,'M0 0v-13h3v-7h4v3h4v2h5v-2h4v-3h4v10h13v2h4v4h-3v4Z')+path('#ffe3cb','M2-1v-11h3v-5h2v3h3v2h8v-2h3v-3h1v10h14v2h3v4Z')+
    path('#ed9967','M4-12h5v4H4ZM21-7h8v6h-8ZM34-5h4v4h-4Z')+path(ink,'M5-7h4v1H5ZM15-7h4v1h-4ZM11-5h2v1h-2Z')+group(0,0,move('0 0;0 -4;0 0',4)+rect(26,-21,5,1,light)+rect(28,-20,1,3,light)+rect(26,-17,5,1,light)))
  // Screen with a little water spirit and a live equalizer.
  art+=round(163,134,50,6,ink)+rect(179,122,18,14,ink)+rect(182,126,11,8,pl)+rect(165,135,46,1,mid)
  art+=round(129,62,118,64,ink)+round(131,64,114,60,pl)+rect(134,67,108,52,'url(#screen)')+rect(234,121,5,1,mint)
  art+=path('#fff','M156 67H168L139 119H134V107ZM173 67H177L148 119H144Z','opacity=".08"')
  art+=path('#c7ffff',each(23,i=>`M${138+i*67%101} ${69+i*19%46}h1v1h-1Z`))+star(165,91,light,1)+star(207,80,gold,2)
  art+=group(188,91,'<g>'+move('0 0;0 -3;0 0',3.6)+path(mint,'M-2-14H2V-10H5V-6H8V-2H10V2H12V8H10V11H7V13H-7V11H-10V8H-12V2H-10V-2H-8V-6H-5V-10H-2Z')+
    path(light,'M-6-4h3v4h-3ZM-8 0h2v3h-2Z')+path(ink,'M-5 3h2v3h-2ZM3 3h2v3H3ZM-1 6h2v1h-2Z')+path(pink,'M-8 6h3v2h-3ZM5 6h3v2H5Z')+'</g>')
  art+=each(24,i=>rect(140+4*i,115-(i*7%6),3,1+i*7%6,i%5?mint:pink))
  // Keyboard and mouse.
  art+=round(130,142,106,17,mid)+round(131,142,104,15,rim)+path(pl,each(4,r=>each(14,c=>r===3&&c>=4&&c<=9?'':`M${134+c*7+(r%2)} ${143+r*4}h6v3h-6Z`)))
  art+=rect(134,143,6,3,pink)+rect(221,151,10,3,mint)+rect(163,155,41,3,pink)+round(246,142,13,16,mid)+round(247,142,11,14,light)+rect(252,142,1,6,pl)+rect(248,147,9,1,pl)
  // Table fan, rotating blades behind a fixed wire cage.
  art+=round(311,137,42,8,ink)+round(313,137,38,5,light)+rect(328,119,9,19,ink)+rect(330,124,5,14,rim)+rect(343,138,4,2,pink)
  art+=group(332,99,path(ink,face,'transform="scale(1.32)"')+path(light,face,'transform="scale(1.21)"')+path(pl,face,'transform="scale(1.11)"')+
    '<g><animateTransform attributeName="transform" type="rotate" from="0" to="360" dur="3.5s" repeatCount="indefinite"/>'+each(3,i=>path(mint,'M0 0Q-16-16-2-21Q17-21 0 0',`transform="rotate(${i*120})"`))+'</g>'+
    path(light,each(12,i=>`M0 0L${Math.round(23*Math.cos(i*Math.PI/6))} ${Math.round(23*Math.sin(i*Math.PI/6))}`),`stroke="${rim}" opacity=".65"`)+round(-6,-6,12,12,ink)+round(-4,-4,8,8,light))
  // Tea and a plant frame the work area.
  art+=round(292,129,10,11,ink)+round(294,131,6,7,mid)+round(275,125,21,19,ink)+round(277,127,17,15,pink)+rect(278,128,15,2,ink)+rect(278,130,2,10,'#ffe3ee')
  art+='<g>'+move('0 0;2 -4;0 0',4)+path(light,'M281 123v-4h-2v-5h2v-4h2v5h-2v3h2v5ZM288 122v-7h2v7Z','opacity=".7"')+'</g>'
  const leaf='M0 0H-4V-5H-8V-14H-6V-21H-2V-26H2V-21H6V-14H8V-5H4V0Z'
  art+=group(27,122,[-58,-28,2,35,66].map((a,i)=>`<g transform="rotate(${a}) scale(.84 ${[1,1.45,1.9,1.35,1][i]})">${path(i%2?'#318792':'#4abba8',leaf)}${rect(-1,-19,2,19,'#28647a')}</g>`).join('')+
    round(-15,-2,30,21,ink)+round(-13,0,26,17,light)+rect(-13,4,26,3,mid)+rect(6,7,6,10,rim))
  // One gold diamond follows the featured project.
  const [x,y]=[[117,148],[240,27],[370,86],[288,13]][focus]
  art+=group(x,y,'<g>'+move('0 0;0 -2;0 0',2.6)+path(ink,'M-2-9H2V-5H5V-2H9V2H5V5H2V9H-2V5H-5V2H-9V-2H-5V-5H-2Z')+
    path(gold,'M-1-7H1V-4H3V-2H6V2H3V4H1V7H-1V4H-3V2H-6V-2H-3V-4H-1Z')+rect(-1,-2,2,4,'#fff')+'</g>')
  return art+'</g></svg>'
}

function secretRoom(night,season){
  const ink=night?'#101335':'#202647',frame=night?'#273368':'#34537c',light=night?'#86bbdc':'#d5f6ff'
  const teal=night?'#52c8d0':'#77efd6',gold='#ffdd85',pink='#ff93b1',white='#fff5d9'
  const coral=['#83d7ff','#f492ce','#fead75','#f98b5e'][season]
  const svg=(c,d,attrs='')=>'<path fill="'+c+'" d="'+d+'" '+attrs+'/>'
  const box=(x,y,w,h,c)=>svg(c,'M'+x+' '+y+'h'+w+'v'+h+'h-'+w+'Z')
  const group=(x,y,content,attr='')=>'<g transform="translate('+x+' '+y+')" '+attr+'>'+content+'</g>'
  const loop=(n,cb)=>Array.from({length:n},(_,i)=>cb(i)).join('')
  const move=(v,dur,offset=0)=>'<animateTransform attributeName="transform" type="translate" values="'+v+'" dur="'+dur+'s" begin="-'+offset+'s" repeatCount="indefinite"/>'
  const shimmer=i=>'<animate attributeName="opacity" values=".3;1;.3" dur="'+(3+i%4)+'s" begin="-'+i+'s" repeatCount="indefinite"/>'
  const spin=(from,to,dur)=>'<animateTransform attributeName="transform" type="rotate" values="'+from+';'+to+';'+from+'" dur="'+dur+'s" repeatCount="indefinite"/>'
  const sparkle=(x,y,i)=>group(x,y,shimmer(i)+svg(white,'M0-3H1V0H4V1H1V4H0V1H-3V0H0Z'))
  let picture='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 360" width="800" height="360" role="img"><title>The sunken observatory</title><defs>'+
    '<linearGradient id="water" x2="0" y2="1"><stop stop-color="'+(night?'#204783':'#3cc6d2')+'"/><stop offset=".65" stop-color="'+(night?'#242b6e':'#246fa4')+'"/><stop offset="1" stop-color="'+(night?'#171740':'#304780')+'"/></linearGradient>'+
    '<clipPath id="bounds"><rect width="400" height="180" rx="10"/></clipPath></defs><g transform="scale(2)" clip-path="url(#bounds)" shape-rendering="crispEdges">'
  picture+=box(0,0,400,180,'url(#water)')
  picture+='<g opacity=".12">'+move('0 0;8 0;0 0',14)+svg(light,'M92 0H138L65 142H47ZM145 0H156L82 142H77ZM289 0H354L216 150H210ZM370 0H390L271 142H256Z')+'</g>'
  picture+=svg(light,loop(102,i=>'M'+(i*67%400)+' '+(i*13%132)+'h1v1h-1Z'),'opacity=".63"')
  picture+=loop(2,k=>svg(k?ink:frame,loop(27,i=>{
    const y=96+(i*13+k*9)%29+k*11
    return 'M'+(i*16)+' '+y+'v-3h5v-4h9v3h6v45h-20Z'
  }),'opacity=".62"'))
  // A ruin, beyond the cast-iron observation window.
  picture+=group(96,90,svg(night?'#222354':'#36598c','M0 41V0H6V-6H18V-12H38V-6H50V0H55V39H45V2H39V9H37V38H32V10H29V2H22V9H20V40H14V8H11V3H9V41Z')+box(0,-2,55,3,frame))
  const fish=(x,y,i,c)=>group(x,y,'<g>'+move('0 0;9 -2;17 0;8 2;0 0',9+i%5,i)+svg(c,'M-7-4L-2-1H0V-3H6V-2H8V2H6V3H0V1H-2L-7 4Z')+box(4,-1,1,1,ink)+'</g>')
  picture+=fish(99,61,2,gold)+fish(80,70,4,pink)+fish(108,47,1,white)+fish(275,93,6,teal)
  const bell='M-26 4V-6H-23V-12H-19V-17H-14V-21H-7V-23H7V-21H14V-17H19V-12H23V-6H26V4H22V7H15V4H10V7H4V4H-3V7H-10V4H-15V7H-22V4Z'
  const jelly=(x,y,size,c,i)=>group(x,y,'<g>'+move('0 0;3 -6;0 0',7+i,i*2)+'<g transform="scale('+size+')">'+
    loop(6,j=>group(-18+7*j,3,'<g>'+spin(-8+j,9-j,5+j%3)+svg(j%2?light:c,'M0 0H3V10H7V17H3V26H0V34H4V'+(36+j*2)+'H2V36H-2V24H1V15H5V12H0Z','opacity=".8"')+'</g>'))+
    svg(c,bell,'transform="translate(0 -3) scale(1.18)" opacity=".15"')+
    svg(c,bell)+svg('#fff','M-19-10h4v-5h6v-2h5v3h-4v3h-5v5h-6Z M13-13h3v3h-3Z','opacity=".8"')+
    svg(ink,'M-9-3h3v5h-3ZM5-3h3v5H5ZM-3 0h5v2h-5Z')+svg('#e773a4','M-15 1h4v2h-4ZM10 1h4v2h-4Z')+'</g></g>')
  picture+=jelly(197,53,1.22,night?'#b398ff':'#e7a7ff',1)+jelly(260,42,.67,teal,2)+jelly(326,75,.49,pink,4)
  picture+=loop(16,i=>group(47+i*67%307,130,'<g>'+move('0 0;4 -64;0 -130',13+i%8,i*3)+svg('none','M-2-3H2V-2H3V2H2V3H-2V2H-3V-2H-2Z','stroke="'+light+'" stroke-width=".9" opacity=".55"')+box(-2,-2,1,1,'#fff')+'</g>'))
  picture+=loop(10,i=>sparkle(56+(i*97)%290,22+i*17%80,i))
  // Branching reef corals and seaweed.
  const reef='M-3 0V-12H-13V-16H-18V-32H-14V-20H-10V-27H-7V-16H-3V-39H0V-32H5V-46H9V-28H1V-10H7V-19H13V-26H17V-16H11V-6H2V0Z'
  picture+=[[46,1.2],[71,.8],[142,.55],[243,.72],[311,.8],[348,1.35]].map(([x,s],i)=>group(x,132,'<g transform="scale('+s+')">'+spin(-2,3,6+i%3)+svg(i%2?teal:coral,reef)+'</g>')).join('')
  // Bolted window frame, side instruments and lamp.
  const braces='M0 0H400V180H0Z M24 131H376V44H368V30H359V23H344V17H56V23H41V30H32V44H24Z'
  picture+=svg(ink,braces,'fill-rule="evenodd"')+svg(frame,'M0 0H400V10H349V15H335V9H61V14H49V10H0Z M0 13H20V127H0Z M380 13H400V127H380Z')
  picture+=loop(11,i=>box(46+30*i,3,4,4,light))+loop(7,i=>box(8,16+17*i,4,4,light)+box(388,16+17*i,4,4,light))
  picture+=box(30,129,341,2,light)+box(0,132,400,48,frame)+box(0,133,400,3,light)+box(0,156,400,24,ink)+box(0,157,400,2,'#6a769d')
  picture+=loop(22,i=>box(4+18*i,163,13,12,frame)+box(6+18*i,164,9,2,i%4?light:teal))
  picture+=group(65,8,box(-1,0,2,21,ink)+box(-6,20,12,7,frame)+svg(ink,'M-7 24H7L14 40H-14Z')+box(-11,37,22,2,gold)+box(-6,40,12,3,white)+svg(gold,'M-9 40H9L24 96H-24Z','opacity=".12"'))
  picture+=group(49,140,box(-22,-30,44,31,ink)+box(-19,-27,38,19,teal)+box(-17,-25,34,15,frame)+svg(teal,'M-16-17H-9V-21H-3V-16H4V-20H8V-17H15V-15H6V-18H5V-14H-5V-19H-7V-15H-16Z')+box(-17,-5,11,2,pink)+box(9,-5,7,2,gold))
  // Calico, wearing a brass diving helmet and watching the passing jellyfish.
  const visor='M-25-10H-22V-17H-17V-21H-10V-24H10V-21H17V-17H22V-10H25V10H22V17H17V21H10V24H-10V21H-17V17H-22V10H-25Z'
  picture+=group(137,107,box(-16,18,32,20,ink)+box(-13,20,26,15,'#ef9f6d')+box(-18,34,12,5,white)+box(6,34,12,5,white)+
    svg(ink,visor,'transform="scale(1.14)"')+svg(gold,visor)+svg('#5e8cc1',visor,'transform="scale(.86)"')+
    svg(white,'M-16-13L-7-7H6L15-14V10H10V15H-10V11H-16Z')+svg('#ec9562','M-16-12L-6-6V-3H-16Z M8-7L15-13V-1H9Z')+svg(ink,'M-8-1h3v6h-3ZM6-1h3v6H6ZM-1 6h3v2h-3Z')+svg(pink,'M-12 5h4v2h-4ZM9 5h4v2H9Z')+
    svg('#fff','M-17-9h4v-5h7v-3h-9v5h-2Z M12 13h4v-4h-2v2h-2Z')+box(-31,-6,6,16,ink)+box(25,-6,6,16,ink)+box(-29,-4,5,10,gold)+box(24,-4,5,10,gold))
  // Treasure chest with a floating, faceted seasonal relic.
  picture+=group(261,143,svg(ink,'M-32 0V-39H-27V-44H27V-39H32V0Z')+box(-29,-38,58,15,'#ae625a')+box(-26,-35,52,12,'#5d374d')+
    box(-29,-20,58,17,'#b56258')+box(-29,-22,58,4,gold)+box(-23,-18,5,15,gold)+box(18,-18,5,15,gold)+box(-5,-21,10,11,gold)+box(-2,-19,4,6,ink)+
    loop(11,i=>box(-27+5*i,-26-i%3,5,4,i%2?gold:white))+
    '<g>'+move('0 0;0 -4;0 0',4)+svg(coral,'M0-64L12-50L0-34L-12-50Z')+svg(white,'M0-64V-50H-12Z')+svg('#662676','M0-34V-50H12Z','opacity=".39"')+'</g>'+
    sparkle(18,-52,1)+sparkle(-17,-44,3)+sparkle(33,-32,5))
  picture+=group(355,141,box(-17,-3,34,4,ink)+box(-9,-10,18,8,gold)+svg(ink,visor,'transform="translate(0 -23) scale(.67)"')+svg(light,visor,'transform="translate(0 -23) scale(.56)"')+group(0,-23,'<g>'+spin(-45,55,13)+svg('#db4770','M-3 1L0-12L3 1Z')+svg(ink,'M-3 0L0 11L3 0Z')+'</g>'))
  return picture+'</g></svg>'
}
function atlasArt(night,year,entries){
 const counts=[0,0,0,0]
 for(const repo of entries){
  const date=String(repo.created_at),m=Number(date.slice(5,7))
  if(date.startsWith(year+'-')&&Number.isInteger(m)&&m>0&&m<=12)counts[Math.floor((m-1)/3)]++
 }
 const countLabel=n=>n+' project'+(n===1?'':'s')
 const total=countLabel(counts.reduce((a,b)=>a+b,0))
 const ink=night?'#0a1b44':'#244369',foam=night?'#7ce7e4':'#f4fffa',route=night?'#ffde9c':'#195987'
 const sand=night?'#bd9ba0':'#ffe4a3',rock=night?'#604b78':'#c37969'
 const leaves=night?'#27808a':'#27a581',glow=night?'#ffe17d':'#fffbde'
 const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
 const p=(fill,d,extra='')=>`<path fill="${fill}" d="${d}" ${extra}/>`
 const r=(x,y,w,h,c)=>p(c,`M${x} ${y}h${w}v${h}h-${w}Z`)
 const g=(x,y,body,extra='')=>`<g transform="translate(${x} ${y})" ${extra}>${body}</g>`
 const drift=(dy,dur)=>`<animateTransform attributeName="transform" type="translate" values="0 0;0 ${dy};0 0" dur="${dur}s" repeatCount="indefinite"/>`
 const text=(x,y,str,anchor='middle',size=12,c='#fff')=>`<text x="${x}" y="${y}" text-anchor="${anchor}" font-size="${size}" fill="${c}">${str}</text>`
 const locations=[[78,67],[286,60],[325,159],[131,160]]
 const jewels=['#93ddff','#ff9cc4','#66e6b5','#ffc57d']
 const quarterNames=counts.map((n,i)=>'Q'+(i+1)+' · '+countLabel(n))
 const sea=night?['#192961','#135184','#123766']:['#80d9f1','#4dbedb','#57cdda']
 let art=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 408" role="img"><title>Project Atlas · ${year}</title><desc>Public repositories by creation date. ${quarterNames.join(', ')}.</desc>
 <defs><clipPath id="border"><rect width="400" height="204" rx="12"/></clipPath><linearGradient id="sea" x2=".7" y2="1">${sea.map((c,i)=>`<stop offset="${i/2}" stop-color="${c}"/>`).join('')}</linearGradient></defs>
 <g transform="scale(2)" clip-path="url(#border)" font-family="Arial,sans-serif" font-weight="700"><g shape-rendering="crispEdges">`
 art+=r(0,0,400,204,'url(#sea)')
 art+=p(foam,'M-4 70H36V64H76V60H142V63H160V70H191V73H216V77H250V72H275V90H246V95H185V89H159V85H123V82H98V84H49V90H14V94H-4Z M-4 164H14V161H67V155H99V153H131V145H178V150H219V157H257V163H284V164H314V188H261V182H221V178H200V173H157V170H116V175H79V180H49V182H-4Z','opacity=".1"')
 art+=repeat(3,k=>`<g opacity="${[.17,.3,.53][k]}">${drift(k===1?2:-2,7+3*k)}${p(foam,repeat(39,i=>`M${(53*i+23*k)%400} ${25+(33*i+71*k)%178}h${3+(i*5)%8}v1h-${3+(i*5)%8}Z`))}</g>`)
 const sparkle='M-1-3H1V-1H3V1H1V3H-1V1H-3V-1H-1Z'
 art+=repeat(18,i=>g(11+i*73%380,27+i*83%166,`<path fill="${foam}" d="${sparkle}"><animate attributeName="opacity" values=".2;.9;.2" dur="${4+i%4}s" begin="-${i%5}s" repeatCount="indefinite"/></path>`))
 art+='</g>'
 const course='M125 66C169 83 178 20 231 60M341 64C408 67 383 120 350 148M281 157C227 169 246 99 166 151'
 art+=`<path d="${course}" fill="none" stroke="${route}" stroke-width="2" stroke-dasharray="1 5" stroke-linecap="round"/>`
 art+='<g shape-rendering="crispEdges">'
 // Compass and little sailboat.
 art+=g(32,150,p(ink,'M-14-7H-10V-11H-6V-14H6V-11H10V-7H14V7H10V11H6V14H-6V11H-10V7H-14Z','opacity=".46"')+p(foam,'M0-19L4-4 17 0 4 4 0 18-4 4-17 0-4-4Z')+p('#f77576','M0-19L4-4 0 0-4-4Z')+p(ink,'M0 0L4 4 0 18ZM0 0L-4-4-17 0Z'))
 art+=g(182,52,p(foam,'M-22 6h17v1h-17ZM-5 8H14V9H-5ZM-17 11H-8V12H-17Z')+'<g>'+drift(-2,4)+p(ink,'M-16 0H16V3H12V6H-12V3H-16Z M-1 0V-25H1V0Z')+r(-13,1,26,2,'#fc8d50')+p('#ff717e','M1-25H10L7-23 10-21H1Z')+p('#fffce2','M-3-21V-2H-15V-5H-13V-8H-11V-11H-9V-14H-7V-17H-5V-21Z M2-17H4V-14H6V-11H8V-8H10V-5H12V-2H2Z')+r(-12,-5,9,2,'#fbc271')+'</g>')
 const tree=(x,y,q)=>{
  const leaf=[night?'#b6ceff':'#f3fbff','#ffabc8',night?'#56cd98':'#8bdf65','#ffb452'][q]
  const shade=[night?'#6087a8':'#71b6c3','#df648f',leaves,'#e4654e'][q]
  let stem=p(ink,'M-5 0H6V2H-5Z','opacity=".25"')+r(-1,-12,3,13,'#6a3b58')
  if(q===0)stem+=p(shade,'M-1-20H1V-16H4V-12H6V-9H4V-7H7V-3H-7V-7H-5V-9H-6V-12H-4V-16H-1Z')+p(leaf,'M-2-20H2V-16H4V-13H-4V-16H-2Z M-5-11H5V-9H-5Z M-6-7H6V-5H-6Z')
  else if(q===2)stem+=p(shade,'M0-14H9V-12H13V-7H10V-10H5V-11H3V-8H5V-5H2V-7H-2V-10H-7V-8H-11V-12H-8V-14Z')+p(leaf,'M-10-16H-6V-18H-3V-16H1V-19H8V-17H5V-14H0V-11H-4V-14H-10Z')
  else stem+=p(shade,'M-10-15H-7V-21H6V-17H10V-9H6V-6H-6V-8H-10Z')+p(leaf,'M-11-13V-17H-8V-20H-5V-23H5V-20H7V-16H10V-12H5V-10H-5V-13Z')+p('#fff8ce','M-6-18h4v2h-4ZM2-14h2v2H2Z')
  return g(x,y,stem)
 }
 const house=(x,y,k,q)=>{
  const roof=['#f76c62','#485caa','#fa985a','#b461a4'][(k+q)%4]
  return g(x,y,p(ink,'M-7-1H9V2H-7Z','opacity=".32"')+r(-6,-8,13,9,ink)+r(-5,-7,11,7,night?'#9494bf':'#fff6cf')+r(3,-6,3,6,night?'#666093':'#e9b48a')+r(-4,-5,3,5,ink)+r(0,-5,2,3,night?glow:'#417092')+
   p(ink,'M-8-6V-9H-6V-11H-4V-13H-2V-15H4V-13H6V-11H8V-6Z')+p(roof,'M-7-7V-9H-5V-11H-3V-13H3V-11H5V-9H7V-7Z')+r(-3,-13,6,1,q===0?'#fff':'#ffc6a2'))
 }
 const spots=[[-8,-8],[13,-6],[-25,3],[29,3],[-6,7],[12,8],[-34,-5],[31,-8],[44,-1],[-41,4],[-23,-9],[0,-1]]
 const landmark=q=>{
  if(q===0)return g(-13,-7,p('#657baf','M-28 0V-5H-23V-11H-19V-16H-14V-21H-9V-29H-4V-34H4V-28H9V-22H13V-17H17V-12H22V-7H27V0Z')+p('#455689','M0-31L19 0H0Z')+p('#eefaff','M-16-16V-22H-10V-29H-5V-34H4V-29H9V-21H13V-16H8V-18H2V-15H-2V-20H-7V-17Z'))
  if(q===1)return g(-16,-5,r(-11,-23,4,24,'#c8435f')+r(7,-23,4,24,'#c8435f')+r(-15,-19,30,3,'#d5504e')+r(-2,-24,4,6,ink)+r(-16,-25,32,3,'#ed5e55')+p(ink,'M-19-29H-14V-27H14V-29H19V-24H-19Z')+r(-11,-4,4,5,ink)+r(7,-4,4,5,ink))
  if(q===2)return g(-12,-7,r(-7,-26,14,27,ink)+r(-5,-25,10,25,'#fff8e9')+r(-5,-13,10,6,'#ee5e50')+r(-5,-21,10,4,'#ee5e50')+r(-9,-30,18,5,ink)+r(-6,-35,12,6,ink)+r(-4,-34,8,7,'#ffda66')+p('#ff6862','M-8-34V-37H-4V-40H-1V-43H1V-40H4V-37H8V-34Z')+`<path d="M-5-31L-34-38V-28Z" fill="#fffcd7"><animate attributeName="opacity" values=".12;.8;.12" dur="6s" repeatCount="indefinite"/></path>`)
  return g(-10,-9,r(-8,-22,17,23,ink)+r(-6,-20,13,20,night?'#ac8ca6':'#ffeab9')+p('#db6760','M-10-20V-24H-7V-27H-4V-30H4V-27H7V-24H10V-20Z')+'<g transform="translate(0 -19)"><g><animateTransform attributeName="transform" type="rotate" from="0" to="360" dur="20s" repeatCount="indefinite"/>'+repeat(4,i=>`<g transform="rotate(${90*i})">${r(-1,-17,2,18,ink)}${r(0,-17,5,11,'#fff6c8')}</g>`)+r(-2,-2,4,4,ink)+'</g></g>')
 }
 const island=(q,n)=>{
  const grass=night?['#91b6cd','#6aa3a6','#53bb96','#c3987d'][q]:['#ecf9ff','#b3df83','#7bd57a','#f3bc60'][q]
  const shape=[33,42,51,54,58,57,53,48,42,28]
  const contour=repeat(shape.length,(i)=>{
   const l=shape[i]-((i*13+q*7)%8),w=l+shape[i]-((i*5+q*11)%7)
   return `M-${l} ${i*3-15}h${w}v3h-${w}Z`
  })
  let body='<g opacity=".38"><g transform="scale(1.22 1.65)">'+p(foam,contour)+'</g></g>'
  body+=g(0,3,'<g transform="scale(1.12 1.32)">'+p(foam,contour)+'</g>')+g(0,5,p(rock,contour))+g(0,2,p(sand,contour))
  body+='<g transform="scale(.91 .88)">'+p(grass,contour)+'</g>'+p(sand,'M-37-1H-10V-6H4V-3H-6V1H29V4H4V13H1V4H-37Z')
  body+=p(jewels[q],repeat(8,i=>`M${-38+i*10} ${7-(i*3)%11}h2v2h-2Z`))
  body+=tree(-36,-4,q)+tree(28,-6,q)+landmark(q)
  if(n<3)body+=tree(12,1,q)+tree(39,2,q)
  body+=tree(-43,3,q)
  body+=spots.slice(0,Math.min(n,spots.length)).map(([x,y],i)=>({x,y,i})).sort((a,b)=>a.y-b.y).map(o=>house(o.x,o.y,o.i,q)).join('')
  body+=r(-3,12,7,11,'#764766')+repeat(4,i=>r(-2,13+i*3,5,2,'#dba572'))
  return body
 }
 art+=locations.map(([x,y],i)=>g(x,y,island(i,counts[i]))).join('')
 art+='</g>'
 art+=locations.map(([x,y],i)=>g(x,y+32,`<rect x="-55" y="-8" width="110" height="18" rx="6" fill="#132d54" stroke="${jewels[i]}"/>`+text(0,5,quarterNames[i],'middle',12))).join('')
 art+=text(15,17,'Project Atlas','start',13,night?'#f1fdff':ink)+text(385,17,year+' · '+total,'end',12,night?'#f1fdff':ink)
 return art+'</g></svg>'
}
function cityArt(night,year,entries){
 const months='Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ')
 const records=new Map(entries.filter(([date,n])=>date.startsWith(year+'-')&&Number.isFinite(n)&&n>=0))
 const last=[...records.keys()].sort().pop()
 const latest=last?+last.slice(5,7)-1:-1
 const data=months.map((label,index)=>{
  const days=new Date(Date.UTC(year,index+1,0)).getUTCDate()
  let count=0,seen=0
  for(let d=1;d<=days;d++){
   const value=records.get(year+'-'+String(index+1).padStart(2,'0')+'-'+String(d).padStart(2,'0'))
   if(value!==undefined){count+=value;seen++}
  }
  return {label,count,seen,partial:seen>0&&seen<days}
 })
 const peak=Math.max(1,...data.map(m=>m.count)),total=data.reduce((n,m)=>n+m.count,0)
 const ink=night?'#effbff':'#10375d',label=night?'#d7f5ff':'#224466',ground=night?'#091934':'#e4f8ff'
 const pane=night?['#254379','#147e96','#455685']:['#3379a8','#15869e','#576bac']
 const wall=night?['#172c57','#15506c','#303767']:['#205886','#196583','#385984']
 const glass=night?['#89f8e3','#ffe2a3','#9acdff']:['#b5ecff','#ffdeb4','#88eee4']
 const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
 const text=(x,y,size,str,c=ink,anchor='middle',extra='')=>`<text x="${x}" y="${y}" text-anchor="${anchor}" font-size="${size}" fill="${c}" ${extra}>${str}</text>`
 const blink=s=>`<animate attributeName="opacity" values="1;.3;1" dur="${s}s" repeatCount="indefinite"/>`
 const tally=last?total.toLocaleString('en-US')+' contribution'+(total===1?'':'s'):'No records'
 const legend=[last?'Through '+months[latest]+' '+Number(last.slice(-2)):'No calendar data',data.some(m=>m.partial)?'* Partial month':'',data.some(m=>!m.seen)?'— No data':''].filter(Boolean).join('    ·    ')
 const details=data.map(m=>m.label+' '+(m.seen?m.count+(m.partial?' (partial)':''):'unavailable')).join(', ')
 const glow=night?'#82ecef':'#fffbce'
 const orb='<path d="M-12-24H12V-20H18V-14H22V-8H26V8H22V14H18V20H12V24H-12V20H-18V14H-22V8H-26V-8H-22V-14H-18V-20H-12Z"/>'
 let sky=`<g transform="translate(384 56)" fill="${glow}"><g opacity=".16" transform="scale(1.6)">${orb}</g><g opacity=".3" transform="scale(1.26)">${orb}</g>${orb}${night?'<path d="M-5-24H12V-20H18V-14H22V-8H26V8H22V14H10V10H2V4H-5V-6H-9V-16H-5Z" fill="#143760"/>':''}</g>`
 if(night)sky+=repeat(40,i=>`<path transform="translate(${(i*157+16)%800} ${48+i*13%102})" d="${i%5?'M0 0h2v2H0Z':'M-1-5H1V-1H5V1H1V5H-1V1H-5V-1H-1Z'}" fill="#f3fdff">${i%4?'':blink(3+i%6)}</path>`)
 else sky+='<path d="M237 59h5v3h6v-3h5M263 51h4v3h6v-3h4M274 73h4v3h6v-3h4" stroke="#28628a" stroke-width="3" fill="none"/>'
 sky+=repeat(6,i=>`<g transform="translate(${i*170-64} ${[84,73,100,91,63,109][i]}) scale(${i%2?1:.7})" opacity="${night?.1:.59}"><path fill="#fff" d="M0 0v-6h20v-8h12v-8h22v6h12v6h14v6h26v4ZM16 8h48v3H16Z"><animateTransform attributeName="transform" type="translate" values="0 0;42 0;0 0" dur="${34+i*3}s" repeatCount="indefinite"/></path></g>`)
 sky+=repeat(2,j=>`<g opacity="${j?.35:.19}" fill="${night?'#112850':'#497fa8'}">${repeat(28,i=>{
  const x=i*30-13,h=(j?12:35)+(i*41+j*239+i*i*3)%57
  return `<path d="M${x} 246v-${h}h8v-9h14v9h8v${h}Z"/>`
 })}</g>`)
 const base=246
 let towers='',numbers='',labels=''
 data.forEach(({label:name,count,seen,partial},i)=>{
  const center=48+i*64
  const h=Math.round(148*count/peak),y=base-h,style=i%3
  labels+=text(center,293,20,name+(partial?'*':''),label,'middle',seen?'':'opacity=".68"')
  if(!seen){
   towers+=`<path stroke="${ink}" stroke-width="2" stroke-dasharray="5 4" fill="none" opacity=".47" d="M${center-22} 245v-21h44v21"/>`
  }else if(h){
   const top=glass[style]
   const panes=['','','','']
   for(let row=0;row*10+11<=h;row++){
    for(let col=0;col<4;col++){
     const key=(row*17+col*37+i*13+row*col*3)%19
     const index=key<8?0:key<14?1:key<18?2:3
     const width=style===1?8:6
     panes[index]+=`M${5+10*col} ${6+10*row}h${width}v5h-${width}Z`
    }
   }
   const lit=panes.map((d,k)=>d?`<path d="${d}" fill="${[wall[style],top,glass[(style+1)%3],glow][k]}">${k===3?blink(4+i%5):''}</path>`:'').join('')
   towers+=`<g transform="translate(${center-25} ${y})"><rect width="50" height="${h}" fill="${pane[style]}"/><rect x="43" width="7" height="${h}" fill="${wall[style]}"/>${lit}<rect width="50" height="${Math.min(4,h)}" fill="${wall[style]}"/><path d="M0 0h41v2H0Z" fill="${top}"/></g>`
  }
  const amount=seen?String(count):'—'
  numbers+=text(center,(seen?y:224)-8,Math.min(21,Math.floor(93/amount.length)),amount,ink,'middle',`paint-order="stroke" stroke="${night?'#163564':'#e0f8ff'}" stroke-width="4" stroke-linejoin="round"`)
 })
 const train=`<g transform="translate(144 247)"><animateTransform attributeName="transform" type="translate" values="-190 247;805 247" begin="-6s" dur="26s" repeatCount="indefinite"/>${repeat(3,i=>`<g transform="translate(${i*60} 0)"><path d="M0 14V3h4V0h46v3h5v5h3v6Z" fill="#e1fcff"/><path d="M0 10h58v3H0Z" fill="#ff916e"/><path fill="#31638a" d="M5 3h7v5H5ZM16 3h7v5H16ZM27 3h7v5H27ZM38 3h7v5H38ZM49 4h5v4h-5Z"/></g>`)}</g>`
 return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 332" role="img" aria-label="Contribution City for ${year}"><title>Contribution City · ${year}</title><desc>${details}</desc><defs><clipPath id="city"><rect width="800" height="332" rx="23"/></clipPath><linearGradient id="sky" x2="0" y2="1"><stop stop-color="${night?'#091838':'#82d1ff'}"/><stop offset=".6" stop-color="${night?'#276691':'#e2faff'}"/><stop offset="1" stop-color="${night?'#598cab':'#ffddbd'}"/></linearGradient></defs><g clip-path="url(#city)" font-family="Arial,sans-serif" font-weight="700"><g shape-rendering="crispEdges"><path d="M0 0H800V246H0Z" fill="url(#sky)"/>${sky}${towers}<path d="M0 246H800V332H0Z" fill="${ground}"/><path d="M0 246H800V265H0Z" fill="${night?'#10254a':'#326789'}"/><path d="M0 261H800V263H0Z" fill="#7be1df"/>${train}</g>${text(26,36,26,'Contribution City',ink,'start')}${text(774,36,21,year+' · '+tally,ink,'end')}${numbers}${labels}${text(400,319,17,legend,label)}</g></svg>`
}

// Profile portrait, project illustrations, daily draw and personal collection.
const available=['Keyboard-Test','24-hour-clock','Small-fan','Portable-mini-air-conditioner'].map((slug,i)=>repos.some(r=>r.name===slug)?i:-1).filter(i=>i!==-1)
if(!available.length)throw Error('No public studio projects available')
const focus=available[artDay%available.length]
const formNames=['Sprout','Sailor','Winged','Crowned']
const gates=[0,100,300,700]
const stage=gates.filter(gate=>xp>=gate).length-1
const companion=formNames[stage]+' Cat'
const highlight='#ffffff'
const seasonNote=(event||label).toUpperCase()
const rarity=['Common','Rare','Epic','Legendary'][stage]
const gear=['Leaf pin','Seafoam scarf','Lilac wings','Sun crown']
const costume=gear.slice(0,stage+1)
const cardNo='AN-'+joined.replaceAll('-','').slice(2)
panel('passport',800,315,night=>{
 const pic=fs.readFileSync('assets/gallery/sky'+(night?portraitNight:portraitDay)+'.webp').toString('base64')
 const stars=Array.from({length:4},(_,i)=>`<path d="M0-13L4-4L14-4L6 3L9 13L0 7L-9 13L-6 3L-14-4L-4-4Z" fill="${i<=stage?gold:ice}" opacity="${i<=stage?1:.22}" transform="translate(${634+i*37} 135)"/>`).join('')
 return `<clipPath id="portrait"><path d="M0 0H300L246 315H0Z"/></clipPath>
 <g clip-path="url(#portrait)"><image width="300" height="315" preserveAspectRatio="xMidYMid slice" xlink:href="data:image/webp;base64,${pic}"/>
 <rect y="253" width="261" height="62" fill="#0a2343" opacity=".84"/>${pixel(cardNo,38,273,3.6,'#d5f4ff')}</g>
 <path d="M300 0L246 315M310 0L256 315" stroke="url(#rim)" stroke-width="4"/>
 ${pixel('ANAN',340,33,6,highlight)}
 ${textAt(755,67,'LV. '+level,31,gold,'end',700)}
 ${textAt(339,106,'Web maker   /   Water',24,ice,'start')}
 ${textAt(339,148,rarity+'  ·  Builder',26,highlight,'start') +stars}
 <path d="M340 169H756" stroke="url(#rim)" opacity=".75" stroke-width="2"/>
 ${textAt(340,208,greeting+', traveler!',27,highlight,'start',500)}
 <rect x="340" y="229" width="415" height="12" rx="6" fill="${night?'#071b3a':'#c3deee'}"/>
 <rect x="340" y="229" width="${xp%100*4.15}" height="12" rx="6" fill="${night?'url(#gem)':'#0086af'}"/>
 ${textAt(340,281,xp+' XP',24,highlight,'start')+textAt(755,281,(100-xp%100)+' XP to level up',22,ice,'end',500)}`
})
// Use the same UTC dates as GitHub's public squares. Missing dates don't count as zero.
const daily=history.get(today)
const lastSeven=days.slice(-7)
const activeWeek=lastSeven.filter(([,n])=>n>0).length
const quests=[
 ['Make a contribution today',daily,1],
 ['Reach three contributions today',daily,3],
 ['Be active on three of seven days',lastSeven.at(-1)[0]===today?activeWeek:null,3]
]
const done=quests.filter(([,n,limit])=>n>=limit).length
panel('quests',800,266,`${pixel('DAILY QUESTS',36,31,4,gold)}${textAt(758,57,today+' UTC',23,ice,'end')}
 ${quests.map(([goal,n,target],i)=>{
 const ok=n>=target
 return `<g transform="translate(0 ${104+i*61})"><rect x="38" y="-21" width="27" height="27" rx="5" stroke="${ice}" stroke-width="3" fill="none"/>${ok?`<path d="M44 -8l6 7 14-18" stroke="${ice}" fill="none" stroke-width="5"/>`:''}
 ${textAt(86,0,goal,25,highlight,'start',500)}
 <rect x="534" y="-13" width="120" height="12" rx="6" fill="${ice}" opacity=".22"/>
 <rect x="534" y="-13" width="${Math.min(1,(n||0)/target)*120}" height="12" rx="6" fill="${ok?ice:gold}"/>
 ${textAt(757,0,n==null?'N/A':Math.min(target,n)+' / '+target,24,ok?ice:gold,'end')}</g>`
 }).join('')}`)
// Branches name languages found in the project scan and tools from the existing toolbox.
const skillGroups=[['INTERFACE',['HTML','CSS','JavaScript']],['DATA',['PHP','SQLite']],['AUTOMATION',['Python','Shell']]]
panel('tree',800,450,`${pixel('SKILL TREE',400,29,4,gold,true)}
 <path d="M400 74V100H140V145 M400 100V145 M400 100H660V145" stroke="${ice}" opacity=".68" fill="none" stroke-width="3"/>
 <path d="M400 78L412 100L400 122L388 100Z" fill="url(#gem)"/>
 ${skillGroups.map(([key,skills],j)=>{
 const x=140+260*j,tint=[ice,gold,'#f7c5ff'][j]
 return `<g transform="translate(${x} 154)">
 ${pixel(key,0,0,3.1,tint,true)}
 <path d="M0 28V49${skills.slice(1).map((_,k)=>'M0 '+(103+77*k)+'v23').join('')}" stroke="${tint}" stroke-width="3" stroke-dasharray="5 6"/>
 ${skills.map((skill,k)=>`<g transform="translate(0 ${76+77*k})">
 <rect x="-106" y="-27" width="212" height="54" rx="13" fill="${tint}" fill-opacity=".11" stroke="${tint}" stroke-width="2"/>
 <path d="M-84 -8L-76 0L-84 8L-92 0Z" fill="${tint}"/>
 ${textAt(7,9,skill,24,highlight)}</g>`).join('')}</g>`
 }).join('')}`,false)
const mapProjects=ordered.filter(p=>p.created_at.startsWith(year+'-'))
const mapLinks=[0,1,2,3].map(q=>{
 const projects=mapProjects.filter(p=>Math.floor((Number(p.created_at.slice(5,7))-1)/3)===q)
 return projects.length?'**Q'+(q+1)+'** · '+projects.map(p=>'['+(pretty[p.name]||p.name.replaceAll('-',' '))+']('+base+'/'+p.name+')').join(' · '):''
}).filter(Boolean).join('\n\n')
themes('atlas',night=>atlasArt(night,year,mapProjects))
themes('secret',night=>secretRoom(night,season))
const weatherIndex=Math.floor(Math.abs(Math.sin((artDay*2+Number(dayTime))*7381.729))*1000)%10
const conditions=[['Clear','Clear','Clear','Clear','Snow','Snow','Snow','Snow','Rain','Storm'],['Clear','Clear','Clear','Clear','Clear','Rain','Rain','Rain','Rain','Storm'],['Clear','Clear','Clear','Clear','Clear','Clear','Rain','Rain','Storm','Storm'],['Clear','Clear','Clear','Clear','Clear','Clear','Rain','Rain','Rain','Storm']]
const skyState=conditions[season][weatherIndex]
const draws=[
 ['Tailwind','A small push will carry you further.','Paper plane'],
 ['Blue hour','An old idea gets a second chance.','Moonstone'],
 ['Clear skies','Today favors a fresh start.','Sunflower'],
 ['First light','Look closely at the little things.','Dewdrop'],
 ['High tide','A shared idea will grow.','Seashell'],
 ['Starlight','Take the scenic route today.','North star'],
 ['Spring rain','Give a slow project time to bloom.','Bluebell'],
 ['Home port','A familiar tool has a new use.','Brass key'],
 ['Cloud break','A short break brings a new angle.','Silver cloud']
]
const [luck,hint,charm]=draws[(artDay*5+1)%draws.length]
const charms=[
 'M-46 -5L43 -39L12 38L-3 12L43 -39L-17 4Z M-3 12L-15 29L-17 4',
 'M18 -40A43 43 0 1 0 40 21A38 38 0 0 1 18 -40Z',
 'M0 -16A16 16 0 1 0 .1 -16Z M0 -29V-44M0 29V44M29 0H44M-29 0H-44M21 21L31 31M-21 -21L-31 -31M21 -21L31 -31M-21 21L-31 31',
 'M0 -45Q-56 16 -19 35Q0 47 19 35Q56 16 0 -45Z M-15 7Q-17 18 -8 22',
 'M-16 35L-43 -8Q-34 -43 0 -38Q34 -43 43 -8L16 35Z M-3 34L-19 -32M3 34L19 -32M0 34V-37',
 'M0 -43L11 -13L43 -13L17 7L27 39L0 20L-27 39L-17 7L-43 -13L-11 -13Z',
 'M0 -43V-31C-34 -33 -19 5 -39 16H39C19 5 34 -33 0 -31 M-11 24Q0 44 11 24',
 'M2 -13A20 20 0 1 0 -12 1L27 40L40 27L28 15L20 23L12 15L20 7Z',
 'M-26 23A17 17 0 1 1 -25 -11A26 26 0 0 1 25 -11A17 17 0 1 1 26 23Z'
]
panel('fortune',800,204,`<g transform="translate(108 102)">
 <circle r="76" stroke="${ice}" stroke-dasharray="3 8" fill="none" stroke-width="3"><animateTransform attributeName="transform" type="rotate" from="0" to="360" dur="65s" repeatCount="indefinite"/></circle>
 <circle r="63" fill="url(#rim)" fill-opacity=".2" stroke="url(#rim)" stroke-width="2"/>
 <path d="${charms[(artDay*5+1)%draws.length]}" stroke="${gold}" fill="none" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"/>
 </g>${textAt(220,45,'DAILY FORTUNE    /    '+local,21,gold,'start')}
 ${textAt(219,99,luck,43,highlight,'start',700)}
 ${textAt(220,141,hint,27,highlight,'start',500)}
 ${textAt(220,177,'Lucky charm  ·  '+charm,22,ice,'start')}`)
const specimens=[
 ['Tinkerer',repos.length,10,'projects','M-19 0H19M0 -19V19M-13 -13L13 13M13 -13L-13 13'],
 ['Star catcher',stars,10,'stars',charms[5]],
 ['Steady hand',longest,5,'streak days','M0-21L16 0 0 21-16 0Z'],
 ['Polyglot',dimensions.length,4,'languages','M-10-13L-23 0-10 13M10-13L23 0 10 13M5-21L-5 21'],
 ['Navigator',xp,400,'XP','M-7-7L20-20 7 7-20 20Z'],
 ['High flyer',xp,700,'XP',charms[0]]
]
const unlocked=specimens.filter(([,v,n])=>v>=n)
panel('album',780,354,specimens.map(([name,v,n,unit,path],i)=>{
 const earned=v>=n
 const color=earned?gold:ice
 return `<g transform="translate(${130+260*(i%3)} ${68+166*Math.floor(i/3)})">
 <path d="M0 -44L39 -22V22L0 44L-39 22V-22Z" fill="${earned?'url(#gem)':'#7b97b2'}" fill-opacity="${earned?1:.2}" stroke="${color}" stroke-width="2"/>
 <path d="M0 -33L29 -17V17L0 33L-29 17V-17Z" fill="${earned?'#0c3358':'#394e66'}"/>
 <path d="${earned?path:'M-12-3H12V15H-12ZM-7-3V-9A7 7 0 0 1 7-9V-3'}" fill="none" stroke="${earned?'#ffde98':'#cce4ed'}" stroke-width="${earned&&[1,5].includes(i)?6:3}" transform="scale(${earned&&[1,5].includes(i) ? .48 : 1})" stroke-linejoin="round"/>
 ${textAt(0,77,name,24,highlight)}${textAt(0,103,n+' '+unit,21,ice,'middle',400)}</g>`
}).join(''))
themes('room',night=>studioRoom(night,focus,season,skyState))
themes('city',night=>cityArt(night,year,all))
const spotlights=[
 ['Keyboard-Test','Keyboard Test','Keyboard events','Press a key and watch it light up. Try a few together to test shortcuts.'],
 ['24-hour-clock','24-Hour Clock','Date API','Switch from 12 to 24 hours and watch the hands keep time.'],
 ['Small-fan','Desk Fan','Animation frames','Pick a speed, turn the fan off and watch the blades coast to a stop.'],
 ['Portable-mini-air-conditioner','Mini Air Conditioner','Web Audio','Switch the air conditioner on, set a temperature and follow the airflow.']
]
function illustration(i){
 const baseColor=[ice,gold,'#b3f2dc','#f7c5ff'][i]
 if(i===0)return ['QWERTY','ASDFGH','ZXCVBN'].map((row,y)=>[...row].map((letter,x)=>{
  const index='ASDF'.indexOf(letter)
  return `<g transform="translate(${x*47-144+y*7} ${y*47-68})"><rect width="42" height="42" rx="8" stroke="${baseColor}" stroke-width="2" fill="${baseColor}" fill-opacity=".08">
  ${index<0?'':`<animate attributeName="fill-opacity" values=".08;.65;.08;.08" keyTimes="0;.05;.22;1" begin="-${4-index*.62}s" dur="4s" repeatCount="indefinite"/>`}</rect>${textAt(21,29,letter,22,highlight)}</g>`
 }).join('')).join('')
 if(i===1)return `<circle r="80" fill="${baseColor}" fill-opacity=".08" stroke="${baseColor}" stroke-width="4"/>
 ${Array.from({length:12},(_,j)=>`<path d="M0-61V-70" stroke="${baseColor}" stroke-width="4" transform="rotate(${j*30})"/>`).join('')}
 <path d="M-34 -18L0 0 34-38" stroke="${highlight}" stroke-width="7" stroke-linecap="round" fill="none"/>
 <path d="M0-57V15" stroke="#e86f66" stroke-width="3"><animateTransform attributeName="transform" type="rotate" from="0" to="360" dur="60s" calcMode="linear" repeatCount="indefinite"/></path>
 <circle r="6" fill="${highlight}"/>`
 if(i===2)return `<g transform="translate(0 -14)"><path d="M0 66V93M-47 94H47" fill="none" stroke="${baseColor}" stroke-width="10" stroke-linecap="round"/>
 <circle r="69" stroke="${baseColor}" stroke-width="4" fill="${baseColor}" fill-opacity=".1"/>
 <g>${[0,120,240].map(a=>`<path transform="rotate(${a})" d="M0 0Q-72-69 8-58Q52-50 0 0Z" fill="${baseColor}" fill-opacity=".81"/>`).join('')}
 <animateTransform attributeName="transform" type="rotate" values="0;540;1620;1980;1980" keyTimes="0;.24;.62;.91;1" dur="8s" repeatCount="indefinite"/></g>
 ${[28,48,60].map(r=>`<circle r="${r}" stroke="${baseColor}" fill="none" opacity=".54"/>`).join('')}<circle r="12" fill="${highlight}"/></g>`
 return `<rect x="-122" y="-68" width="244" height="97" rx="18" fill="${ice}" fill-opacity=".15" stroke="${baseColor}" stroke-width="4"/>
 <path d="M-114 3H114M-92 15H92" stroke="${baseColor}" stroke-width="4"/>${textAt(56,-17,'22°C',28,highlight)}
 ${[-1,0,1].map((a,j)=>`<path d="M${a*49} 38 q 0 25 ${a*21} 32" stroke="${ice}" stroke-linecap="round" fill="none" stroke-width="6">
 <animateTransform attributeName="transform" type="translate" values="0 -4;0 14" dur="2.4s" begin="-${j*.4}s" repeatCount="indefinite"/>
 <animate attributeName="opacity" values="0;.95;0" dur="2.4s" begin="-${j*.4}s" repeatCount="indefinite"/></path>`).join('')}`
}
const features=spotlights.map(([slug,name,tech,intro],i)=>{
 const repo=repos.find(r=>r.name===slug)
 if(!repo)return ''
 const demo='https://game.anan666.cn/'+slug+'/',code=base+'/'+slug
 const date=repo.pushed_at.slice(0,10),likes=repo.stargazers_count
 panel('cover-'+i,800,226,`<g transform="translate(182 113)">${illustration(i)}</g>
 <path d="M358 35V191" stroke="${ice}" opacity=".4" stroke-width="2"/>
 ${textAt(395,58,(i===focus?'TODAY’S PICK':'STUDIO')+'     /     0'+(i+1),22,gold,'start')}
 ${textAt(393,124,name,name.length>16?35:41,highlight,'start',700)}
 ${textAt(395,172,tech,27,ice,'start',500)}`)
 return `<a href="${demo}">${pair('cover-'+i,name+' · Open interactive demo')}</a>

${intro}

**[Try it ↗](${demo})** · [Code](${code}) · ★ ${likes} · Pushed ${date}  
<sub>${repo.language||'Web'} · JavaScript · ${tech}</sub>`
})
const parts=[
 ['Studio','M4 5h16v12H4zM9 21h6M12 17v4M9 9l-2 2 2 2M15 9l2 2-2 2'],
 ['Activity','M3 19V8h5v11M10 19V3h5v16M17 19v-8h4v8M2 20h20'],
 ['Collection','M2 9l5-5h10l5 5-10 12zM2 9h20M12 21L8 9l4-5 4 5z'],
 ['Gallery','M3 4h18v16H3zM3 17l6-6 5 5 3-3 4 4M15 8a1 1 0 1 0 2 0a1 1 0 1 0-2 0']
]
const titles=parts.map(([title,d],i)=>section(title,d,i))
// Link to GitHub's rendered ID so jumping also works without the page's anchor script.
const quick=parts.map(([title],i)=>'['+title+'](#user-content-0'+(i+1)+'-'+title.toLowerCase()+')').join(' · ')

if(dimensions.length>=3){
 const pos=(i,r)=>[round(320+Math.sin(i*2*Math.PI/dimensions.length)*r),round(231-Math.cos(i*2*Math.PI/dimensions.length)*r)]
 const coords=f=>dimensions.map((d,i)=>pos(i,f(d)).join(',')).join(' ')
 let graph=[.25,.5,.75,1].map(n=>`<polygon points="${coords(()=>135*n)}" fill="none" stroke="#7cc9ec" opacity=".37"/>`).join('')
 graph+=dimensions.map((d,i)=>`<path d="M320 231L${pos(i,135)}" stroke="#9adaff" opacity=".35"/>`).join('')
 graph+=`<polygon points="${coords(d=>135*d[1]/sampled)}" stroke="#99f3ff" stroke-width="3" fill="#6adfff" fill-opacity=".36"/>`
 dimensions.forEach(([lang,count],i)=>{
 const [x,y]=pos(i,135*count/sampled),[lx,ly]=pos(i,173)
 graph+=`<circle cx="${x}" cy="${y}" r="5" fill="${gold}"/>`+textAt(lx,ly+6,escape(lang)+' · '+count,21)
 })
 panel('radar',640,470,graph+textAt(320,448,'REPOSITORIES BY LANGUAGE   /   '+sampled+' SAMPLED',16,ice))
}
const radar=dimensions.length>=3?pair('radar','Repository counts by language')+'\n\n'+dimensions.map(([l,n])=>l+' '+n).join(' · ')+'  \nA repository may use more than one language.':'Language coverage is temporarily unavailable.'
const badges=[[repos.length,'Projects','M0 -19v38M-19 0h38M-13 -13l26 26M13 -13l-26 26'],[stars,'Stars','M0 -24L6 -7L23 -7L10 4L14 21L0 11L-14 21L-10 4L-23 -7L-6 -7Z'],[longest,'Streak days','M-14 -5L0 -23L14 -5L0 21Z']]
panel('badges',780,218,badges.map(([n,name,path],i)=>`<g transform="translate(${130+260*i} 71)">
 <path d="M-26 18L-37 59L0 45L37 59L26 18" fill="#2d75ad"/>
 <path d="M0 -51L44 -25V25L0 51L-44 25V-25Z" fill="url(#gem)" stroke="${gold}" stroke-width="2"/>
 <path d="M0 -51V51L-44 25V-25Z" fill="#0667a5" opacity=".38"/>
 <path d="M0 -38L33 -19V19L0 38L-33 19V-19Z" fill="#0c3358"/>
 <path d="${path}" stroke="#ffdc94" fill="${i?"#ffdc94":'none'}" stroke-width="3"/>
 ${textAt(0,94,n,33,highlight)}${textAt(0,122,name,21,ice)}</g>`).join(''))
function thumbnail(n){
 const path='assets/gallery/sky'+n+'.webp'
 try{return execFileSync('python3',['-c','import sys; from PIL import Image; im=Image.open(sys.argv[1]); im.thumbnail((560,360)); im.save(sys.stdout.buffer,"WEBP",quality=82)',path],{timeout:5000,stdio:['ignore','pipe','ignore']}).toString('base64')}
 catch{return fs.readFileSync(path).toString('base64')}
}
const reel=pick.map((n,i)=>`<image x="${i*320}" y="0" width="310" height="180" preserveAspectRatio="xMidYMid slice" xlink:href="data:image/webp;base64,${thumbnail(n)}"/>`).join('')
write('profile/reel.svg',`<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 950 180"><defs><g id="strip">${reel}</g><clipPath id="mask"><rect width="950" height="180" rx="18"/></clipPath></defs><g clip-path="url(#mask)"><g><use xlink:href="#strip"/><use xlink:href="#strip" x="1280"/><animateTransform attributeName="transform" type="translate" values="0 0;-1280 0" dur="52s" repeatCount="indefinite"/></g></g></svg>`)
panel('guestbook',800,132,`${bubbles(5,780,120)}<g transform="translate(39 37)" stroke="${gold}" stroke-width="4" fill="none"><rect width="82" height="56" rx="6"/><path d="M2 4l39 29L80 4M3 52l26-26M79 52L53 26"/></g>
 ${textAt(158,60,'Sign my guestbook',34,highlight,'start')}${textAt(159,94,'What should I build next?',22,ice,'start',400)}
 <path d="M705 66h48m-20-20 20 20-20 20" stroke="${gold}" stroke-width="4" fill="none" stroke-linecap="round"/>`)
const sprite=['..........b....b.','..........bb..bb.','b.........bbbbbb.','bb.......bwwwwwwb','.b.......bwbwwbwb','.bbbbbbbbbwwppwwb','..bwwwwwbbbbbbbb.','..bwwwwwwwccccb..','..bwwwwwwwwwwb...','..bbbbbbbbbbbb...']
// Cat form follows observed lifetime contributions. Pace follows the last seven days.
function kitty(step,night){
 const scarf=['#7ad091','#38b9eb','#aa99ff','#ffb145'][step]
 const wool=night?'#f6fbff':'#fff8e8'
 const body=sprite.map((row,y)=>[...row].map((c,x)=>c==='.'?'':`<rect x="${x}" y="${y}" width="1" height="1" fill="${({b:'#173655',w:wool,p:'#ff91a6',c:scarf})[c]}"/>`).join('')).join('')
 const crown='<path fill="#e3951a" d="M10-4l2 1 1-2 1 2 2-1-1 3h-4Z"/><path fill="#ffdd61" d="M11-3h4v1h-4Z"/>'
 const wings='<path d="M8 7H5V6H3V4H2V1L5 3H7L9 5Z" fill="#ad9fee" stroke="#4b579b" stroke-width=".5"/><path d="M3 3l4 2H5L3 4Z" fill="#fff"/>'
 const leaves='<path d="M13 2V-1h-2V-3h2v2h1v-2h2v2h-2v3Z" transform="translate(0 0)" fill="#4aab79"/>'
 const bandana='<path d="M11 7H7V6H5V5H3V7H5V8H11Z" fill="#39b7df"/>'
 const outline=night?sprite.map((row,y)=>[...row].map((c,x)=>c==='.'?'':'M'+x+' '+y+'h1v1h-1Z').join('')).join(''):''
 return (night?'<path d="'+outline+'" fill="#8bcee9" stroke="#8bcee9" stroke-width=".52"/>':'')+body+(step<3?leaves:'')+(step>0?bandana:'')+(step>1?wings:'')+(step>2?crown:'')
}
const paws=[3,6,10,13].map((x,i)=>`<path fill="#173655" d="M${x} 10h2v2h-2Z"><animateTransform attributeName="transform" type="translate" values="-1 0;0 -1;1 0;0 0" calcMode="discrete" begin="${i%2?'-.3s':'0s'}" dur=".6s" repeatCount="indefinite"/></path>`).join('')
// The cat follows the sand to the water and pauses as the greeting appears.
const pace=(recentWeek>=10?16:recentWeek?22:30)+'s'
themes('shore',night=>{
 const bg=night?['#0b1633','#253974','#af7eaa','#19547c','#152a49']:['#94d9f6','#ffe6bf','#ffaf86','#348bae','#f6d299']
 const foam=Array.from({length:24},(_,i)=>`<path d="M${i*77%800} ${111+i*43%44}h${6+i*7%31}" stroke="${i%4?'#b8e6ed':'#ffefb2'}" stroke-width="3"><animate attributeName="opacity" values=".12;.68;.12" dur="${2+i%4}s" begin="-${i*.7}s" repeatCount="indefinite"/></path>`).join('')
 const pinpricks=Array.from({length:36},(_,i)=>`<path d="M${i*193%800} ${9+i*101%88}h3v3h-3Z" fill="#fff" opacity=".62"/>`).join('')
 return `${svgRoot} viewBox="0 0 800 222"><defs>
 <linearGradient id="sunset" x2="0" y2="1"><stop stop-color="${bg[0]}"/><stop offset=".64" stop-color="${bg[1]}"/><stop offset="1" stop-color="${bg[2]}"/></linearGradient>
 <clipPath id="end"><rect width="800" height="222" rx="21"/></clipPath>
 </defs><g clip-path="url(#end)" shape-rendering="crispEdges">
 <rect width="800" height="110" fill="url(#sunset)"/>${night?pinpricks:''}
 <circle cx="674" cy="69" r="28" fill="#fff3c6"/><circle cx="674" cy="69" r="38" fill="#fff3c6" opacity=".19"/>
 <path d="M0 95H36V88H79V78H94V85H108V93H132V102H198V111H0ZM800 73H764V90H741V100H718V111H800Z" fill="${night?'#131f41':'#64779c'}"/>
 <rect y="108" width="800" height="114" fill="${bg[3]}"/>${foam}
 <path d="M659 110h31m-41 6h43m-33 7h39m-42 7h29m-51 9h42" stroke="#ffebb7" stroke-width="3" opacity=".6"/>
 <path fill="${bg[4]}" d="M0 140H120V146H236V151H342V158H430V163H542V170H624V183H714V191H800V222H0Z"/>
 <path fill="none" stroke="#d1fbfc" stroke-width="6" d="M0 140H120V146H236V151H342V158H430V163H542V170H624V183H714V191H800"><animateTransform attributeName="transform" type="translate" values="0 -3;0 5;0 -3" dur="5s" repeatCount="indefinite"/></path>
 <g transform="translate(550 139)"><animateTransform attributeName="transform" type="translate" values="-84 123;529 132;529 132;826 165;826 165" keyTimes="0;.47;.79;.99;1" dur="${pace}" repeatCount="indefinite"/>
 <ellipse cx="38" cy="54" rx="40" ry="5" opacity=".19"/>
 <g transform="scale(4.5)">${kitty(stage,night)}<g><animate attributeName="opacity" values="1;0;1;1" calcMode="discrete" keyTimes="0;.47;.79;1" dur="${pace}" repeatCount="indefinite"/>${night?paws.replaceAll('#173655','#82b2d6'):paws}</g>
 <path fill="${night?'#82b2d6':'#173655'}" d="M3 10h3v2h-3ZM11 10h3v2h-3Z" opacity="0"><animate attributeName="opacity" values="0;1;0;0" calcMode="discrete" keyTimes="0;.47;.79;1" dur="${pace}" repeatCount="indefinite"/></path></g></g>
 <g><animate attributeName="opacity" values="0;0;1;1;0" keyTimes="0;.18;.42;.91;1" dur="${pace}" repeatCount="indefinite"/>
 ${pixel('See you by the sea!',344,42,4.8,night?'#fff7df':'#183457',true)}</g></g></svg>`
})
panel('forms',800,204,night=>gates.map((min,i)=>`<g transform="translate(${100+200*i} 0)">
 ${stage===i?'<rect x="-91" y="12" width="182" height="180" fill="url(#rim)" fill-opacity=".19" stroke="url(#rim)" stroke-width="2" rx="16"/>':''}
 <g transform="translate(-48 55) scale(5.6)" shape-rendering="crispEdges" opacity="${i>stage ? .42 : 1}">${kitty(i,night)}</g>
 ${textAt(0,142,formNames[i],25,highlight)}${textAt(0,174,min+' XP',22,ice)}
 </g>`).join(''))

for(const [mode,id] of [['day',light],['dusk',dark]]){
 const [a,b,c]=festive==='Christmas'?['0d2835','195344','ffdb97']:festive?['5f1729','a53742','ffdb82']:palette(id)
 const stars=Array.from({length:16},(_,i)=>`<g transform="translate(${(i*137+17)%870} ${10+(i*53)%103})"><path fill="#${c}" d="M0 -5 Q0 0 4 0 Q0 0 0 5 Q0 0 -4 0 Q0 0 0 -5"><animate attributeName="opacity" values=".15;1;.15" dur="${3+i%4}s" begin="-${i*.6}s" repeatCount="indefinite"/></path><animateTransform attributeName="transform" type="translate" additive="sum" values="0 0;3 -7;0 0" dur="${5+i%6}s" repeatCount="indefinite"/></g>`).join('')
 const waves=[85,96,106].map((y,i)=>`<path fill="#${c}" opacity=".${i+1}" d="M0 ${y} q110 -22 220 0 t220 0 220 0 220 0 220 0 220 0 v70 H0Z"><animateTransform attributeName="transform" type="translate" from="-440 0" to="0 0" dur="${13+i*6}s" repeatCount="indefinite"/></path>`).join('')
 const art=fs.readFileSync('assets/gallery/sky'+id+'.webp').toString('base64')
 const hue=event?c:season===0?"bce6ff":accent
 const flecks=Array.from({length:23},(_,i)=>{
 const x=(i*113+31)%950,y=(i*197+12)%320
 const dot=[`<path d="M-4 0H4M0 -4V4M-3 -3L3 3M-3 3L3 -3" stroke="white"/>`,`<path d="M0 0Q-9 -7 1 -12Q10 -7 0 0Z" fill="#ffcedd"/>`,`<circle r="5" stroke="#c0fcff" fill="none" stroke-width="1.5"/>`,`<path d="M0 0Q-4 -9 9 -10Q12 0 0 0Z" fill="#ffbe71"/>`][season]
 return `<g transform="translate(${x} ${y})"><g opacity=".6">${dot}<animateTransform attributeName="transform" type="translate" values="0 0;12 ${season===2?-26:28};0 0" dur="${7+i%6}s" begin="-${i}s" repeatCount="indefinite"/><animate attributeName="opacity" values=".15;.85;.15" dur="${4+i%5}s" begin="-${i}s" repeatCount="indefinite"/></g></g>`
 }).join('')
 const head=`<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 960 500">
 <defs><clipPath id="rim"><rect width="960" height="500" rx="28"/></clipPath>
 <linearGradient id="veil" x2="0" y2="1"><stop stop-color="#${a}" stop-opacity="0"/><stop offset=".5" stop-color="#${a}" stop-opacity=".05"/><stop offset=".84" stop-color="#132748" stop-opacity=".96"/><stop offset="1" stop-color="#0c1e38"/></linearGradient>
 <linearGradient id="glint"><stop stop-color="white" stop-opacity="0"/><stop offset=".5" stop-color="white" stop-opacity=".18"/><stop offset="1" stop-color="white" stop-opacity="0"/></linearGradient></defs>
 <g clip-path="url(#rim)"><rect width="960" height="500" fill="#${a}"/><image width="960" height="500" preserveAspectRatio="xMidYMin slice" xlink:href="data:image/webp;base64,${art}"/>
 <rect width="960" height="500" fill="url(#veil)"/>${mode==='dusk'?aurora():''}${weather(mode)}${flecks}${bubbles(14,960,340)}${ripples(730,457)}
 <g transform="translate(60 294)">${stars}</g>
 ${opening(mark,hue)}
 <g transform="translate(0 376)">${waves.replaceAll(c,hue)}</g>
 <path fill="url(#glint)" d="M-200 0H0L-220 500H-420Z"><animateTransform attributeName="transform" type="translate" values="0 0;1400 0;1400 0" keyTimes="0;.38;1" dur="14s" repeatCount="indefinite"/></path></g></svg>`

 write('profile/'+mode+'.svg',head)
 const stats=svg+'</svg>'
 write('profile/'+mode+'-stats.svg',mode==='dusk'?stats.replaceAll('152942',a).replaceAll('254b72',b).replaceAll('ffda96',c).replaceAll('cfe6ff','f1f6ff'):
  daylight(stats.replaceAll('#152942','#f3fbff').replaceAll('#254b72','#daf0fc').replaceAll('#ffda96',gold).replaceAll('#fff"','#163551"').replaceAll('#cfe6ff','#244665').replaceAll('#92ddff','#0082a4').replaceAll('#132b48','#bed7ec').replaceAll('#8ed8ff','#237ca6').replaceAll('#b6afff','#786dc6')))
 write('profile/'+mode+'-wave.svg',`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 880 55"><g transform="translate(0,-63)">${waves.replaceAll(c,b)}</g></svg>`)
}
function picture(src,night,alt){
 return `<picture><source media="(prefers-color-scheme: dark)" srcset="./${night}"><img width="100%" src="./${src}" alt="${alt}"></picture>`
}
const recent=repos.slice().sort((a,b)=>b.pushed_at.localeCompare(a.pushed_at)).slice(0,3).map(r=>'- '+r.pushed_at.slice(0,10)+' · ['+(pretty[r.name]||r.name.replaceAll('-',' '))+']('+base+'/'+r.name+')').join('\n')
const title=spotlights[focus][1]
const md=`<div align="center">

${picture('profile/day.svg','profile/dusk.svg','Anan · Tiny tools and playful web experiments')}

**[Repositories](${base}?tab=repositories) · [Blog](${blog}/posts) · [Guestbook](${blog}/guestbook)**

${quick}

</div>

**Hi, I’m Anan.** I turn the things on my desk into tiny web apps. Try switching off my [fan](https://game.anan666.cn/Small-fan/) and watch the blades coast to a stop.

<details>
<summary><strong>Character card · Level ${level} · ${xp} XP</strong></summary>

${pair('passport','Anan · '+cardNo+' · '+rarity+' · Level '+level+' · '+xp+' XP')}

I like building things that feel familiar on the first click. Many of my projects fit in a single HTML file. Open one, change a few lines and see what happens.

<img src="./assets/toolbox.svg" width="210" alt="HTML, CSS, JavaScript, PHP, SQLite">

<sub>My card’s rarity follows the four stages of my pixel cat.</sub>

</details>

${titles[0]}

<a href="https://game.anan666.cn/${spotlights[focus][0]}/">${pair('room','Pixel studio with a keyboard, clock, fan and air conditioner. Today’s spotlight is '+title+'.')}</a>

<sub>${label} · ${skyState} · Follow the gold spark to try ${title}.</sub>

${features[focus]}

<details>
<summary><strong>Explore more desk projects</strong></summary>

${features.filter((s,i)=>s&&i!==focus).join('\n\n')}
</details>

<details>
<summary><strong>Project map · ${repos.length} repositories</strong></summary>

${catalog}

**[Browse all repositories →](${base}?tab=repositories)**

#### Recently pushed

${recent}

</details>

<details>
<summary><strong>Skill tree · Web development and tools</strong></summary>

${pair('tree','Interface · HTML, CSS, JavaScript. Data · PHP and SQLite. Automation · Python and Shell.')}

<sub>Branches group the languages and tools I use by purpose.</sub>

</details>

**From the archive** · [${pretty[discovery.name]||discovery.name.replaceAll('-',' ')} ↗](${base}/${discovery.name})

${divider}

${titles[1]}

${pair('city',year+' contribution city. Each building shows one month of GitHub contributions.')}

<details>
<summary><strong>Daily quests · ${done} of 3 complete</strong></summary>

${pair('quests',quests.map(([name,v,n])=>name+' · '+(v==null?'unavailable':Math.min(v,n)+' of '+n)).join(' / '))}

<sub>Updated twice a day from the public contribution calendar. Daily goals follow UTC.</sub>

</details>

<details>
<summary><strong>Project islands · ${year} · ${mapProjects.length} projects</strong></summary>

${pair('atlas',year+' projects grouped by the quarter each repository was created')}

${mapLinks||'The first island is waiting for a new project.'}

<sub>Grouped by repository creation date in UTC. Forks and this profile are excluded.</sub>

</details>

<details>
<summary><strong>Activity, language radar and annual reports</strong></summary>

${picture('profile/day-stats.svg','profile/dusk-stats.svg','Projects, stars, languages and 30-day contributions')}

#### Language radar

${radar}

#### Year in review

${years}

| Days on GitHub | Current streak | ${complete?'Longest streak':'Longest observed streak'} |
| :---: | :---: | :---: |
| **${age}** | **${run}** | **${longest}** |

<sub>Joined Aug 3, 2025. Streaks include today if active. Project totals exclude forks and this profile.</sub>

${pair('journey','Joined GitHub and selected repository creation dates')}

</details>

<details>
<summary><strong>Watch the contribution snake</strong></summary>

${picture('profile/snake.svg','profile/night.svg','Contribution snake')}

</details>

<details>
<summary><strong>Latest blog posts</strong></summary>

<!-- posts -->
${posts}
<!-- posts -->

[Visit my blog ↗](${blog}/posts)

</details>

${titles[2]}

${pair('fortune',luck+' · '+hint+' Lucky charm · '+charm)}

<details>
<summary><strong>Milestone album · ${unlocked.length} of ${specimens.length} unlocked</strong></summary>

${pair('badges','Personal milestones · '+repos.length+' projects · '+stars+' stars · '+longest+' streak days')}

${pair('album','Unlocked milestones · '+unlocked.map(s=>s[0]).join(', '))}

**Unlocked** · ${unlocked.map(s=>s[0]).join(' · ')||'Just getting started'}

<sub>These are personal milestones based on public projects, stars, streaks, project languages and contribution history.</sub>

</details>

<details>
<summary><strong>Meet the ${companion} · Level ${level}</strong></summary>

${pair('forms','Sprout at 0 XP, Sailor at 100, Winged at 300, Crowned at 700')}

Each contribution on the public calendar earns 1 XP. Every 100 XP adds a level. My cat picks up speed when I’m active.

**Equipped** · ${(stage===3?costume.slice(1):costume).join(' · ')}

${gear.map((item,i)=>'- '+(stage>=i?'✓':'◇')+' **Lv. '+(1+gates[i]/100)+'** · '+item).join('\n')}

**${xp} XP** · ${stage===3?'All four forms unlocked.':(gates[stage+1]-xp)+' XP until '+formNames[stage+1]+' Cat.'}${complete?'':' Calendar coverage is partial.'}

</details>

${divider}

${titles[3]}

<a href="${blog}/gallery"><img width="100%" alt="Illustrations from my gallery" src="./profile/reel.svg"></a>

**[Full gallery ↗](${blog}/gallery)** · [Daily wallpaper ↗](https://raw.githubusercontent.com/Anan-up/Anan-up/main/assets/gallery/sky${wall}.webp)

<details>
<summary><strong>Today’s wallpaper · ${local}</strong></summary>

<a href="https://raw.githubusercontent.com/Anan-up/Anan-up/main/assets/gallery/sky${wall}.webp"><img width="100%" src="./assets/gallery/sky${wall}.webp" alt="Daily gallery selection"></a>

</details>

<details>
<summary>✧ There’s a folded note under the keyboard…</summary>

**You found the underwater observatory!**

${pair('secret','Hidden room with a diving cat, jellyfish and a treasure chest')}

The cat left you a postcard. Can you find the gem that changes with the seasons?

<img width="100%" src="./assets/gallery/sky${secret}.webp" alt="A hidden illustration from my gallery">

Thanks for exploring all the way down here. If you could bring one more object on your desk to life, what would it do?

[Leave me a note ↗](${blog}/guestbook)

</details>

<div align="center">

*“${quote}”*  
<sub>Daily note</sub>

<a href="${blog}/guestbook">${pair('guestbook','Sign my guestbook')}</a>

![Profile views](https://komarev.com/ghpvc/?username=Anan-up&label=Profile+views&color=5279a7&style=flat-square)

<sub>${companion} · ${pet} · ${recentWeek} contributions in 7 days</sub>

</div>

${pair('shore',companion+' at the shore · See you by the sea!')}
`
write('README.md',md)
