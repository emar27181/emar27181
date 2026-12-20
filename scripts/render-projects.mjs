import { readFileSync, writeFileSync } from "node:fs";
function escapeHtml(s){return s.replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;")}

function imageAtom(p){return `<a href="${escapeHtml(p.url)}"><img src="${escapeHtml(p.image)}" alt="${escapeHtml(p.title)} — portfolio screenshot" width="640" /></a>`}

function linkAtom(p){return `<a href="${escapeHtml(p.url)}">Open project</a>`}

function stackAtom(p){return p.technologies.length?`<sub>${p.technologies.map(escapeHtml).join(" · ")}</sub>\n\n`:""}

function iconAtom(p){if(!/^[a-z0-9-]+\.(png|svg)$/.test(p.appIcon??""))throw Error("Invalid app icon");return `<img src="./assets/launcher-source/${escapeHtml(p.appIcon)}" width="28" height="28" alt="" />`}

function projectCard(p){return `<details>\n  <summary>${iconAtom(p)}&nbsp; <strong>${escapeHtml(p.title)}</strong></summary>\n\n  <p align="center">${imageAtom(p)}</p>\n\n  ${escapeHtml(p.description)}\n\n  ${stackAtom(p)}${linkAtom(p)}\n\n</details>`}

function projectSection(data){return `<!-- projects:start -->\n## Selected Works\n\n<sub>Expand a project to see its screenshot and details.</sub>\n\n${data.projects.filter(p=>p.collection==="featured").map(projectCard).join("\n\n")}\n\n### More projects\n\n${data.projects.filter(p=>p.collection!=="featured").map(projectCard).join("\n\n")}\n\n<!-- projects:end -->`}
const data=JSON.parse(readFileSync(new URL("../data/projects.json",import.meta.url),"utf8"));
const file=new URL("../README.md",import.meta.url);
const old=readFileSync(file,"utf8");
const pattern=/<!-- projects:start -->[\s\S]*?<!-- projects:end -->/;
if(!pattern.test(old))throw Error("Project markers missing");
const next=old.replace(pattern,()=>projectSection(data));
if(process.argv.includes("--check")){if(next!==old)throw Error("Generated project section is stale");}else writeFileSync(file,next);
