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
const pick=[0,2,7,3,6,40,43,65].filter(x=>x!==light&&x!==dark).sort((a,b)=>Math.sin(artDay*31+a*73)-Math.sin(artDay*31+b*73)).slice(0,4)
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
function panel(name,w,h,body){
 write('profile/'+name+'.svg',`<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 ${w} ${h}">${defs}<defs><linearGradient id="glass" x2=".35" y2="1"><stop stop-color="white" stop-opacity=".17"/><stop offset=".52" stop-color="#bbecff" stop-opacity=".03"/><stop offset="1" stop-color="#65b9ff" stop-opacity=".15"/></linearGradient></defs><rect width="${w}" height="${h}" rx="24" fill="url(#ocean)"/><rect x="7" y="7" width="${w-14}" height="${h-14}" rx="19" fill="url(#glass)" stroke="#bcf5ff" stroke-opacity=".3"/>${body}</svg>`)
}
const bubbles=(count,w,h)=>Array.from({length:count},(_,i)=>`<g transform="translate(${(i*131+11)%w} ${(i*59+28)%h})"><g opacity=".5"><circle r="${4+i%7}" stroke="white" stroke-width="1.5" fill="#70ddff" fill-opacity=".13"/><circle cx="-2" cy="-2" r="1.4" fill="white"/><animateTransform attributeName="transform" type="translate" from="0 45" to="8 -84" dur="${6+i%6}s" begin="-${i*2.3}s" repeatCount="indefinite"/><animate attributeName="opacity" values="0;.75;.5;0" dur="${6+i%6}s" begin="-${i*2.3}s" repeatCount="indefinite"/></g></g>`).join('')
const ripples=(x,y)=>[0,2,4].map(i=>`<ellipse cx="${x}" cy="${y}" rx="8" ry="2" fill="none" stroke="#aeeeff" stroke-width="1.5"><animate attributeName="rx" values="5;110" dur="6s" begin="-${i}s" repeatCount="indefinite"/><animate attributeName="ry" values="1;14" dur="6s" begin="-${i}s" repeatCount="indefinite"/><animate attributeName="opacity" values=".8;0" dur="6s" begin="-${i}s" repeatCount="indefinite"/></ellipse>`).join('')

const quotes=['A little motion makes a button feel alive.','Start with one useful button.','Leave room for a little play.','Every quiet detail gets its turn.','A good tool feels familiar on the first click.','Build the tiny thing you wish existed.','The best part of a prototype is pressing play.']
const quote=quotes[artDay%quotes.length]
const season=Math.floor(((now.getUTCMonth()+1)%12)/3)
const [label,accent]=[['Winter','a7e6ff'],['Spring','ffcada'],['Summer','83f1de'],['Autumn','ffcc89']][season]
const mark=`<g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M50 7C42 23 15 48 15 65a35 35 0 1 0 70 0C85 48 58 23 50 7Z" fill="#0a2a4d" stroke="#8cdefd" stroke-width="3"/><path d="M28 76L50 29l22 47" stroke="#fff" stroke-width="7"/><path d="M20 65Q36 54 50 64T80 63" stroke="#53e0f7" stroke-width="6"/><path d="M78 8Q78 20 68 20Q78 20 78 32Q78 20 88 20Q78 20 78 8" fill="#ffe2aa"/></g>`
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

