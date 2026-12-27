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
const cal=await (await get('https://github.com/users/Anan-up/contributions',{headers:{'Accept-Language':'en'}})).text()
const counts=Object.fromEntries([...cal.matchAll(/for="(contribution-day-component-[\d-]+)"[^>]*>(No|[\d,]+) contributions? on/gi)].map(m=>[m[1],Number(m[2].replaceAll(',',''))||0]))
const days=[...cal.matchAll(/data-date="([\d-]+)" id="(contribution-day-component-[\d-]+)"/g)].map(m=>[m[1],counts[m[2]]]).filter(d=>d[1]!=null).sort().slice(-30)
if(days.length!==30)throw Error('Calendar unavailable')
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
const light=['%E8%8A%99%E8%8A%99.png','sky2.png','sky7.png'],dark=['sky3.png','sky6.jpeg']
function pick(arr){const options=arr.filter(p=>!old.split('</picture>')[0].includes(p));return options[Math.floor(Math.random()*options.length)]||arr[0]}
const hero=pick(light),night=pick(dark)
const footer=light.find(s=>s!==hero)
const nav=old.split('\n').filter(l=>/^\[!\[(Repositories|Blog|Gallery)\]/.test(l)).join('\n')
const typing=old.split('\n').find(l=>l.includes('readme-typing-svg'))
const wave=old.split('\n').find(l=>l.includes('capsule-render'))
if(!nav||!typing||!wave)throw Error('Unexpected README layout')
const card=(repo,name,stack,desc)=>`<td width="50%" valign="top"><h3><a href="${base}/${repo}">${name}</a></h3><p>${desc}</p><code>${stack}</code></td>`
const md=`<div align="center">

<a href="${blog}/gallery"><picture>
  <source media="(prefers-color-scheme: dark)" srcset="./${night}">
  <img width="100%" src="./${hero}" alt="Anan's gallery · artwork of the day">
</picture></a>

${typing}

${nav}
[![Guestbook](https://img.shields.io/badge/Guestbook-607FA4?style=for-the-badge&logo=bookstack&logoColor=white)](${blog}/guestbook)

</div>

### ✦ About me

I’m Anan. I build small web tools and recreate everyday objects in the browser. My favorite details are the ones you can feel, like a fan slowing to a stop or a key lighting up as you type.

### ✦ Tech stack

![HTML, CSS, JavaScript, PHP and SQLite](https://skillicons.dev/icons?i=html,css,js,php,sqlite&theme=light)

### ✦ GitHub activity

<img src="./profile/activity.svg" width="100%" alt="${repos.length} projects, ${stars} stars and ${total} contributions in the last 30 days">

<sub>Projects and stars cover original public repositories, excluding this profile. Languages are counted by repository.</sub>

### 🏆 Milestones

![Projects](https://img.shields.io/badge/Projects-${repos.length}-99CFF2?style=flat-square&labelColor=234264)
![Stars](https://img.shields.io/badge/Stars-${stars}-F3D5A4?style=flat-square&labelColor=234264)
![Active days](https://img.shields.io/badge/Active_days-${days.filter(d=>d[1]).length}_of_30-BFD8FF?style=flat-square&labelColor=234264)

${[repos.length>=10?'🏆 **Project Builder** · 10+ public projects':'',stars>=10?'🏆 **Star Collector** · 10+ stars':'',languages.length>=3?'🏆 **Multilingual** · 3+ primary languages':''].filter(Boolean).join('  \n')}

<sub>Personal milestones based on public repository data.</sub>

### ✦ Featured projects

<table>
<tr>
${card('Keyboard-Test','Keyboard Test','HTML · JavaScript','Light up a 108-key layout and measure your actions per minute.')}
${card('message-board','Message Board','PHP · SQLite','Host a community board with uploads, likes and moderation.')}
</tr>
<tr>
${card('Small-fan','Small Fan','CSS · JavaScript','Try three speeds, turn on oscillation and watch the blades coast to a stop.')}
${card('Portable-mini-air-conditioner','Mini Air Conditioner','HTML · JavaScript','Switch between heating and cooling with animated airflow and sound.')}
</tr>
</table>

**[Browse all repositories →](${base}?tab=repositories)**

### ✦ Latest posts

<!-- posts -->
${posts}
<!-- posts -->

[Visit the blog →](${blog}/posts)   ·   [Leave a message →](${blog}/guestbook)

### ✦ Contribution trail

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="./profile/night.svg">
  <img width="100%" src="./profile/snake.svg" alt="A snake tracing my GitHub contributions">
</picture>

<div align="center">

<a href="${blog}/gallery"><img width="42%" src="./${footer}" alt="More from the gallery"></a>

**[Explore the gallery](${blog}/gallery) · [Sign my guestbook](${blog}/guestbook)**

![Profile views](https://komarev.com/ghpvc/?username=Anan-up&label=Profile+views&color=5279a7&style=flat-square)

</div>

${wave}
`
write('README.md',md)


