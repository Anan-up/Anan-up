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
write('profile/activity.svg',svg+'</svg>')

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
const colors={0:['344960','876755','ffe0ad'],2:['173660','35699a','9fe9ff'],7:['502e42','945037','ffe2a0'],3:['103747','28616c','b4f8da'],6:['151d44','434886','cfc8ff']}
const light=[0,2,7][day%3],dark=[3,6][day%2]
const pick=[0,2,7,3,6].filter(x=>x!==light&&x!==dark).sort(()=>Math.random()-.5)
const quotes=[['A little motion makes a button feel alive.','一点动效，就能让按钮鲜活起来。'],['Start with one useful button.','从一个好用的按钮开始。'],['Leave room for a little play.','给好奇心留点空间。'],['Every quiet detail gets its turn.','小细节也有发光的时候。'],['A good tool feels familiar on the first click.','好工具，第一次点击就能上手。'],['Build the tiny thing you wish existed.','把想要的小工具做出来。'],['The best part of a prototype is pressing play.','做原型最有趣的一刻，是按下运行键。']]
const quote=quotes[day%quotes.length]
for(const [mode,id] of [['day',light],['dusk',dark]]){
 const [a,b,c]=festive==='Christmas'?['0d2835','195344','ffdb97']:festive?['5f1729','a53742','ffdb82']:colors[id]
 const stars=Array.from({length:32},(_,i)=>`<g transform="translate(${(i*137+17)%870} ${10+(i*53)%103})"><path fill="#${c}" d="M0 -5 Q0 0 4 0 Q0 0 0 5 Q0 0 -4 0 Q0 0 0 -5"><animate attributeName="opacity" values=".15;1;.15" dur="${3+i%4}s" begin="-${i*.6}s" repeatCount="indefinite"/></path><animateTransform attributeName="transform" type="translate" additive="sum" values="0 0;3 -7;0 0" dur="${5+i%6}s" repeatCount="indefinite"/></g>`).join('')
 const waves=[85,96,106].map((y,i)=>`<path fill="#${c}" opacity=".${i+1}" d="M0 ${y} q110 -22 220 0 t220 0 220 0 220 0 220 0 220 0 v70 H0Z"><animateTransform attributeName="transform" type="translate" from="-440 0" to="0 0" dur="${13+i*6}s" repeatCount="indefinite"/></path>`).join('')
 const head=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 880 124"><defs><linearGradient id="g"><stop stop-color="#${a}"/><stop offset="1" stop-color="#${b}"/></linearGradient><clipPath id="type"><rect x="280" y="12" width="320" height="54"><animate attributeName="width" values="0;320;320" keyTimes="0;0.32;1" dur="7s" repeatCount="indefinite"/></rect></clipPath></defs><rect width="880" height="124" fill="url(#g)"/>${stars}${waves}<g text-anchor="middle" font-family="Verdana,sans-serif"><text clip-path="url(#type)" x="440" y="54" fill="white" font-size="36" font-weight="bold">Hi, I’m Anan!</text><text x="440" y="82" fill="#${c}" letter-spacing="3" font-size="14">${(festive||'Tiny tools · playful web').toUpperCase()}</text></g></svg>`
 write('profile/'+mode+'.svg',head)
 write('profile/'+mode+'-stats.svg',(svg+'</svg>').replaceAll('152942',a).replaceAll('254b72',b).replaceAll('ffda96',c).replaceAll('cfe6ff','f1f6ff'))
 write('profile/'+mode+'-wave.svg',`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 880 55"><g transform="translate(0,-63)">${waves.replaceAll(c,b)}</g></svg>`)
}
function picture(src,night,alt){
 return `<picture><source media="(prefers-color-scheme: dark)" srcset="./${night}"><img width="100%" src="./${src}" alt="${alt}"></picture>`
}
const recent=repos.sort((a,b)=>b.pushed_at.localeCompare(a.pushed_at)).slice(0,3).map(r=>'- '+r.pushed_at.slice(0,10)+'　['+r.name+']('+base+'/'+r.name+')').join('\n')
for(const zh of [false,true]){
 const t=(en,cn)=>zh?cn:en
 const names=['Keyboard Test','24-Hour Clock','Small Fan','Mini Air Conditioner']
 const projects=['Keyboard-Test','24-hour-clock','Small-fan','Portable-mini-air-conditioner']
 function card(i){
 const repo=projects[i],demo='https://game.anan666.cn/'+repo+'/',title=t(names[i],['键盘测试','网页时钟','桌面风扇','便携空调'][i])
 return `<td align="center" width="50%" valign="top"><h3>${title}</h3><a href="${demo}"><img width="${i<2?96:53}%" src="./demo${i}.webp" alt="${title}"></a><p><a href="${demo}"><b>${t('Try it','在线体验')} ↗</b></a>　·　<a href="${base}/${repo}">${t('Source','源码')}</a></p></td>`
 }
 const md=`<div align="center">

${zh?'[English]('+base+') · **简体中文**':'**English** · [简体中文](./README.zh-CN.md)'}

${picture('sky'+light+'.webp','sky'+dark+'.webp','Anan · Gallery')}
${picture('profile/day.svg','profile/dusk.svg','Hi, I’m Anan!')}

**[${t('Repositories','全部仓库')}](${base}?tab=repositories)　·　[${t('Blog','博客')}](${blog}/posts)　·　[${t('Gallery','照片墙')}](${blog}/gallery)　·　[${t('Guestbook','留言板')}](${blog}/guestbook)**

*${quote[Number(zh)]}*

</div>

### ✦ ${t('About me','关于我')}

${t('I build small web tools and recreate everyday objects in the browser. Try the fan and watch the blades coast to a stop.','我是 Anan，喜欢做轻巧的网页工具，也喜欢把日常物件搬进浏览器。试试关掉小风扇，看扇叶慢慢停下来。')}

${t('Tech stack','技术栈')}　 <img src="./toolbox.svg" width="244" alt="HTML, CSS, JavaScript, PHP, SQLite">

### ✦ ${t('Featured projects','精选项目')}

<table>
<tr>${card(0)}${card(1)}</tr>
<tr>${card(2)}${card(3)}</tr>
</table>

[${t('Message Board source','留言板源码')}](${base}/message-board)　·　**[${t('Browse all repositories','浏览全部仓库')} →](${base}?tab=repositories)**

### ✦ ${t('GitHub activity','GitHub 活跃度')}

${picture('profile/day-stats.svg','profile/dusk-stats.svg',t('Projects, stars, languages and 30-day contributions','项目、星标、语言及近三十天贡献'))}

| ${t('Days on GitHub','加入天数')} | ${t('Current streak','当前连续贡献天数')} | ${t(complete?'Longest streak':'Longest observed streak','最长连续贡献天数')} |
| :---: | :---: | :---: |
| **${age}** | **${run}** | **${longest}** |

<sub>${t('Joined Aug 3, 2025. Streaks use the public calendar through yesterday plus today if active. Project totals exclude forks and this profile.','2025 年 8 月 3 日加入。连续天数按公开日历统计至昨日，今天已有贡献时计入今天。项目统计不含复刻仓库及主页。')}</sub>

${[repos.length>=10?t('🏆 10+ projects','🏆 10+ 个项目'):'',stars>=10?t('🏆 10+ stars','🏆 10+ 颗星'):'',languages.length>=3?t('🏆 3+ primary languages','🏆 3+ 种主要语言'):''].filter(Boolean).join('　 · 　')}

### ✦ ${t('Recently pushed','最近推送')}

${recent}

### ✦ ${t('Latest posts','最新文章')}

<!-- posts -->
${zh?posts.replace('NIT University Life Simulator','NIT 大学生活模拟器').replace('Gomoku','五子棋').replace('Audio Instructions','指令音频').replace('Audio Test','音频测试').replace('Music Video Test','视频测试'):posts}
<!-- posts -->

### ✦ ${t('Contribution trail','贡献轨迹')}

${picture('profile/snake.svg','profile/night.svg','Contribution snake')}

### ✦ [${t('Gallery','照片墙')} ↗](${blog}/gallery)

<div align="center">

${pick.map(id=>`<a href="${blog}/gallery"><img src="./sky${id}.webp" width="32%" alt="Gallery · ${id}"></a>`).join(' ')}

**[${t('Sign my guestbook','给我留言')} →](${blog}/guestbook)**

![Profile views](https://komarev.com/ghpvc/?username=Anan-up&label=Profile+views&color=5279a7&style=flat-square)

</div>

${picture('profile/day-wave.svg','profile/dusk-wave.svg','')}
`
 write(zh?'README.zh-CN.md':'README.md',md)
}