const gold='#ffdb96',ice='#a0eaff'
const anniversary=local.endsWith('08-03')
const event=anniversary?'GitHub Day':festive
const recentWeek=days.slice(-7).reduce((n,d)=>n+d[1],0)
const pet=recentWeek>=10?'Sprinting':recentWeek?'Exploring':'Resting'
const xp=all.reduce((s,d)=>s+d[1],0)
const level=1+Math.floor(xp/100)
const ordered=[...repos].sort((a,b)=>a.created_at.localeCompare(b.created_at))
const discovery=[...repos].sort((a,b)=>a.name.localeCompare(b.name))[artDay%repos.length]
const wall=[0,3,7,40,2,6,65,43][artDay%8]
const trail=[[joined,'Joined GitHub'],...[ordered[0],ordered[Math.floor(ordered.length/2)],ordered.at(-1)].filter((r,i,a)=>r&&a.indexOf(r)===i).map(r=>[r.created_at.slice(0,10),r.name.replaceAll('-',' ')])]
panel('journey',800,284,textAt(40,46,'ADVENTURE LOG   /   PUBLIC PROJECTS',20,gold,'start')+'<path stroke="#91eaff" stroke-width="2" d="M48 90V'+(90+48*(trail.length-1))+'"/>'+trail.map(([date,name],i)=>`<g transform="translate(48 ${90+i*48})"><path d="M0-10L9 0 0 10-9 0Z" fill="url(#gem)"/>${textAt(28,7,date,21,ice,'start')}${textAt(213,7,escape(name),Math.min(23,735/name.length),'white','start')}</g>`).join(''))
const drawings=[
'<rect x="-77" y="-36" width="154" height="83" rx="11"/>'+Array.from({length:18},(_,i)=>'<rect x="'+(-65+i%6*22)+'" y="'+(-25+Math.floor(i/6)*18)+'" width="13" height="10" rx="2"/>').join('')+'<path d="M-34 35h68"/>',
'<circle r="57"/><circle r="49" stroke-dasharray="2 23.65"/><path d="M0-32V0L29 16M-21-67h42"/>',
'<path d="M-28 65h56M0 46v19"/><g transform="translate(0 -9)"><circle r="55"/>'+[0,120,240].map(a=>'<path transform="rotate('+a+')" d="M0 0Q-44-52 5-43Q39-38 0 0" fill="currentColor"/>').join('')+'<circle r="6" fill="white"/></g>',
'<rect x="-73" y="-45" width="146" height="65" rx="13"/><path d="M-72-2H72M41-25h13M-49 34q0 23-19 23M0 34v29M49 34q0 23 19 23"/>']
function cover(i,title){
 const color=['#93f5eb','#ffd79c','#f7b5da','#b7ceff'][i]
 panel('cover-'+i,440,230,`<circle cx="220" cy="98" r="87" stroke="${color}" stroke-opacity=".4" fill="${color}" fill-opacity=".09" stroke-dasharray="2 6"/>${textAt(26,38,'0'+(i+1),21,color,'start')}<g transform="translate(220 96)" stroke="${color}" color="${color}" fill="none" stroke-linecap="round" stroke-width="4">${drawings[i]}</g>${textAt(220,209,title,26,'white')}`)
}
write('profile/divider.svg',`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 880 32">${[0,1].map(i=>`<path d="M0 16${'q55 -19 110 0t110 0'.repeat(5)}" fill="none" stroke="${i?'#79b3da':'#80dcd4'}" stroke-width="2" opacity=".72"><animateTransform attributeName="transform" type="translate" from="-220 0" to="0 0" dur="${8+i*5}s" repeatCount="indefinite"/></path>`).join('')}<path d="M440 1l10 15-10 15-10-15Z" fill="#efbb77"/></svg>`)
const divider='<img width="100%" alt="" src="./profile/divider.svg">'
function weather(mode){
 const night=mode==='dusk'
 const shape=night?'<path d="M0 0L122-60L3 4Z" fill="white"/><circle r="3" fill="white"/>':'<path d="M0 0Q-14-8-6-17L-2-14L0-19Q11-10 0 0" fill="#ffd4e3"><animateTransform attributeName="transform" type="rotate" from="0" to="360" dur="7s" repeatCount="indefinite"/></path>'
 return Array.from({length:night?3:12},(_,i)=>`<g transform="translate(${night?510+i*214:50+i*76} 0)"><g opacity=".84">${shape}<animateTransform attributeName="transform" type="translate" values="${night?'0 -20;-540 260;-540 260':'0 -30;35 155;-20 362'}" keyTimes="${night?'0;.15;1':'0;.5;1'}" begin="-${i*3}s" dur="${night?10:11+i%5}s" repeatCount="indefinite"/><animate attributeName="opacity" values="0;.9;0;0" keyTimes="${night?'0;.05;.15;1':'0;.25;.99;1'}" dur="${night?10:11+i%5}s" begin="-${i*3}s" repeatCount="indefinite"/></g></g>`).join('')+(event?[0,1,2].map(i=>`<g transform="translate(${145+i*330} ${110-i%2*47})" stroke="#ffdc97" stroke-width="4">${Array.from({length:12},(_,j)=>`<path transform="rotate(${30*j})" d="M0-22V-44"/>`).join('')}<animate attributeName="opacity" values="0;1;0;0" begin="-${i}s" dur="4s" repeatCount="indefinite"/></g>`).join(''):'')
}

