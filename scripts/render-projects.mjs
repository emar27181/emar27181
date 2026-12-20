import {readFileSync,writeFileSync,existsSync} from "node:fs";
const copy={"en":{"heading":"Selected Works","more":"More projects","intro":"Expand a card to see its screenshot and details.","open":"Open project","screenshot":"Screenshot"},"ja":{"heading":"制作物","more":"その他の制作物","intro":"カードを展開するとスクリーンショットや詳細を確認できます。","open":"作品を開く","screenshot":"スクリーンショット"}};
function escapeHtml(s){return s.replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;")}

function iconAtom(p){if(!/^[a-z0-9-]+\.(png|svg)$/.test(p.appIcon??""))throw Error("Invalid app icon");return `<img src="./assets/launcher-source/${escapeHtml(p.appIcon)}" width="28" height="28" alt="" />`}

function card(p,lang){const c=copy[lang],title=lang==="ja"?p.ja.title:p.title,desc=lang==="ja"?p.ja.description:p.description;return `<td width="50%" valign="top">\n<details>\n<summary>${iconAtom(p)}&nbsp; <strong>${escapeHtml(title)}</strong></summary>\n<p>${escapeHtml(lang==="ja"?p.ja.summary:p.summary)}</p>\n<p><a href="${escapeHtml(p.url)}"><img src="${escapeHtml(p.image)}" alt="${escapeHtml(title)} — ${c.screenshot}" width="320" /></a></p>\n${desc!==(lang==="ja"?p.ja.summary:p.summary)?`<p>${escapeHtml(desc)}</p>\n`:""}${p.technologies.length?`<p><sub>${p.technologies.map(escapeHtml).join(" · ")}</sub></p>\n`:""}<p><a href="${escapeHtml(p.url)}">${c.open}</a></p>\n</details>\n</td>`}

function grid(items,lang){let rows=[];for(let i=0;i<items.length;i+=2)rows.push(`<tr>\n${card(items[i],lang)}\n${items[i+1]?card(items[i+1],lang):'<td width="50%"></td>'}\n</tr>`);return `<table width="100%">\n${rows.join("\n")}\n</table>`}

function projectSection(data,lang){const c=copy[lang];return `<!-- projects:start -->\n## ${c.heading}\n\n<sub>${c.intro}</sub>\n\n${grid(data.projects.filter(p=>p.collection==="featured"),lang)}\n\n### ${c.more}\n\n${grid(data.projects.filter(p=>p.collection!=="featured"),lang)}\n\n<!-- projects:end -->`}
const data=JSON.parse(readFileSync(new URL("../data/projects.json",import.meta.url),"utf8"));
for(const p of data.projects){if(!p.ja?.description||!existsSync(new URL("../assets/launcher-source/"+p.appIcon,import.meta.url)))throw Error("Missing translation or icon "+p.id);}
for(const [lang,name] of [["en","README.md"],["ja","README.ja.md"]]){const file=new URL("../"+name,import.meta.url);const old=readFileSync(file,"utf8");const pattern=/<!-- projects:start -->[\s\S]*?<!-- projects:end -->/;if(!pattern.test(old))throw Error("Project markers missing");const next=old.replace(pattern,()=>projectSection(data,lang));if(process.argv.includes("--check")){if(next!==old)throw Error(name+" is stale");}else writeFileSync(file,next);}
