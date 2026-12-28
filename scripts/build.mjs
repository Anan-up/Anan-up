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
const lunar=new Intl.DateTimeFormat('en-u-ca-chinese',{month:'numeric',day:'numeric',timeZone:'UTC'}).formatToParts(now)
const part=k=>Number(lunar.find(x=>x.type===k)?.value)
const festive=(part('month')===1&&part('day')<=7)||(part('month')===12&&part('day')>=29)?'Lunar New Year':/^12-2[4-6]/.test(today.slice(5))?'Christmas':today.endsWith('01-01')?'New Year':''
const colors={40:['142844','385e91','ffd3dc'],43:['193750','565079','ffd69e'],65:['492b4c','92526c','ffd9cb'],0:['344960','876755','ffe0ad'],2:['173660','35699a','9fe9ff'],7:['502e42','945037','ffe2a0'],3:['103747','28616c','b4f8da'],6:['151d44','434886','cfc8ff']}
const light=[0,2,7,43,65][day%5],dark=[3,6,40][day%3]
const pick=[0,2,7,3,6,40,43,65].filter(x=>x!==light&&x!==dark).sort((a,b)=>Math.sin(day*31+a*73)-Math.sin(day*31+b*73)).slice(0,3)
const quotes=['A little motion makes a button feel alive.','Start with one useful button.','Leave room for a little play.','Every quiet detail gets its turn.','A good tool feels familiar on the first click.','Build the tiny thing you wish existed.','The best part of a prototype is pressing play.']
const quote=quotes[day%quotes.length]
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

for(const [mode,id] of [['day',light],['dusk',dark]]){
 const [a,b,c]=festive==='Christmas'?['0d2835','195344','ffdb97']:festive?['5f1729','a53742','ffdb82']:colors[id]
 const stars=Array.from({length:16},(_,i)=>`<g transform="translate(${(i*137+17)%870} ${10+(i*53)%103})"><path fill="#${c}" d="M0 -5 Q0 0 4 0 Q0 0 0 5 Q0 0 -4 0 Q0 0 0 -5"><animate attributeName="opacity" values=".15;1;.15" dur="${3+i%4}s" begin="-${i*.6}s" repeatCount="indefinite"/></path><animateTransform attributeName="transform" type="translate" additive="sum" values="0 0;3 -7;0 0" dur="${5+i%6}s" repeatCount="indefinite"/></g>`).join('')
 const waves=[85,96,106].map((y,i)=>`<path fill="#${c}" opacity=".${i+1}" d="M0 ${y} q110 -22 220 0 t220 0 220 0 220 0 220 0 220 0 v70 H0Z"><animateTransform attributeName="transform" type="translate" from="-440 0" to="0 0" dur="${13+i*6}s" repeatCount="indefinite"/></path>`).join('')
 const art=fs.readFileSync('assets/gallery/sky'+id+'.webp').toString('base64')
 const hue=festive?c:accent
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
 <rect width="960" height="500" fill="url(#veil)"/>${flecks}
 <g transform="translate(60 294)">${stars}</g>
 <g transform="translate(42 333) scale(.94)">${mark}</g>
 <g font-family="Verdana,Arial,sans-serif"><text x="156" y="394" fill="white" font-size="69" font-weight="bold" letter-spacing="-3">Anan</text>
 <text x="160" y="430" fill="#def3ff" font-size="22">Tiny tools, playful web experiments.</text>
 <circle cx="692" cy="391" r="6" fill="#${hue}"/><text x="702" y="399" font-size="18" font-weight="bold" fill="#${hue}" letter-spacing="2">${(festive||label).toUpperCase()}</text></g>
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
 return `<tr><td width="46%"><a href="${demo}"><img width="100%" src="./assets/demos/show${i}.gif" alt="${title} demo"></a></td><td width="54%"><b>${title}</b><br><sub>${tag}</sub><p>${intro}</p><a href="${demo}"><b>Try it ↗</b></a> · <a href="${base}/${repo}">Code</a></td></tr>`
 }
 const md=`<div align="center">

${picture('profile/day.svg','profile/dusk.svg','Anan · Tiny tools and playful web experiments')}

**[Repositories](${base}?tab=repositories) · [Blog](${blog}/posts) · [Gallery](${blog}/gallery) · [Guestbook](${blog}/guestbook)**

</div>

### Hi, I'm Anan.

I turn everyday objects into things you can play with in a browser. My [desk fan](https://game.anan666.cn/Small-fan/) has three speeds, a moving head and just enough inertia to keep spinning after you switch it off.

Many of my projects fit in one HTML file. Open one, change a few lines and see what happens.

<img src="./assets/toolbox.svg" width="210" alt="HTML, CSS, JavaScript, PHP, SQLite">

### Featured projects

<table>
${projects.map((_,i)=>card(i)).join('\n')}
</table>

[Message Board source](${base}/message-board)　·　**[Browse all repositories →](${base}?tab=repositories)**

<details>
<summary><strong>✦ GitHub activity & annual report</strong></summary>

${picture('profile/day-stats.svg','profile/dusk-stats.svg','Projects, stars, languages and 30-day contributions')}

#### Year in review

${years}

| Days on GitHub | Current streak | ${complete?'Longest streak':'Longest observed streak'} |
| :---: | :---: | :---: |
| **${age}** | **${run}** | **${longest}** |

<sub>Joined Aug 3, 2025. Streaks use the public calendar through yesterday plus today if active. Project totals exclude forks and this profile.</sub>

${[repos.length>=10?'🏆 10+ projects':'',stars>=10?'🏆 10+ stars':'',languages.length>=3?'🏆 3+ primary languages':''].filter(Boolean).join('　 · 　')}

</details>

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

### ✦ [Gallery ↗](${blog}/gallery)

<div align="center">

${pick.map(id=>`<a href="${blog}/gallery"><img src="./assets/gallery/sky${id}.webp" width="32%" alt="Gallery · ${id}"></a>`).join(' ')}

*${quote}*

**[Sign my guestbook →](${blog}/guestbook)**

![Profile views](https://komarev.com/ghpvc/?username=Anan-up&label=Profile+views&color=5279a7&style=flat-square)

</div>

${picture('profile/day-wave.svg','profile/dusk-wave.svg','')}
`
write('README.md',md)