const rings=[60,76,86].map((r,i)=>`<circle cx="120" cy="116" r="${r}" fill="none" stroke="${i===1?gold:ice}" stroke-dasharray="${i===0?'1 0':i===1?'4 11':'60 30'}" opacity=".65"><animateTransform attributeName="transform" type="rotate" from="0 120 116" to="${i===1?-360:360} 120 116" dur="${36+i*20}s" repeatCount="indefinite"/></circle>`).join('')
panel('passport',800,292,`${rings}<g transform="translate(70 63)">${mark}</g>${ripples(120,190)}
${textAt(238,52,'ANAN   /   WEB MAKER',21,gold,'start')}${textAt(236,107,greeting+', traveler!',40,'white','start')}
${textAt(238,148,'Class  ·  Builder      Element  ·  Water',23,ice,'start')}
${textAt(238,191,'Joined Aug 2025    /    '+(dayTime?'Day':'Night')+' shift · UTC+8',20,'#e4f3ff','start',400)}
${textAt(44,255,"LV. "+level,26,gold,"start")}<rect x="156" y="240" width="320" height="12" rx="6" fill="#092544"/><rect x="156" y="240" width="${xp%100*3.2}" height="12" rx="6" fill="url(#gem)"/>${textAt(510,254,xp+" XP  /  "+(100-xp%100)+" to level up",19,ice,"start")}<path d="M735 38l9 15-9 15-9-15Z" fill="url(#gem)"/>${bubbles(3,80,40)}`)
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
const radar=dimensions.length>=3?'<img width="100%" src="./profile/radar.svg" alt="Repository counts by language">\n\n'+dimensions.map(([l,n])=>l+' '+n).join(' · ')+'  \nA repository may use more than one language.':'Language coverage is temporarily unavailable.'
const badges=[[repos.length,'Projects','M0 -19v38M-19 0h38M-13 -13l26 26M13 -13l-26 26'],[stars,'Stars','M0 -24L6 -7L23 -7L10 4L14 21L0 11L-14 21L-10 4L-23 -7L-6 -7Z'],[longest,'Streak days','M-14 -5L0 -23L14 -5L0 21Z']]
panel('badges',780,218,badges.map(([n,name,path],i)=>`<g transform="translate(${130+260*i} 71)">
 <path d="M-26 18L-37 59L0 45L37 59L26 18" fill="#2d75ad"/>
 <path d="M0 -51L44 -25V25L0 51L-44 25V-25Z" fill="url(#gem)" stroke="${gold}" stroke-width="2"/>
 <path d="M0 -51V51L-44 25V-25Z" fill="#0667a5" opacity=".38"/>
 <path d="M0 -38L33 -19V19L0 38L-33 19V-19Z" fill="#0c3358"/>
 <path d="${path}" stroke="${gold}" fill="${i?gold:'none'}" stroke-width="3"/>
 ${textAt(0,94,n,33,'#fff')}${textAt(0,122,name,21,ice)}</g>`).join(''))
function thumbnail(n){
 const path='assets/gallery/sky'+n+'.webp'
 try{return execFileSync('python3',['-c','import sys; from PIL import Image; im=Image.open(sys.argv[1]); im.thumbnail((560,360)); im.save(sys.stdout.buffer,"WEBP",quality=82)',path],{timeout:5000,stdio:['ignore','pipe','ignore']}).toString('base64')}
 catch{return fs.readFileSync(path).toString('base64')}
}
const reel=pick.map((n,i)=>`<image x="${i*320}" y="0" width="310" height="180" preserveAspectRatio="xMidYMid slice" xlink:href="data:image/webp;base64,${thumbnail(n)}"/>`).join('')
write('profile/reel.svg',`<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 950 180"><defs><g id="strip">${reel}</g><clipPath id="mask"><rect width="950" height="180" rx="18"/></clipPath></defs><g clip-path="url(#mask)"><g><use xlink:href="#strip"/><use xlink:href="#strip" x="1280"/><animateTransform attributeName="transform" type="translate" values="0 0;-1280 0" dur="52s" repeatCount="indefinite"/></g></g></svg>`)
panel('guestbook',800,132,`${bubbles(5,780,120)}<g transform="translate(39 37)" stroke="${gold}" stroke-width="4" fill="none"><rect width="82" height="56" rx="6"/><path d="M2 4l39 29L80 4M3 52l26-26M79 52L53 26"/></g>
 ${textAt(158,60,'Sign my guestbook',34,'white','start')}${textAt(159,94,'What should I build next?',22,ice,'start',400)}
 <path d="M705 66h48m-20-20 20 20-20 20" stroke="${gold}" stroke-width="4" fill="none" stroke-linecap="round"/>`)
