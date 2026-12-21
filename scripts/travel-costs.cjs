// node scripts/travel-costs.cjs test-output/hidden/gameplay-fps-train-travel-train.json
// These are renderer CPU intervals. The normal phase totals already include
// these intervals. Never sum them with the frame or phase totals.
const fs = require('node:fs');

const stages = ['groundPending','propPending','grassHoles','grassPending','forecastJobs',
  'queued_floor','queued_prop','queued_water','queued_region',
  'sceneryMs','batchMs','stationMs','floorMs','waterMs','landmarksMs',
  'campusMs','mountainMs','boundaryMs','redwoodMs','groundDetailsMs','grassMs','sunShadowsMs',
  'environmentMs','lightsMs','npcMs','playersMs','maskMs','trainBodyMs','vehicleMs',
  'subjectSetupMs','otherSubjectsMs','focusMs','sceneryDraws','stationCulled','npcSubjects','maskCalls'];

function summarize(report) {
  const samples = report.samples.slice(1);
  if (!report.travelMode || !samples.length || !samples.some(s => 'subjectSetupMs' in s))
    throw Error('Expected a completed --travel-profile run');
  const rows = {};
  for (const name of stages) {
    // Include frames where no object of this class reached the draw queue.
    const values = samples.map(s => s[name] ?? 0).sort((a,b) => a-b);
    const n = values.length;
    const round = value => Math.round(value*100)/100;
    rows[name] = {
      mean: round(values.reduce((a,b) => a+b,0)/n),
      median: round((values[Math.floor((n-1)/2)]+values[Math.floor(n/2)])/2),
      p95: round(values[Math.ceil(n*.95)-1]),
      worst: round(values[n-1])
    };
  }
  return rows;
}
if (require.main === module) {
  if (!process.argv[2]) throw Error('Pass one or more gameplay travel JSON paths');
  for (const file of process.argv.slice(2)) {
    const report = JSON.parse(fs.readFileSync(file,'utf8'));
    console.log(file, report.diagnosticHidden?'offscreen':'foreground',report.canvas,report.frames,'frames');
    console.table(summarize(report));
  }
}
module.exports = {summarize};
