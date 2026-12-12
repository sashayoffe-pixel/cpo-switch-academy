/* Assemble editable per-domain keys into the already-loaded, offline equation bundle. */
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const marker = '\n/* BEGIN GENERATED EQUATION PARAMETER KEYS */';
const files = fs.readdirSync(path.join(root, 'docs')).filter(x => /^equation-keys-.*\.json$/.test(x)).sort();
const keys = {};
for (const file of files) {
  const data = JSON.parse(fs.readFileSync(path.join(root, 'docs', file), 'utf8'));
  for (const [course, steps] of Object.entries(data)) {
    if (keys[course]) throw new Error('Duplicate course key: ' + course);
    keys[course] = steps;
  }
}
const helpers = `
(function () {
  'use strict';
  const C = window.CPO, E = C.esc;
  C.equationPriorityHTML = function (course, step, i) {
    const key = (window.CPO_EQUATION_KEYS[course] || {})[step];
    return key && key.important.includes(i) ? '<span class="eq-se-tag" title="High relevance to CPO system design, validation or debugging">★ CPO SE priority</span>' : '';
  };
  C.equationKeyHTML = function (course, step) {
    const key = (window.CPO_EQUATION_KEYS[course] || {})[step];
    if (!key) return '';
    const rows = key.params.map(p => '<tr' + (p[3] ? ' class="eq-se-row"' : '') + '><th scope="row"><code>' + E(p[0]) + '</code></th><td>' + E(p[1]) + '</td><td class="eq-unit">' + E(p[2]) + '</td><td>' + (p[3] ? '<span class="eq-se-tag">★ Priority</span>' : '<span class="eq-context">Context</span>') + '</td></tr>').join('');
    return '<div class="eq-parameter-key"><div class="eq-key-title">Parameter meanings &amp; units</div>' +
      (key.why ? '<p class="eq-se-reason"><strong>CPO system-engineering focus:</strong> ' + E(key.why) + '</p>' : '') +
      '<p class="eq-key-legend">★ Priority = especially useful for CPO design trade-offs, interface budgets, validation or fault isolation. Unmarked quantities still matter for using the equation. Symbols are defined locally; use consistent units.</p>' +
      (rows ? '<div class="eq-table-scroll" tabindex="0" role="region" aria-label="Parameter meanings and units"><table class="eq-key-table"><thead><tr><th scope="col">Symbol / quantity</th><th scope="col">Meaning in this section</th><th scope="col">Units</th><th scope="col">CPO focus</th></tr></thead><tbody>' + rows + '</tbody></table></div>' : '') +
      (key.notes && key.notes.length ? '<ul class="eq-key-notes">' + key.notes.map(n => '<li>' + E(n) + '</li>').join('') + '</ul>' : '') + '</div>';
  };
})();
`;
const target = path.join(root, 'js/equations.js');
const original = fs.readFileSync(target, 'utf8').split(marker)[0].trimEnd();
fs.writeFileSync(target, original + marker + '\nwindow.CPO_EQUATION_KEYS = ' + JSON.stringify(keys) + ';\n' + helpers);
console.log('Built parameter keys for ' + Object.keys(keys).length + ' courses/labs, ' + Object.values(keys).reduce((n, steps) => n + Object.keys(steps).length, 0) + ' sections.');