const sprite=['..........b....b.','..........bb..bb.','b.........bbbbbb.','bb.......bwwwwwwb','.b.......bwbwwbwb','.bbbbbbbbbwwppwwb','..bwwwwwbbbbbbbb.','..bwwwwwwwccccb..','..bwwwwwwwwwwb...','..bbbbbbbbbbbb...']
const cat=sprite.map((row,y)=>[...row].map((c,x)=>c==='.'?'':`<rect x="${x}" y="${y}" width="1" height="1" fill="${({b:'#173655',w:'#f7fcff',p:'#ff91a6',c:'#4ec7ed'})[c]}"/>`).join('')).join('')
const paws=[3,6,10,13].map((x,i)=>`<path fill="#173655" d="M${x} 10h2v2h-2Z"><animateTransform attributeName="transform" type="translate" values="-1 0;0 -1;1 0;0 0" calcMode="discrete" begin="${i%2?'-.3s':'0s'}" dur=".6s" repeatCount="indefinite"/></path>`).join('')
write('profile/shore.svg',`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 76"><path fill="#70cff3" opacity=".4" d="M0 63Q100 48 200 63T400 63T600 63T800 63V76H0Z"/><path stroke="#67ccef" d="M0 61H800"/><g><animateTransform attributeName="transform" type="translate" values="${recentWeek?'6 12;726 12;726 12;6 12;6 12':'366 12;366 14;366 14;366 12;366 12'}" keyTimes="0;.48;.5;.98;1" dur="${recentWeek>=10?15:28}s" repeatCount="indefinite"/><g transform="scale(4)" shape-rendering="crispEdges"><g><animateTransform attributeName="transform" type="translate" values="0 0;17 0;0 0" calcMode="discrete" keyTimes="0;.49;.99" dur="${recentWeek>=10?15:28}s" repeatCount="indefinite"/><g><animateTransform attributeName="transform" type="scale" values="1 1;-1 1;1 1" calcMode="discrete" keyTimes="0;.49;.99" dur="${recentWeek>=10?15:28}s" repeatCount="indefinite"/>${cat}${recentWeek?paws:''}</g></g></g></g></svg>`)

