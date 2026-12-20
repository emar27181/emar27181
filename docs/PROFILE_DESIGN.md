# Profile design and activity data

- README is the composition layer: identity, projects, activity, technical categories. The WebOS illustration is a static link, not an embedded browser or live screenshot.
- `scripts/activity-model.mjs`: data aggregation and theme tokens; SVG atoms (text, bar segment, legend item); monthly-chart composition. `scripts/profile-activity.mjs`: data acquisition and output only.
- Daily totals come from the same GitHub contribution calendar already displayed publicly. The current month is partial, missing data is not zero. The 12 calendar months end at the calendar's latest date. Counts are GitHub contributions, not all repository commits.
- Monthly breakdown uses GitHub GraphQL totals for commits, pull requests, issues, pull-request reviews. Only accept a breakdown when its calendar total agrees with the existing calendar and components are nonnegative and do not exceed it. Residual is "Other / restricted"; otherwise use total-only bars. No repository names, issue contents, private data or tokens are written to the chart.
- `node --test scripts/activity-model.test.mjs` tests aggregation and rendering. `node scripts/profile-activity.mjs /tmp/calendar.json` regenerates both themes and the JSON snapshot. Existing daily workflow runs it; no new schedule.
- Visual hierarchy: keep a compact WebOS teaser, monthly chart and daily calendar visible; move the decorative 3D image behind an optional disclosure. Preserve skills and profile links. Numbers are descriptive, not a proxy for skill or quality.
