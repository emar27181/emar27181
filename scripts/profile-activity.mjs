import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { aggregate, withBreakdown, render } from "./activity-model.mjs";
const raw = JSON.parse(readFileSync(process.argv[2], "utf8"));
const days = raw.data.user.contributionsCollection.contributionCalendar.weeks.flatMap(w => w.contributionDays.map(d => ({date:d.date,count:d.contributionCount})));
let snapshot = aggregate(days);
const login = process.env.PROFILE_USER;
if (login) {
  const fields = snapshot.months.map((m,i) => `m${i}:contributionsCollection(from:"${m.start}T00:00:00Z",to:"${m.end}T23:59:59Z"){totalCommitContributions totalPullRequestContributions totalIssueContributions totalPullRequestReviewContributions contributionCalendar{totalContributions}}`).join(" ");
  try {
    const query = "query($login:String!){user(login:$login){"+fields+"}}";
    const result=JSON.parse(execFileSync("gh",["api","graphql","-f","query="+query,"-f","login="+login],{encoding:"utf8",stdio:["ignore","pipe","ignore"],timeout:60000}));
    snapshot=withBreakdown(snapshot,result);
  } catch { console.warn("Monthly breakdown unavailable; retaining calendar totals."); }
}
mkdirSync("profile-3d-contrib",{recursive:true});
for (const theme of ["light","dark"]) writeFileSync("profile-3d-contrib/monthly-"+theme+".svg",render(snapshot,theme));
writeFileSync("profile-3d-contrib/monthly.json",JSON.stringify(snapshot,null,2)+"\n");