for(const [mode,id] of [['day',light],['dusk',dark]]){
 const [a,b,c]=festive==='Christmas'?['0d2835','195344','ffdb97']:festive?['5f1729','a53742','ffdb82']:palette(id)
 const stars=Array.from({length:16},(_,i)=>`<g transform="translate(${(i*137+17)%870} ${10+(i*53)%103})"><path fill="#${c}" d="M0 -5 Q0 0 4 0 Q0 0 0 5 Q0 0 -4 0 Q0 0 0 -5"><animate attributeName="opacity" values=".15;1;.15" dur="${3+i%4}s" begin="-${i*.6}s" repeatCount="indefinite"/></path><animateTransform attributeName="transform" type="translate" additive="sum" values="0 0;3 -7;0 0" dur="${5+i%6}s" repeatCount="indefinite"/></g>`).join('')
 const waves=[85,96,106].map((y,i)=>`<path fill="#${c}" opacity=".${i+1}" d="M0 ${y} q110 -22 220 0 t220 0 220 0 220 0 220 0 220 0 v70 H0Z"><animateTransform attributeName="transform" type="translate" from="-440 0" to="0 0" dur="${13+i*6}s" repeatCount="indefinite"/></path>`).join('')
 const art=fs.readFileSync('assets/gallery/sky'+id+'.webp').toString('base64')
 const hue=season===0?c:accent
 const flecks=Array.from({length:23},(_,i)=>{
 const x=(i*113+31)%950,y=(i*197+12)%320
 const dot=[`<path d="M-4 0H4M0 -4V4M-3 -3L3 3M-3 3L3 -3" stroke="white"/>`,`<path d="M0 0Q-9 -7 1 -12Q10 -7 0 0Z" fill="#ffcedd"/>`,`<circle r="5" stroke="#c0fcff" fill="none" stroke-width="1.5"/>`,`<path d="M0 0Q-4 -9 9 -10Q12 0 0 0Z" fill="#ffbe71"/>`][season]
 return `<g transform="translate(${x} ${y})"><g opacity=".6">${dot}<animateTransform attributeName="transform" type="translate" values="0 0;12 ${season===2?-26:28};0 0" dur="${7+i%6}s" begin="-${i}s" repeatCount="indefinite"/><animate attributeName="opacity" values=".15;.85;.15" dur="${4+i%5}s" begin="-${i}s" repeatCount="indefinite"/></g></g>`
 }).join('')
 const head=`<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 960 500">
 <defs><clipPath id="rim"><rect width="960" height="500" rx="28"/></clipPath>
 <linearGradient id="veil" x2="0" y2="1"><stop stop-color="#${a}" stop-opacity="0"/><stop offset=".5" stop-color="#${a}" stop-opacity=".05"/><stop offset=".84" stop-color="#081d34" stop-opacity=".91"/><stop offset="1" stop-color="#07192d"/></linearGradient>
 <linearGradient id="glint"><stop stop-color="white" stop-opacity="0"/><stop offset=".5" stop-color="white" stop-opacity=".18"/><stop offset="1" stop-color="white" stop-opacity="0"/></linearGradient></defs>
 <g clip-path="url(#rim)"><rect width="960" height="500" fill="#${a}"/><image width="960" height="500" preserveAspectRatio="xMidYMid slice" xlink:href="data:image/webp;base64,${art}"/>
 <rect width="960" height="500" fill="url(#veil)"/>${weather(mode)}${flecks}${bubbles(14,960,340)}${ripples(730,457)}
 <g transform="translate(60 294)">${stars}</g>
 <g transform="translate(42 333) scale(.94)">${mark}</g>
 <g font-family="Verdana,Arial,sans-serif"><text x="156" y="394" fill="white" font-size="69" font-weight="bold" letter-spacing="-3">Anan</text>
 <text x="160" y="430" fill="#def3ff" font-size="22">Tiny tools, playful web experiments.</text>
 <circle cx="692" cy="391" r="6" fill="#${hue}"/><text x="702" y="399" font-size="18" font-weight="bold" fill="#${hue}" letter-spacing="1">${(event||label).toUpperCase()}</text></g>
 <g transform="translate(0 376)">${waves.replaceAll(c,hue)}</g>
 <path fill="url(#glint)" d="M-200 0H0L-220 500H-420Z"><animateTransform attributeName="transform" type="translate" values="0 0;1400 0;1400 0" keyTimes="0;.38;1" dur="14s" repeatCount="indefinite"/></path></g></svg>`

 write('profile/'+mode+'.svg',head)
 write('profile/'+mode+'-stats.svg',(svg+'</svg>').replaceAll('152942',a).replaceAll('254b72',b).replaceAll('ffda96',c).replaceAll('cfe6ff','f1f6ff'))
 write('profile/'+mode+'-wave.svg',`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 880 55"><g transform="translate(0,-63)">${waves.replaceAll(c,b)}</g></svg>`)
}
function picture(src,night,alt){
 return `<picture><source media="(prefers-color-scheme: dark)" srcset="./${night}"><img width="100%" src="./${src}" alt="${alt}"></picture>`
}
const recent=repos.sort((a,b)=>b.pushed_at.localeCompare(a.pushed_at)).slice(0,3).map(r=>'- '+r.pushed_at.slice(0,10)+'　['+r.name+']('+base+'/'+r.name+')').join('\n')
 const names=['Keyboard Test','24-Hour Clock','Small Fan','Mini Air Conditioner']
 const projects=['Keyboard-Test','24-hour-clock','Small-fan','Portable-mini-air-conditioner']
 function card(i){
 const repo=projects[i],demo='https://game.anan666.cn/'+repo+'/',title=names[i]
 const tag=['Keyboard events','Date API','JavaScript motion','Web Audio'][i]
 const intro=['Test each key and track your typing speed.','Switch between 12 and 24 hours.','Pick a speed and let the blades coast to a stop.','Set the temperature and follow the airflow.'][i]
 cover(i,title)
 return `<tr><td width="46%"><a href="${demo}"><img width="100%" src="./assets/demos/show${i}.gif" alt="${title} demo"></a></td><td width="54%"><a href="${base}/${repo}"><img width="100%" src="./profile/cover-${i}.svg" alt="${title}"></a><br><sub>${tag}</sub><p>${intro}</p><a href="${demo}"><b>Try it ↗</b></a> · <a href="${base}/${repo}">Code</a></td></tr>`
 }
 const md=`<div align="center">

${picture('profile/day.svg','profile/dusk.svg','Anan · Tiny tools and playful web experiments')}

**[Repositories](${base}?tab=repositories) · [Blog](${blog}/posts) · [Gallery](${blog}/gallery) · [Guestbook](${blog}/guestbook)**

</div>

<img width="100%" src="./profile/passport.svg" alt="Anan · Web maker · ${greeting}, traveler!">

<sub>Level ${level} · Each public calendar contribution earns 1 XP. Every 100 XP adds a level.</sub>

I turn everyday objects into things you can play with in a browser. My [desk fan](https://game.anan666.cn/Small-fan/) has three speeds, a moving head and just enough inertia to keep spinning after you switch it off.

Many of my projects fit in one HTML file. Open one, change a few lines and see what happens.

<img src="./assets/toolbox.svg" width="210" alt="HTML, CSS, JavaScript, PHP, SQLite">

${divider}

### Featured projects

<table>
${projects.map((_,i)=>card(i)).join('\n')}
</table>

**Daily pick · [${discovery.name.replaceAll("-"," ")} ↗](${base}/${discovery.name})**

### Project map

${catalog}

**[Browse all repositories →](${base}?tab=repositories)**

<img width="100%" src="./profile/badges.svg" alt="Personal milestones · ${repos.length} projects · ${stars} stars · ${longest} streak days">

### Adventure log

<img width="100%" src="./profile/journey.svg" alt="${trail.map(t=>t.join(" · ")).join(" / ")}">

<sub>Account creation and selected repository creation dates.</sub>

<details>
<summary><strong>✦ GitHub activity, language radar & annual report</strong></summary>

${picture('profile/day-stats.svg','profile/dusk-stats.svg','Projects, stars, languages and 30-day contributions')}

#### Language radar

${radar}

#### Year in review

${years}

| Days on GitHub | Current streak | ${complete?'Longest streak':'Longest observed streak'} |
| :---: | :---: | :---: |
| **${age}** | **${run}** | **${longest}** |

<sub>Joined Aug 3, 2025. Streaks use the public calendar through yesterday plus today if active. Project totals exclude forks and this profile.</sub>


</details>

${divider}

### ✦ Recently pushed

${recent}

### ✦ Latest posts

<!-- posts -->
${posts}
<!-- posts -->

<details>
<summary><strong>✦ Watch the contribution snake</strong></summary>

${picture('profile/snake.svg','profile/night.svg','Contribution snake')}

</details>

${divider}

### ✦ [Gallery ↗](${blog}/gallery)

[Daily wallpaper ↗](./assets/gallery/sky${wall}.webp) · ${local}

<a href="./assets/gallery/sky${wall}.webp"><img width="100%" src="./assets/gallery/sky${wall}.webp" alt="Daily gallery selection"></a>

<div align="center">

<a href="${blog}/gallery"><img width="100%" alt="Illustrations from my gallery" src="./profile/reel.svg"></a>

*“${quote}”*  
<sub>Daily note</sub>

<a href="${blog}/guestbook"><img width="100%" alt="Sign my guestbook" src="./profile/guestbook.svg"></a>

![Profile views](https://komarev.com/ghpvc/?username=Anan-up&label=Profile+views&color=5279a7&style=flat-square)

</div>

<p align="center"><sub>Pixel cat · ${pet} · ${recentWeek} contributions in 7 days</sub></p>

<img width="100%" src="./profile/shore.svg" alt="Pixel cat ${pet.toLowerCase()} along the shore">

${picture('profile/day-wave.svg','profile/dusk-wave.svg','')}
`
write('README.md',md)


