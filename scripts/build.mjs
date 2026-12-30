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
const dayTime=hour>=6&&hour<17
const greeting=dayTime?'Good day':'Good evening'
const phase=hour<6||hour>=22?3:hour<12?0:hour<17?1:2
const light=[[65,0],[2,3],[7,43],[6,40]][phase][artDay%2],dark=[[43,65],[3,2],[0,7],[40,6]][phase][artDay%2]
const wall=[0,3,7,40,2,6,65,43][artDay%8]
const portraitDay=light===2?65:2,portraitNight=dark===40?6:40
const extras=[0,2,3,6,7,40,43,65].filter(id=>![light,dark,portraitDay,portraitNight,wall].includes(id))
const secret=extras[Math.floor(Math.abs(Math.sin(artDay*491.7))*extras.length)%extras.length]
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
// Four stops on the island railway. Each landscape shares the same horizon, rail and sea level.
function railway(night,index){
  const fill=(color,d)=>'<path fill="'+color+'" d="'+d+'"/>'
  const block=(x,y,w,h)=>'M'+x+' '+y+'h'+w+'v'+h+'h-'+w+'Z'
  const rect=(x,y,w,h,c)=>fill(c,block(x,y,w,h))
  const group=(x,y,body,extra='')=>'<g transform="translate('+x+' '+y+')" '+extra+'>'+body+'</g>'
  const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
  const grad=(id,colors)=>'<linearGradient id="'+id+'" x2="0" y2="1">'+colors.map((c,i)=>'<stop offset="'+i/(colors.length-1)+'" stop-color="'+c+'"/>').join('')+'</linearGradient>'
  const ink=night?'#101733':'#293456',shadow=night?'#213660':'#4c6293',steel=night?'#51628d':'#8498bd'
  const cream=night?'#fff2c1':'#fffdf2',lit=night?'#ffdc83':'#fff6bb',coral=night?'#f47695':'#e7556c'
  const sky=night?['#161944','#41488a','#876ab0','#ffaeab']:['#66b6f5','#a3e5ff','#ffedd4']
  const sea=night?['#495d9c','#214476','#192549']:['#66c8e5','#319fcb','#176a99']
  const cloud=night?'#8f81ba':'#fffdf5',mist=night?'#8665a5':'#b3bede',ridge=night?'#574e95':'#88add3'
  const fern=night?'#1c4163':'#147b83',leaf=night?'#30717e':'#44afa0',bud=night?'#79d9be':'#9de39e'
  const halo=night?'#ffdb89':'#fff9aa',sunX=[242,87,133,339][index]
  const cross='M-1-3H1V-1H3V1H1V3H-1V1H-3V-1H-1Z'
  // A static, fully populated scene remains when CSS animation is unavailable or disabled.
  const motion='<style>@media (prefers-reduced-motion:no-preference){'+
    '.express{animation:ride 22s linear -'+[10,8,14,12][index]+'s infinite}'+
    '.cirrus{animation:drift 18s ease-in-out infinite alternate}'+
    '.ripple{animation:foam 6s ease-in-out infinite alternate}'+
    '.lamp{animation:glow 3s ease-in-out infinite alternate}'+
    '.petal{animation:fall 8s linear infinite}.later{animation-delay:-4s}'+
    '}@keyframes ride{from{transform:translateX(-172px)}to{transform:translateX(484px)}}'+
    '@keyframes drift{from{transform:translateX(-9px)}to{transform:translateX(10px)}}'+
    '@keyframes foam{from{opacity:.76;transform:translateX(-3px)}to{opacity:.37;transform:translateX(3px)}}'+
    '@keyframes glow{from{opacity:.34}to{opacity:1}}'+
    '@keyframes fall{0%{opacity:0;transform:translate(0,-7px)}25%{opacity:1}80%{opacity:.86}100%{opacity:0;transform:translate(30px,33px)}}</style>'
  let line='<svg xmlns="http://www.w3.org/2000/svg" width="960" height="120" viewBox="0 0 480 60">'+motion+
    '<defs>'+grad('sky',sky)+grad('water',sea)+'<clipPath id="edge"><rect width="480" height="60" rx="6"/></clipPath></defs><g clip-path="url(#edge)" shape-rendering="crispEdges">'
  line+=rect(0,0,480,34,'url(#sky)')+rect(0,34,480,26,'url(#water)')
  line+=group(sunX,15,'<circle r="14" fill="'+halo+'" opacity=".19"/><circle r="11" fill="'+halo+'" opacity=".29"/>'+
    fill(cream,'M-3-8H3V-7H5V-6H6V-5H7V-3H8V3H7V5H6V6H5V7H3V8H-3V7H-5V6H-6V5H-7V3H-8V-3H-7V-5H-6V-6H-5V-7H-3Z')+
    (night?fill('#edd7cb','M-5-3h2v2h-2ZM1 4h3v1H1ZM3 1h2v1H3Z'):''))
  if(night)line+='<g class="lamp">'+fill('#e5f9ff',repeat(64,i=>block((143*i+index*53)%480,2+(i*17)%25,1,1)))+
    repeat(5,i=>group(45+i*98+index*4,5+(i*7+index)%11,fill(i%2?cream:'#84e5ff',cross)))+'</g>'
  const puff='M0 0v-1h8v-2h7v-2h4v-3h8v1h6v3h4v2h8v1h10v1Z'
  line+='<g class="cirrus" opacity="'+(night?'.43':'.87')+'">'+repeat(6,i=>group(9+i*79,12+(i*7+index*9)%15,
    fill(cloud,puff)+rect(8,2,18,1,cloud)+rect(29,2,5,1,cloud)))+'</g>'
  // Distant hills are stepped contours. Their endpoints meet from one strip to the next.
  for(let j=0;j<2;j++)line+=fill(j?ridge:mist,repeat(120,i=>{
    const a=(index*120+i)*Math.PI/240
    const h=Math.round((j?4:7)+Math.sin(a*12+j)*2.5+Math.sin(a*31+j)*1.1)
    return block(4*i,34-h,4,h)
  }))
  line+=rect(0,34,480,1,night?'#c291c0':'#e0faf9')
  line+='<g class="ripple">'+fill(night?'#9da6e1':'#c6faff',repeat(100,i=>block(i*149%481,35+(i*11)%25,2+i*7%12,1)))+
    fill(halo,repeat(12,i=>block(sunX-10+(i*5)%13,35+2*i,10+i%6,1)))+'</g>'
  function boat(x,y,color){
    return group(x,y,fill(ink,'M-10-2h21l-4 4H-6Z M0-19h1V0H0Z')+fill(cream,'M-1-17V-4H-9Z')+
      fill(color,'M2-15V-4H9Z M0-20h7L0-17Z')+rect(-5,3,11,1,cloud))
  }
  function town(x,width,count){
    return repeat(count,i=>{
      const w=width-2,h=7+(i*29+index)%12,roof=i%3
      return group(x+width*i,36-h,rect(0,0,w,h,night?'#364676':'#eac1b8')+rect(w-4,0,4,h,night?'#202b57':'#a88cab')+
        fill([shadow,coral,fern][roof],'M-1 1V-1H1V-3H3V-4H'+(w-3)+'V-3H'+(w-1)+'V-1H'+(w+1)+'V1Z')+
        fill(night?lit:shadow,repeat(2,j=>block(2+j*4,3,2,3)))+rect(4,h-4,3,4,shadow))
    })
  }
  function headland(x,y,w){
    return group(x,y,fill(shadow,'M0 5V3H6V1H15V0H'+(w-11)+'V2H'+(w-6)+'V4H'+w+'V6H0Z')+
      rect(10,2,w-20,2,fern)+rect(15,0,w-33,2,leaf))
  }
  function tree(x,y,s){
    const dark=night?'#6f477e':'#b5608e',mid=night?'#b9639f':'#ed86ab',light=night?'#f6afcf':'#ffbed0'
    const bunch=(u,v)=>group(u,v,fill(dark,'M-12-2h2v-4h6v-3h8v2h6v3h3v7h-4v3h-6v1h-9v-2h-5Z')+
      fill(mid,'M-12-3h2v-4h6v-3h8v2h6v4h2v4h-4v3h-7v-2h-7v2h-5Z')+
      fill(light,'M-10-3v-3h6v-3h7v2h6v2h-8v2h-4v-2h-3v2Z M3-1h3v2H3Z')+rect(-4,-6,4,1,'#ffdfd1'))
    return group(x,y,'<g transform="scale('+s+')">'+fill(ink,'M-4 0L-2-9L-6-20L-4-21L0-14L7-24H9L2-10L4 0Z M0-8L-14-15V-17L0-12Z')+
      bunch(-10,-23)+bunch(10,-20)+bunch(1,-30)+bunch(-18,-17)+'</g>')
  }
  if(index===0){
    // A striped light keeps watch over the ferry port.
    line+=headland(35,34,89)+boat(171,39,coral)+boat(344,38,'#f7a04b')+town(386,15,5)+headland(371,35,100)
    line+=group(78,34,fill(cream,'M-8 0V-6H-6V-15H-5V-20H5V-15H6V-6H8V0Z')+
      fill(coral,'M-6-15H6V-9H-6ZM-8-4H8V0H-8ZM-7-26V-28H-4V-30H3V-28H6V-26Z')+
      fill(ink,'M-8-21H8V-18H-8ZM-5-27H5V-21H-5ZM-1-32H0V-29H-1ZM-2-5H2V0H-2Z')+
      '<g class="lamp">'+rect(-3,-26,6,5,lit)+'<path d="M3-25L49-30V-17L3-22Z" fill="'+lit+'" opacity=".28"/></g>')
    line+=tree(21,45,.69)
  }else if(index===1){
    // Glass towers and a coral radio mast.
    const skyline=night?['#333777','#404e96','#243562']:['#7496c5','#5892b5','#626ca3']
    for(let j=0;j<2;j++){
      const count=j?20:31
      line+=repeat(count,i=>{
        const step=j?22:15,w=step-2,x=i*step+9+j*12,h=8+(i*17+9*j)%(j?13:22),y=36-h
        if((x>49&&x<112)||(x>314&&x<365))return ''
        return group(x,y,rect(0,0,w,h,skyline[(i+j)%3])+rect(3,-2,5,2,steel)+rect(w-4,0,4,h,j?shadow:steel)+
          fill(night?(i%2?lit:'#96e9fb'):'#bfddf2',repeat(Math.floor((h-1)/4),k=>repeat(j?3:2,l=>
            (k*7+l*3+i*5)%6===0?'':block(2+l*(j?5:3),2+k*4,j?3:2,2)))))
      })
    }
    line+=group(343,37,fill(coral,'M-13 0L-4-14L-2-23H2L4-14L13 0H9L0-14L-9 0Z M-1-32H1V-19H-1Z M-9-6H9V-4H-9Z')+
      fill(cream,'M-6-13H6V-11H-6ZM-1-28H1V-26H-1Z')+rect(-6,-21,12,5,ink)+rect(-5,-20,10,2,lit)+
      '<g class="lamp">'+rect(-1,-34,2,2,'#ff6688')+'</g>')
    line+=boat(85,40,'#7affdf')
  }else if(index===2){
    // Blossoms frame the snow cap and the lakeside gate.
    line+=fill(night?'#544d96':'#779ac2','M177 34L213 20L231 6H247L267 22L301 34Z')+
      fill(night?'#454287':'#6691ae','M240 6H247L267 22L301 34H266Z')+
      fill(night?'#cac9f0':'#fff6f4','M214 20L231 6H247L265 20L250 15L250 20L239 14L233 18L228 15Z')
    line+=headland(99,35,87)+group(143,35,fill(coral,'M-11 0V-20H-8V0ZM8 0V-20H11V0ZM-15-15H15V-12H-15ZM-16-21H16V-18H-16Z')+
      fill(ink,'M-18-24H-14V-23H14V-24H18V-21H-18Z M-3-18H3V-13H-3Z')+rect(-1,-18,2,4,lit))
    line+=rect(0,36,480,7,fern)+rect(0,36,480,1,leaf)
    line+=tree(15,40,.72)+tree(99,41,.68)+tree(57,41,.95)+tree(337,41,.70)+tree(390,40,.98)+tree(447,39,.74)
    line+=repeat(2,j=>'<g class="petal'+(j?' later':'')+'">'+fill('#ffdae0',repeat(29,i=>block(i*137%470,(i*23+j*7)%19,2,1)))+'</g>')
  }else{
    // The last span faces the home island.
    line+=boat(51,39,'#ff9a92')+headland(358,35,105)+town(380,15,4)+tree(449,37,.74)
    line+=fill(steel,'M78 32H287V35H78Z M105 13H109V37H105ZM254 13H258V37H254Z')+
      '<path d="M62 32Q96 28 107 12Q182 42 256 12Q272 26 303 32" fill="none" stroke="'+shadow+'" stroke-width="1.5"/>'+
      fill(shadow,repeat(15,i=>{const y=Math.round(27-14*((i-7)/7)**2);return block(111+10*i,y,1,32-y)}))+
      rect(103,10,8,3,cream)+rect(252,10,8,3,cream)+rect(105,7,4,3,coral)+rect(254,7,4,3,coral)
  }
  if(!night)line+='<g class="cirrus">'+repeat(3,i=>group([283,51,278,315][index]+i*11,9+(i%2)*5,fill(shadow,'M0 0h2v1h2V0h2v1H4v1H2V1H0Z')))+'</g>'
  // The viaduct, catenary and rails share a fixed datum across all four stops.
  line+=fill(shadow,repeat(8,i=>block(26+60*i,51,9,9)))+fill(steel,repeat(8,i=>block(26+60*i,51,3,9)+block(23+60*i,51,15,3)))+
    rect(0,47,480,4,ink)+rect(0,49,480,1,steel)+rect(0,51,480,1,shadow)+fill(lit,repeat(24,i=>block(i*20+9,49,2,1)))
  line+='<g opacity=".65">'+rect(0,27,480,1,shadow)+repeat(3,i=>group(24+160*i,24,fill(ink,'M0 0H2V23H0Z M-3 2H12V3H-3Z M2 10L10 3H8L2 8Z')))+'</g>'
  const trainWhite=night?'#ccdeee':'#fffaf0',band='#36b9bf',glass=night?'#ffd990':'#5aa0c7'
  function car(i){
    const windowRow=repeat(5,j=>group(10+7*j,4,rect(0,0,6,5,ink)+rect(1,0,4,4,glass)+rect(1,0,2,1,cream)+
      ((i+j)%3===1?rect(3,2,2,2,shadow):'')))
    return group(i*54,0,fill(ink,'M0 4H2V2H50V4H52V15H0Z M4 14H12V17H4ZM40 14H48V17H40Z M10 0H20V2H10ZM31 0H40V2H31Z')+
      rect(1,3,50,10,trainWhite)+rect(1,9,50,2,band)+rect(1,12,50,1,coral)+windowRow+
      repeat(2,j=>group(4+j*42,4,rect(0,0,4,9,steel)+rect(1,0,2,4,ink)+rect(1,5,2,3,trainWhite))))
  }
  const train=rect(0,8,160,5,ink)+repeat(3,car)+fill(ink,'M69 0L74-3H83L78 0H76L80-2H75L72 0Z M157 2H161L167 9V15H157Z')+
    fill(trainWhite,'M157 3H160L165 9V13H157Z')+fill(shadow,'M157 4H160L164 9H157Z')+rect(157,9,7,2,band)+rect(163,11,3,2,lit)+rect(0,11,3,2,coral)
  line+=group(0,30,group([122,68,201,155][index],0,train,'class="express"'))
  line+=repeat(8,i=>group(17+i*63,52,fill(fern,'M0 8V6H4V3H7V5H11V2H15V4H20V6H24V8Z')+
    fill(leaf,'M5 4h2v2H5ZM11 1h4v2h-4ZM18 4h2v2h-2Z')+rect(10,6,2,1,bud)+rect(14,4,2,2,index===2?'#ffb8d1':lit)))
  return line+'</g></svg>'
}
// The open-water crossing. All motion is opt-in, with a composed still frame.
function islandReef(night){
 const n=!!night
 const repeat=(count,fn)=>Array.from({length:count},(_,i)=>fn(i)).join('')
 const path=(fill,d,attrs='')=>`<path fill="${fill}" d="${d}" ${attrs}/>`
 const place=(x,y,art,scale=1)=>`<g transform="translate(${x} ${y}) scale(${scale})">${art}</g>`
 const box=(x,y,w,h,c)=>path(c,`M${x} ${y}h${w}v${h}h-${w}Z`)
 const motion=(name,body,delay=0)=>`<g class="${name}" style="animation-delay:-${delay}s">${body}</g>`
 const gradient=(id,colors)=>`<linearGradient id="${id}" x2="0" y2="1">${colors.map((color,i)=>`<stop offset="${i/(colors.length-1)}" stop-color="${color}"/>`).join('')}</linearGradient>`
 const ink=n?'#090e33':'#122554',shore=n?'#111951':'#1e4477',far=n?'#23326a':'#266ea5'
 const ray=n?'#89c9ff':'#f4fff4',mint=n?'#50ffde':'#83f8da',rose=n?'#fa83ca':'#ff8288',lilac=n?'#b797ff':'#b9abff',gold='#ffe69a'
 const shine='M-1-4H1V-1H4V1H1V4H-1V1H-4V-1H-1Z'
 const pulse=(x,y,c,i)=>place(x,y,motion('shine',path(c,shine),i),i%2?.6:1)
 const aura=(x,y,s,c)=>place(x,y,path(c,'M-12-6H-9V-9H-6V-12H6V-9H9V-6H12V6H9V9H6V12H-6V9H-9V6H-12Z','opacity=".09"'),s)
 const css=`<style>
 @media (prefers-reduced-motion:no-preference){
 .swim{animation:dive 17s ease-in-out infinite}
 .tail{animation:swing 4.6s ease-in-out infinite}
 .fin{animation:stroke 4.6s ease-in-out infinite}
 .current{animation:drift 12s ease-in-out infinite}
 .light{animation:drift 27s ease-in-out infinite reverse}
 .jelly{animation:paddle 6s ease-in-out infinite}
 .bell{animation:breathe 3s ease-in-out infinite}
 .tendril{animation:sway 3s ease-in-out infinite alternate}
 .bubbles{animation:rise 13s linear infinite}
 .shine{animation:twinkle 4.5s ease-in-out infinite alternate}
 @keyframes dive{0%,100%{transform:translate(-12px,4px) rotate(-2deg)}50%{transform:translate(10px,-5px) rotate(2deg)}}
 @keyframes swing{0%,100%{transform:rotate(-12deg)}50%{transform:rotate(13deg)}}
 @keyframes stroke{0%,100%{transform:rotate(6deg)}50%{transform:rotate(-14deg)}}
 @keyframes drift{0%,100%{transform:translate(-9px,1px)}50%{transform:translate(10px,-1px)}}
 @keyframes paddle{0%,100%{transform:translate(0,4px)}25%{transform:translate(2px,-5px)}55%{transform:translate(-1px,-1px)}75%{transform:translate(-3px,-7px)}}
 @keyframes breathe{0%,100%{transform:scale(1,.92)}40%{transform:scale(.87,1.1)}}
 @keyframes sway{from{transform:skewX(-7deg)}to{transform:skewX(9deg)}}
 @keyframes rise{0%{transform:translate(0,134px);opacity:0}15%,87%{opacity:.8}50%{transform:translate(4px,61px)}100%{transform:translate(0,-8px);opacity:0}}
 @keyframes twinkle{from{opacity:.25}to{opacity:1}}
 }</style>`
 let art=`<svg xmlns="http://www.w3.org/2000/svg" width="880" height="275" viewBox="0 0 880 275" role="img" aria-label="A whale glides past luminous jellyfish over a coral reef">${css}<defs>
 ${gradient('tide',n?['#28618e','#134178','#202d67','#111044']:['#5de0ee','#2aaacc','#237aba','#234080'])}
 ${gradient('back',n?['#7f9ffc','#3e61bd','#2d3b84']:['#559cea','#2b68b0','#284287'])}
 <linearGradient id="rays" x2="0" y2="1"><stop stop-color="${ray}" stop-opacity=".38"/><stop offset="1" stop-color="${ray}" stop-opacity="0"/></linearGradient>
 <clipPath id="frame"><rect width="440" height="137.5" rx="10"/></clipPath>
 </defs><g transform="scale(2)" clip-path="url(#frame)" shape-rendering="crispEdges">`
 art+=box(0,0,440,138,'url(#tide)')
 art+=motion('light',path('url(#rays)','M94 -4H150L32 131H12ZM155-4H165L52 132H33ZM196-4H235L125 145H97ZM278-4H307L239 130H199ZM317-4H326L269 131H250ZM367-4H442L396 135H346Z'))
 art+=path(ray,repeat(44,i=>`M${i*71%443} ${i*11%15}h${4+i%17}v${i%2+1}h-${4+i%17}Z`),'opacity=".32"')
 art+=path(ray,repeat(118,i=>`M${i*97%440} ${7+i*77%104}h1v1h-1Z`),'opacity=".58"')
 // Stepped, layered ridges leave a light channel in the center.
 const ridge=(color,y,b)=>path(color,repeat(30,i=>{
  const h=Math.floor(Math.abs(i-14)*1.65)+i*17%10
  return `M${i*15-5} ${y-h}h4v-${3+i*b%9}h11v${i*b%9}h5V140h-20Z`
 }))
 art+=ridge(far,116,5)
 const kelp='M-1 0V-9H-4V-16H-7V-24H-4V-21H-2V-15H0V-28H-2V-38H0V-35H2V-31H3V-19H6V-26H9V-18H7V-15H4V-9H2V0Z'
 art+=repeat(21,i=>place(i*71%440,111-(i*7%13),path(shore,kelp),.52+(i%6)/12))+ridge(shore,130,11)
 const tiny='M-6-3H-4V-2H-2V-1H0V-2H5V-1H7V1H5V2H0V1H-2V2H-4V3H-6Z'
 art+=motion('current',repeat(9,i=>place(34+i*31%74,42+i*11%34,path(n?'#7baedf':'#195e97',tiny),.42+i%3*.12)),4)
 // The fluke and near flipper pivot independently of the whale's center of mass.
 const tail=path(ink,'M6-5H-5V-8H-10V-14H-14V-20H-18V-24H-25V-27H-38V-24H-34V-19H-31V-13H-27V-9H-23V-6H-18V-4H-29V-1H-34V3H-37V8H-40V11H-24V9H-17V6H-12V3H-6V4H6Z')+
  path('#4168bc','M4-3H-7V-6H-12V-13H-16V-19H-21V-22H-28V-24H-34V-21H-31V-15H-27V-11H-22V-8H-16V-5H-13V-2H-27V0H-31V4H-34V7H-24V6H-17V3H-12V1H4Z')+
  path('#87dafa','M-35-25H-26V-23H-20V-21H-17V-19H-24V-21H-30V-23H-35ZM-32 3H-28V0H-18V2H-25V4H-32Z')
 const flipper=path(ink,'M-8-4H12V6H9V10H4V14H-1V18H-10V21H-19V23H-36V20H-30V16H-24V11H-17V7H-12V2H-8Z')+
  path('#4771be','M-6-4H10V5H6V9H2V13H-5V16H-15V19H-27V17H-22V13H-15V8H-10V4H-6Z')+
  path('#78cbe9','M-25 16H-21V12H-15V7H-10V2H-6V6H-9V10H-13V13H-19V17H-25Z')
 const whale=place(-68,-3,motion('tail',tail))+
  path(ink,'M-71-9H-59V-12H-51V-16H-44V-19H-34V-22H-29V-28H-33V-32H-38V-34H-27V-32H-20V-28H-15V-25H-4V-27H12V-29H50V-27H61V-24H69V-20H74V-14H78V-8H81V5H79V11H75V16H69V20H61V24H50V27H14V25H0V22H-13V19H-22V16H-31V13H-39V10H-47V7H-56V4H-63V2H-71Z')+
  path('url(#back)','M-72-7H-58V-10H-50V-14H-42V-17H-33V-20H-27V-28H-30V-31H-26V-29H-21V-26H-16V-23H-3V-25H13V-27H49V-25H60V-22H68V-18H72V-13H76V-7H79V5H76V10H72V15H66V18H58V22H47V24H16V22H1V20H-12V17H-21V14H-30V11H-38V8H-46V5H-54V2H-62V0H-72Z')+
  path('#86d9ff','M-56-11H-49V-14H-42V-17H-33V-19H-24V-21H-14V-23H-2V-25H13V-27H48V-25H59V-23H66V-21H69V-19H61V-21H48V-23H18V-22H-1V-20H-15V-18H-31V-16H-39V-13H-47V-10H-56Z')+
  path(n?'#bde5ff':'#d9f9ff','M-47 4H-33V7H-21V9H-8V11H7V13H39V11H54V9H67V7H77V11H73V15H68V18H60V22H49V25H15V23H1V20H-12V17H-21V14H-30V11H-38V8H-45Z')+
  path('#74b2df','M19 15H22V19H27V21H21V18H19ZM29 15H32V19H36V22H32V20H29ZM40 14H43V18H47V21H43V19H40ZM51 13H54V16H58V18H54V17H51Z')+
  path(ink,'M55 4H59V6H71V4H79V7H72V9H58V7H55Z M41 0V-4H45V-6H51V-4H53V2H51V4H44V2H41Z')+
  box(45,-4,3,3,'#fff')+box(49,1,2,1,mint)+box(34,3,7,2,'#fbafbf')+
  path('#a9ebff','M-18 -12h5v3h-5ZM-10-15h7v4h-7ZM2-11h4v3h-4ZM-2-6h4v3h-4ZM17-18h9v2h-9ZM28-18h4v2h-4ZM62-12h5v3h-5Z')+
  pulse(10,-16,gold,1)+place(9,9,motion('fin',flipper))
 art+=place(206,58,motion('swim',whale))
 const fish=(x,y,c,s,flip,i)=>place(x,y,motion('current',`<g transform="scale(${flip?-1:1} 1)">`+path(ink,'M-10-5H-8V-3H-5V-2H-3V-4H1V-5H6V-3H9V-1H11V2H9V4H6V5H0V4H-4V2H-6V3H-8V5H-10Z')+path(c,'M-9-3H-7V-1H-3V-3H1V-4H6V-2H8V0H10V1H8V3H5V4H0V3H-3V1H-7V3H-9Z')+box(1,-4,2,8,'#fff4df')+box(6,-1,2,2,ink)+'</g>',i),s)
 art+=fish(75,82,gold,.92,false,2)+fish(103,92,rose,.7,false,4)+fish(106,70,mint,.58,false,1)+fish(325,90,gold,.83,true,2)+fish(311,101,rose,.56,true,1)
 function jelly(x,y,s,c,i){
  const cap='M-14 2V-5H-12V-9H-9V-12H-5V-14H5V-12H9V-9H12V-5H14V2H10V4H6V2H2V4H-2V2H-6V4H-10V2Z'
  const bell=motion('bell',path(c,cap,'opacity=".83"')+path('#fff','M-10-6H-8V-9H-5V-11H1V-9H-3V-7H-6V-4H-10Z M6-8h2v2H6Z','opacity=".76"')+
    path('#fff6f1','M-14 0H-10V2H-6V0H-2V2H2V0H6V2H10V0H14V2H10V4H6V2H2V4H-2V2H-6V4H-10V2H-14Z'),i)
  return place(x,y,motion('jelly',aura(0,-5,1.8,c)+aura(0,-5,1.35,c)+repeat(5,j=>place(-10+5*j,1,motion('tendril',path(j%2?c:'#fff8ee',`M0 0H2V6H4V12H2V17H0V${18+j*2}H-1V15H1V10H2V8H0Z`,'opacity=".84"'),j*.75)))+bell,i),s)
 }
 art+=jelly(371,39,1.1,lilac,4)+jelly(327,51,.73,rose,1)+jelly(407,57,.59,mint,2)+jelly(60,26,.6,n?mint:lilac,2)
 const air=path('none','M-2-3H2V-2H3V2H2V3H-2V2H-3V-2H-2Z','stroke="#b8f6ff" stroke-width=".8"')+box(-2,-2,2,1,'white')
 art+=repeat(17,i=>place([33,95,141,255,296,346,390][i%7]+i*11%17,0,`<g transform="translate(0 ${16+i*29%99})" class="bubbles" style="animation-delay:-${i*.72}s">${place(0,0,air,.48+(i*17%7)/10)}</g>`))
 // Lit tips on the branching corals and trumpet sponges frame the floor.
 art+=path(ink,'M0 93H17V101H31V108H48V111H71V116H97V119H125V125H155V131H191V134H277V129H325V123H354V116H368V107H402V99H419V85H440V138H0Z')
 const branches='M-3 0V-14H-11V-18H-15V-27H-13V-31H-10V-22H-7V-17H-3V-29H-6V-34H-9V-41H-5V-36H-2V-32H1V-44H5V-33H8V-37H12V-30H9V-27H2V-18H6V-21H10V-26H15V-18H12V-15H9V-11H2V0Z'
 const coral=(x,y,c,s)=>place(x,y,aura(0,-25,1.5,c)+path(c,branches)+path('#fff4de','M-13-31h3v3h-3ZM-9-41h4v3h-4ZM1-44h4v4H1ZM8-37h4v3H8ZM10-26h5v3h-5Z')+pulse(3,-45,'#fff',x%6),s)
 art+=[[15,102,rose,1.22],[47,115,mint,.68],[118,130,lilac,.58],[181,138,mint,.52],[280,137,rose,.32],[358,126,mint,.74],[395,113,rose,.69],[423,105,lilac,1.15]].map(a=>coral(...a)).join('')
 art+=repeat(16,i=>{
  const x=[7,27,35,57,83,91,147,167,247,271,319,340,375,389,410,435][i]
  return place(x,138,path(i%2?'#127d92':'#1b697e',kelp)+path('#27b7b3','M-1-25h2v-9H0v-3h-1ZM-6-21h2v4h-2Z'),.55+Math.abs(225-x)/230+i%3*.19)
 })
 const sponge=(x,y,c)=>place(x,y,repeat(3,i=>place((i-1)*8,i===1?-8:0,box(-4,-11,8,18,shore)+box(-3,-11,3,17,c)+box(-5,-13,10,5,c)+box(-3,-12,6,2,ink))))
 art+=sponge(56,127,gold)+sponge(133,137,rose)+sponge(306,133,lilac)+sponge(406,118,mint)
 art+=path(ink,'M0 126H36V122H49V129H71V133H124V136H340V132H378V125H409V119H440V138H0Z')
 art+=repeat(14,i=>pulse(i*97%427+7,101+i*19%33,i%2?gold:mint,i))
 return art+'</g></svg>'
}
// Postage-stamp album with a distinct miniature for each public project.
function islandPass(night,slugs){
 const paper=night?'#162c4a':'#fff7e5',title=night?'#e1f7ff':'#213f63'
 const ink='#192f52',white='#fffcf3',blue='#73b8ff',mint='#7cedd6',red='#fc728e',gold='#ffce6d',violet='#c5a8ff'
 const swatches=night?
  [['#123f4f','#97f3df','#226673'],['#48304a','#ffcad6','#703e59'],['#2a385f','#b5d9ff','#364f7e'],['#493949','#ffe29b','#745051'],['#39345b','#d9ceff','#534d7a']]:
  [['#e2f6e8','#116661','#abe0d0'],['#ffe5dc','#9a384d','#ffbcb8'],['#e3effe','#20538a','#bcd6f3'],['#ffedb7','#824727','#f4ce87'],['#f3e3ff','#5a4483','#d7c2eb']]
 const times=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('')
 const path=(fill,d)=>`<path fill="${fill}" d="${d}"/>`
 const line=(color,d,w=1,dash='')=>`<path fill="none" stroke="${color}" stroke-width="${w}" ${dash?'stroke-dasharray="'+dash+'"':''} d="${d}"/>`
 const rect=(x,y,w,h,fill)=>path(fill,`M${x} ${y}h${w}v${h}h-${w}Z`)
 const pos=(x,y,b,t='')=>`<g transform="translate(${x} ${y})${t}">${b}</g>`
 const label=(x,y,value,size,color,anchor='middle')=>`<text x="${x}" y="${y}" text-anchor="${anchor}" font-family="Arial,sans-serif" font-size="${size}" font-weight="700" fill="${color}">${value}</text>`
 const box=(x,y,w,h,c)=>rect(x,y,w,h,ink)+rect(x+1,y+1,w-2,h-2,c)
 const gem=(x,y,c)=>pos(x,y,path(c,'M-1-2h2v1h1v2h-1v1h-2v-1h-1v-2h1Z'))
 const twinkle=(x,y,c)=>pos(x,y,path(c,'M-1-3h2v2h2v2h-2v2h-2v-2h-2v-2h2Z'))
 const folder=(x,y,c)=>pos(x,y,path(ink,'M0 0h5v1h5v7H0Z')+path(c,'M1 1h3v1h5v5H1Z')+rect(1,3,8,1,white))
 const monitor=(c)=>rect(9,11,4,4,ink)+rect(6,15,10,1,ink)+box(1,1,20,12,c)
 const wave=path(night?mint:ink,'M5 11h2v3H5ZM8 11h2v4H8ZM12 11h2v4h-2ZM15 11h2v3h-2Z')
 const stamp={
  '24-hour-clock':['Clock',3,()=>{
   const rim='M8 0h6v1h2v1h1v1h1v2h1v6h-1v2h-1v1h-1v1h-2v1H8v-1H6v-1H5v-1H4v-2H3V5h1V3h1V2h1V1h2Z'
   return path(ink,rim)+pos(11,8,pos(-11,-8,path(gold,rim)),' scale(.88)')+pos(11,8,pos(-11,-8,path(white,rim)),' scale(.73)')+
    path(ink,'M6 5h2v1h1v1h2V6h1V5h1V4h1V3h1v2h-1v1h-1v1h-1v2H9V8H8V7H7V6H6Z')+
    rect(11,9,1,4,red)+rect(10,7,2,2,red)
  }],
  'Gomoku':['Gomoku',1,()=>box(3,0,16,16,gold)+line('#ad6b45',times(5,i=>`M${5+i*3} 1v14M4 ${2+i*3}h14`),.35)+gem(8,5,white)+gem(11,5,ink)+gem(14,8,white)+gem(11,8,ink)+gem(8,11,ink)+gem(11,11,white)+rect(10,7,1,1,blue)],
  'Image-Viewer':['Viewer',2,()=>box(6,0,15,13,violet)+box(1,3,17,13,white)+rect(3,5,13,8,blue)+rect(12,6,2,2,gold)+path('#246675','M3 13v-2h2V9h2V7h2v2h2v2h2v2Z')+path(mint,'M8 13v-1h3v-2h2V9h1v2h2v2Z')],
  'Keyboard-Test':['Keys',4,()=>box(0,2,22,13,white)+times(3,i=>times(7,j=>box(1+j*3,3+i*3,3,3,i===1&&j<4?red:(i+j)%2?mint:blue)))+box(4,12,14,2,white)+rect(5,12,12,1,gold)+rect(1,12,2,2,ink)+rect(19,12,2,2,ink)],
  'Lan-Drop':['LAN Drop',0,()=>folder(0,0,mint)+folder(12,8,blue)+path(night?white:ink,'M12 2h4V0h1v1h1v1h1v2h-1v1h-1v1h-1V4h-4ZM10 12H6v-2H5v1H4v1H3v2h1v1h1v1h1v-2h4Z')],
  'Mac-desktop-web':['Desktop',2,()=>monitor(blue)+box(3,3,11,8,white)+rect(4,4,9,1,red)+rect(4,6,2,4,violet)+box(9,6,10,7,gold)+rect(10,7,8,1,white)+rect(11,9,4,2,mint)],
  'message-board':['Messages',1,()=>box(1,0,14,9,white)+path(ink,'M3 9v3h1v-1h1v-1h1V9Z')+rect(3,2,9,1,blue)+rect(3,5,3,1,blue)+box(7,6,14,8,mint)+path(ink,'M16 14v1h1v1h2v-2Z')+path(red,'M11 8h2v1h1V8h2v2h-1v1h-1v1h-1v-1h-1v-1h-1Z')],
  'Minimal-Player':['Player',3,()=>box(2,1,18,14,white)+rect(3,2,16,9,ink)+times(7,i=>rect(4+2*i,9-[2,4,2,6,5,2,4][i],1,[2,4,2,6,5,2,4][i],i%2?red:mint))+rect(4,12,14,1,violet)+rect(4,12,6,1,blue)+rect(9,11,2,3,red)],
  'Minimalist-Drawing-Board':['Drawing',4,()=>box(1,1,16,14,white)+rect(2,2,14,2,blue)+rect(3,5,2,2,red)+rect(3,8,2,2,mint)+rect(3,11,2,2,gold)+pos(16,6,box(-2,-7,4,13,gold)+rect(-1,-6,2,2,red)+rect(-1,4,2,2,white)+rect(-1,6,2,2,ink),' rotate(40)')+rect(7,12,4,1,ink)],
  'NIT-University-Life-Simulator':['Campus',0,()=>box(1,7,20,9,red)+times(2,i=>times(2,j=>rect(3+i*13,9+j*3,3,2,white)))+box(7,4,8,12,white)+path(ink,'M5 6V5h2V4h2V3h1V0h1v3h2v1h2v1h2v1Z')+rect(11,0,4,2,red)+gem(11,9,blue)+rect(11,8,1,2,ink)+rect(10,9,1,1,ink)+rect(10,12,2,4,ink)],
  'Portable-mini-air-conditioner':['Mini AC',2,()=>box(0,1,22,9,white)+rect(1,2,20,1,'#c7e3ff')+rect(3,7,16,2,ink)+rect(4,8,14,1,blue)+rect(16,4,3,1,mint)+wave+rect(5,11,1,2,blue)+rect(16,11,1,2,blue)],
  'screencast-lite':['Cast',1,()=>monitor(violet)+rect(2,2,10,10,blue)+box(13,6,8,10,mint)+rect(15,14,4,1,ink)+path(white,'M5 4h1v1h2v1h2v2H8v1H6v1H5Z')+rect(14,8,5,3,blue)],
  'Small-fan':['Desk Fan',0,()=>rect(10,9,2,6,ink)+box(6,13,10,3,white)+path(ink,'M8 0h6v1h2v2h1v6h-1v2h-2v1H8v-1H6V9H5V3h1V1h2Z')+pos(11,6,times(4,i=>`<g transform="rotate(${90*i})">${path(mint,'M0 0h-1v-2h-2v-2h1v-1h4v2H1v2H0Z')}</g>`)+gem(0,0,white)+rect(-1,-1,2,2,gold))],
  'Windows-Blue-Screen-Update-Webpage':['Simulator',4,()=>monitor('#3383d4')+rect(5,8,12,2,ink)+rect(5,8,8,2,white)+rect(5,4,3,2,white)+rect(10,4,6,1,mint)]
 }
 const fallback=['Island',3,()=>gem(11,8,gold)+twinkle(11,8,ink)]
 const count=slugs.length,rows=Math.ceil((count+1)/3),h=102+rows*200
 const waveLines=times(3,i=>line(title,'M-108 '+(i*12)+'q18-9 36 0t36 0 36 0 36 0 36 0 36 0',2))
 const seal=`<g opacity=".7">${pos(0,-12,waveLines)}<circle r="80" stroke="${title}" stroke-width="4" fill="${paper}"/><circle r="71" stroke="${title}" stroke-width="2" stroke-dasharray="4 4" fill="none"/></g>
 ${label(0,-39,'ANAN',23,title)}
 ${pos(0,-2,path(title,'M-30 24H30V9H25V5H22V1H19V-4H-19V1H-22V5H-25V9H-30ZM-18-3V-17H-10V-3ZM10-3V-17H18V-3Z')+rect(-17,6,7,8,paper)+rect(10,6,7,8,paper)+rect(-4,14,8,3,red)+twinkle(0,-15,night?gold:'#bd6d35'))}
 ${label(0,52,'ISLAND',23,title)}`
 const shapes=slugs.map((slug,i)=>{
  const [name,shade,draw]=stamp[slug]||fallback
  const [tint,dye,sky]=swatches[shade],x=144+256*(i%3),y=186+200*Math.floor(i/3)
  return pos(x,y,`<g transform="rotate(${[-2,1,2,1,-1,-2][i%6]})">
   <rect x="-117" y="-91" width="234" height="182" rx="8" fill="${tint}" stroke="${paper}" stroke-linecap="round" stroke-dasharray=".1 14" stroke-width="9"/>
   <rect x="-108" y="-82" width="216" height="164" rx="4" fill="none" stroke="${dye}" stroke-width="2"/>
   <rect x="-101" y="-75" width="202" height="113" rx="4" fill="${sky}"/>
   ${label(-92,-53,String(i+1).padStart(2,'0'),19,dye,'start')}
   ${pos(82,-57,twinkle(0,0,dye),' scale(2)')}
   ${pos(-66,-67,draw(),' scale(6)')}
   ${label(0,70,name,29,dye)}</g>`)
 }).join('')
 const dotted=`<pattern id="grid" width="14" height="14" patternUnits="userSpaceOnUse"><rect width="2" height="2" fill="${title}" opacity=".12"/></pattern>`
 const medal=pos(144+256*(count%3),186+200*Math.floor(count/3),seal,' rotate(-8)')
 return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 ${h}" role="img" aria-label="Anan Island adventure passport">
 <title>Adventure passport · ${count} project stamps</title>
 <defs>${dotted}</defs><rect width="800" height="${h}" rx="23" fill="${paper}"/><rect width="800" height="${h}" rx="23" fill="url(#grid)"/>
 <rect x="8" y="8" width="784" height="${h-16}" rx="19" fill="none" stroke="${title}" opacity=".45" stroke-width="2" stroke-dasharray="8 6"/>
 ${pos(53,46,path(title,'M-23 0L-23-8L-9-4L2-10L-14-22L-7-24L13-16L21-20L27-20L30-16L28-12L5 2L5 20L-2 24L-7 8L-16 11Z'))}
 ${label(101,57,'Adventure Passport',34,title,'start')+label(761,56,count+' stamps',26,title,'end')}
 ${line(title,'M34 78H766',1,'5 6')}${shapes}${medal}</svg>`
}
function section(title,d,i){
 themes("rail-"+i,night=>railway(night,i))
 const w=110+18*title.length,number=['03','04','05','07'][i],key=['01-studio','02-activity','03-collection','04-gallery'][i]
 const tone=['#86ede5','#ffce91','#d1b5fa','#ffb6cc'][i]
 write('profile/chapter-'+number+'.svg',`${svgRoot} width="${w}" height="42" viewBox="0 0 ${w} 42">
 <title>${number} ${title}</title><path fill="#152a4b" stroke="#6091b7" stroke-width="2" d="M7 2H${w-7}V6H${w-2}V36H${w-7}V40H7V36H2V6H7Z"/>
 <path fill="${tone}" d="M7 6H49V36H7Z"/>${pixel(number,12,11,3,'#152a4b')}
 <path transform="translate(57 9)" d="${d}" fill="none" stroke="${tone}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
 ${pixel(title,91,11,3,'#ffffff')}</svg>`)
 return `<a name="${key}"></a>&nbsp;\n\n${pair('rail-'+i,['Harbor lighthouse','City skyline','Cherry blossoms','Coastal bridge'][i]+' · Anan Island Railway')}\n\n<img width="${Math.round(w*.86)}" alt="${number} ${title}" src="./profile/chapter-${number}.svg">`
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
// Four brief product walkthroughs. In a still image the first meaningful state is already visible.
function liveDemo(night,index){
 const title=['Keyboard Test','24-Hour Clock','Desk Fan','Mini Air Conditioner'][index]
 const duration=[10,8,14,12][index]
 const navy='#142144',blue='#303d77',paper='#fffefa',mint='#75f3d5',pink='#ff94b6',sky='#8cdcff',honey='#ffdc8c'
 const accent=[mint,honey,mint,sky][index],ink=night?'#f7f6ff':'#182c54',sub=night?'#c0d7ff':'#354f78'
 const label=night?accent:['#086854','#88520b','#076750','#13558e'][index]
 const path=(c,d,a='')=>`<path fill="${c}" d="${d}" ${a}/>`
 const line=(c,d,w=2,a='')=>path('none',d,`stroke="${c}" stroke-width="${w}" ${a}`)
 const rect=(x,y,w,h,c,r=0,a='')=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}" ${a}/>`
 const circ=(x,y,r,c,a='')=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" ${a}/>`
 const tx=(x,y,size,color,value,anchor='start',w=700,more='')=>`<text x="${x}" y="${y}" font-family="Arial,sans-serif" font-size="${size}" font-weight="${w}" fill="${color}" text-anchor="${anchor}" ${more}>${value}</text>`
 const g=(x,y,inside,extra='')=>`<g transform="translate(${x} ${y})${extra}">${inside}</g>`
 const times=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
 const rot=(n,fn)=>times(n,i=>g(0,0,fn(i),' rotate('+i*360/n+')'))
 const outline=`stroke="${navy}" stroke-width="4"`
 let css='',serial=0
 const animate=(rules,sec=duration,easing='linear')=>{
  const id='v'+(++serial)
  css+='.'+id+'{animation:'+id+' '+sec+'s '+easing+' infinite}@keyframes '+id+'{'+rules+'}'
  return 'class="'+id+'"'
 }
 const pct=s=>+(100*s/duration).toFixed(4)+'%'
 const show=(a,b,s)=>`<g opacity="${a===0?1:0}" ${animate((a?'0%{opacity:0}':'')+pct(a)+'{opacity:1}'+(b<duration?pct(b)+'{opacity:0}':'')+'100%{opacity:0}',duration,'step-end')}>${s}</g>`
 let captions=[]
 function keys(){
  captions=[[0,'Hold A'],[1.8,'Add S'],[3.4,'Add D'],[5.1,'Release S'],[6.9,'Release all three'],[9,'Reset']]
  const key=(c,state)=>{
   const down=state===1
   return rect(0,0,50,48,navy,8)+rect(3,3+(down?5:0),44,41,down?'#070911':state===2?'#a9adba':paper,6)+
     tx(25,33+(down?5:0),27,down?paper:navy,c,'middle')
  }
  const rows=['QWERTY','ASDFGH','ZXCVBN']
  return g(21,42,rect(1,9,368,192,navy,18)+rect(0,0,368,192,'#c2ccf5',18,outline)+
   rect(12,13,54,5,blue,2)+rect(281,12,34,6,mint,2)+rect(321,12,19,6,pink,2)+
   rows.map((row,i)=>[...row].map((c,j)=>{
    const x=13+i*8+j*55,y=26+i*53
    if(i!==1||j>2)return g(x,y,key(c,0))
    const start=[0,1.8,3.4][j],end=[6.9,5.1,6.9][j]
    return g(x,y,(start?show(0,start,key(c,0)):'')+
     show(start,end,key(c,1)+rect(11,41,28,4,accent,2))+show(end,9,key(c,2))+show(9,duration,key(c,0)))
   }).join('')).join(''),' rotate(-3 184 96)')
 }
 function clock(){
  captions=[[0,'10:08 PM'],[4,'22:08']]
  const dial=n=>times(n,j=>{
   const t=(j+1)*Math.PI*2/n
   return tx(88*Math.sin(t),-88*Math.cos(t)+(n===12?7:5),n===12?20:15,navy,j+1,'middle')
  })+g(0,0,line(navy,'M0 9V-51',9,'stroke-linecap="round"'),' rotate('+(n===12?304:332)+')')
  const ring=circ(0,5,124,navy)+circ(0,0,122,honey,outline)+circ(0,0,114,paper,'stroke="'+blue+'" stroke-width="3"')+
   rot(60,i=>rect(-1.5,-109,3,i%5===0?10:5,i%5===0?navy:'#abb3d9'))+
   show(0,4,dial(12))+show(4,8,dial(24))+
   g(0,0,line('#546794','M0 8V-71',6,'stroke-linecap="round"'),' rotate(48)')+
   g(0,0,`<g ${animate('to{transform:rotate(360deg)}',60)}>${line('#df4266','M0 17V-94',2.8)}</g>`,' rotate(160)')+
   circ(0,0,8,navy)+circ(0,0,5,pink)
  const tag=(n,y,a,b)=>g(321,y,rect(0,0,67,42,navy,12)+show(a,b,rect(3,3,61,36,honey,9))+tx(33,29,23,paper,n,'middle')+show(a,b,tx(33,29,23,navy,n,'middle')))
  return g(175,138,ring)+tag('12h',88,0,4)+tag('24h',142,4,8)
 }
 function fan(){
  // Integrate the project’s first motor setting. End at a multiple of the blade spacing.
  const tau=.9,decay=2.2,speed=540,end=13
  const angle=(t,on)=>{
   const powered=Math.min(t,on),ratio=1-Math.exp(-powered/tau)
   return speed*(powered-tau*ratio+ratio*decay*(1-Math.exp(-Math.max(0,t-on)/decay)))
  }
  let lo=3,hi=5
  for(let j=0;j<28;j++){
   const mid=(lo+hi)/2
   if(angle(end,mid)<2790)lo=mid
   else hi=mid
  }
  const on=+lo.toFixed(5)
  captions=[[0,'Speed 1'],[on,'Power off'],[on+1.8,'Coasting'],[12.2,'Coming to rest']]
  const spin=animate(times(66,i=>pct(i/5)+'{transform:rotate('+angle(i/5,on).toFixed(2)+'deg)}')+'100%{transform:rotate(2790deg)}')
  const blade=path(mint,'M-5 1Q-56-31-37-66Q-24-82 0-78Q50-74 38-50Q15-34 9 3Z','stroke="#42c5b7" stroke-width="2"')+
   path('#caffef','M-30-64Q-9-80 20-65Q-16-69-25-51Z')
  const head=circ(0,3,96,navy)+circ(0,0,95,'#e6fff7',outline)+circ(0,0,86,'#274a69','stroke="#719eb0" stroke-width="3"')+
   `<g ${spin}>${rot(4,()=>blade)}</g>`+rot(20,()=>line(paper,'M0-23V-85',1.8,'opacity=".77"'))+
   [45,65,83].map(r=>circ(0,0,r,'none','stroke="#deffff" stroke-width="2"')).join('')+
   circ(0,0,26,paper,outline)+circ(0,0,16,'#ff9c93')+circ(-5,-6,5,'#ffe7de')
  const stand=rect(-19,75,38,58,'#a4dfdf',4,outline)+rect(-11,79,8,45,paper)+
    rect(-99,117,198,40,navy,13)+rect(-99,112,198,40,'#d6fff5',13,outline)+
    circ(-65,132,14,'#ff9170')+line(navy,'M-65 122V132M-71 127A8 8 0 1 0-59 127',3,'stroke-linecap="round"')+
    times(3,i=>g(-20+43*i,132,rect(-17,-14,34,28,'#b0c8d6',7)+(i?'':show(0,on,rect(-17,-14,34,28,'#53e3ab',7)))+tx(0,8,22,navy,i+1,'middle')))
  return g(205,109,stand+head)
 }
 function ac(){
  captions=[[0,'Cool at 22°C'],[2,'Lower to 21°C'],[4,'Switch to heat'],[6,'Raise to 22°C'],[8,'Raise to 23°C'],[10,'Standby']]
  const snow=rot(6,()=>line('#1a78c4','M0 0V-22M-7-18L0-11L7-18',3.8))
  const sun=circ(0,0,12,'#f47a3e')+rot(8,()=>rect(-2,-23,4,8,'#e86533',1))
  const screen=[22,21,21,22,23].map((t,i)=>show(i*2,i*2+2,
   g(82,99,i<2?snow:sun)+tx(342,116,54,i<2?'#1d6bb5':'#cb4b26',t+'°C','end'))).join('')
  const vent=animate('0%,8%{transform:scaleY(.06)}15%,83.33%{transform:scaleY(1)}90%,100%{transform:scaleY(.06)}',duration,'ease-in-out')
  const stream=animate('to{stroke-dashoffset:-60}',1.25)
  const air=times(5,i=>line(night?'#8ae4ff':'#2364ac','M'+(96+i*55)+' 172l'+((i-2)*16)+' 72',8,'stroke-dasharray="26 34" stroke-linecap="round" '+stream))
  const wind=`<g ${animate('0%,12%,83.33%,100%{opacity:0}18%,80%{opacity:1}')}>${show(0,4,air)}${show(4,10,air.replaceAll(night?'#8ae4ff':'#2364ac',night?'#ffb380':'#d45531'))}</g>`
  return wind+rect(32,54,346,118,navy,17)+rect(31,46,346,115,'#c7d3fc',18,outline)+
    rect(34,49,340,86,paper,15)+rect(51,57,166,5,'#adc4e7',2)+rect(222,57,35,5,'#adc4e7',2)+
    screen+rect(50,138,308,20,'#f5fbff',5)+
    g(50,138,`<g ${vent}>${rect(0,0,308,25,navy,4)}${rect(0,18,308,9,'#a5b9e0',3)}${rect(0,18,308,3,paper)}</g>`)
 }
 const item=[keys,clock,fan,ac][index]()
 const skyline=times(23,i=>{
  const h=14+((i*i*13+9*i)%37)
  return rect(i*18,280-h,19,h,night?'#152449':'#a8c6dc')+rect(i*18+5,286-h,6,5,i%2?accent:paper)
 })
 const spark=(x,y,c,s)=>g(x,y,path(c,'M-2-9H2V-2H9V2H2V9H-2V2H-9V-2H-2Z'),' scale('+s+')')
 const stars=spark(40,32,honey,1)+spark(356,27,paper,.65)+spark(378,206,pink,1.25)+spark(60,220,accent,.75)+spark(306,37,pink,.7)+
   times(33,i=>rect(16+(i*179)%374,17+(i*i*37)%228,3,3,paper,0,'opacity=".72"'))
 const display=rect(0,0,880,280,night?'#12203c':'#f1f8ff')+rect(0,0,410,280,'url(#sky)')+stars+skyline+item
 const changes=captions.map(([start,text],i)=>show(start,captions[i+1]?.[0]??duration,tx(448,177,index===1?43:32,sub,text,'start',600))).join('')
 const footer=rect(447,210,170,48,accent,12,'stroke="'+navy+'" stroke-width="2"')+tx(469,243,26,navy,'Try it')+line(navy,'M563 244L584 223M566 223H584V241',4,'stroke-linejoin="round"')
 const progress=rect(642,231,191,7,night?'#435572':'#bbccdf',3)+g(642,231,rect(0,0,191,7,label,3,animate('from{transform:scaleX(0)}to{transform:scaleX(1)}')))
 const name=tx(447,53,22,label,'STUDIO   /   0'+(index+1),'start',700,'letter-spacing="3"')+
  tx(445,113,index===3?38:47,ink,title,'start',700,'letter-spacing="-1"')
 const skyColors=night?['#182851','#3a5486','#977593']:['#75bce6','#b9e6ff','#fde7cb']
 const gradient='<linearGradient id="sky" x2="0" y2="1">'+skyColors.map((c,i)=>`<stop offset="${i*.5}" stop-color="${c}"/>`).join('')+'</linearGradient>'
 return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 880 280"><title>${title} · Interactive demo</title><defs>${gradient}<clipPath id="frame"><rect width="880" height="280" rx="24"/></clipPath></defs><style>@media (prefers-reduced-motion:no-preference){${css}}</style><g clip-path="url(#frame)">${display+name+changes+footer+progress}</g>${rect(1,1,878,278,'none',24,'stroke="'+(night?'#415584':'#a1c7e0')+'" stroke-width="2"')}</svg>`
}
const features=spotlights.map(([slug,name,tech,intro],i)=>{
 const repo=repos.find(r=>r.name===slug)
 if(!repo)return ''
 const demo='https://game.anan666.cn/'+slug+'/',code=base+'/'+slug
 const date=repo.pushed_at.slice(0,10),likes=repo.stargazers_count
 themes('cover-'+i,night=>liveDemo(night,i))
 return `<a href="${demo}">${pair('cover-'+i,name+' · Open interactive demo')}</a>

${intro}

**[Try it ↗](${demo})** · [Code](${code}) · ★ ${likes} · Pushed ${date}  
<sub>${repo.language||'Web'} · JavaScript · ${tech}</sub>`
})
const parts=[
 ['Featured projects','M4 5h16v12H4zM9 21h6M12 17v4M9 9l-2 2 2 2M15 9l2 2-2 2'],
 ['Developer Galaxy','M3 19V8h5v11M10 19V3h5v16M17 19v-8h4v8M2 20h20'],
 ['Island adventures','M2 9l5-5h10l5 5-10 12zM2 9h20M12 21L8 9l4-5 4 5z'],
 ['Art gallery','M3 4h18v16H3zM3 17l6-6 5 5 3-3 4 4M15 8a1 1 0 1 0 2 0a1 1 0 1 0-2 0']
]
const titles=parts.map(([title,d],i)=>section(title,d,i))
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
// Each illustration is embedded once. A second use of the strip closes the loop.
const reel=pick.map((n,i)=>`<image x="${i*320+5}" y="23" width="310" height="180" preserveAspectRatio="xMidYMid slice" xlink:href="data:image/webp;base64,${thumbnail(n)}"/>${textAt(i*320+300,219,'0'+(i+1),14,'#ffcf88')}`).join('')
const sprockets=Array.from({length:4},(_,n)=>Array.from({length:12},(_,i)=>`<rect x="${n*320+9+i*24}" y="7" width="13" height="9" rx="2"/><rect x="${n*320+9+i*24}" y="210" width="13" height="9" rx="2"/>`).join('')).join('')
write('profile/reel.svg',`${svgRoot} viewBox="0 0 960 226"><title>Anan Island · From the gallery</title>
 <style>@media (prefers-reduced-motion:no-preference){.reel{animation:roll 52s linear infinite}}@keyframes roll{to{transform:translateX(-1280px)}}</style>
 <defs><g id="strip"><g fill="#f6eddf">${sprockets}</g>${reel}</g><clipPath id="mask"><rect width="960" height="226" rx="12"/></clipPath></defs>
 <g clip-path="url(#mask)"><rect width="960" height="226" fill="#10192d"/><g class="reel"><use xlink:href="#strip"/><use xlink:href="#strip" x="1280"/></g></g></svg>`)
panel('guestbook',800,132,`${bubbles(5,780,120)}<g transform="translate(39 37)" stroke="${gold}" stroke-width="4" fill="none"><rect width="82" height="56" rx="6"/><path d="M2 4l39 29L80 4M3 52l26-26M79 52L53 26"/></g>
 ${textAt(158,60,'Sign my guestbook',34,highlight,'start')}${textAt(159,94,'What should I build next?',22,ice,'start',400)}
 <path d="M705 66h48m-20-20 20 20-20 20" stroke="${gold}" stroke-width="4" fill="none" stroke-linecap="round"/>`)
const sprite=['..........b....b.','..........bb..bb.','b.........bbbbbb.','bb.......bwwwwwwb','.b.......bwbwwbwb','.bbbbbbbbbwwppwwb','..bwwwwwbbbbbbbb.','..bwwwwwwwccccb..','..bwwwwwwwwwwb...','..bbbbbbbbbbbb...']
// Cat form follows observed lifetime contributions. Pace follows the last seven days.
// Miso keeps the same scarf and outline when a seasonal accessory is equipped.
const hat={
 'Christmas':['Santa cap','#e54568','M9 1V-1H10V-2H11V-3H12V-4H17V-3H18V-1H16V-2H15V-1H16V1Z','#fff8dc','M9 0H17V1H9ZM17-2H19V0H17Z'],
 'New Year':['Party hat','#9776fe','M10 1V-1H11V-3H12V-4H14V-3H15V-1H16V1Z','#ffdf88','M12-5H14V-4H12ZM11-2H15V-1H11ZM10 0H16V1H10Z'],
 'Lunar New Year':['Lantern cap','#df344d','M9 0V-2H10V-3H12V-4H14V-3H16V-2H17V0Z','#ffd475','M9 0H17V1H9ZM12-5H14V-4H12ZM12-2H14V0H12Z'],
 'GitHub Day':['Birthday cake','#fb86ad','M10 1V-2H16V1Z','#fff7b1','M10-2H16V-1H10ZM12-4H13V-2H12ZM14-4H15V-2H14Z']
}[event]
const holidayHat=hat?`<path d="${hat[2]}" fill="${hat[1]}"/><path d="${hat[4]}" fill="${hat[3]}"/>`:''
function kitty(step,night){
 const scarf=['#7ad091','#38b9eb','#aa99ff','#ffb145'][step]
 const wool=night?'#f6fbff':'#fff8e8'
 const body=sprite.map((row,y)=>[...row].map((c,x)=>c==='.'?'':`<rect x="${x}" y="${y}" width="1" height="1" fill="${({b:'#173655',w:wool,p:'#ff91a6',c:scarf})[c]}"/>`).join('')).join('')
 const crown='<path fill="#e3951a" d="M10-4l2 1 1-2 1 2 2-1-1 3h-4Z"/><path fill="#ffdd61" d="M11-3h4v1h-4Z"/>'
 const wings='<path d="M8 7H5V6H3V4H2V1L5 3H7L9 5Z" fill="#ad9fee" stroke="#4b579b" stroke-width=".5"/><path d="M3 3l4 2H5L3 4Z" fill="#fff"/>'
 const leaves='<path d="M13 2V-1h-2V-3h2v2h1v-2h2v2h-2v3Z" transform="translate(0 0)" fill="#4aab79"/>'
 const bandana='<path d="M11 7H7V6H5V5H3V7H5V8H11Z" fill="#39b7df"/>'
 const outline=night?sprite.map((row,y)=>[...row].map((c,x)=>c==='.'?'':'M'+x+' '+y+'h1v1h-1Z').join('')).join(''):''
 return (night?'<path d="'+outline+'" fill="#8bcee9" stroke="#8bcee9" stroke-width=".52"/>':'')+body+(step<3&&!hat?leaves:'')+(step>0?bandana:'')+(step>1?wings:'')+(holidayHat||(step>2?crown:''))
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

// The four editions use Beijing time. Activity on GitHub keeps its own UTC calendar.
const chapterClock=phase
const edition=['Morning','Afternoon','Sunset','Midnight'][chapterClock]
const editionInk=['#ffb4c0','#77f0ec','#ffbd82','#beb4ff'][chapterClock]
const editionSky=['#563858','#083e60','#6a324d','#161938'][chapterClock]
const brandPath='M-5 63Q14 42 36 1Q44 -9 43 10L39 60M4 39Q25 31 60 34M55 54Q71 27 67 33L59 55Q106 1 87 46Q79 66 110 37Q131 15 131 33Q109 64 104 51Q99 38 126 29M131 33Q112 74 157 32L147 54Q188 12 173 43Q165 63 201 40M12 75Q107 59 200 68'
const repeatArt=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('')
const shine=(x,y,s,c)=>`<path transform="translate(${x} ${y}) scale(${s})" fill="${c}" d="M0-10L2-2L8 0L2 2L0 10L-2 2L-8 0L-2-2Z"/>`
const logoInk=`<path d="M0 48V16H8V8H16V0H40V8H48V16H56V56H40V40H16V56H0ZM16 24V32H40V24H32V16H24V24Z" fill-rule="evenodd"/>`
const logoN=`<path d="M0 56V0H16V8H24V16H32V24H40V0H56V56H40V48H32V40H24V32H16V56Z"/>`
const wordmark=`<g transform="skewX(-7)">${logoInk}<g transform="translate(64)">${logoN}</g><g transform="translate(128)">${logoInk}</g><g transform="translate(192)">${logoN}</g></g>`
const islandFlag=`<path fill="#f8efbc" d="M0 5H5V91H0Z"/><path fill="#60eddc" d="M5 7H47V12H79V53H47V48H5Z"/><path fill="#2d55a8" d="M5 35H22V29H34V34H58V39H79V53H47V48H5Z"/><path fill="#132856" d="M18 32L30 12H37L48 34H41L34 20L26 32Z"/>${shine(59,25,.9,'#fffce6')}<circle cx="2" cy="4" r="5" fill="#ffce80"/>`
write('profile/flag.svg',`${svgRoot} viewBox="0 0 104 108"><title>Anan Island flag</title><g transform="translate(12 8)">${islandFlag}</g></svg>`)
write('profile/wordmark.svg',`${svgRoot} viewBox="0 0 356 142"><title>Anan Island</title><rect width="356" height="142" rx="18" fill="#131f40"/><g transform="translate(55 25)" fill="#aaf6ec">${wordmark}</g>${pixel('ISLAND',178,98,3,'#ffe9c2',true)}${shine(318,30,1.4,'#ffe6a5')}</svg>`)
function prologue(night,id){
 const pic=fs.readFileSync('assets/gallery/sky'+id+'.webp').toString('base64')
 const sky=night?'#101837':editionSky,tone=night?'#a1e9fe':editionInk
 const stars=repeatArt(33,i=>`<g class="gleam" style="animation-delay:-${i*.67}s">${shine(24+i*179%910,20+i*i*17%210,.26+i%4*.15,i%2?'#fffad1':'#bbf8ff')}</g>`)
 const petals=repeatArt(14,i=>`<g transform="translate(${(83*i+2)%994} ${18+(i*61)%360})"><g class="petal" style="animation-duration:${8+i%5}s;animation-delay:-${i*1.77}s"><path d="M-9-4Q-5-9 0-7L-1-3L3-6Q9-1 3 9Q-8 6-9-4Z" fill="${i%3?'#ffc2d9':'#ffebee'}" opacity=".8" transform="scale(${.4+.2*(i%4)}) rotate(${41*i})"/></g></g>`)
 return `${svgRoot} viewBox="0 0 960 386" role="img" aria-label="Anan Island · ${edition} · ${label}">
 <defs><clipPath id="window"><rect width="960" height="386" rx="26"/></clipPath>
 <linearGradient id="horizon" x2="0" y2="1"><stop stop-color="${sky}" stop-opacity=".36"/><stop offset=".25" stop-color="${sky}" stop-opacity="0"/><stop offset=".55" stop-color="${sky}" stop-opacity=".01"/><stop offset="1" stop-color="#0a122e" stop-opacity=".95"/></linearGradient>
 <linearGradient id="shade"><stop stop-color="#09142e" stop-opacity=".88"/><stop offset=".43" stop-color="${sky}" stop-opacity=".05"/><stop offset="1" stop-color="${sky}" stop-opacity=".12"/></linearGradient>
 <linearGradient id="type" x2="0" y2="1"><stop offset=".55" stop-color="#fff7ec"/><stop offset=".56" stop-color="${tone}"/></linearGradient></defs>
 <style>@media(prefers-reduced-motion:no-preference){
 .pen{animation:sign 2.6s ease-in-out both}.petal{animation:drift 10s linear infinite}.gleam{animation:glow 2.7s ease-in-out infinite alternate}.comet{animation:fall 9s infinite linear}.banner{animation:wave 3s ease-in-out infinite alternate}}
 @keyframes sign{0%{stroke-dashoffset:100}100%{stroke-dashoffset:0}}@keyframes wave{to{transform:skewY(-4deg)}}@keyframes drift{0%{transform:translate(40px,-370px) rotate(0);opacity:0}32%{opacity:1}100%{transform:translate(-110px,380px) rotate(560deg);opacity:.2}}@keyframes glow{0%{opacity:.23}100%{opacity:1}}@keyframes fall{0%{transform:translate(125px,-46px);opacity:0}3%{opacity:.88}18%,100%{transform:translate(-380px,158px);opacity:0}}</style>
 <g clip-path="url(#window)"><rect width="960" height="386" fill="${sky}"/><image width="960" height="386" preserveAspectRatio="xMidYMin slice" xlink:href="data:image/webp;base64,${pic}"/>
 <rect width="960" height="386" fill="url(#shade)"/><rect width="960" height="386" fill="url(#horizon)"/>
 ${stars}${repeatArt(3,i=>`<g transform="translate(${400+i*242} ${26+8*i})"><path class="comet" style="animation-delay:-${3*i}s" d="M0 0L143-58L3 4Z" opacity="0" fill="#fffdea"/></g>`)}
 ${reduced}${night||chapterClock===3?aurora():''}
 ${event?'<g class="motion" opacity=".56">'+weather(night?'dusk':'day')+'</g>':''}
 ${petals}<g transform="translate(40 27) scale(.66)"><g class="banner">${islandFlag}</g></g>
 ${pixel('01 PROLOGUE',110,39,3,'#fff9e5')}<g transform="translate(925 44)"><rect x="-206" y="-21" width="218" height="42" rx="21" fill="#0b1e3b" fill-opacity=".78"/>
 ${shine(-177,0,1.1,editionInk)}${textAt(-80,8,edition.toUpperCase(),21,'#fff7df')}</g>
 <g transform="translate(48 223) scale(1.27)" fill="#101e42" stroke="#101e42" stroke-width="7" stroke-linejoin="round">${wordmark}</g>
 <g transform="translate(48 217) scale(1.27)" fill="url(#type)">${wordmark}</g>
 <path d="M45 328H107M290 328H352" stroke="${tone}" stroke-width="3"/>${pixel('ISLAND',198,314,4.2,'#ffeed8',true)}
 <g transform="translate(752 277) scale(.8)"><path class="pen" d="${brandPath}" pathLength="100" stroke-dasharray="100" stroke-dashoffset="0" fill="none" stroke="#fff7dd" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/></g>
 ${shine(930,298,1.3,'#fff0b2')}</g></svg>`
}
const speech=[
 ['Press two keys. Let one go.','The keyboard remembers both.'],
 ['One dial, two ways to read it.','Try switching to a 24-hour day.'],
 ['Switch off the little desk fan.','Watch the blades coast to a stop.'],
 ['Try the tiny air conditioner.','Even the vent moves when it starts.']
]
const bio='I turn everyday objects into tiny web apps.'
function dialogue(night){
 const id=night?portraitNight:portraitDay
 const avatar=fs.readFileSync('assets/gallery/sky'+id+'.webp').toString('base64')
 const [px,py,pw,ph]=({2:[-185,27,592,333],40:[-183,27,588,331],65:[-140,-22,440,248],6:[-153,-52,510,287]})[id]
 const ink=night?'#f3f4ff':'#192950',lilac=night?'#c7b5ff':'#6452a5'
 return `${svgRoot} viewBox="0 0 900 220">
 <title>About me · Anan</title>
 <defs><linearGradient id="edge" x2="1" y2=".3"><stop stop-color="#6edee8"/><stop offset=".48" stop-color="#978cfe"/><stop offset="1" stop-color="#ffa9c8"/></linearGradient>
 <linearGradient id="back"><stop stop-color="${night?'#172647':'#ebf7ff'}"/><stop offset="1" stop-color="${night?'#272041':'#fbf0ff'}"/></linearGradient>
 <clipPath id="face"><circle cx="111" cy="111" r="83"/></clipPath></defs>
 <style>@media(prefers-reduced-motion:no-preference){.orbit{animation:spin 13s linear infinite}.next{animation:pulse 1.3s alternate infinite}}@keyframes spin{to{transform:rotate(360deg)}}@keyframes pulse{to{transform:translateY(6px);opacity:.48}}</style>
 <path d="M126 9H870L896 35V186L870 212H126L94 180V39Z" fill="url(#back)" stroke="url(#edge)" stroke-width="3"/>
 <g clip-path="url(#face)"><image x="${px}" y="${py}" width="${pw}" height="${ph}" preserveAspectRatio="xMidYMin slice" xlink:href="data:image/webp;base64,${avatar}"/></g>
 <circle cx="111" cy="111" r="87" fill="none" stroke="url(#edge)" stroke-width="5"/>
 <g transform="translate(111 111)"><g class="orbit"><circle r="96" stroke="url(#edge)" stroke-dasharray="142 26 20 19 78 17" stroke-width="3" fill="none"/>${shine(0,-96,1.48,'#f9af60')}${shine(0,96,1.32,'#639fdf')}</g></g>
 <path fill="${night?'#5fd9d2':'#3b5893'}" d="M230 22H399L381 65H230Z"/>${pixel('ANAN',258,29,4,night?'#132249':'#fffdf0')}
 ${textAt(412,54,'02   ABOUT ME',23,lilac,'start',700)}${textAt(858,54,label+'  /  '+(event||edition),22,lilac,'end')}
 ${[bio,...speech[focus]].map((s,i)=>textAt(231,106+39*i,s,i?30:30,ink,'start',i?500:700)).join('')}
 <path class="next" d="M831 166H861L846 182Z" fill="${lilac}"/></svg>`
}
function portal(n,txt,url){
 const shade=['#9eebef','#ffd7a6','#f6bbdc'][n],ink='#142346'
 const glyph=['M4 3H20V21H4ZM8 8H16M8 12H16M8 16H12','M2 4H22V20H2ZM2 17L9 10L14 15L17 12L22 17M15 8H17','M2 4H22V17H11L5 21V17H2ZM7 10H8M12 10H13M17 10H18'][n]
 write('profile/visit-'+n+'.svg',`${svgRoot} viewBox="0 0 252 62"><rect width="252" height="62" rx="14" fill="${ink}"/><g transform="translate(15 13) scale(1.5)"><path stroke="${shade}" stroke-width="2" stroke-linejoin="round" fill="none" d="${glyph}"/></g>${textAt(66,40,txt,26,'#fffefa','start',700)}<path d="M214 39L231 22M218 22H231V35" stroke="${shade}" stroke-width="3" fill="none"/></svg>`)
 return '<a href="'+blog+url+'"><img width="32%" alt="'+txt+'" src="./profile/visit-'+n+'.svg"></a>'
}
for(const [mode,id] of [['day',light],['dusk',dark]]){
 const [a,b,c]=festive==='Christmas'?['0d2835','195344','ffdb97']:festive?['5f1729','a53742','ffdb82']:palette(id)
 const waves=[85,96,106].map((y,i)=>`<path fill="#${c}" opacity=".${i+1}" d="M0 ${y} q110 -22 220 0 t220 0 220 0 220 0 220 0 220 0 v70 H0Z"><animateTransform attributeName="transform" type="translate" from="-440 0" to="0 0" dur="${13+i*6}s" repeatCount="indefinite"/></path>`).join('')
 const head=prologue(mode==='dusk',id)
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
// Public project covers and their matching passport stamps share one order.
const collection={
 "Keyboard-Test": "https://repository-images.githubusercontent.com/1355479007/ab1dac8d-31d4-484e-a87e-910eec4788df",
 "24-hour-clock": "https://repository-images.githubusercontent.com/1345345016/98a46595-077f-4de9-b5bc-b63a01dc1b8b",
 "Small-fan": "https://repository-images.githubusercontent.com/1341297557/e6668fa8-aded-4871-b514-933648f9f62d",
 "Portable-mini-air-conditioner": "https://repository-images.githubusercontent.com/1341332465/8efe2be4-aa52-4325-817e-fdcf241654f0",
 "Gomoku": "https://repository-images.githubusercontent.com/1466416538/ec9a1d93-b922-491c-9f3e-7829863e8527",
 "Image-Viewer": "https://repository-images.githubusercontent.com/1368446179/676b2820-9511-4dc3-b2e8-380dbeb0ee2c",
 "Lan-Drop": "https://repository-images.githubusercontent.com/1368117578/991f49a2-e094-43fa-8641-59a745dfc056",
 "Mac-desktop-web": "https://repository-images.githubusercontent.com/1346039404/3ab75a9c-71ba-4042-acee-bf14f5319c11",
 "message-board": "https://repository-images.githubusercontent.com/1310895374/1f1593a3-0971-4bcb-be1e-9b52cc373d64",
 "Minimal-Player": "https://repository-images.githubusercontent.com/1354190435/a6999f82-41f5-4cfc-a178-1936bd04d854",
 "Minimalist-Drawing-Board": "https://repository-images.githubusercontent.com/1356638613/965d262c-2670-484a-9122-561e6a9ce3a6",
 "NIT-University-Life-Simulator": "https://repository-images.githubusercontent.com/1500762016/c59885fa-6838-4132-8010-f5698145a282",
 "screencast-lite": "https://repository-images.githubusercontent.com/1411291487/d781ac78-cf10-44e7-b0fc-fdb697c7d9ba",
 "Windows-Blue-Screen-Update-Webpage": "https://repository-images.githubusercontent.com/1345151627/e026ac20-be27-4320-bd1b-769cb3287e81"
}
const slugs=Object.keys(collection).filter(s=>repos.some(r=>r.name===s))
// Match the order on the public profile. Keep the last verified order if GitHub is unavailable.
const originalPins=['Keyboard-Test','Lan-Drop','Minimalist-Drawing-Board','NIT-University-Life-Simulator','Portable-mini-air-conditioner','Small-fan']
let pinned=originalPins
try{
 const listing=await (await get(base)).text()
 const names=[...listing.matchAll(/<span class="repo">([\w.-]+)<\/span>/g)].map(m=>m[1]).filter(s=>slugs.includes(s))
 if(names.length)pinned=[...new Set(names)].slice(0,6)
}catch{console.warn('Using the last known pinned projects')}
pinned=pinned.filter(s=>slugs.includes(s))
const artList=list=>list.map((s,i)=>(i%2?' ':i?'\n\n':'')+'<a href="'+base+'/'+s+'"><img width="49%" src="./profile/project-'+s.toLowerCase()+'.svg" alt="'+(pretty[s]||s.replaceAll('-',' '))+'"></a>').join('')
const exhibits=artList(slugs.filter(s=>!pinned.includes(s)))
const pinArt=artList(pinned)
const pinNames=pinned.map(s=>'['+(pretty[s]||s.replaceAll('-',' '))+']('+base+'/'+s+')').join(' · ')
function drawProjects(){
const ink='#0f1237',shadow='#312e67',white='#fcfbff',pale='#dfebff',lilac='#b5b7ff',violet='#7c79ce',blue='#77cfff',mint='#82f6e0',pink='#ff98b8',yellow='#ffdc93'
let accent=mint,second=pink
const many=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
const rect=(x,y,w,h,c,more='')=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}" ${more}/>`
const pol=(d,c,more='')=>`<path d="${d}" fill="${c}" ${more}/>`
const line=(d,c,w=1)=>pol(d,'none',`stroke="${c}" stroke-width="${w}" stroke-linecap="square"`)
const g=(x,y,body,opt='')=>`<g transform="translate(${x} ${y}) ${opt}">${body}</g>`
const group=(attrs,body)=>`<g ${attrs}>${body}</g>`
const circle=(x,y,r,c)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`
const block=(x,y,w,h,c,u=2)=>pol(`M${x+u} ${y}h${w-2*u}v${u}h${u}v${h-2*u}h-${u}v${u}h-${w-2*u}v-${u}h-${u}v-${h-2*u}h${u}Z`,c)
function disk(x,y,r,c){
 let d=''
 for(let i=-r;i<r;i++){
  const l=Math.round(Math.sqrt(r*r-(i+.5)**2))
  d+='M'+(x-l)+' '+(y+i)+'h'+(l*2)+'v1h-'+(l*2)+'Z'
 }
 return pol(d,c)
}
const star=(x,y,c,m=1)=>g(x,y,pol('M-1-5h2v3h1v1h3v2h-3v1h-1v3h-2v-3h-1V1h-3v-2h3v-1h1Z',c),`scale(${m})`)
const cat=(x,y)=>g(x,y,pol('M0 2h2v2h2v2h7V4h2V2h2v11h-2v2H2v-2H0Z',white)+rect(3,8,2,2,ink)+rect(10,8,2,2,ink)+rect(7,11,1,1,ink)+rect(1,11,2,1,pink)+rect(12,11,2,1,pink)+rect(2,14,11,2,accent)+rect(12,16,4,2,accent))
const text=(x,y,str,size,c=white,weight=700,fac='Segoe UI',opt='')=>`<text x="${x}" y="${y}" fill="${c}" font-family="${fac},Arial,sans-serif" font-size="${size}" font-weight="${weight}" ${opt}>${str}</text>`
const grad=(id,colors,horizontal=false)=>`<linearGradient id="${id}" x2="${horizontal?1:0}" y2="${horizontal?0:1}">${colors.map(([off,c,a=1])=>`<stop offset="${off}" stop-color="${c}" stop-opacity="${a}"/>`).join('')}</linearGradient>`
function sky(sn){
 let num=sn*7181
 function random(len){num=(Math.imul(num,1664525)+1013904223)>>>0;return Math.floor(num*len/4294967296)}
 const city=many(2,j=>many(37,i=>{
  const x=i*9+j*4,y=125+random(21)+10*j
  let tower=rect(x,y,9,160-y,j?'#191d4b':'#363b76')
  if(i%3===0)tower+=rect(x+3,y-4,4,4,j?'#191d4b':'#363b76')+rect(x+5,y-9,1,5,'#34325d')+rect(x+5,y-9,1,1,second)
  return tower+many(3,k=>random(3)?'':rect(x+2+k%3*2,y+3+Math.floor(k/3)*3,1,1,random(3)?violet:accent))
 }))
 return group('shape-rendering="crispEdges"',rect(0,0,320,160,'url(#sky)')+circle(244,74,110,'url(#light)')+many(32,i=>rect(random(320),random(121),1,1,[white,lilac,violet,accent][i%4]))+
 many(6,i=>{const x=90+random(221),y=20+random(110);return group('opacity=".21"',rect(x,y,7+random(25),1,lilac)+rect(x-5,y+2,10,1,lilac))})+city+
 group('opacity=".4"',pol('M120 150L143 147L156 149L174 143L185 141H289L318 149L320 160H120Z',ink))+
 rect(0,0,320,160,'url(#veil)')+rect(0,0,320,160,'url(#haze)')+star(175,31,lilac,.55)+star(292,40,accent,1.1)+star(161,100,second,.45)+star(196,18,second,.9)+star(266,16,white,.5)+star(303,108,lilac,.6))
}
function base(y,span=120){
 return g(240,y,block(-span/2,0,span,7,ink,3)+block(-span/2+8,0,span-16,4,shadow,2)+rect(-span/2-4,2,12,1,accent)+rect(span/2-17,4,19,1,second)+rect(-span/2+12,7,14,1,violet))
}
function keyboard(){
 const key=(x,y,w,shade,detail)=>g(x,y,block(0,2,w,9,shadow,1)+block(0,0,w,9,shade,1)+rect(1,0,w-2,1,white)+(detail?rect(2,3,2,2,shadow):''))
 const keys=many(4,i=>many(10,j=>key(j*10,10*i,9,i===2&&j<=4?accent:((i===1&&j===2)||j===9&&i===2)?second:pale,1)))+key(0,40,14,lilac,0)+key(15,40,12,pale,0)+key(28,40,47,accent,0)+key(76,40,10,pale,0)+key(87,40,12,second,0)
 const body=block(-8,-9,115,74,ink,4)+block(-6,-7,111,69,violet,3)+block(-6,-8,111,65,white,3)+block(-2,-2,103,55,ink,2)+rect(81,-6,8,2,accent)+rect(91,-6,4,2,second)+keys
 const cap=(x,y,c,label,ang)=>g(x,y,block(-11,-10,23,24,ink,3)+block(-9,-8,19,20,violet,2)+block(-9,-8,19,17,c,2)+rect(-7,-8,15,1,white)+text(0,5,label,13,ink,700,'Consolas','text-anchor="middle"'),`rotate(${ang})`)
 return base(129)+g(185,72,body,'matrix(.94 -.15 .30 .91 0 0)')+cap(206,43,accent,'A',-10)+cap(237,33,white,'S',6)+cap(267,30,second,'D',16)+star(180,60,yellow,.8)+star(288,122,white,.7)
}
function clock(){
 const face=disk(0,3,53,ink)+disk(0,3,50,violet)+disk(0,0,50,white)+disk(0,0,46,accent)+disk(0,0,43,shadow)+disk(0,0,41,pale)+disk(0,1,39,white)
 const ticks=many(60,i=>g(0,0,rect(i%5?-.5:-1,-37,i%5?1:2,i%5?2:6,i%5?lilac:shadow),`rotate(${i*6})`))
 const hands=line('M-19 -11L0 0L24 -19',ink,4)+line('M-5 -7L17 26',second,1.8)+disk(0,0,5,ink)+disk(0,0,3,second)
 return base(131,102)+g(239,76,face+ticks+hands)+g(246,102,block(0,0,50,23,ink,3)+block(2,2,46,18,shadow,2)+text(25,16,'10:08',15,accent,700,'Consolas','text-anchor="middle"'))+star(193,39,yellow,1.3)+star(282,51,white,.5)
}
function fan(){
 const stand=block(-9,20,18,44,ink)+rect(-6,25,12,39,pale)+rect(-6,30,3,31,lilac)+block(-38,58,76,16,ink,4)+block(-35,59,70,11,lilac,3)+block(-35,58,70,9,white,3)+many(4,i=>block(-24+i*13,60,9,5,i===0?second:accent,1))
 const blades=many(5,i=>g(0,0,pol('M-4-2Q-38-37 0-36Q11-35 10-18L5-4Z',accent),`rotate(${72*i})`))
 const guard=group('opacity=".68"',many(26,i=>g(0,0,rect(-.5,-39,1,32,white),`rotate(${360*i/26})`))+many(3,i=>`<circle r="${15+i*9}" fill="none" stroke="${white}" stroke-width="1"/>`))
 return base(132,108)+g(238,60,stand+disk(0,1,47,ink)+disk(0,0,44,white)+disk(0,1,41,lilac)+disk(0,0,39,'#166078')+blades+guard+disk(0,0,12,ink)+disk(0,0,10,white)+disk(0,0,6,second))+line('M185 44h-6v4h-4v14M291 75h6v-4h4V59',accent,2)+star(193,96,white,.8)+star(276,25,yellow,.9)
}
function ac(){
 const body=block(-61,-24,122,52,ink,5)+block(-58,-22,116,47,lilac,4)+block(-58,-22,116,38,pale,4)+block(-58,-22,116,33,white,4)+rect(-53,13,106,1,violet)+block(-50,14,100,9,ink,2)+rect(-47,17,94,3,violet)+rect(-47,20,94,2,accent)+rect(-49,-12,12,3,accent)+rect(-49,-7,6,2,lilac)+text(48,3,'22°C',18,'#3061ab',700,'Consolas','text-anchor="end"')
 const wind=many(5,i=>g(-37+i*18,30,pol('M-2 0H2V13H0V17H-3V21H-7V23H-14V20H-9V17H-5V13H-2Z','url(#wind)'),`rotate(${(2-i)*15})`))
 return g(239,61,body+wind)+star(199,117,white,.7)+star(262,121,second,.9)+star(271,28,yellow,1.1)+star(226,129,white,.45)
}
const projects=[
 ['Keyboard-Test','Keyboard','Test','Watch every keystroke light up.',mint,pink,keyboard],
 ['24-hour-clock','24-Hour','Clock','Analog hands. Digital time.',yellow,'#ff839e',clock],
 ['Small-fan','Desk','Fan','Three speeds and a gentle spin.',mint,'#ff9b9c',fan],
 ['Portable-mini-air-conditioner','Mini Air','Conditioner','Set the dial and watch the air flow.',blue,mint,ac,undefined,94],
 ['Gomoku','Gomoku','Five in a row','Play against the computer.',yellow,pink,gomoku,undefined,87],
 ['Image-Viewer','Image','Viewer','Browse local photos without uploads.',mint,pink,imageViewer],
 ['Lan-Drop','LAN','Drop','Send files directly between devices.',mint,pink,drop,'WEBRTC   /   JAVASCRIPT'],
 ['Mac-desktop-web','Web','Desktop','A desktop that runs in a browser tab.',pink,blue,desktop],
 ['message-board','Message','Board','Share posts, files and likes.',mint,pink,messages,'PHP   /   SQLITE'],
 ['Minimal-Player','Minimal','Player','Play local media with live visuals.',pink,mint,player],
 ['Minimalist-Drawing-Board','Drawing','Board','Paint in layers, even offline.',mint,pink,board],
 ['NIT-University-Life-Simulator','NIT Campus','Life','Choose your own college story.',pink,'#e69987',campus,'JAVASCRIPT   /   SIMULATION',90],
 ['screencast-lite','Screencast','Lite','Share a screen between browsers.',mint,pink,cast,'WEBRTC   /   JAVASCRIPT',96],
 ['Windows-Blue-Screen-Update-Webpage','Windows','Simulator','Simulate updates and blue screens.',blue,pink,updates,undefined,96]
]
function gomoku(){
 let art=block(-53,-53,106,110,ink,4)+block(-50,-50,100,104,'#b37775',3)+block(-50,-50,100,100,yellow,3)+many(9,i=>line(`M-44 ${i*11-44}h88M${i*11-44} -44v88`,'#af7369',.8))
 const stones=[[[1,1],[2,2],[3,3],[4,4],[5,5],[5,2],[6,4],[3,6],[0,2]],[[2,1],[2,3],[2,4],[3,4],[4,3],[6,5],[5,4],[3,5]]]
 for(let j=0;j<2;j++)for(const [u,v]of stones[j]){
  const x=u*11-33,y=v*11-33
  art+=g(x,y,disk(0,1,5,j?'#bc8c8e':'#773e55')+disk(0,0,5,j?white:ink)+rect(-2,-3,3,1,j?lilac:violet))
 }
 return base(133,109)+g(241,76,art,'rotate(-6)')+star(273,100,accent,1.4)+star(178,45,white,.85)
}
function mountain(x,y,night=false){
 return g(x,y,block(-46,-32,92,64,ink,3)+block(-43,-29,86,58,night?shadow:blue,2)+disk(19,-13,10,night?yellow:white)+pol('M-43 3L-28-14L3 17L12 3L20 11L32-1L43 8V26H-43Z',night?violet:pale)+pol('M-43 16L-13-6L6 14L22 5L43 16V27H-43Z',night?pink:violet)+pol('M-42 24L-23 9L-5 21L8 15L23 22L42 16V27H-42Z',night?shadow:ink))
}
function imageViewer(){
 const polaroid=block(-52,-38,104,84,ink,3)+block(-50,-36,100,80,white)+mountain(0,0)+rect(-42,36,23,2,lilac)+rect(-17,36,8,2,accent)
 const lens=disk(0,0,22,ink)+disk(0,0,19,accent)+disk(0,0,16,shadow)+rect(-9,-2,18,4,white)+rect(-2,-9,4,18,white)+line('M15 15L28 28',ink,12)+line('M16 16L27 27',accent,7)
 return g(246,59,block(-52,-35,104,81,ink,4)+block(-49,-32,98,75,second),'rotate(9)')+g(233,79,polaroid,'rotate(-9)')+g(272,103,lens,'scale(.88)')+star(179,46,yellow,.75)
}
function drop(){
 const folder=c=>pol('M-32-12h4v-5h22v4h5v4h30v4h3v38h-64Z',ink)+pol('M-29-9h4v-5h15v4h6v4h32v36h-57Z',c)+rect(-22,-4,44,24,white)+rect(-18,0,33,2,lilac)+rect(-18,4,19,2,lilac)+pol('M-32 8h64v25H-32Z',ink)+rect(-29,11,58,19,c)+rect(-25,15,12,2,white)
 const arrow=pol('M-10-5H1v-6L12 0L1 11V5h-11Z',white)
 return g(207,52,folder(accent),'rotate(-8)')+g(275,95,folder(second),'rotate(8)')+line('M247 44h29v18',white,3)+g(276,62,arrow,'rotate(90) scale(.7)')+line('M236 115h-29V96',white,3)+g(207,96,arrow,'rotate(-90) scale(.7)')+star(252,25,yellow,.8)+star(180,111,white,.65)
}
function monitor(content){
 return block(-13,24,26,26,ink)+rect(-10,29,20,19,lilac)+block(-29,45,58,8,ink)+block(-26,46,52,4,white,1)+block(-59,-43,118,80,ink,4)+block(-56,-40,112,74,white,3)+rect(-52,-36,104,62,ink)+content+rect(-3,29,6,2,accent)
}
function desktop(){
 const cmdWindow=(c)=>block(0,0,50,32,ink)+rect(2,2,46,28,white)+rect(2,2,46,6,c)+many(3,j=>rect(5+j*4,4,2,2,shadow))+rect(5,12,11,15,c)+many(3,j=>rect(20,13+j*5,23-j*3,2,violet))
 const content=g(0,-5,mountain(0,0,true),'scale(1.12 .92)')+g(-39,-30,cmdWindow(accent))+g(-13,-19,cmdWindow(second))+many(7,j=>block(-34+j*10,15,8,8,[blue,mint,yellow,pink,lilac,white,blue][j],1))
 const pointer=pol('M0 0V24L6 19L12 29L19 25L13 16H24Z',ink)+pol('M3 6V18L7 15L13 25L15 24L10 14H15Z',white)
 return base(130)+g(239,78,monitor(content))+g(275,85,pointer,'scale(1.4)')+star(190,28,accent,.8)
}
function messages(){
 const bubble=(w,c,flip=false)=>block(-3,-3,w+6,47,ink,5)+block(0,0,w,41,c,4)+g(flip?w-13:10,38,pol('M-3 0v19l22-16Z',ink)+pol('M0 0v12L16 0Z',c),flip?'scale(-1 1)':'')
 return g(180,23,bubble(88,pale)+g(7,4,cat(0,0),'scale(1.6)')+rect(38,11,38,4,violet)+rect(38,20,27,4,shadow)+rect(38,28,20,3,lilac))+g(217,76,bubble(79,accent,true)+many(3,i=>disk(18+i*14,20,4,shadow))+pol('M56 17l5-5 5 4 5-4 5 5v4L66 31 56 21Z',pink))+star(200,108,white,1)+star(282,44,yellow,.7)
}
function player(){
 const waves=many(22,i=>{
  const h=Math.round(5+Math.sin(i*.32)**2*15+Math.cos(i*1.3)**2*12)
  return rect(-44+4*i,-10-h/2,2,h,[accent,blue,second,lilac][Math.floor(i/6)])
 })
 const shell=block(-59,-45,118,94,ink,5)+block(-56,-42,112,87,lilac,4)+block(-56,-42,112,83,white,4)+block(-51,-37,102,53,ink,3)
 const controls=rect(-45,7,90,2,violet)+rect(-45,7,35,2,accent)+disk(-10,8,3,accent)+disk(0,28,11,shadow)+pol('M-3 22v12L6 28Z',white)+many(2,i=>g(i?23:-23,28,pol('M-6-5v10L2 0ZM2-5v10h3v-10Z',shadow),i?'':'scale(-1 1)'))
 return base(126)+g(240,75,shell+waves+controls,'rotate(-5)')+star(174,46,yellow,.8)+star(302,117,second,.65)
}
function board(){
 const edge=block(-55,-49,110,97,ink,5)+block(-52,-46,104,91,pale,4)+rect(-50,-44,100,12,lilac)+many(3,i=>disk(-44+i*7,-38,2,[pink,white,accent][i]))+rect(-47,-29,93,69,white)
 const motif=pol('M-27 4V-4h8v-7h9v-7H6v7h9v7h8V4h-8v14H6v8h-16v-8h-9V4Z',accent)+g(-10,-8,cat(0,0),'scale(1.32)')
 const swatches=many(5,i=>rect(-45,-27+i*13,10,10,[ink,second,lilac,blue,accent][i]))
 const brush=block(-8,-56,16,63,ink,3)+rect(-5,-53,10,57,second)+rect(-5,-44,10,3,white)+rect(-5,-10,10,11,lilac)+pol('M-8 2Q-18 7-13 20L-13 27Q13 25 9 7L8 3Z',ink)+pol('M-5 6Q-12 9-10 23Q6 21 6 10L4 6Z',accent)
 return g(235,78,edge+motif+swatches,'rotate(-3)')+g(269,86,brush,'rotate(31)')+star(174,26,white,.9)
}
function campus(){
 const wing=block(-53,-8,106,48,ink)+rect(-50,-5,100,42,second)+rect(-50,-2,100,4,white)+many(2,j=>many(9,i=>rect(-48+i*11,6+15*j,8,10,shadow)+rect(-47+i*11,7+15*j,6,7,i%3?blue:yellow)))
 const tower=rect(-17,-25,34,66,ink)+rect(-14,-21,28,58,pale)+block(-10,10,20,29,shadow,3)+rect(-6,14,5,23,violet)+rect(1,14,5,23,violet)+disk(0,-9,10,ink)+disk(0,-9,8,white)+line('M-4 -12L0 -9V-14',ink,1.5)+pol('M-24-21L0-39L24-21Z',ink)+pol('M-17-23L0-35L17-23Z',pink)+rect(-1,-55,2,19,ink)+pol('M1-55H19L14-50L19-45H1Z',accent)
 const tree=rect(-2,0,4,15,ink)+disk(0,-6,12,ink)+disk(0,-6,10,accent)+disk(-3,-9,6,white)
 return base(129,120)+g(240,84,wing+tower+rect(-55,38,110,5,lilac)+rect(-60,43,120,4,pale)+g(-51,26,tree)+g(51,26,tree))+star(190,50,white,.7)+star(282,38,yellow,1)
}
function cast(){
 const screen=monitor(rect(-50,-34,100,58,shadow)+g(0,-5,mountain(0,0,true),'scale(1.10 .91)'))
 const phone=block(-17,-31,34,62,ink,4)+block(-14,-28,28,56,pale,3)+rect(-12,-21,24,41,shadow)+rect(-4,-26,8,2,violet)+disk(0,24,2,shadow)+pol('M-10-9V9L8 0Z',accent)
 const signal=many(3,i=>line(`M${i*8} 0Q0 ${-(i*8+16)} -24 ${-(i*8+16)}`,accent,3))
 return base(121,100)+g(224,75,screen,'scale(.84)')+g(284,102,phone,'rotate(6)')+g(288,61,signal)+star(184,27,white,.7)
}
function updates(){
 const content=rect(-50,-34,100,58,'#1556bc')+text(0,-6,'76%',17,white,700,'Consolas','text-anchor="middle"')+rect(-34,2,68,5,ink)+rect(-34,2,52,5,accent)+rect(-10,15,20,1,pale)
 const reload=block(-22,-22,44,44,ink,5)+block(-19,-19,38,38,accent,4)+line('M10 4A11 11 0 1 1 9-6',shadow,4)+pol('M12 -15V-1H-1Z',shadow)
 return base(131)+g(238,79,monitor(content))+g(280,101,reload)+star(181,27,accent,.9)
}
function render(p,i){
 const [slug,t1,t2,tag,a,b,hero,tech='HTML   /   CSS   /   JAVASCRIPT',size=104]=p;accent=a;second=b
 const defs=grad('sky',[[0,'#10123b'],[.42,'#353277'],[.74,'#9666a0'],[1,'#ffaca6']])+grad('veil',[[0,'#0e1133'],[.4,'#10133a',.91],[.63,'#13173d',0]],true)+grad('haze',[[0,ink,0],[.7,ink,0],[1,ink,.6]])+grad('wind',[[0,white],[.38,a],[1,a,.04]])+`<radialGradient id="light"><stop stop-color="${a}" stop-opacity=".52"/><stop offset="1" stop-color="${a}" stop-opacity="0"/></radialGradient>`
 const art=g(0,0,sky(i+1)+hero()+cat(21,14),'scale(4)')
 const header=text(166,110,'ANAN',35,white,900,'Segoe UI','letter-spacing="4"')+rect(307,85,2,28,violet)+text(335,109,'WEB STUDIO',28,lilac,700,'Consolas','letter-spacing="2"')
 const title=text(78,264,t1,size*.95,white,900,'Segoe UI','letter-spacing="-2"')+text(78,372,t2,size*.95,a,900,'Segoe UI','letter-spacing="-2"')
 const subtitle=text(84,443,tag,33,pale,600)
 const footer=many(3,j=>pol(`M${83+j*16} 557l10-21h10l-10 21Z`,[a,b,lilac][j]))+text(155,555,tech,24,lilac,700,'Consolas','letter-spacing="1.4"')
 const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="640" viewBox="0 0 1280 640"><defs>${defs}</defs>${art}${header}${title}${subtitle}${footer}</svg>`
 write('profile/project-'+slug.toLowerCase()+'.svg',svg)
}
projects.forEach(render)
}
drawProjects()
themes('stamps',night=>islandPass(night,slugs))
themes('reef',night=>islandReef(night))

const notes=[
 ['The first clue is the key you just released.','A pressed key turns black, then settles into gray. The keyboard keeps a trace of your last few seconds, so a quick sweep across a row reveals the key you missed.'],
 ['What happens to the hour hand at noon?','Switch the dial to 24 hours. Noon moves to the bottom, midnight stays at the top, and a whole day fits into a single turn. The digital display gives you a familiar time to compare it with.'],
 ['The most telling moment comes after you switch it off.','The blades reach about 63% of their target speed in 0.9 seconds. After you cut the power, shedding that same fraction of speed takes 2.2 seconds. That difference gives the blades a sense of weight.'],
 ['A tiny vent makes a good power indicator.','Watch the flap open when the unit starts. The airflow changes color when you switch modes and moves faster as you turn up the fan. The controls still make sense with the sound muted.']
]
const stories=notes.map(([lead,story],i)=>'**['+spotlights[i][1]+']('+base+'/'+spotlights[i][0]+')** · '+lead+'\n\n'+story).join('\n\n')

const journal=[
 ['A wave brought me a shell.','I held it up to both ears.'],
 ['I counted seven train cars.','Then my tail got in the way.'],
 ['I left a paw print on Enter.','Anan called it a shortcut.'],
 ['The fan stopped spinning.','My whiskers kept going.'],
 ['I went fishing for stars.','One got caught in my scarf.'],
 ['I slept through my stop.','The next one had better sun.'],
 ['A jellyfish blinked at me.','I blinked back, very slowly.'],
 ['I sat on the space bar.','Now the ocean is wider.'],
 ['I hid a key in the sand.','Low tide will give it away.'],
 ['I tried to catch the clock’s','second hand. It got away.'],
 ['A whale sang under the pier.','I purred the low part.'],
 ['My shadow crossed the bridge','a whisker ahead of me.'],
 ['I rode in the last carriage','to watch the sea unwind.'],
 ['I gave the lighthouse a star.','It gave me the way home.']
]
const diary=journal[artDay%journal.length]
function islandStars(){
 const letters=[[[0,52],[9,29],[20,0],[31,29],[40,52],[9,29],[31,29]],[[0,52],[0,0],[20,26],[40,52],[40,0]]]
 return [0,1,0,1].map((a,i)=>{
  const dots=letters[a].slice(0,5)
  const lines=a?'M0 52V0L20 26L40 52V0':'M0 52L9 29L20 0L31 29L40 52M9 29H31'
  return `<g transform="translate(${29+i*56} 42)"><path d="${lines}" fill="none" stroke="#9ceaff" stroke-width="2.6"/>${dots.map(([x,y],j)=>`<g transform="translate(${x} ${y})"><circle r="3.2" fill="#ffffea"/><path class="spark" style="animation-delay:-${(i*5+j)*.27}s" fill="#ffe29a" d="M0-9L2-2L8 0L2 2L0 9L-2 2L-8 0L-2-2Z"/></g>`).join('')}</g>`
 }).join('')
}
const mascot=`<g shape-rendering="crispEdges" transform="translate(15 46) scale(5.5)">${kitty(stage,true)}<path fill="#9dc9ed" d="M3 10h3v2H3ZM11 10h3v2h-3Z"/></g>`
const brand=`<circle cx="62" cy="65" r="59" fill="#143756" stroke="#ffdb90" stroke-width="4"/><circle cx="62" cy="65" r="51" fill="#215882" stroke="#9ee9ff" stroke-dasharray="4 8" stroke-width="2"/>${mascot}<path fill="#ffdd94" d="M42 21L46 33L57 37L46 41L42 53L38 41L27 37L38 33Z"/>`
write('profile/miso.svg',`${svgRoot} viewBox="0 0 124 130"><title>Miso · Anan Island</title>${brand}</svg>`)
themes('diary',night=>{
 const ink=night?'#fff4d7':'#143659',sky=night?'#18243f':'#e1f2ff'
 return `${svgRoot} viewBox="0 0 840 184"><title>Miso’s diary · ${local}</title>
 <style>@media (prefers-reduced-motion:no-preference){.spark{animation:twinkle 3.5s ease-in-out infinite alternate}}@keyframes twinkle{from{opacity:.25}to{opacity:1}}</style>
 <defs><linearGradient id="s" x2="0" y2="1"><stop stop-color="#0a173a"/><stop offset=".72" stop-color="#254678"/><stop offset="1" stop-color="#b37499"/></linearGradient><clipPath id="rim"><rect width="840" height="184" rx="23"/></clipPath></defs>
 <g clip-path="url(#rim)"><rect width="840" height="184" fill="${sky}"/><rect width="320" height="184" fill="url(#s)"/>
 ${Array.from({length:54},(_,i)=>`<circle cx="${(i*167)%320}" cy="${(i*i*41)%153}" r="${i%3===0?1.5:.8}" fill="#9ce0fb" opacity=".55"/>`).join('')}
 ${islandStars()}${pixel('ISLAND',132,115,4,'#ffda90',true)}
 <path fill="#122a4d" d="M0 157H20V163H29V167H54V172H72V175H135V173H191V168H227V163H241V155H273V143H320V184H0Z"/>
 <g transform="translate(250 22) scale(1.08)">${brand}</g>
 ${textAt(412,49,'MISO’S DIARY',22,night?'#8be7de':'#046075','start',700)}
 ${textAt(810,49,local,21,night?'#ffda9a':'#665190','end')}
 <path d="M412 65H810" stroke="#649fc0" stroke-dasharray="4 5"/>
 ${diary.map((line,i)=>textAt(412,108+i*36,line,26,ink,'start',600)).join('')}</g></svg>`
})
// Daily find. The permanent badge files remain available when the chest changes.
const finds=[0,1,2,3,4,5,6,7,8].map(i=>draws[i][2])
const cycle=Math.floor(artDay/finds.length)
const found=finds.map((_,i)=>i).sort((a,b)=>Math.sin(cycle*373+a*47)-Math.sin(cycle*373+b*47))[artDay%finds.length]
finds.forEach((name,i)=>{
 const tint=['#9cebf5','#e4c3ff','#ffc277','#7dd3ff','#ffd972','#ffe5a1','#bfb3ff','#ffbd85','#bdd4e9'][i]
 write('profile/find-'+i+'.svg',`${svgRoot} viewBox="0 0 458 138"><title>${name} · Anan Island</title>
 <path d="M15 4H443V15H454V123H443V134H15V123H4V15H15Z" fill="#112849" stroke="${tint}" stroke-width="4"/>
 <circle cx="74" cy="69" r="52" fill="#244268" stroke="${tint}" stroke-width="3" stroke-dasharray="6 5"/>
 <path transform="translate(74 69) scale(.83)" d="${charms[i]}" fill="none" stroke="${tint}" stroke-width="6" stroke-linejoin="round" stroke-linecap="round"/>
 ${pixel('ANAN ISLAND',151,24,3,tint)}${textAt(149,85,name,35,'#fff7e8','start',700)}${textAt(151,112,'Reef collection    /    0'+(i+1)+' of 09',18,tint,'start',500)}</svg>`)
})
const progress=specimens.map(([name,v,n,unit])=>[name,Math.min(v,n),n,v>=n?'Unlocked':(n-v)+' '+(n-v===1?unit.replace(/s$/,''):unit)+' left'])
panel('progress',800,392,progress.map(([name,v,n,left],i)=>`<g transform="translate(32 ${42+i*60})">
 ${textAt(0,0,name,23,highlight,'start')+textAt(367,0,v+' / '+n,22,ice)+textAt(736,0,left,22,v===n?'#b3f2dc':gold,'end')}
 <rect width="736" height="11" y="13" rx="5" fill="#839cbb" opacity=".28"/>
 <rect width="${736*v/n}" height="11" y="13" rx="5" fill="${v===n?'#39bda6':'url(#rim)'}"/></g>`).join(''),false)
// The runway, sea and route use one grid. Motion only augments the still frame.
function islandAirport(night){
 const rep=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('')
 const p=(c,d)=>'<path fill="'+c+'" d="'+d+'"/>'
 const b=(x,y,w,h)=>'M'+x+' '+y+'h'+w+'v'+h+'h-'+w+'Z'
 const r=(x,y,w,h,c)=>p(c,b(x,y,w,h))
 const g=(x,y,s)=>'<g transform="translate('+x+' '+y+')">'+s+'</g>'
 const grad=(id,c)=>'<linearGradient id="'+id+'" x2="0" y2="1">'+c.map((k,i)=>'<stop offset="'+(i/(c.length-1))+'" stop-color="'+k+'"/>').join('')+'</linearGradient>'
 const ink=night?'#121633':'#273456',shade=night?'#263967':'#4c6991',steel=night?'#505995':'#8aabcb',white=night?'#d3e8ff':'#fffcf1'
 const apricot=night?'#ffc090':'#fff5bd',red=night?'#ef5e7b':'#e45061',leaf=night?'#277f84':'#3aaf86',palm=night?'#53c6aa':'#9bde86',land=night?'#194468':'#137e77'
 const sea=night?['#977fb3','#446da2','#244475','#19274f']:['#bdefff','#55cde4','#22a7c8','#107998']
 const sky=night?['#11113c','#423784','#a46fb0','#febca9']:['#369ef2','#83dafa','#c5f7fc','#fff0bf']
 const foam=night?'#80cfe2':'#eafff1'
 const flares=night?'#ffdf94':'#ffebb1'
 const cross='M0-2H1V0H3V1H1V3H0V1H-2V0H0Z'
 let art='<svg xmlns="http://www.w3.org/2000/svg" width="900" height="256" viewBox="0 0 450 128" role="img" aria-label="Anan Island airport. A passenger plane takes off above three island stops."><defs>'+
  grad('sky',sky)+grad('sea',sea)+'<clipPath id="clip"><rect width="450" height="128" rx="8"/></clipPath></defs>'+
  '<style>@media (prefers-reduced-motion:no-preference){.takeoff{animation:flight 14s linear -8.4s infinite}.cloud{animation:breeze 17s ease-in-out infinite alternate}.lit{animation:flash 1.7s steps(2) infinite alternate}.surface{animation:wave 4s ease-in-out infinite alternate}.route{animation:map 3s linear infinite}.blades{animation:power 12s linear infinite}}'+
  '@media (prefers-reduced-motion:no-preference){.gear{animation:retract 14s linear -8.4s infinite}}@keyframes retract{0%,30%{opacity:1;transform:translateY(0)}35%,100%{opacity:0;transform:translateY(-10px)}}'+
  '@keyframes flight{0%{transform:translate(-104px,78px)}22%{transform:translate(4px,78px)}29%{transform:translate(38px,77px) rotate(-7deg)}47%{transform:translate(134px,49px) rotate(-13deg)}63%{transform:translate(220px,21px) rotate(-8deg)}79%{transform:translate(321px,1px) rotate(-5deg)}100%{transform:translate(463px,-12px) rotate(-3deg)}}'+
  '@keyframes map{to{stroke-dashoffset:-18}}@keyframes power{to{transform:rotate(360deg)}}@keyframes breeze{from{transform:translateX(-9px)}to{transform:translateX(10px)}}@keyframes flash{from{opacity:.35}to{opacity:1}}@keyframes wave{to{transform:translateX(4px);opacity:.65}}</style>'+
  '<g clip-path="url(#clip)" shape-rendering="crispEdges">'+r(0,0,450,71,'url(#sky)')+r(0,71,450,57,'url(#sea)')
 const disc='M-5-11H5V-10H7V-9H9V-7H10V-5H11V5H10V7H9V9H7V10H5V11H-5V10H-7V9H-9V7H-10V5H-11V-5H-10V-7H-9V-9H-7V-10H-5Z'
 art+=g(362,28,'<circle r="23" fill="#fff1ad" opacity=".1"/><circle r="16" fill="#fff1ad" opacity=".24"/>'+p(night?'#fff1c7':'#fffdd4',disc)+(night?p('#eacbc4','M-8-4H-5V-1H-8ZM-4 0H-2V2H-4ZM3 4H6V6H3Z'):''))
 if(night)art+='<g class="lit">'+p('#e5fbff',rep(93,i=>b((23+137*i)%448,2+(19*i)%46,1,1)))+rep(8,i=>g(14+i*60,8+i*17%36,p(i%2?'#ffedac':'#b9edff',cross)))+'</g>'
 const cloud='M0 1V0H6V-3H10V-5H16V-8H20V-10H31V-7H34V-5H39V-2H48V0H56V1Z'
 art+='<g class="cloud" opacity="'+(night?'.56':'.94')+'">'+rep(8,i=>g(-6+i*59,14+(i*23)%43,
  p(night?'#887bbc':'#fff9e7',cloud)+p(night?'#b998cf':'#ffffff','M2 0H10V-2H20V-4H31V-3H36V-1H47V0H54V2H2Z M9 4H36V5H9ZM39 4H46V5H39Z')))+'</g>'
 art+=p(night?'#bc8db2':'#bec5dc',rep(90,i=>{const h=Math.round(5+Math.sin(i*.48)*3+Math.sin(i*.92)*1.5);return b(i*5,71-h,5,h)}))
 art+=p(night?'#6e65a1':'#89add3',rep(75,i=>{const h=Math.round(4+Math.sin(i*.72)*2+Math.sin(i*.39)*1.5);return b(i*6,71-h,6,h)}))
 art+=r(0,71,450,1,apricot)+'<g class="surface">'+p(foam,rep(95,i=>b((i*239)%450,(i*17)%29+72,2+i%8,1)))+p(flares,rep(15,i=>b(355+i*17%11,73+i*2,8+i%7,1)))+'</g>'
 const base=(x,y,s)=>g(x,y,'<g transform="scale('+s+' 1)">'+
   p(land,'M-33-4H-26V-7H-15V-10H-6V-8H7V-11H21V-7H27V-5H34V-2H31V1H-29V-1H-33Z')+
   p(leaf,'M-30-4H-24V-7H-14V-9H-8V-6H0V-5H17V-7H23V-4H31V-3H-30Z')+
   p(night?'#d28c92':'#ffcb90','M-32-2H31V-1H24V1H-23V0H-32Z')+p(foam,'M-38-1H-32V1H-21V2H24V1H32V-1H39V0H34V2H25V3H-24V2H-34V0H-38Z')+
   p(steel,'M-28 4H-8V5H-28ZM-1 5H16V6H-1ZM21 4H34V5H21Z')+'</g>')
 const mill=(x,y,s)=>g(x,y,'<g transform="scale('+s+')">'+p(white,'M-1 0H1V8H2V20H-2V9H-1Z')+r(-1,1,1,19,steel)+
  '<g class="blades">'+rep(3,i=>'<g transform="rotate('+i*120+')">'+p(white,'M0 0V-8H1V-14H2V-3H1V0Z')+r(1,-14,1,3,red)+'</g>')+'</g>'+r(-1,-1,3,3,ink)+'</g>')
 const palms=(x,y,flip)=>g(x,y,'<g transform="scale('+flip+' 1)">'+p(ink,'M-2 1V-4H-1V-9H1V-14H3V-8H1V-2H0V1Z')+
  p(leaf,'M1-13H-5V-11H-9V-14H-6V-16H-1V-18H-3V-21H0V-19H2V-16H4V-19H9V-18H7V-16H5V-15H11V-12H13V-10H10V-12H6V-14H4V-11H6V-8H4V-10H2V-12H0V-9H-4V-11H-2V-13Z')+
  p(palm,'M-7-14H-5V-16H0V-15H-5V-14ZM3-16H5V-18H9V-17H6V-16ZM6-15H10V-14H6Z')+'</g>')
 art+=base(154,82,1.18)+mill(144,57,1)+mill(166,60,.83)+mill(128,65,.63)
 art+=base(258,95,1.26)+palms(243,89,1)+palms(277,90,-1)+g(251,79,r(0,4,16,8,white)+p(red,'M-2 6V4H1V2H5V0H11V2H15V4H18V6Z')+r(5,7,4,5,shade)+r(11,7,3,3,apricot))
 art+=base(395,81,1.14)+g(395,77,p(white,'M-6 0V-7H-5V-14H-4V-22H4V-14H5V-7H6V0Z')+
  p(red,'M-5-7H5V-12H-5ZM-4-17H4V-22H-4Z')+r(-6,-24,12,2,ink)+r(-4,-30,8,6,shade)+r(-3,-29,6,5,apricot)+r(-1,-29,1,5,ink)+
  p(red,'M-5-30V-32H-3V-34H-1V-36H1V-34H3V-32H5V-30Z')+r(-1,-4,3,4,ink)+'<g class="lit">'+r(-3,-29,6,5,'#fff8a5')+'</g>')
 const route='M180 74Q207 45 231 77M283 81Q317 38 369 67'
 art+='<g fill="none" stroke-linecap="round" shape-rendering="geometricPrecision"><path d="'+route+'" stroke="'+ink+'" opacity=".38" stroke-width="2.8"/><path class="route" d="'+route+'" stroke="#fffede" stroke-width="2.2" stroke-dasharray="2 7"/></g>'
 for(const [x,y] of [[180,74],[231,77],[283,81],[369,67]])art+=g(x,y,r(-3,-3,6,6,ink)+r(-2,-2,4,4,'#ffda83'))
 // Side-lit terminal, glass observation deck and rotating beacon.
 art+=r(0,83,109,22,ink)+r(0,85,107,18,steel)+r(0,80,112,4,white)+r(0,84,113,2,shade)+r(0,99,110,5,shade)+
  rep(11,i=>g(10*i,87,r(0,0,8,10,shade)+r(1,0,7,8,night?i%3?'#efaf8d':'#81b0df':'#82c8dc')+r(1,0,7,2,white)))
 art+=g(50,34,p(ink,'M-13 69V12H13V69Z')+r(-11,14,22,54,steel)+r(-7,14,15,54,white)+
   p(shade,rep(6,i=>b(-4,23+i*8,8,3)))+p(night?flares:'#59bfdb',rep(6,i=>b(-3,23+i*8,6,2)))+
   p(ink,'M-24-7H24V-1H21V7H18V11H20V14H16V18H-16V14H-20V11H-18V7H-21V-1H-24Z')+
   r(-17,11,34,3,red)+r(-22,-5,44,3,white)+r(-16,8,32,2,steel)+
   rep(5,i=>g(-17+7*i,0,r(0,0,6,7,night?'#479fc6':'#5fb6d2')+r(0,0,6,2,night?'#ffaa89':'#c7f7fc')+r(1,2,2,4,night?'#e29b91':'#84dcf6')))+
   r(-15,-11,30,4,shade)+r(-11,-13,22,3,white)+r(-6,-17,13,4,ink)+r(-1,-28,2,12,ink)+r(-12,-22,1,10,shade)+r(12,-20,1,9,shade)+
   '<g class="lit">'+r(-2,-29,4,3,red)+r(-12,-23,2,2,flares)+r(12,-21,2,2,flares)+'</g>')
 art+=r(0,103,450,25,ink)+r(0,104,450,15,shade)+r(0,106,450,1,steel)+r(0,117,450,1,steel)+p(flares,rep(14,i=>b(4+i*33,111,18,1)))+p(white,rep(20,i=>b(110+i*2,108,1,8)))+
  '<g class="lit">'+p(apricot,rep(24,i=>b(2+i*19,102,3,2)))+'</g>'+r(0,120,450,8,land)+p(leaf,rep(34,i=>b((i*17)%450,121+i%6,3+i%8,1)))
 art+=g(15,96,r(2,0,1,15,ink)+r(32,0,1,15,ink)+r(-1,-1,37,12,ink)+r(0,0,35,10,'#f9be52')+
  p(ink,'M3 2H8V8H7V6H4V8H3Z M11 2H15V8H11Z M18 2H21V7H22V8H17V7H19V3H18ZM25 4H29V2H31V3H32V4H34V6H32V7H31V8H29V6H25Z')+r(4,3,3,2,'#f9be52')+r(12,3,2,4,'#f9be52'))
 const jet='<g class="gear" opacity="0">'+[26,72].map(x=>r(x,22,2,10,ink)+r(x-1,28,4,4,ink)+r(x,29,2,2,steel)).join('')+'</g>'+p(ink,'M0 1H9V3H12V5H15V7H18V9H34V6H31V3H28V0H36V2H41V4H45V6H50V9H71V10H78V12H81V14H85V17H88V21H84V23H78V24H19V22H13V20H9V18H5V14H3V9H2V5H0Z')+
  p(steel,'M31 1H35V3H40V5H44V7H49V10H36V8H34V6H32Z')+
  p(red,'M2 2H8V4H11V6H14V8H17V10H20V15H6V12H5V8H4V5H2Z')+p('#ffe594','M8 6H10V8H12V10H10V12H8V10H6V8H8Z')+
  p('#fff9e9','M7 14H17V11H71V12H77V14H81V16H84V18H86V20H81V21H18V20H13V18H9V16H7Z')+
  p('#96b3d6','M14 19H86V20H83V21H77V22H20V21H14Z')+r(11,17,72,2,red)+p(ink,rep(13,i=>b(18+4*i,13,2,2))+'M73 13H77V14H79V16H72V14H73Z')+
  p(ink,'M38 18H56V20H53V22H49V24H45V26H41V28H37V30H28V28H30V26H32V24H34V22H36V20H38Z')+
  p(white,'M39 19H52V20H48V22H44V24H40V26H36V28H31V27H33V25H35V23H37V21H39Z')+
  r(30,27,6,2,red)+r(48,20,12,6,ink)+r(49,21,9,4,steel)+r(50,21,7,2,white)+r(59,21,1,4,red)+
  p(white,'M4 16H14V17H11V19H0V18H4Z')+'<g class="lit">'+r(24,9,2,2,red)+r(30,27,2,2,'#fff0bf')+'</g>'
 art+='<g class="takeoff" transform="translate(215 25) rotate(-8)">'+jet+'</g>'
 return art+'</g></svg>'
}

// A two-shelf grocer. Individual price tags stay visible even on narrow screens.
function techShop(night){
 const each=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('')
 const p=(c,d)=>'<path fill="'+c+'" d="'+d+'"/>'
 const b=(x,y,w,h)=>'M'+x+' '+y+'h'+w+'v'+h+'h-'+w+'Z'
 const r=(x,y,w,h,c)=>p(c,b(x,y,w,h))
 const g=(x,y,s)=>'<g transform="translate('+x+' '+y+')">'+s+'</g>'
 const label=(x,y,s,size,c,style='')=>'<text x="'+x+'" y="'+y+'" text-anchor="middle" font-size="'+size+'" font-family="Arial,sans-serif" font-weight="bold" fill="'+c+'" '+style+'>'+s+'</text>'
 const ink=night?'#161a39':'#342644',trim=night?'#422f59':'#92505a',wood=night?'#994f62':'#d47758',rim=night?'#eb9572':'#fba96b'
 const white='#fff4d4',mint=night?'#78eddd':'#47bda4',cream='#ffe6a6',red=night?'#e35678':'#ed5354',yellow='#ffd15f',glass=night?'#284477':'#83cfe7'
 const plus='M-1-3H1V-1H3V1H1V3H-1V1H-3V-1H-1Z'
 let art='<svg xmlns="http://www.w3.org/2000/svg" width="900" height="360" viewBox="0 0 450 180" role="img" aria-label="Miso Mart. HTML, CSS, JS, PHP, SQLite, Python, Git and Shell on two shelves with Miso at the counter.">'+
 '<defs><clipPath id="box"><rect width="450" height="180" rx="8"/></clipPath></defs><style>@media (prefers-reduced-motion:no-preference){.eyes{animation:blink 5s steps(1) infinite}.light{animation:shine 3s ease-in-out infinite alternate}.paw{animation:wave 5s steps(4) infinite}.steam{animation:rise 3s linear infinite}.steam2{animation-delay:-1.4s}}'+
 '@keyframes blink{0%,89%,93%,100%{opacity:1}90%{opacity:0}}@keyframes shine{to{opacity:.26}}@keyframes wave{0%,32%,100%{transform:translateY(0)}9%,23%{transform:translateY(-5px)}16%{transform:translateY(-1px)}}@keyframes rise{0%{opacity:0;transform:translate(0,3px)}30%{opacity:.84}100%{opacity:0;transform:translate(2px,-6px)}}</style>'+
 '<g clip-path="url(#box)"><g shape-rendering="crispEdges">'+r(0,0,450,180,ink)+r(4,3,442,174,wood)+r(7,5,436,171,trim)
 // Window, city lights, curtains and a pendant over the counter.
 art+=r(327,19,113,141,ink)+r(330,23,107,123,glass)+r(330,60,107,74,night?'#695988':'#ffe0bd')
 art+=each(10,i=>g(330+11*i,65+9*i%22,r(0,0,10,50,night?'#333967':'#8b9ac2')+p(night?yellow:white,each(6,j=>b(1+(j%2)*4,3+Math.floor(j/2)*6,2,3)))))
 art+=p(ink,'M327 55H440V58H327ZM370 20H373V128H370ZM413 20H416V128H413Z')+r(438,23,5,112,wood)
 art+=g(421,46,r(0,-29,2,24,ink)+'<circle fill="#fff6bb" r="19" opacity=".21"/>'+r(-4,3,10,5,ink)+r(-3,4,8,3,cream)+p(ink,'M-11 5V0H-9V-4H-4V-8H6V-4H11V0H13V5Z')+p(red,'M-9 3V0H-7V-3H-2V-6H4V-3H9V0H11V3Z')+r(-8,1,18,2,yellow))
 const woodshelf=y=>g(7,y,r(0,0,316,69,ink)+r(3,2,310,64,wood)+r(6,4,304,50,trim)+r(7,8,302,46,night?'#52446b':'#cf885d')+r(7,11,302,41,night?'#78648a':'#f6bb82')+
  r(2,50,312,15,wood)+r(2,49,312,3,rim)+r(3,64,310,2,trim)+each(4,i=>r(14+i*75,5,62,2,cream)+r(9+i*75,7,72,2,rim)))
 art+=woodshelf(34)+woodshelf(102)
 const products=[
  ['HTML','#f66839','#b43335',p(white,'M-7-8H7V-5H-4V-2H6V5H4V7H1V8H-1V7H-5V5H-6V2H-3V4H-1V5H1V4H3V1H-7Z')],
  ['CSS','#288ad8','#2454a2',p(white,'M-7-8H7V-2H5V0H6V5H4V7H1V8H-1V7H-5V5H-6V2H-3V4H-1V5H1V4H3V1H-2V-2H2V-3H4V-5H-7Z')],
  ['JS','#ffdc53','#df8c36',label(1,7,'JS',15,ink)],
  ['PHP','#9f9fea','#66559d',label(0,4,'php',10,ink,'font-style="italic"')],
  ['SQLite','#62d8e1','#2488a7',p(ink,'M-8-7H3V-5H-8ZM-8-3H0V-1H-8ZM-8 1H-3V3H-8ZM-8 5H-4V7H-8Z M-3 8V5H-1V1H1V-3H3V-6H5V-8H10V-5H8V-2H6V0H4V2H1V4H0V5H-1V8Z')],
  ['Python','#f8f0d7','#b69977',p('#2b68ab','M-4-3V-8H4V-7H6V0H-2V2H-4V5H-8V-2H1V-3Z')+r(-2,-7,2,2,white)+p('#f6bd21','M4 4V8H-4V7H-6V6H-3V2H-1V1H7V-4H9V3H-1V4Z')+r(1,5,2,2,white)],
  ['Git','#ee5c49','#a52f49',p(white,'M-5-9H-3V-6H0V-4H2V-2H5V-1H7V3H3V1H1V-1H-1V4H0V8H-4V4H-3V-2H-5V-6H-4Z')],
  ['Shell','#283c58','#1c253d',p('#8bffdb','M-9-5H-6V-3H-4V-1H-2V2H-4V4H-6V6H-9V3H-7V1H-5V0H-7V-2H-9Z M0 4H9V6H0Z')]
 ]
 const can=(x,c,lid,h)=>g(x,49-h,r(0,0,11,h,ink)+r(1,1,9,h-2,c)+r(1,1,9,2,lid)+r(2,4,2,4,white)+r(2,h-8,7,5,lid)+r(3,h-7,5,1,white))
 products.forEach(([name,c,edge,icon],i)=>{
   const h=[34,32,32,34,33,31,34,30][i],t=i%4
   const little=can(-30,c,cream,21+i%3*2)+can(-21,edge,white,17)+can(18,edge,cream,22)+can(22,c,white,19+i%3*2)
   const lid=t===0||i===6?r(-12,-6,24,7,ink)+r(-10,-4,20,4,white)+r(-8,-2,16,1,edge):t===1?r(-14,-2,28,3,ink)+r(-12,-1,24,2,white):r(-13,-2,26,4,ink)+r(-12,-1,24,2,edge)+p(white,each(7,j=>b(-10+j*3,0,1,1)))
   const goods=r(-16,0,32,h,ink)+r(-14,2,28,h-4,c)+r(11,2,3,h-4,edge)+r(-14,h-5,28,3,edge)+r(-13,3,2,5,white)+lid+g(0,Math.floor(h/2)-1,icon)
   const tag=r(-30,51,60,16,ink)+r(-29,52,58,14,white)+r(-27,57,2,3,edge)+r(25,57,2,3,edge)+label(0,63,name,12,ink)
   art+=g(52+i%4*75,34+68*Math.floor(i/4),little+g(0,49-h,goods)+tag)
 })
 // Miso's uniform, register and mug.
 art+=g(383,94,p(ink,'M-23 5H23V11H27V39H-27V11H-23Z')+r(-24,11,48,27,white)+r(-15,14,30,24,red)+r(-18,23,36,15,red)+r(-10,17,20,4,yellow)+
  p(ink,'M-26-39H-21V-36H-16V-32H-12V-29H12V-32H16V-36H21V-39H26V-17H29V3H25V9H19V13H12V15H-12V13H-19V9H-25V3H-29V-17H-26Z')+
  p(white,'M-23-35H-21V-32H-17V-29H-14V-26H14V-29H17V-32H21V-35H23V-15H26V2H23V7H17V10H11V12H-11V10H-17V7H-23V2H-26V-15H-23Z')+
  p('#f99099','M-21-29H-19V-26H-16V-23H-21Z M21-29H19V-26H16V-23H21Z M-22-3H-15V0H-22ZM15-3H22V0H15Z M-2-4H2V-1H-2Z')+
  r(-15,-8,5,2,ink)+r(10,-8,5,2,ink)+'<g class="eyes">'+r(-15,-12,5,7,ink)+r(10,-12,5,7,ink)+r(-14,-11,2,2,'#fff')+r(11,-11,2,2,'#fff')+'</g>'+
  p(ink,'M-1-1H1V1H4V-1H6V2H5V3H1V2H-1V3H-5V2H-6V-1H-4V1H-1Z')+
  p(ink,'M-14-36H-10V-39H10V-36H14V-29H18V-24H-18V-29H-14Z')+r(-12,-34,24,7,red)+r(-8,-37,16,5,red)+r(-16,-28,32,2,yellow)+g(0,-32,p(cream,plus))+
  '<g class="paw">'+p(ink,'M22 26H37V7H34V4H31V2H22V4H19V8H17V18H20V21H22Z')+p(white,'M25 25H34V8H31V5H23V7H21V9H20V16H23V19H25Z')+p('#f7959d','M25 12H31V16H25ZM23 9H25V11H23ZM27 8H29V10H27ZM31 9H33V11H31Z')+'</g>')
 art+=r(324,128,119,47,ink)+r(326,130,116,6,rim)+r(327,139,114,35,wood)+p(trim,each(10,i=>b(329+i*12,139,2,35)))+r(345,145,77,22,ink)+r(347,147,73,18,mint)+label(383,161,'OPEN',14,ink,'letter-spacing="2"')
 art+=g(333,101,r(0,0,41,18,ink)+r(2,2,37,14,cream)+r(4,4,33,10,ink)+p(mint,'M7 6H11V8H13V6H17V10H15V12H9V10H7Z M21 6H33V8H21ZM21 10H28V12H21Z')+
  r(-3,18,47,10,ink)+r(-1,19,43,7,cream)+r(20,21,18,3,ink)+r(2,21,5,3,red)+r(9,21,5,3,mint))
 art+=g(423,117,r(2,0,9,9,ink)+r(4,2,5,5,white)+r(-10,-2,17,14,ink)+r(-8,0,13,10,mint)+r(-7,0,11,2,trim)+r(-6,3,2,5,white)+
  '<g class="steam">'+p(white,'M-4-5V-8H-6V-12H-4V-9H-2V-5Z')+'</g><g class="steam steam2">'+p(white,'M0-6V-10H2V-13H4V-9H2V-6Z')+'</g>')
 // Scalloped striped awning and central shop sign.
 art+=each(25,i=>g(i*18,0,r(0,0,18,23,ink)+r(2,22,14,4,ink)+r(4,26,10,2,ink)+r(0,0,18,17,i%2?white:red)+r(0,17,18,4,i%2?cream:'#b9335a')+r(2,20,14,4,i%2?cream:'#b9335a')+r(4,23,10,2,i%2?cream:'#b9335a')+r(1,15,16,1,i%2?'#fff8d9':'#ff967b')))
 art+=g(225,18,r(-92,-15,184,31,ink)+r(-95,-12,190,24,ink)+r(-90,-13,180,26,yellow)+r(-92,-10,184,20,yellow)+r(-88,-11,176,22,ink)+label(0,7,'MISO MART',18,white,'letter-spacing="2"')+
  '<g class="light">'+g(-73,0,p(mint,plus))+g(73,0,p(mint,plus))+'</g>')
 art+=p(white,each(7,i=>b(10+i*18,28,2,2)+b(331+i*18,28,2,2)))
 return art+'</g></g></svg>'
}

// Miso's cottage, seen from across the garden. One design pixel is three image pixels.
function misoHome(night, season, artDay) {
  const pose = artDay % 3
  const ink=night?'#181530':'#382c51', wood=night?'#583854':'#976077', edge=night?'#976071':'#d68c85', oak=night?'#c48476':'#fec18d'
  const light='#fff4cd',gold='#ffcd64',mint='#84fbf7',pink='#ff87a5',cat='#fff5db',shade='#c2d0ef'
  const dark=night?'#182443':'#345077',green=night?'#185469':'#209785',leaf=night?'#4e968e':'#79c379'
  const foliage=[
    ['#436294','#72a3cb','#b5deff','#f8fcff'],
    night?['#713f73','#ab567e','#e077a2','#ffbea9']:['#b8598a','#ec83a2','#ffaac3','#ffe2db'],
    night?['#1b3761','#205a68','#479881','#8cca96']:['#16797b','#38a978','#7acd73','#daef94'],
    night?['#783357','#ba485f','#ed6e55','#ffac5a']:['#a23e61','#e85744','#ff9442','#ffdf78']
  ][season]
  const many=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('')
  const p=(fill,d,props='')=>'<path fill="'+fill+'" d="'+d+'" '+props+'/>'
  const b=(x,y,w,h)=>'M'+x+' '+y+'h'+w+'v'+h+'h-'+w+'Z'
  const r=(x,y,w,h,c)=>p(c,b(x,y,w,h))
  const pos=(x,y,s,extra='')=>'<g transform="translate('+x+' '+y+')'+extra+'">'+s+'</g>'
  const anim=(name,s,delay=0)=>'<g class="'+name+'" style="animation-delay:-'+delay+'s">'+s+'</g>'
  const grad=(name,...stops)=>'<linearGradient id="'+name+'" x2="0" y2="1">'+stops.map((c,i)=>'<stop offset="'+(i/(stops.length-1))+'" stop-color="'+c+'"/>').join('')+'</linearGradient>'
  const box=(x,y,w,h,c)=>r(x,y,w,h,ink)+r(x+1,y+1,w-2,h-2,c)
  const plus='M-1-3H1V-1H3V1H1V3H-1V1H-3V-1H-1Z'
  const glow=(x,y,m,c)=>'<circle cx="'+x+'" cy="'+y+'" r="'+m+'" fill="'+c+'" opacity=".13"/>'
  let s='<svg xmlns="http://www.w3.org/2000/svg" width="900" height="396" viewBox="0 0 300 132" role="img">'+
    '<title>Miso’s home · '+['A nap by the aquarium','Watching the garden','A game before tea'][pose]+' · '+['Winter','Spring','Summer','Autumn'][season]+'</title>'+
    '<style>@media (prefers-reduced-motion:no-preference){'+
    '.shimmer{animation:glow 2s ease-in-out infinite alternate}.breathe{animation:rest 4s steps(2) infinite}.tap{animation:type 1.7s steps(1) infinite}'+
    '.nap{animation:dream 4s steps(12) infinite}.swim{animation:loop 13s linear infinite}.fast{animation:loop 10s linear infinite reverse}'+
    '.grass{animation:sway 3s ease-in-out infinite alternate}.air{animation:rise 5s linear infinite}.leaves{animation:fall 8s linear infinite}'+
    '.flick{animation:wag 5s steps(3) infinite}.eyes{animation:blink 5.2s steps(1) infinite}.sky{animation:clouds 14s linear infinite alternate}'+
    '}@keyframes glow{from{opacity:.35}to{opacity:1}}@keyframes rest{50%{transform:translateY(-2px)}}'+
    '@keyframes type{20%,40%,62%{transform:translateY(2px)}32%,55%,72%{transform:translateY(0)}}'+
    '@keyframes dream{0%{transform:translate(0,4px);opacity:0}24%,66%{opacity:1}100%{transform:translate(6px,-8px);opacity:0}}'+
    '@keyframes loop{0%{transform:translate(-8px,0)}21%{transform:translate(0,2px)}46%{transform:translate(9px,-2px)}48%{transform:translate(9px,-2px) scaleX(-1)}68%{transform:translate(1px,1px) scaleX(-1)}97%{transform:translate(-8px,0) scaleX(-1)}100%{transform:translate(-8px,0)}}'+
    '@keyframes rise{0%{opacity:0;transform:translate(0,11px)}25%{opacity:1;transform:translate(1px,0)}70%{opacity:1;transform:translate(-1px,-9px)}100%{opacity:0;transform:translate(2px,-23px)}}'+
    '@keyframes sway{from{transform:skewX(-5deg)}to{transform:skewX(6deg)}}@keyframes clouds{to{transform:translateX(9px)}}'+
    '@keyframes fall{0%{opacity:0;transform:translate(-6px,-21px)}20%,70%{opacity:1}47%{transform:translate(6px,5px)}100%{transform:translate(1px,33px);opacity:0}}'+
    '@keyframes wag{0%,38%,65%,100%{transform:rotate(0)}55%{transform:rotate(-16deg)}86%{transform:rotate(12deg)}}'+
    '@keyframes blink{0%,94%,98%{transform:scaleY(1)}95%{transform:scaleY(.2)}}</style>'+
    '<defs>'+grad('sky',...(night?['#172052','#675392','#ff989b']:['#60b3f0','#a4eaff','#ffefd2']))+
    grad('wall',...(night?['#472e55','#b25e65','#53344c']:['#b87184','#ffe3ae','#e7967e']))+
    grad('ocean',...(night?['#6267b1','#214074']:['#83ecfd','#419bc2']))+
    grad('aqua','#52ecf1','#207fba','#233473')+'<clipPath id="frame"><rect width="300" height="132" rx="8"/></clipPath></defs>'+
    '<g shape-rendering="crispEdges" clip-path="url(#frame)">'
  // The view through the cottage window continues to the left of the cutaway.
  s+=r(0,0,300,66,'url(#sky)')
  s+=pos(64,34,glow(0,0,18,gold)+glow(0,0,13,light)+p(light,'M-4-10H4V-9H6V-7H8V-5H10V5H8V7H6V9H4V10H-4V9H-6V7H-8V5H-10V-5H-8V-7H-6V-9H-4Z')+(night?p('#efd5db','M-7-3h4v3h-4ZM2 3h3v3h-3Z'):''))
  if(night)s+=anim('shimmer',p(light,many(44,i=>b(7+i*17%165,8+i*23%43,1,1)))+[[48,17],[77,11],[36,39],[143,41]].map(([x,y])=>pos(x,y,p(light,plus))).join(''))
  s+=anim('sky',p(night?'#baa0d4':'#ffffff',[[19,52],[51,47],[120,43]].map(([x,y])=>'M'+x+' '+y+'h7v-2h4v-2h6v-3h6v4h4v1h4v1h7v1Z').join(''),'opacity=".6"'))
  s+=p(night?'#604c87':'#84b4dc',many(43,i=>b(i*4,Math.round(60+Math.sin(i*.6)*4+Math.sin(i*.34)*2),4,13)))
  s+=r(0,66,180,26,'url(#ocean)')+r(0,66,180,1,night?'#ffc594':'#fff7dc')+p(night?'#aaa2da':'#cef8ff',many(45,i=>b(i*41%170,67+i*7%14,i%5+2,1)))
  s+=p(dark,'M102 68V65H110V63H118V59H130V61H138V65H145V66H156V68ZM0 70V60H26V63H34V67H43V70Z')
  s+=p(light,'M121 59V53H122V47H128V53H129V59Z')+p('#ec6074','M120 46V44H122V42H124V40H126V42H128V44H130V46ZM122 50H128V54H122Z')+r(123,46,4,3,gold)
  s+=r(0,83,300,49,season===0?foliage[2]:green)+r(0,90,300,42,season===0?foliage[3]:leaf)
  s+=p(wood,many(13,i=>b(i*7,74+i%2,5,16)))+r(0,78,89,2,edge)+r(0,85,89,2,edge)+r(0,77,89,1,season===0?light:oak)
  // Stepping stones and seasonal foliage under the eaves.
  s+=p(season===0?foliage[1]:green,many(88,i=>b((i*19)%94,91+(i*23)%41,1+i%3,1)))
  for(const [x,y,w] of [[29,129,25],[47,121,22],[61,114,17],[72,108,14]]){
    s+=pos(x,y,r(0,0,w,4,dark)+r(2,-2,w-4,5,night?'#897296':'#b1a4bf')+r(3,-2,w-7,1,night?'#c09cbd':'#fae8cc'))
  }
  const tuft=(x,y,c)=>pos(x,y,p(c,'M0 0V-3H-2V-4H-3V-8H-1V-6H1V-11H3V-7H4V-9H6V-5H5V-3H3V0Z'))
  s+=many(15,i=>tuft(i*6,96-i%4,green))
  s+=p(ink,'M0 110V35H8V51H13V58H18V52H22V42H27V34H32V46H28V54H24V61H20V68H16V88H20V96H26V100H31V104H20V107H6V110Z')+
     p(wood,'M9 98V73H7V59H12V63H17V57H21V62H18V68H14V92H17V97H21V101H14V97Z')
  function crown(x,y,k){
    return pos(x,y,p(foliage[0],'M-18-3H-15V-8H-10V-11H-5V-13H6V-10H12V-6H16V-1H19V6H16V10H10V13H1V11H-3V13H-12V10H-16V6H-18Z')+
      p(foliage[1],'M-18-3H-15V-8H-9V-10H9V-7H13V-3H16V5H11V8H5V6H1V9H-8V6H-15V2H-18Z')+
      p(foliage[2],'M-16-6H-12V-10H-6V-13H6V-10H12V-8H14V-4H11V-2H4V0H-2V-3H-9V-1H-16Z')+
      p(foliage[3],many(12,i=>b(-12+(7*i+3*k)%24,-8+(3*i+k)%8,i%4+1,1)))+
      p(foliage[2],many(7,i=>b(-13+(11*i+k)%27,2+(2*i+k)%7,2,2))))
  }
  s+=[[3,43],[27,34],[39,21],[4,28],[19,15],[30,3],[3,4],[-5,59]].map(([x,y],i)=>crown(x,y,i)).join('')
  const flower=(x,y,n)=>pos(x,y,r(-1,0,2,n,green)+p(green,'M0 9H-4V8H-6V5H-2V7H0ZM1 11V8H4V6H7V9H5V11Z')+p('#ffa330','M-5-5H5V5H-5Z')+p('#ffdb56','M-2-7H2V-4H4V-2H7V2H4V4H2V7H-2V4H-4V2H-7V-2H-4V-4H-2Z')+r(-3,-3,6,6,wood)+r(-1,-2,2,2,ink))
  if(season===2)s+=flower(27,78,24)+flower(41,85,18)+flower(68,70,27)+flower(56,78,25)
  if(season===0)s+=pos(42,96,p('#b5deff','M-8 0V-11H-5V-20H5V-11H8V0Z')+p('#fffaff','M-6-2V-11H-4V-20H5V-11H7V-2Z')+p(ink,'M-6-19V-23H5V-19H7V-18H-7V-19ZM-3-16h1v2h-1ZM2-16h1v2H2Z')+r(0,-14,4,1,'#f38c46')+r(-6,-12,12,2,pink)+r(2,-10,2,6,pink))
  s+=many(14,i=>pos(3+19*i%73,31+31*i%67,anim('leaves',p(season===2?gold:foliage[3],season===3?'M-2-1H0V-3H1V-1H3V1H1V3H0V1H-2Z':'M0 0h2v1H1v1H0Z'),(i*1.7).toFixed(1))))
  // Posts, wall and large picture window.
  s+='<defs><clipPath id="walls"><path clip-rule="evenodd" d="M80 0H300V132H80ZM99 33H162V82H99Z"/></clipPath></defs><g clip-path="url(#walls)">'+
    r(82,15,218,117,ink)+r(88,25,212,88,'url(#wall)')+p(wood,many(16,i=>b(88+i*14,25,1,81)),'opacity=".32"')+box(94,28,73,58,edge)+box(97,31,67,53,ink)+'</g>'
  s+=r(80,106,220,12,edge)+r(80,106,220,3,oak)+r(80,118,220,2,ink)+r(80,120,220,12,wood)+p(ink,many(13,i=>b(82+i*18,120,2,12)))
  s+=p(oak,many(30,i=>b(84+(i*39)%208,110+(i*5)%7,i%7+2,1)))
  s+=r(83,23,6,85,wood)+r(83,23,2,85,oak)+r(289,20,11,88,wood)+r(290,25,2,81,edge)
  s+=r(99,51,63,2,wood)+r(132,33,2,49,wood)+box(92,81,77,6,edge)+r(93,82,75,1,oak)
  s+=p('#fff','M107 33H112L99 60V50ZM115 33H117L99 69V64ZM146 33H153L129 81H122Z','opacity=".13"')
  s+=p(night?'#3a4a86':'#5188b2','M95 28H111V36H109V45H106V52H104V60H101V72H99V79H93V53H95ZM148 28H166V76H160V65H157V56H155V47H152V39H148Z')+
    p(night?'#686cb0':'#86c9d6','M102 31H105V43H102V52H99V42H102ZM155 31H160V47H158V42H155Z')
  // Rows of curved blue roof tiles, paper lantern and warm bulbs.
  const tile=night?'#344271':'#4c6ca3',ridge=night?'#646bae':'#91b8d9'
  s+=r(75,17,225,10,ink)+r(75,20,225,2,edge)+r(73,15,227,4,tile)
  s+=many(3,row=>pos(85-row*5,row*6,r(0,0,220,5,tile)+p(ridge,many(23,i=>b(i*10,0,7,1)+b(i*10-1,1,2,4)))+p(dark,many(23,i=>b(i*10,5,9,1)+b(i*10+7,0,2,5)))))
  s+=many(22,i=>pos(79+i*10,17,r(-3,0,6,3,ink)+r(-2,1,4,1,ridge)))
  if(season===0)s+=p('#e5f4ff',many(24,i=>b(82+i*9,0,10,3+(i*13)%5))+many(10,i=>b(89+i*23,2,2,7+i%4)))
  s+=pos(84,24,r(-1,0,2,9,ink)+anim('shimmer',glow(0,18,14,gold)+glow(0,18,11,gold))+
    p(ink,'M-5 7H5V10H8V13H10V24H8V27H5V30H-5V27H-8V24H-10V13H-8V10H-5Z')+
    p('#dc526e','M-5 10H5V12H8V25H5V27H-5V25H-8V12H-5Z')+r(-5,11,10,15,'#ff9264')+r(-3,11,6,15,'#ffcd73')+
    p('#e65c52',many(5,i=>b(-8,12+i*3,16,1)))+r(-1,30,2,6,gold)+r(-2,36,4,2,pink))
  s+='<path stroke="'+ink+'" fill="none" d="M153 22Q184 44 224 22Q258 45 296 22"/>'+
    many(12,i=>{const j=i%6,y=[27,31,33,33,31,27][j]
      return pos(159+i*12,y,r(-1,-1,2,3,ink)+anim('shimmer',glow(0,2,5,gold),i*.7)+r(-1,1,3,3,i%4===2?mint:light))})
  s+=box(166,55,48,5,edge)+r(168,56,44,1,oak)+many(6,i=>{
    const h=10+i*7%5
    return pos(169+4*i,55-h,r(0,0,4,h,ink)+r(0,1,3,h-1,[pink,mint,oak][i%3])+r(0,3,3,1,light))})
  s+=pos(203,55,box(-5,-7,10,7,oak)+tuft(0,-6,green)+tuft(-4,-6,leaf)+r(-5,-6,10,2,light))
  // The aquarium and two drawers sit on the same low cabinet.
  s+=box(218,41,70,65,wood)+box(220,43,66,48,ink)+r(222,45,62,43,'url(#aqua)')+
    r(222,45,62,2,'#beffff')+p(mint,many(9,i=>b(223+7*i,48+i%2,5,1)))
  s+=p('#ddffff','M227 47H237L222 79V57ZM240 47H244L226 86H222ZM272 47H282L264 86H254Z','opacity=".16"')
  s+=p('#23356c','M222 87V79H226V75H231V79H236V81H239V84H263V79H267V76H272V79H280V75H284V87Z')
  const algae='M0 0V-5H-3V-8H-5V-11H-2V-8H0V-13H-2V-17H0V-15H2V-10H3V-13H6V-9H5V-8H2V0Z'
  s+=[227,233,264,271,279].map((x,i)=>pos(x,86,anim('grass',p(i%2?'#4db4ae':'#75ffcf',algae),i*.9),' scale(1 '+[1.3,.8,.7,1,1.4][i]+')')).join('')
  s+=p('#ffbc83',many(28,i=>b(223+(i*13%59),86+i%2,2,1)))+r(222,88,62,1,edge)
  const fish=(x,y,v,c)=>pos(x,y,anim(v?'fast':'swim',p(c,'M-7-3H-6V-2H-4V-1H-3V-3H3V-2H5V-1H6V2H4V3H-3V1H-5V3H-7Z')+r(2,-1,2,2,ink)+r(-2,-3,2,6,light)+r(-1,3,2,1,c),x%7))
  s+=fish(242,56,false,'#ffae46')+fish(266,64,true,pink)+fish(248,74,true,'#ffe27c')+
    many(10,i=>pos([233,258,275][i%3]+i%2,69+i%6,anim('air',p('#d9ffff',i%2?'M0-1H1V0H2V1H1V2H0V1H-1V0H0Z':'M0 0h1v1H0Z'),i*.47)))
  s+=r(219,91,68,1,oak)+many(2,i=>pos(220+i*33,93,box(0,0,32,11,edge)+r(1,1,30,2,oak)+r(12,4,8,3,wood)+r(13,4,6,2,gold)))
  // Compact game desk and a little side-scrolling platformer.
  s+=box(177,91,39,15,wood)+r(179,94,35,11,ink)+box(169,89,48,5,oak)+box(180,63,34,22,wood)+r(182,65,30,18,'#297fa1')+
    r(193,85,7,4,ink)+r(188,88,18,1,ink)+r(176,87,15,2,ink)+r(178,87,12,1,shade)
  s+=p(mint,'M182 81H190V78H196V80H204V77H212V83H182Z')+pos(192,73,anim('breathe',r(-2,-1,5,5,light)+r(-2,-2,5,2,pink)+r(1,0,1,2,ink)))+
    pos(205,70,anim('shimmer',p(gold,plus)))+p(mint,'M184 67h4v1h-4ZM190 67h4v1h-4ZM196 67h4v1h-4Z')
  s+=r(181,97,14,8,wood)+r(181,97,14,2,edge)+r(186,100,4,2,oak)+
    r(202,96,10,9,dark)+r(203,98,8,1,ridge)+r(209,101,1,1,mint)
  // Cushion, curled tail and the three poses. The subtle movements are local to the head and paws.
  s+=pos(pose===2?12:0,0,p(ink,'M100 107V100H104V97H160V100H164V107Z')+r(102,101,60,5,'#c85078')+r(105,98,54,6,pink)+r(106,98,51,2,'#ffc6b5'))
  const face=(sleep,side)=>p(ink,'M-13-14H-10V-12H-7V-10H-5V-9H5V-10H7V-12H10V-14H13V-2H15V6H13V9H10V11H-9V10H-12V8H-14V4H-15V-2H-13Z')+
    p(cat,'M-11-11H-9V-9H-7V-7H7V-9H9V-11H11V-1H13V5H11V8H8V9H-9V8H-11V6H-12V4H-13V-1H-11Z')+
    p(pink,'M-10-8H-9V-7H-8V-5H-10ZM10-8H9V-7H8V-5H10Z')+p(shade,'M-13-1H-11V4H-9V6H-7V8H-11V6H-12V4H-13Z')+
    pos(side,2,(sleep?p(ink,'M-9-1H-8V0H-5V-1H-4V1H-9ZM3-1H4V0H7V-1H8V1H3Z'):anim('eyes',p(ink,'M-7-3h3v5h-3ZM4-3h3v5H4Z')+p(light,'M-7-3h1v1h-1ZM4-3h1v1H4Z')))+r(-1,2,3,2,pink)+r(-9,3,3,1,pink)+r(6,3,3,1,pink))
  const tail=pos(-9,0,anim('flick',p(ink,'M2-1H-5V-3H-10V-6H-13V-10H-15V-16H-13V-18H-9V-16H-8V-10H-5V-8H2Z')+
    p(shade,'M0-3H-5V-5H-8V-7H-11V-11H-13V-16H-10V-9H-8V-7H-5V-6H0Z')+r(-13,-16,3,4,cat)))
  if(pose===0){
    s+=pos(134,98,tail+anim('breathe',p(ink,'M-18 0V-14H-15V-19H-10V-22H2V-20H7V0Z')+p(cat,'M-16 0V-14H-13V-17H-8V-20H2V0Z')+r(-3,-17,7,14,'#2bb7ce'))+
      pos(10,-10,face(true,0))+box(0,-2,9,4,cat)+box(11,-2,9,4,cat)+pos(20,-29,anim('nap',p(light,'M0 0H5V2H3V4H5V5H0V3H2V1H0ZM6-7H13V-5H11V-3H9V-1H13V0H6V-2H8V-4H10V-6H6Z'))))
  }else{
    const playing=pose===2
    s+=pos(playing?157:132,98,tail+p(ink,'M-12 0V-11H-10V-17H-6V-22H8V-19H12V0Z')+r(-10,-10,20,9,cat)+r(-8,-18,17,10,cat)+r(-10,-9,4,8,shade)+
      p('#20a6cb','M-10-16H12V-12H-6V-10H-9V-8H-16V-12H-13V-14H-10Z')+r(4,-13,3,4,gold)+box(-9,-2,9,4,cat)+box(4,-2,9,4,cat)+
      anim('breathe',pos(playing?3:-3,-25,face(false,playing?3:-3)))+
      (playing?anim('tap',box(9,-14,15,5,cat)+r(21,-10,3,2,shade)):pos(-22,-31,anim('shimmer',p(gold,plus)))))
  }
  s+=many(11,i=>tuft(i*4,133-i%5,i%2?dark:green))+many(12,i=>tuft(252+i*5,135-i%7,i%2?dark:green))
  s+=many(12,i=>pos(i<6?3+6*i:250+6*(i-6),122+(i*7)%9,p(foliage[3],plus)+r(-1,-1,2,2,gold)))
  return s+'</g></svg>'
}

// The cavern opens onto the sky. Static meteors and reflections are painted first.
function wishPool(night){
 const many=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
 const path=(c,d,attr='')=>'<path fill="'+c+'" d="'+d+'" '+attr+'/>'
 const tile=(x,y,w,h=1)=>'M'+x+' '+y+'h'+w+'v'+h+'h-'+w+'Z'
 const rect=(x,y,w,h,c)=>path(c,tile(x,y,w,h))
 const group=(x,y,draw,extra='')=>'<g transform="translate('+x+' '+y+')'+extra+'">'+draw+'</g>'
 const motion=(name,draw,delay=0)=>'<g class="'+name+'" style="animation-delay:-'+delay+'s">'+draw+'</g>'
 const grad=(id,...cols)=>'<linearGradient id="'+id+'" x2="0" y2="1">'+cols.map((c,i)=>'<stop offset="'+i/(cols.length-1)+'" stop-color="'+c+'"/>').join('')+'</linearGradient>'
 const glow=(x,y,r,c,a=.14)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'" opacity="'+a+'"/>'
 const ink=night?'#0c0d29':'#19183e',rock=night?'#1b2453':'#302965',mid=night?'#294378':'#51488f',edge=night?'#5079b0':'#8e7ac5'
 const blue=night?'#15bddd':'#15cfda',teal=night?'#49f8ec':'#62fff5',moon='#fff1c6',star='#fcffff'
 const cross='M-1-3H1V-1H3V1H1V3H-1V1H-3V-1H-1Z'
 const spark=(x,y,c,n)=>group(x,y,motion('pulse',glow(0,0,4,c)+path(c,cross)+rect(0,-1,1,2,star),n))
 let s='<svg xmlns="http://www.w3.org/2000/svg" width="900" height="294" viewBox="0 0 300 98" role="img"><title>Wish Pool · A meteor shower above the crystal cavern</title>'+
  '<style>@media (prefers-reduced-motion:no-preference){.pulse{animation:light 2s ease-in-out alternate infinite}.fall{animation:fall 8s linear infinite}.swell{animation:wave 3s ease-in-out infinite alternate}.ring{animation:echo 4s linear infinite}.dust{animation:drift 5s ease-in-out alternate infinite}.drip{animation:drip 4s ease-in infinite}}'+
  '@keyframes light{from{opacity:.4}to{opacity:1}}@keyframes wave{from{transform:translate(-2px,0)}to{transform:translate(2px,1px)}}'+
  '@keyframes echo{0%{opacity:0;transform:scale(.1)}25%{opacity:1}100%{opacity:0;transform:scale(1.32)}}'+
  '@keyframes fall{0%{opacity:0;transform:translate(30px,-15px)}4%{opacity:1}13%{opacity:.96}23%,100%{opacity:0;transform:translate(-64px,32px)}}'+
  '@keyframes drift{0%{transform:translate(1px,1px)}100%{transform:translate(-3px,-4px)}}'+
  '@keyframes drip{0%,79%{opacity:0;transform:translateY(0)}80%{opacity:1}98%{opacity:.9;transform:translateY(32px)}100%{opacity:0;transform:translateY(33px)}}</style>'+
  '<defs>'+grad('heaven',...(night?['#161840','#32448b','#804f9f','#ed8fc8']:['#313384','#635cc2','#f78cb1','#ffd9b2']))+
  grad('pool',...(night?['#4c88ba','#0a4880','#11759b','#11285b']:['#f3a6cd','#456bc6','#168eaf','#213572']))+
  grad('ice','#efffff','#61fbe5','#278aca','#403e9b')+grad('gem','#fff4ec','#ffa3f5','#9963f5','#443785')+
  '<clipPath id="frame"><rect width="300" height="98" rx="7"/></clipPath><clipPath id="top"><rect width="300" height="51"/></clipPath></defs><g clip-path="url(#frame)" shape-rendering="crispEdges">'
 s+=rect(0,0,300,52,'url(#heaven)')+rect(0,52,300,46,'url(#pool)')+'<g clip-path="url(#top)">'
 // A band of star dust and a crescent over the ridge.
 for(let layer=0;layer<3;layer++)s+=path(['#7ca9ff','#cca6ff','#ffcff7'][layer],many(55,i=>tile(i*3+48,Math.round(51-i+Math.sin(i*.86+layer)*3)-11+layer*4,3,20-layer*6)),'opacity=".12"')
 s+=path(star,many(95,i=>tile(34+(i*37)%213,2+((i*13+i*i*7)%47),1)),'opacity=".73"')
 s+=motion('pulse',path('#ffdff3',many(72,i=>tile(55+(i*59)%157,Math.round(51-(i*59%157)/3+(i*31%13)-7),1))))
 s+=[[68,39],[94,20],[126,36],[141,13],[181,23],[206,33],[225,14]].map(([x,y],i)=>spark(x,y,i%2?moon:teal,.5*i)).join('')
 s+=group(112,25,glow(0,0,14,moon,.12)+glow(0,0,10,moon,.1)+path(moon,'M-3-9H2V-8H0V-7H-2V-5H-4V1H-2V3H0V4H5V3H7V1H9V4H8V6H6V8H3V9H-4V8H-6V6H-8V4H-9V-3H-8V-6H-6V-8H-3Z'))
 const meteor=(x,y,delay,c)=>group(x,y,motion('fall',glow(0,0,4,c)+path(c,many(12,i=>tile(i*2,-i,2)))+
   path(c,many(6,i=>tile(24+i*2,-12-i,2)),'opacity=".46"')+path(star,cross)+rect(-1,0,2,1,star),delay))
 s+=meteor(88,19,0,'#ffc2d9')+meteor(147,27,2,'#9befff')+meteor(185,12,4,'#fff3be')+meteor(209,25,6,'#ffc7ff')+'</g>'
 for(let j=0;j<2;j++){
  s+=path(j?rock:mid,many(74,i=>{
   const h=2+Math.round((Math.sin(i*.32+j*2)+1)*(j?2:4)+Math.abs(36-i)*.24+Math.sin(i*1.1))
   const rise=Math.min(h,3+Math.max(0,Math.abs(i-54)-3)*2)
   return tile(4*i,52-rise,4,rise)
  }))
 }
 s+=rect(0,52,300,1,night?'#b882da':'#ffe6bd')+
  path(night?'#a087c3':'#ffdcba',many(33,i=>tile(63+(i*73)%165,53+i*5%7,i%8+2)))+
  motion('swell',path(moon,many(13,i=>tile(103+(i*11)%14,54+i*2,3+i*7%9)),'opacity=".75"'))+
  path(blue,many(77,i=>tile(i*97%300,58+i*19%39,3+i*7%14)),'opacity=".73"')+
  motion('swell',path(teal,many(46,i=>tile(i*37%300,63+i*13%34,2+i*7%10)),'opacity=".72"'),2)
 // Crystals are edged on the side that faces the water.
 const crystal=(x,y,k,angle,v)=>group(x,y,path(v?'url(#gem)':'url(#ice)','M-4 0V-19H-3V-22H-2V-24H-1V-26H1V-24H2V-22H3V-19H4V0Z')+
   path('#fff','M0-26V-17L-3-19V-22H-2V-24H-1V-26ZM-4-18L-2-17V-2H-4Z','opacity=".52"')+
   path(ink,'M4 0H1V-17L4-19Z','opacity=".35"')+rect(0,-17,1,10,star),' rotate('+angle+') scale('+k+')')
 const bank=(other)=>{
  let a=path(mid,'M0 0H105V3H92V5H83V8H79V15H72V11H68V17H61V24H54V32H47V37H42V45H36V52H49V54H67V56H85V59H72V61H36V71H0Z')
  a+=path(rock,'M0 0H91V4H72V8H67V12H58V18H49V27H44V37H36V47H29V54H47V58H56V61H35V64H0Z')
  a+=path(ink,'M0 0H78V3H60V6H52V10H42V17H35V25H28V35H20V50H25V57H36V65H29V69H0Z')
  for(const [x,y,n] of [[35,19,12],[47,13,18],[57,10,17],[70,4,17],[84,1,10],[100,0,6]]){
    a+=path(rock,tile(x-4,y,7,4)+tile(x-3,y+1,5,n-5)+tile(x-2,y+4,3,n-4)+tile(x-1,y+n,1,3))+
      path(mid,tile(x-2,y+3,1,n-4)+tile(x,y+n-4,1,4))+rect(x-1,y+n+1,1,2,blue)
  }
  a+=path(edge,'M31 62H53V61H65V60H75V59H84V60H77V61H63V62H52V63H31Z')
  a+=path(night?'#103c5a':'#224d6e','M0 98V49H8V54H13V61H29V68H46V74H55V84H67V90H75V94H94V98Z')
  a+=glow(25,65,24,teal)+glow(46,77,15,'#cc90fb')+crystal(12,70,1.2,-13,1)+crystal(21,72,1.38,10,0)+crystal(28,75,.84,27,0)+crystal(42,80,.87,8,1)+crystal(44,79,.55,38,1)+crystal(9,75,.77,19,0)
  a+=path(rock,'M0 69H16V73H25V76H36V79H50V83H60V87H67V91H82V94H101V98H0Z')
  a+=path(teal,'M0 69H16V73H25V76H36V79H50V80H36V78H24V75H14V71H0Z')
  a+=path(ink,'M0 75H11V76H19V80H30V83H43V87H51V91H67V94H81V97H108V98H0Z')+
    path(mid,'M1 81H12V84H21V86H30V87H18V85H10V83H1ZM49 82H57V84H49ZM4 92H24V94H4Z')
  a+=spark(25,42,teal,other?1:2)+spark(43,59,'#fecaff',other?3:0)
  return group(other?300:0,0,a,other?' scale(-1 1)':'')
 }
 s+=bank(false)+bank(true)
 const ripple=(x,y,delay)=>group(x,y,motion('ring',path(teal,'M-7-2H7V-1H-7ZM7-1H12V0H7ZM12 0H14V1H12ZM7 1H12V2H7ZM-7 2H7V3H-7ZM-12 1H-7V2H-12ZM-14 0H-12V1H-14ZM-12-1H-7V0H-12Z'),delay))
 s+=ripple(69,65,0)+ripple(140,78,1.1)+ripple(177,64,3)+ripple(222,89,2)+
   motion('drip',rect(69,29,1,3,teal))+motion('dust',path(moon,many(29,i=>tile(41+i*43%200,55+i*19%41,1))))
 // Miso sits above the pool, facing the shooting stars.
 s+=path(ink,'M191 98V95H199V91H206V87H210V82H207V79H204V73H199V69H197V66H247V72H258V98Z')+
   path(mid,'M197 66H242V69H213V72H200V69H197ZM211 73H231V75H211ZM216 78H223V87H220V80H216Z')+
   rect(197,65,49,2,blue)+rect(202,65,26,1,teal)+rect(214,68,8,1,edge)
 s+=group(220,65,path(ink,'M-9 0V-3H-7V-10H-10V-12H-12V-22H-10V-20H-8V-18H-3V-20H-1V-22H1V-13H0V-10H3V-7H5V-3H11V-5H14V-8H17V-4H15V-2H12V0Z')+
    path('#f8bccc','M-12-22H-10V-21H-11V-13H-12ZM-9-18H-4V-17H-9ZM-9-10H-4V-9H-9Z')+
    path('#ff7994','M-9-11H2V-9H-9ZM0-10H5V-12H10V-10H6V-8H2V-9H0Z')+rect(-11,-15,1,2,moon))
 s+=motion('dust',spark(86,73,moon,0)+spark(163,84,teal,2)+spark(188,54,moon,1)+spark(118,90,teal,.5))
 return s+'</g></svg>'
}

// The top floor stays illuminated until the first floor of the next tier opens.
function awardTower(night,xp,celebrate){
 const total=Math.max(0,Math.floor(Number(xp)||0)),floor=Math.floor(total/50)
 const tier=Math.max(1,Math.ceil(floor/10)),lit=floor-(tier-1)*10,left=50-total%50
 const milestone=Math.floor(total/100)*100,party=Boolean(celebrate&&milestone)
 const ink=night?'#f1f7ff':'#182f53',teal=night?'#83edd5':'#006e66',gold=night?'#ffd587':'#854508'
 const bg=night?'#112142':'#eff9ff',edge=night?'#495d8e':'#9ec1d4'
 const hue=night?['#0c1641','#483870','#b56692','#ffb098']:party?['#334680','#9f6c99','#ff9c7d','#ffdfad']:['#418cd0','#7ccef3','#d1f5f7','#fff2c4']
 const dark=night?'#0f1636':'#203551',light=night?'#b5a4df':'#fff7df',trim=night?'#4f467f':'#607ba2',roof=night?'#4dacbf':'#27a9b0'
 const sky=night?'#ffdb88':'#fff4c1',harbor=night?'#231f4e':'#4679a1'
 const times=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
 const path=(c,d,a='')=>`<path fill="${c}" d="${d}" ${a}/>`
 const box=(x,y,w,h,c,a='')=>path(c,`M${x} ${y}h${w}v${h}h-${w}Z`,a)
 const pos=(x,y,content,a='')=>`<g transform="translate(${x} ${y})" ${a}>${content}</g>`
 const text=(x,y,s,val,color=ink,end=false,a='')=>`<text x="${x}" y="${y}" fill="${color}" font-family="Arial,sans-serif" font-weight="700" font-size="${s}" text-anchor="${end?'end':'start'}" ${a}>${val}</text>`
 const cross=(x,y,c)=>pos(x,y,path(c,'M-1-3h2v2h2v2h-2v2h-2v-2h-2v-2h2Z'))
 const cloud=(x,y)=>pos(x,y,path('#fff4dc','M0 0h6v-2h7v-4h8v-2h9v4h8v3h13v3H0Z M22 4h17v1H22Z','opacity=".28"'))
 function burst(x,y,r,col,delay){
  const spokes=times(20,j=>{
   const a=j*Math.PI/10,b=(j%2?.76:1)*r
   const p=(q,z,c)=>box(Math.round(Math.sin(a)*q*b),Math.round(-Math.cos(a)*q*b+q*q*5),z,z,c)
   return p(.45,1,'#fffbea')+p(.62,2,col)+p(.76,1,sky)+p(.93,2,col)+(j%2?'':p(1.06,1,'#ffffff'))
  })
  return pos(x,y,`<g class="burst" style="animation-delay:-${delay}s">${spokes+cross(0,0,sky)}</g>`)
 }
 const fest=party?burst(48,37,32,'#ffc565',.8)+burst(185,55,39,night?'#78fff0':'#93ffff',2.55)+burst(215,18,15,'#ffbdd4',1.63):''
 const twinkles=times(44,i=>box((i*43+20)%237,4+(i*i*37+11)%75,1,1,sky))+
  (party?'':cross(78,34,sky)+cross(159,25,'#fff9de')+cross(205,65,'#ffdc84'))
 const disc=pos(43,39,path(sky,'M-17-6h2v-5h4v-4h5v-2H6v2h5v4h4v5h2V6h-2v5h-4v4H6v2H-6v-2h-5v-4h-4V6h-2Z')+
  (night?path('#dbc9b5','M-10-4h4v3h-4ZM-4 5H2V8H-4ZM6-9H9V-6H6Z','opacity=".7"'):'')) 
 const city=(near)=>times(26,i=>{
  const w=9+(i*7)%6,h=(near?12:29)+(i*i*11+i*7+(near?3:9))%30
  const c=near?harbor:night?'#574675':'#8ba3b8'
  return pos(i*10-3,133-h,box(0,0,w,h,c)+box(2,-3,w-5,3,c)+(i%4===1?box(4,-9,1,8,c)+box(4,-10,1,1,sky):'')+
   times(Math.floor(h/6),k=>box((k+i)%2?2:5,4+6*k,3,2,(k+i)%3?edge:sky,'opacity=".75"')))
 })
 const water=box(0,132,240,28,night?'#162853':'#3988aa')+box(0,132,240,2,night?'#895782':'#74bec6')+
   times(76,i=>box((i*83)%240,135+(i*43+i*i)%24,3+(i*53)%13,1,[sky,trim,'#81c4ea',light][i%4],'opacity=".58"'))+
   times(12,i=>box(100+(i*47)%32,137+i*2,5+(i*47)%11,1,lit?sky:trim,'opacity=".8"'))
 const beacon=pos(120,0,box(-1,6,2,18,dark)+box(0,6,13,7,'#ff818d')+box(2,8,5,2,sky)+box(11,11,2,2,'#d65583')+
   path(dark,'M-23 29v-3h5v-3h7v-3h7v-4h8v4h7v3h7v3h5v3Z')+
   path(roof,'M-16 26h6v-3h7v-3h6v3h7v3h6v1h-32Z')+box(-22,28,44,2,light))
 const levels=times(10,i=>{
  const on=i<lit
  const lamps=times(5,j=>pos(4+j*8,2,box(0,0,6,6,on?'#e98745':night?'#252d5a':'#345578')+
   box(1,0,4,5,on?'#fff79e':night?'#394978':'#49789e')+box(1,1,4,1,on?'#fffbd4':night?'#52659a':'#6499b6')))
  return pos(98,120-i*10,box(0,0,46,10,dark)+box(1,1,44,8,trim)+lamps+
   box(0,2,2,6,light)+box(44,2,2,6,light)+box(-2,8,50,2,dark)+box(-2,8,50,1,roof)+
   (i===lit-1?pos(55,1,path('#ffdf85','M0 3h2V1h2v-2h4V9H4V7H2V5H0Z')):''))
 })
 const quay=box(71,131,100,5,dark)+box(88,128,66,4,dark)+box(90,128,62,2,light)+
  times(2,i=>pos(i===0?81:157,117,box(2,0,2,14,dark)+box(0,0,6,7,dark)+box(1,1,4,4,sky)+box(2,-2,2,2,dark)))
 const art=`<g transform="scale(2)" shape-rendering="crispEdges" clip-path="url(#scene)">${box(0,0,240,160,'url(#sunset)')+twinkles+(party?'':disc)+cloud(19,57)+cloud(167,79)+city(false)+city(true)+water+beacon+levels+quay+fest}</g>`
 const heading=text(515,48,23,'MILESTONE TOWER',teal,false,'letter-spacing="2"')+
   text(512,110,floor>999?40:50,'Floor '+floor)+text(866,108,total>99999?24:30,total+' XP',gold,true)
 const row=text(515,155,26,'Tier '+tier,ink)+text(866,155,26,lit+' of 10 lit',teal,true)
 const ticks=times(10,i=>box(516+i*35,177,30,13,i<lit?(night?'#68e8ce':'#0d9586'):(night?'#374c74':'#bfd6ea')))
 const caption=text(515,234,29,left+' XP to Floor '+(floor+1))
 const note=party?pos(529,273,path(gold,'M0-13L4-4L12 0L4 4L0 13L-4 4L-12 0L-4-4Z'))+text(550,282,24,milestone+' XP milestone',gold):text(515,281,23,'50 XP per floor',teal)
 const motion=party?'<style>@media (prefers-reduced-motion:no-preference){.burst{animation:fire 3.6s ease-out infinite}}@keyframes fire{0%{opacity:0;transform:scale(.05)}8%{opacity:1;transform:scale(.24)}45%{opacity:1;transform:scale(.95)}72%,100%{opacity:0;transform:translateY(8px) scale(1.08)}}</style>':''
 const gradient='<linearGradient id="sunset" x2="0" y2="1">'+hue.map((c,i)=>`<stop offset="${[0,.45,.66,.87][i]}" stop-color="${c}"/>`).join('')+'</linearGradient>'
 return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 320"><title>Milestone tower · Floor ${floor} · ${total} XP · ${left} XP to Floor ${floor+1}${party?' · '+milestone+' XP celebration':''}</title><defs>${gradient}<clipPath id="scene"><rect width="240" height="160"/></clipPath><clipPath id="card"><rect width="900" height="320" rx="24"/></clipPath></defs>${motion}<g clip-path="url(#card)">${box(0,0,900,320,bg)+art+heading+row+ticks+caption+note}</g><rect x="1" y="1" width="898" height="318" rx="23" fill="none" stroke="${edge}" stroke-width="2"/></svg>`
}

// A dated spiral, one point per observed day. The calendar and reports use UTC.
const thisMonth=today.slice(0,7)
const monthLabel=now.toLocaleString('en-US',{month:'long',year:'numeric',timeZone:'UTC'})
const observed=all.filter(([date])=>date.startsWith(thisMonth+'-'))
const activeMonth=observed.filter(([,n])=>n>0)
const monthlyTotal=observed.reduce((s,d)=>s+d[1],0)
const bestDay=activeMonth.slice().sort((a,b)=>b[1]-a[1])[0]
const born=repos.filter(p=>p.created_at.startsWith(thisMonth))
const coverage=observed.length===now.getUTCDate()
const reportMonth=monthLabel+' · '+monthlyTotal+' contributions across '+activeMonth.length+' active days'+(coverage?'':' · partial calendar')
const inYear=all.filter(([date])=>date.startsWith(year+'-'))
const observedStars=inYear.filter(d=>d[1]>0).length
const sparkleColors=['#95f1d7','#ffca82','#e5aeff','#8cc5ff','#ff9db7','#f9f0ae']
const midnightStyle=`<style>@media(prefers-reduced-motion:no-preference){.starA{animation:alive 2s ease-in-out alternate infinite}.starB{animation:alive 3s ease-in-out alternate-reverse infinite}.planet{animation:drift 4s ease-in-out alternate infinite}}@keyframes alive{0%{opacity:.55}100%{opacity:1}}@keyframes drift{to{transform:translateY(-5px)}}</style>`
themes('galaxy',night=>{
 const ink=night?'#101730':'#223268',a=night?'#644c9f':'#a96aab'
 const peakN=Math.max(1,...inYear.map(d=>d[1]))
 const nebula=inYear.map(([date,n],i)=>{
  const t=(Date.parse(date)-Date.UTC(year,0,1))/86400000
  const spiral=t/366
  const phase=spiral*12.1+t%3*2.0944
  const x=round(421+Math.cos(phase)*(30+346*spiral)+Math.sin(t*578)*11)
  const y=round(166+Math.sin(phase)*(12+105*spiral)+Math.cos(t*73)*9)
  const r=n?round(1.8+3.7*Math.sqrt(n/peakN)):1.25
  const shade=n?['#fff7cf','#92f5ff','#ffd3a5','#dda9fc'][i%4]:'#93abdf'
  return n?`<g class="star${i%2?'A':'B'}" style="animation-delay:-${i%10/3}s"><circle cx="${x}" cy="${y}" r="${r*1.8}" fill="${shade}" opacity=".18"/>${shine(x,y,r/5,shade)}</g>`:`<circle cx="${x}" cy="${y}" r="${r}" fill="${shade}" opacity=".65"/>`
 }).join('')
 const planets=dimensions.map(([name,n],i)=>{
  const x=420+(i-(dimensions.length-1)/2)*Math.min(154,790/dimensions.length)
  const c=sparkleColors[i],r=15+Math.round(15*Math.sqrt(n/Math.max(sampled,1)))
  return `<g transform="translate(${round(x)} 361)"><g class="planet" style="animation-delay:-${i*.84}s"><circle r="${r}" fill="${c}"/><circle r="${r*.72}" cx="${r*.25}" cy="${r*.15}" fill="#281453" opacity=".16"/>
   <path fill="none" d="M${-r*.71} -6L${r*.6} -11M${-r*.61} 9L${r*.76} 4" stroke="${ink}" stroke-width="3" opacity=".3"/>
   ${i%2===0?`<ellipse rx="${r*1.53}" ry="${r*.31}" transform="rotate(-16)" fill="none" stroke="${c}" stroke-width="3"/>`:shine(-r-7,-r*.7,.87,'#ffdf91')}
   <circle cx="${-r*.48}" cy="${-r*.53}" r="4" fill="#fff" opacity=".72"/></g>
   ${textAt(0,61,escape(name),Math.min(23,Math.floor(212/name.length)),'#f1f4ff')+textAt(0,91,n,23,c)}</g>`
 }).join('')
 return `${svgRoot} viewBox="0 0 840 480"><title>Contribution Galaxy · ${year}</title>
 ${midnightStyle}<defs><radialGradient id="stars" cy=".35" r=".63"><stop stop-color="${a}"/><stop offset=".33" stop-color="${night?'#263967':'#395094'}"/><stop offset=".98" stop-color="${ink}"/></radialGradient></defs>
 <rect width="840" height="480" fill="url(#stars)" rx="26"/>
 ${pixel('GALAXY',30,21,4,'#b5f4ef')+textAt(809,46,year+'   /   '+observedStars+' active days',25,'#fff5cd','end')}
 ${[1,2,3].map(j=>`<ellipse cx="421" cy="166" rx="${122*j}" ry="${35*j}" transform="rotate(-3 421 166)" fill="none" stroke="#afc8fd" stroke-dasharray="3 8" opacity=".22"/>`).join('')}
 ${nebula}${shine(420,165,2.4,'#fff6bc')}
 <path d="M28 308H812" stroke="#9ec8ee" stroke-dasharray="4 6" opacity=".63"/>
 ${planets||textAt(420,394,'Language data unavailable',24)}</svg>`
})
const monthStart=new Date(Date.UTC(year,now.getUTCMonth(),1)).getUTCDay()
const monthDays=new Date(Date.UTC(year,now.getUTCMonth()+1,0)).getUTCDate()
const rowsOfDays=Math.ceil((monthDays+monthStart)/7)
const nMax=Math.max(1,...observed.map(d=>d[1]))
panel('calendar',840,146+rowsOfDays*66,night=>{
 const cells=repeatArt(monthDays,i=>{
  const dayKey=thisMonth+'-'+String(i+1).padStart(2,'0')
  const c=history.get(dayKey),future=dayKey>today
  const x=30+(monthStart+i)%7*72,y=116+Math.floor((monthStart+i)/7)*66
  const color=c?['#d6f7f3','#96e3de','#5bcbc4','#45b9ad'][Math.min(3,Math.floor(4*c/nMax))]:(night?'#26435b':'#e6eefb')
  return `<g transform="translate(${x} ${y})" opacity="${future?.4:1}"><rect width="61" height="54" rx="8" fill="${color}" stroke="${dayKey===today?gold:'#809bba'}" stroke-width="${dayKey===today?4:1}"/>
  ${textAt(30,35,i+1,24,c?'#142b48':highlight)}${c?'<path fill="#0e5860" d="M23 43H37V48H23Z"/>':!future&&c==null?textAt(49,20,'?',16,ice):''}</g>`
 })
 const rows=[[monthlyTotal,'Contributions'],[activeMonth.length,'Active days'],[born.length,'New projects'],[bestDay?bestDay[0].slice(8)+'  /  '+bestDay[1]:'—','Peak day  /  count']]
 return textAt(31,54,monthLabel,32,highlight,'start',700)+textAt(803,52,(coverage?'':'PARTIAL   /   ')+'UTC',24,gold,'end')+
 ['Su','Mo','Tu','We','Th','Fr','Sa'].map((d,i)=>textAt(60+i*72,99,d,21,ice)).join('')+cells+
 `<path d="M551 81V${109+rowsOfDays*66}" stroke="${ice}" stroke-width="2" opacity=".42"/>`+
 rows.map(([n,k],j)=>textAt(582,117+j*rowsOfDays*16,k,23,ice,'start',500)+textAt(582,158+j*rowsOfDays*16,n,33,highlight,'start',700)).join('')
},false)
const projectLink=r=>'['+(pretty[r.name]||r.name.replaceAll('-',' '))+']('+base+'/'+r.name+')'
const timelines=ordered.map(r=>'| '+projectLink(r)+' | '+r.created_at.slice(0,10)+' | '+r.pushed_at.slice(0,10)+' |').join('\n')
const inLastWeek=all.filter(([date])=>Date.parse(date)>=Date.parse(today)-6*86400000).reduce((n,d)=>n+d[1],0)
const celebrate=Math.floor(xp/100)>Math.floor((xp-inLastWeek)/100)
themes('tower',night=>awardTower(night,xp,celebrate))

// The observatory leads through a side door to a different charm each Sunday.
const wishes=[
 'May the next idea arrive before the train does.',
 'May your first draft surprise you.',
 'May you find a quiet hour for the project you miss.',
 'May the rain stop just as you reach the pier.',
 'May someone smile at a detail you almost left out.',
 'May the path home take you past something new.',
 'May you get a window seat and a clear sky.',
 'May your next small experiment find a friend.',
 'May the last light stay a little longer.',
 'May a forgotten sketch turn into something you can play.',
 'May the next bug leave a good clue.'
]
const wish=wishes[artDay%wishes.length]
const sunday=new Date(local+'T00:00:00Z').getUTCDay()===0
const specials=[['Lunar pearl',1,'#bcceff'],['Solstice sun',2,'#ffd896'],['Tide crystal',3,'#8aeafb'],['Comet bell',6,'#ffaac2']]
const catchIndex=Math.floor(artDay/7)%4
specials.forEach(([name,i,c],k)=>{
 write('profile/relic-'+k+'.svg',`${svgRoot} viewBox="0 0 420 160"><title>Rare · ${name}</title>${midnightStyle}
 <defs><linearGradient id="prism"><stop stop-color="#baaefc"/><stop offset=".5" stop-color="#ffe5b0"/><stop offset="1" stop-color="#7ae8f0"/></linearGradient></defs>
 <path d="M22 4H398L416 22V138L398 156H22L4 138V22Z" fill="#18224c" stroke="url(#prism)" stroke-width="6"/>
 <g transform="translate(82 80)"><path d="M0-58L50-29V29L0 58L-50 29V-29Z" fill="#25366a" stroke="${c}" stroke-width="3"/>
 <path d="${charms[i]}" transform="scale(.8)" fill="none" stroke="${c}" stroke-width="6" stroke-linejoin="round" stroke-linecap="round"/></g>
 ${pixel('RARE',160,30,4,c)}${textAt(159,102,name,33,'#fff7f1','start',700)}${textAt(161,129,'Star pool   /   0'+(k+1),19,c,'start')}
 <g class="starA">${shine(122,39,1.45,'#fffbd8')+shine(376,48,1.7,c)+shine(340,31,.8,'#badcfc')}</g></svg>`)
})
const rareFind=sunday?`<a href="https://raw.githubusercontent.com/Anan-up/Anan-up/main/profile/relic-${catchIndex}.svg"><img src="./profile/relic-${catchIndex}.svg" width="330" alt="Sunday treasure · ${specials[catchIndex][0]}"></a>

**${specials[catchIndex][0]}** · A rare charm washed ashore. Open it to keep a copy.`:'On Sundays, a rare charm floats to the surface. The pool follows Beijing time.'
write('profile/house-title.svg',`${svgRoot} viewBox="0 0 265 42"><rect x="2" y="2" width="261" height="38" rx="5" fill="#152a4b" stroke="#6091b7" stroke-width="2"/><path fill="#9deede" d="M7 6H49V36H7Z"/>${pixel('06',12,11,3,'#152a4b')}<path d="M58 21L69 11L80 21H77V32H61V21Z" fill="#9deede"/>${pixel('MISO HOME',91,11,3,'#ffffff')}</svg>`)
const scene=['asleep beside the aquarium','watching the garden','playing a computer game'][artDay%3]
themes('home',night=>misoHome(night,season,artDay))
themes('flight',night=>islandAirport(night))
themes('market',night=>techShop(night))
themes('pool',night=>wishPool(night))
themes('dialogue',night=>dialogue(night))
const portals=[['Blog','/posts'],['Gallery','/gallery'],['Guestbook','/guestbook']].map(([s,url],i)=>portal(i,s,url)).join(' ')
write('profile/crest.svg',`${svgRoot} viewBox="0 0 340 90"><title>Anan Island · web maker</title><path fill="#12244d" d="M4 14H16V4H325V14H336V76H325V86H16V76H4Z" stroke="#80d4dc" stroke-width="3"/><g transform="translate(21 11) scale(.63)">${sourceLogo}</g>
 ${pixel('ANAN ISLAND',103,17,3,'#9df3e1')+textAt(103,67,'Web maker',22,'#fff2d0','start')+shine(295,59,1.4,'#ffbfcf')}</svg>`)
const backdrop=thumbnail(wall)
write('profile/credits.svg',`${svgRoot} viewBox="0 0 900 315">
 <title>Ending credits · Thank you for visiting Anan Island</title>
 <defs><clipPath id="wide"><rect width="900" height="315" rx="24"/></clipPath>
 <clipPath id="ticker"><rect x="27" y="140" width="525" height="156"/></clipPath>
 <linearGradient id="iris"><stop stop-color="#111633"/><stop offset=".39" stop-color="#161934" stop-opacity=".97"/><stop offset=".72" stop-color="#181a34" stop-opacity=".15"/><stop offset="1" stop-color="#11192f" stop-opacity=".3"/></linearGradient></defs>
 <style>@media(prefers-reduced-motion:no-preference){.credits{animation:roll 14s infinite ease-in-out}.star{animation:pulse 3s ease-in-out alternate infinite}}@keyframes roll{0%,47%{transform:translateY(0)}58%,93%{transform:translateY(-156px)}100%{transform:translateY(-312px)}}@keyframes pulse{from{opacity:.3}to{opacity:1}}</style>
 <g clip-path="url(#wide)"><rect width="900" height="315" fill="#171835"/><image x="298" width="602" height="315" preserveAspectRatio="xMidYMin slice" xlink:href="data:image/webp;base64,${backdrop}"/><rect width="900" height="315" fill="url(#iris)"/>
 ${pixel('09 ENDING CREDITS',40,32,3,'#9fe6fb')+textAt(38,114,'Thanks for visiting!',46,'#fff7ec','start',700)}
 <path d="M40 135H413" stroke="#baa1e5" stroke-width="2"/><g clip-path="url(#ticker)"><g class="credits">
 ${['Design and code','Island guide','Special guest','Scenery','Season','Next train','Design and code','Island guide','Special guest'].map((role,i)=>textAt(40,179+i*52,role,24,'#bfc7ff','start',500)+textAt(274,179+i*52,['Anan','Miso','You','Anan’s gallery',label,'Tomorrow'][i%6],25,'#fff8dc','start',700)).join('')}</g></g>
 <g class="star">${repeatArt(18,i=>shine(455+i*83%436,21+i*67%267,.46+i%3*.34,i%2?'#fff2ca':'#c7fcff'))}</g></g></svg>`)

const title=spotlights[focus][1]
const trial='https://game.anan666.cn/'+spotlights[focus][0]+'/'
const md=`<div align="center">

${picture('profile/day.svg','profile/dusk.svg','Prologue · Anan Island · '+edition+' in '+label)}

**[Repositories](${base}?tab=repositories) · [Studio](#user-content-01-studio) · [Galaxy](#user-content-02-activity) · [Islands](#user-content-03-collection) · [Miso](#user-content-miso)**

<a href="${trial}">${pair('dialogue','Hi, I’m Anan. '+bio+' '+speech[focus].join(' '))}</a>

**[Try ${title} ↗](${trial})** · [View source](${base}/${spotlights[focus][0]})

${portals}

</div>

<details>
<summary><strong>About me · Character card · Level ${level}</strong></summary>

${pair('passport','Anan · '+cardNo+' · '+rarity+' · Level '+level+' · '+xp+' XP')}

I like the moment a digital object starts to feel familiar. A fan should coast after you cut the power. A keyboard should remember which keys you’ve tested. Many of my projects fit in one HTML file, so you can open one, change a few lines and see what happens.

<a href="./profile/wordmark.svg"><img width="185" alt="Anan Island · Web maker" src="./profile/crest.svg"></a> <a href="./profile/flag.svg"><img width="50" src="./profile/flag.svg" alt="Island flag"></a>

${pair('market','Miso’s shop · HTML, CSS, JavaScript, PHP, SQLite, Python, Git and Shell')}

${pair('tree','Skill tree · Interface, data and automation')}

<img src="./assets/toolbox.svg" width="210" alt="HTML, CSS, JavaScript, PHP, SQLite">

</details>

${titles[0]}

${features[focus]}

<details>
<summary><strong>Inside the studio · Three more demos and four design stories</strong></summary>

<a href="${trial}">${pair('room','A pixel studio with a keyboard, clock, fan and air conditioner. The gold spark marks '+title+'.')}</a>

<sub>${label} · ${skyState} · Follow the gold spark to try ${title}.</sub>

${features.filter((s,i)=>s&&i!==focus).join('\n\n')}

#### Behind the desk

${stories}

</details>

<details>
<summary><strong>Project gallery · ${pinned.length} pinned · ${slugs.length} illustrated covers</strong></summary>

#### Pinned on GitHub

${pinArt}

#### More from my workbench

${exhibits}

${catalog}

**[All repositories →](${base}?tab=repositories)**

</details>

**From the archive** · [${pretty[discovery.name]||discovery.name.replaceAll('-',' ')} ↗](${base}/${discovery.name})

${titles[1]}

${pair('galaxy','Contribution Galaxy · '+observedStars+' active days in '+year+' · Languages by project count · '+dimensions.map(([s,n])=>s+' '+n).join(', '))}

<sub>One star per recorded day in ${year}. Brighter stars mean more contributions. Each planet counts projects using that language.${sampled===repos.length?'':' Language data covers '+sampled+' of '+repos.length+' projects.'}</sub>

<details>
<summary><strong>Monthly report · ${monthLabel} · ${monthlyTotal} contributions</strong></summary>

${pair('calendar',reportMonth)}

**${reportMonth}.** ${bestDay?'The busiest day was '+bestDay[0]+' with '+bestDay[1]+' contribution'+(bestDay[1]===1?'':'s')+'.':'No active day recorded yet.'}

${born.length?'New this month · '+born.map(projectLink).join(' · '):'No new public projects this month.'}

<sub>Highlighted days have contributions. A question mark means a date is missing. All dates follow UTC.</sub>

${pair('city',year+' contribution city. Each building represents one month.')}

${pair('quests',quests.map(([name,v,n])=>name+' · '+(v==null?'unavailable':Math.min(v,n)+' of '+n)).join(' / '))}

**Daily quests** · ${done} of 3 complete

</details>

<details>
<summary><strong>Project timeline · ${repos.length} repositories and latest pushes</strong></summary>

${pair('journey','Joined GitHub and selected repository creation dates')}

#### Recently pushed

${recent}

| Project | Created | Last push |
| :--- | :--- | :--- |
${timelines}

<sub>Dates are in UTC. Forks and this profile are excluded.</sub>

</details>

<details>
<summary><strong>Activity · Language radar, annual reports and contribution snake</strong></summary>

${picture('profile/day-stats.svg','profile/dusk-stats.svg','Projects, stars, languages and 30-day contributions')}

${radar}

#### Year in review

${years}

| Days on GitHub | Current streak | ${complete?'Longest streak':'Longest observed streak'} |
| :---: | :---: | :---: |
| **${age}** | **${run}** | **${longest}** |

<sub>Joined Aug 3, 2025. Streaks include today if active.</sub>

${picture('profile/snake.svg','profile/night.svg','Contribution snake')}

</details>

${titles[2]}

${pair('flight','A plane takes off from Anan Island and flies over the project islands.')}

<details>
<summary><strong>Island map and passport · ${slugs.length} stamps</strong></summary>

${pair('atlas',year+' projects grouped by the quarter each repository was created')}

${mapLinks||'The first island is waiting for a new project.'}

<sub>Grouped by creation date in ${year} UTC. Forks and this profile are excluded.</sub>

${pair('stamps','Anan Island passport · '+slugs.map(s=>pretty[s]||s.replaceAll('-',' ')).join(', '))}

[Explore the projects ↑](#user-content-01-studio) · [Open the passport](./profile/stamps.svg)

</details>

<details>
<summary><strong>Achievement tower · Floor ${Math.floor(xp/50)} · ${unlocked.length} of ${specimens.length} badges${celebrate?' · Fireworks tonight!':''}</strong></summary>

${pair('tower','Achievement tower · '+xp+' XP · '+(50-xp%50)+' XP to the next floor')}

Every 50 XP lights a floor. Fireworks appear for seven days after I cross a 100 XP milestone.

${pair('progress',progress.map(([name,v,n,left])=>name+' · '+v+' of '+n+' · '+left).join(' / '))}

${pair('badges','Personal milestones · '+repos.length+' projects · '+stars+' stars · '+longest+' streak days')}

${pair('album','Milestone album · '+unlocked.map(s=>s[0]).join(', '))}

**Unlocked** · ${unlocked.map(s=>s[0]).join(' · ')||'Just getting started'}

</details>

<a name="miso"></a>&nbsp;

${divider}

<img width="230" src="./profile/house-title.svg" alt="06 Miso’s Home">

${pair('home','Miso’s home · '+label+' garden and aquarium · Miso is '+scene)}

${pair('diary','Miso’s diary · '+local+' · '+diary.join(' '))}${hat?'\n\n**'+event+'** · Miso is wearing the '+hat[0].toLowerCase()+' today.':''}

<details>
<summary><strong>Meet Miso · ${companion} · Level ${level}</strong></summary>

${pair('forms','Sprout at 0 XP, Sailor at 100, Winged at 300, Crowned at 700')}

[Miso’s island emblem](./profile/miso.svg) · Special outfits appear at New Year, Lunar New Year, Christmas and on my GitHub anniversary.

Each contribution on the public calendar earns 1 XP. Every 100 XP adds a level. My cat picks up speed when I’m active.

**Equipped** · ${(stage===3?costume.slice(1):costume).join(' · ')}

${gear.map((item,i)=>'- '+(stage>=i?'✓':'◇')+' **Lv. '+(1+gates[i]/100)+'** · '+item).join('\n')}

**${xp} XP** · ${stage===3?'All four forms unlocked.':(gates[stage+1]-xp)+' XP until '+formNames[stage+1]+' Cat.'}${complete?'':' Calendar coverage is partial.'}

</details>

${titles[3]}

<a href="${blog}/gallery"><img width="100%" alt="Illustrations from my gallery" src="./profile/reel.svg"></a>

**[Full gallery ↗](${blog}/gallery)** · [Daily wallpaper ↗](https://raw.githubusercontent.com/Anan-up/Anan-up/main/assets/gallery/sky${wall}.webp)

<details>
<summary><strong>Today’s wallpaper and recent blog posts</strong></summary>

<a href="https://raw.githubusercontent.com/Anan-up/Anan-up/main/assets/gallery/sky${wall}.webp"><img width="100%" src="./assets/gallery/sky${wall}.webp" alt="Daily gallery selection"></a>

<!-- posts -->
${posts}
<!-- posts -->

[Visit my blog ↗](${blog}/posts)

</details>

<details>
<summary>✧ There’s a folded note under the keyboard…</summary>

#### 08 · Secret room · The underwater observatory

${pair('reef','A whale swims above luminous corals and drifting jellyfish.')}

${pair('secret','A diving cat guards a treasure chest beneath the window.')}

<details>
<summary><strong>Open the treasure chest and follow the paw prints</strong></summary>

<img width="100%" src="./assets/gallery/sky${secret}.webp" alt="A hidden illustration from my gallery">

<a href="./profile/find-${found}.svg"><img width="320" src="./profile/find-${found}.svg" alt="${finds[found]} · Reef collection · ${found+1} of 9"></a>

[Save today’s badge ↗](https://raw.githubusercontent.com/Anan-up/Anan-up/main/profile/find-${found}.svg) · The chest holds a new pair each day.

#### Beyond the chest · Follow the paw prints

${pair('pool','A shooting star crosses the wishing pool in a crystal cave.')}

**At the wishing pool** · ${wish}

${rareFind}

${pair('fortune',luck+' · '+hint+' Lucky charm · '+charm)}

</details>

</details>

<div align="center">

<img width="100%" alt="Ending credits · Anan, Miso and you. Thanks for visiting!" src="./profile/credits.svg">

*“${quote}”*

<a href="${blog}/guestbook">${pair('guestbook','Sign my guestbook')}</a>

![Profile views](https://komarev.com/ghpvc/?username=Anan-up&label=Profile+views&color=5279a7&style=flat-square)

<sub>${companion} · ${pet} · ${recentWeek} contributions in 7 days</sub>

</div>

${pair('shore',companion+' at the shore · See you by the sea!')}
`
write('README.md',md)
