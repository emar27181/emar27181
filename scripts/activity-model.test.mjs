import { test } from "node:test";
import assert from "node:assert/strict";
import { aggregate, withBreakdown, render } from "./activity-model.mjs";
const days=Array.from({length:19},(_,i)=>({date:"2026-12-"+String(i+1).padStart(2,"0"),count:i===0?10:0}));
test("partial month, missing months are not zero",()=>{const s=aggregate(days);assert.equal(s.months.at(-1).total,10);assert.equal(s.months.at(-1).partial,true);assert.equal(s.months[0].total,null);});
test("only reconciled, nonnegative breakdowns are accepted",()=>{const s=aggregate(days),v={contributionCalendar:{totalContributions:10},totalCommitContributions:5,totalPullRequestContributions:2,totalIssueContributions:1,totalPullRequestReviewContributions:1};const get=x=>withBreakdown(s,{data:{user:{m11:x}}}).months.at(-1).breakdown;assert.deepEqual(get(v),{commits:5,prs:2,issues:1,reviews:1,other:1});assert.equal(get({...v,totalCommitContributions:100}),null);assert.equal(get({...v,contributionCalendar:{totalContributions:9}}),null);});
test("both themes show totals and distinguish incomplete data",()=>{const s=aggregate(days);for(const theme of ["light","dark"]){const svg=render(s,theme);assert.match(svg,/Dec\*/);assert.match(svg,/breakdown unavailable/);assert.match(svg,/Through 2026-12-19/);}});
