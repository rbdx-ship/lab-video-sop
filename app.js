const get = id => document.getElementById(id);
const canvas = document.querySelector('canvas');
const ctx = canvas.getContext('2d');
const steps = await fetch('./steps.json').then(response => response.json());
let time = 0;
let playing = false;
let previous = null;
let confirmed = '';
let tourTimers = [];

function box(x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
}
function text(value, x, y, size = 22, color = '#15373d') {
  ctx.font = size + 'px system-ui';
  ctx.fillStyle = color;
  ctx.fillText(value, x, y);
}
function draw() {
  box(0, 0, 640, 360, '#18373e');
  box(34, 72, 572, 234, '#aac8c5');
  text('TRAINING BENCH', 34, 45, 22, '#e7faf5');
  box(72, 105, 190, 162, '#fff7dc');
  text('Sample list', 91, 143);
  text('1. TR-01', 91, 185);
  text('2. TR-02', 91, 225);
  for (const [index, x] of [330, 470].entries()) {
    const onset = index === 0 ? 7 : 15;
    const offset = Math.max(0, 28 - Math.abs(time - onset) * 11);
    box(x - offset, 114, 64, 27, '#16847a');
    box(x + 5 - offset, 142, 54, 114, '#e7f4f2');
    if (time >= onset) {
      box(x + 5 - offset, 172, 54, 35, '#ffdf83');
      text(index === 0 ? 'TR-01' : '▧', x + 10 - offset, 196, 17);
    }
    if (time >= 24) text('✓', x + 20, 286, 24);
  }
  const step = steps.findLast(step => time >= step.start);
  text(step.action.length > 68 ? step.action.slice(0, 65) + '…' : step.action, 34, 335, 16, '#e7faf5');
  get('seek').value = time;
  get('time').textContent = stamp(time) + ' / 00:32';
}
function stamp(seconds) {
  return '00:' + String(Math.floor(seconds)).padStart(2, '0');
}
function setPlaying(value) {
  playing = value;
  previous = null;
  get('play').textContent = playing ? 'Pause' : 'Play';
}
function jump(seconds) {
  time = seconds;
  setPlaying(false);
  draw();
}
function tick(now) {
  if (playing) {
    if (previous !== null) time = Math.min(32, time + (now - previous) / 1000);
    previous = now;
    if (time === 32) setPlaying(false);
    draw();
  }
  requestAnimationFrame(tick);
}
steps.forEach(step => {
  const li = document.createElement('li');
  const button = document.createElement('button');
  button.textContent = stamp(step.start);
  button.setAttribute('aria-label', 'Jump to ' + stamp(step.start));
  button.onclick = () => jump(step.start);
  li.append(button, step.action);
  get('steps').append(li);
});
get('play').onclick = () => {
  if (time === 32) time = 0;
  setPlaying(!playing);
};
get('seek').oninput = event => jump(Number(event.target.value));
get('label').oninput = () => {
  confirmed = '';
  get('export').disabled = true;
  get('status').textContent = 'Pending review.';
};
get('confirm').onclick = () => {
  const label = get('label').value.trim().toUpperCase();
  if (label !== 'TR-02') {
    get('status').textContent = 'Check the second entry on the fictional sample list.';
    return;
  }
  confirmed = label;
  get('status').textContent = 'Reviewed against the sample list. Second tube ID: ' + confirmed + '.';
  get('export').disabled = false;
};
get('export').onclick = () => {
  const lines = steps.map((step, index) => {
    const action = index === 2 ? 'Apply the ' + confirmed + ' label to the second tube. Reviewer verified the ID against the sample list.' : step.action;
    return (index + 1) + '. ' + action + ' [' + stamp(step.start) + '–' + stamp(step.end) + ']';
  });
  const draft = '# DRAFT — Label empty training tubes\n\nPurpose: Match fictional sample IDs to two empty training tubes.\n\nMaterials: Two empty tubes, labels, and fictional sample list.\n\n## Procedure\n\n' + lines.join('\n') + '\n\nSource: Simulated recording and hand annotations.\n';
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([draft], { type: 'text/markdown' }));
  link.download = 'training-tube-sop-draft.md';
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
};
get('tour').onclick = () => {
  tourTimers.forEach(clearTimeout);
  jump(0);
  setPlaying(true);
  const guide = get('guide');
  guide.textContent = 'The team wants to capture how training tubes are labeled. The draft breaks the recording into four steps.';
  tourTimers = [
    setTimeout(() => { jump(15); guide.textContent = 'At 00:15 the second label is applied with its ID facing away. The recording supports the action and leaves the ID unresolved.'; }, 15000),
    setTimeout(() => { jump(24); guide.textContent = 'At 00:24 compare the second entry on the sample list. Enter that ID in the review panel and confirm it.'; get('label').focus(); }, 32000),
    setTimeout(() => { guide.textContent = 'Download the reviewed draft. The export includes the reviewer’s correction and the source time ranges.'; }, 52000),
  ];
};
draw();
requestAnimationFrame(tick);
