export const SERIES=[["commits","Commits"],["prs","Pull requests"],["issues","Issues"],["reviews","Reviews"],["other","Other / restricted"],["unknown","Total only"]];
export const THEMES={"light":{"fg":"#24292f","muted":"#57606a","grid":"#d8dee4","colors":["#22863a","#0969da","#8250df","#bf8700","#66788a","#8a969f"]},"dark":{"fg":"#e6edf3","muted":"#8b949e","grid":"#30363d","colors":["#3fb950","#58a6ff","#b392f0","#e3b341","#8795a5","#6e7681"]}};
export function aggregate(days){
  const sorted=[...days].sort((a,b)=>a.date.localeCompare(b.date));
  if(!sorted.length||new Set(sorted.map(x=>x.date)).size!==sorted.length||sorted.some(x=>!/^\d{4}-\d{2}-\d{2}$/.test(x.date)||!Number.isSafeInteger(x.count)||x.count<0))throw Error("Invalid calendar");
  const first=sorted[0].date,last=sorted.at(-1).date,d=new Date(last+"T00:00:00Z");
  const months=Array.from({length:12},(_,i)=>{
    const m=new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()-11+i,1)),month=m.toISOString().slice(0,7);
    const lastDay=new Date(Date.UTC(m.getUTCFullYear(),m.getUTCMonth()+1,0)).toISOString().slice(0,10);
    const start=month+"-01",end=last<lastDay?last:lastDay;
    const found=sorted.filter(x=>x.date.startsWith(month));
    const covered=found.length===Math.round((Date.parse(end)-Date.parse(start))/86400000)+1&&first<=start;
    return{month,start,end,total:covered?found.reduce((s,x)=>s+x.count,0):null,activeDays:covered?found.filter(x=>x.count>0).length:null,partial:end!==lastDay||!covered,breakdown:null};
  });
  return{asOf:last,months};
}

export function withBreakdown(snapshot,response){
  const values=response?.data?.user??{};
  return{...snapshot,months:snapshot.months.map((m,i)=>{
    const v=values["m"+i];
    if(m.total===null||!v||v.contributionCalendar?.totalContributions!==m.total)return m;
    const a=[v.totalCommitContributions,v.totalPullRequestContributions,v.totalIssueContributions,v.totalPullRequestReviewContributions];
    if(a.some(x=>!Number.isSafeInteger(x)||x<0))return m;
    const sum=a.reduce((s,x)=>s+x,0);
    if(sum>m.total)return m;
    return{...m,breakdown:{commits:a[0],prs:a[1],issues:a[2],reviews:a[3],other:m.total-sum}};
  })};
}

function textAt(x,y,value,opt=""){return `<text x="${x}" y="${y}" ${opt}>${value}</text>`}

function barSegment(x,y,w,h,color){return `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${color}"/>`}

function legendItem(x,y,label,color,t){return `<rect x="${x}" y="${y-10}" width="10" height="10" rx="2" fill="${color}"/>`+textAt(x+15,y-1,label,`font-size="10" fill="${t.muted}"`)}

export function render(snapshot,theme){
  const t=THEMES[theme],months=snapshot.months,known=months.filter(m=>m.total!==null),total=known.reduce((s,m)=>s+m.total,0),peak=known.reduce((p,m)=>!p||m.total>p.total?m:p,null);
  const max=Math.max(1,...known.map(m=>m.total)),magnitude=10**Math.floor(Math.log10(max/4)),step=Math.max(1,Math.ceil(max/4/magnitude)*magnitude),ceil=Math.ceil(max/step)*step;
  const x0=62,y0=96,h=160,w=730,slot=w/months.length,bw=32,fmt=n=>n.toLocaleString("en-US"),p=[];
  const stack=months.some(m=>m.breakdown!==null),unknown=months.some(m=>m.total!==null&&m.breakdown===null);
  p.push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 820 350" role="img" aria-label="Monthly GitHub contributions"><title>Monthly GitHub contributions through ${snapshot.asOf}</title><desc>${months.map(m=>m.month+": "+(m.total===null?"unavailable":m.total)).join("; ")}</desc><g font-family="Arial,Helvetica,sans-serif" fill="${t.fg}">`);
  p.push(textAt(16,21,"MONTHLY CONTRIBUTIONS",`font-size="12" font-weight="bold" letter-spacing="1.2" fill="${t.muted}"`),textAt(16,56,fmt(total),`font-size="32" font-weight="bold"`),textAt(16,74,"Total · displayed months",`font-size="11" fill="${t.muted}"`));
  if(peak)p.push(textAt(804,39,fmt(peak.total),`font-size="24" font-weight="bold" text-anchor="end"`),textAt(804,57,"Peak · "+peak.month,`font-size="11" text-anchor="end" fill="${t.muted}"`));
  for(let n=0;n<=ceil;n+=step){const y=y0+h-h*n/ceil;p.push(`<path d="M${x0} ${y}H${x0+w}" fill="none" stroke="${t.grid}"/>`,textAt(x0-8,y+4,fmt(n),`font-size="10" text-anchor="end" fill="${t.muted}"`));}
  months.forEach((m,i)=>{
    const cx=x0+(i+.5)*slot;let y=y0+h;
    const segments=m.breakdown?SERIES.slice(0,5).map(([key],j)=>[m.breakdown[key],t.colors[j]]):[[m.total??0,stack?t.colors[5]:t.colors[0]]];
    p.push(`<g><title>${m.month}: ${m.total===null?"Unavailable":m.total+" contributions"}${m.partial?" (partial)":""}${m.breakdown?" · "+SERIES.slice(0,5).map(([key,label])=>label+": "+m.breakdown[key]).join(", "):""}</title>`);
    for(const [n,color] of segments){if(n===0)continue;const bh=h*n/ceil;y-=bh;p.push(barSegment(cx-bw/2,y,bw,bh,color));}
    p.push(textAt(cx,m.total===null?y0+h-6:Math.max(y0-8,y-6),m.total===null?"—":fmt(m.total),`font-size="10" font-weight="bold" text-anchor="middle"`));
    const [year,month]=m.month.split("-");const label=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"][Number(month)-1];
    p.push(textAt(cx,273,label+(m.partial?"*":""),`font-size="11" text-anchor="middle" fill="${t.muted}"`),textAt(cx,286,year,`font-size="9" text-anchor="middle" fill="${t.muted}"`),"</g>");
  });
  if(stack){let x=16;for(let i=0;i<5;i++){p.push(legendItem(x,309,SERIES[i][1],t.colors[i],t));x+=[88,105,65,75,135][i];}if(unknown)p.push(legendItem(x,309,"Total only",t.colors[5],t));}
  else p.push(legendItem(16,309,"Contributions · breakdown unavailable",t.colors[0],t));
  p.push(textAt(16,334,"Through "+snapshot.asOf+" · * partial month · GitHub calendar counts, not all commits",`font-size="10" fill="${t.muted}"`),"</g></svg>");
  return p.join("")+"\n";
}
