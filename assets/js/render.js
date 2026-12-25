/* Turns SITE_DATA into HTML. The same code runs in the browser and in tools/build.mjs,
   so the pages can be opened without any build step after site-data.js has been edited. */
(function (root) {
  'use strict';
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  // keeps names such as S7-1200 or GPA-16 on one line
  const txt = s => esc(s).replace(/\b[A-Z0-9]+(?:-[A-Z0-9]+)+\b/g, m => `<span class="nb">${m}</span>`);
  const role = d => d.person.headline.split(' | ').map(p => `<span class="role__part">${esc(p)}</span>`).join('<span class="role__bar"> | </span>');
  const on = list => (list || []).filter(x => x.enabled !== false && x.url !== '');

  /* ---------- icons, 24 x 24 ---------- */
  const F = d => `<path fill="currentColor" d="${d}"/>`, L = d => `<path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="${d}"/>`;
  const ICONS = {
    linkedin: F('M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 0 1-2.063-2.065 2.063 2.063 0 1 1 2.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z'),
    github: F('M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12'),
    email: L('M3 5h18v14H3z M3.6 5.8 12 13l8.4-7.2'),
    telegram: F('M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z'),
    hh: L('M5 4v16 M5 12h5 M10 4v16 M14 4v16 M14 12h5 M19 4v16'),
    credly: L('M12 3a6 6 0 1 1 0 12 6 6 0 0 1 0-12z M8.5 14.2 7 21l5-2.6L17 21l-1.5-6.8 M9.8 9l1.6 1.6L14.4 7.6'),
    tryhackme: L('M7 18a4.5 4.5 0 0 1-.6-8.96A6 6 0 0 1 17.9 9.2 4.4 4.4 0 0 1 17.5 18H7z M10 12v3 M14 12v3'),
    grabcad: L('M12 2.8 20 7.4v9.2l-8 4.6-8-4.6V7.4l8-4.6z M4 7.4l8 4.6 8-4.6 M12 12v9.2'),
    youtube: F('M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z'),
    tiktok: F('M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z'),
    x: F('M18.901 1.153h3.68l-8.04 9.19L24 22.846h-7.406l-5.8-7.584-6.638 7.584H.474l8.6-9.83L0 1.154h7.594l5.243 6.932ZM17.61 20.644h2.039L6.486 3.24H4.298Z'),
    reddit: F('M12 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0zm5.01 4.744c.688 0 1.25.561 1.25 1.249a1.25 1.25 0 0 1-2.498.056l-2.597-.547-.8 3.747c1.824.07 3.48.632 4.674 1.488.308-.309.73-.491 1.207-.491.968 0 1.754.786 1.754 1.754 0 .716-.435 1.333-1.01 1.614a3.111 3.111 0 0 1 .042.52c0 2.694-3.13 4.87-7.004 4.87-3.874 0-7.004-2.176-7.004-4.87 0-.183.015-.366.043-.534A1.748 1.748 0 0 1 4.028 12c0-.968.786-1.754 1.754-1.754.463 0 .898.196 1.207.49 1.207-.883 2.878-1.43 4.744-1.487l.885-4.182a.342.342 0 0 1 .14-.197.35.35 0 0 1 .238-.042l2.906.617a1.214 1.214 0 0 1 1.108-.701zM9.25 12C8.561 12 8 12.562 8 13.25c0 .687.561 1.248 1.25 1.248.687 0 1.248-.561 1.248-1.249 0-.688-.561-1.249-1.249-1.249zm5.5 0c-.687 0-1.248.561-1.248 1.25 0 .687.561 1.248 1.249 1.248.688 0 1.249-.561 1.249-1.249 0-.687-.562-1.249-1.25-1.249zm-5.466 3.99a.327.327 0 0 0-.231.094.33.33 0 0 0 0 .463c.842.842 2.484.913 2.961.913.477 0 2.105-.056 2.961-.913a.361.361 0 0 0 .029-.463.33.33 0 0 0-.464 0c-.547.533-1.684.73-2.512.73-.828 0-1.979-.196-2.512-.73a.326.326 0 0 0-.232-.095z'),
    facebook: F('M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z'),
    // interface
    left: L('M14.5 5 7.5 12l7 7'), right: L('M9.5 5l7 7-7 7'), up: L('M20 12H5 M11 5.5 4.5 12l6.5 6.5'), close: L('M6 6l12 12 M18 6 6 18'), copy: L('M9 9h11v11H9z M5 15H4V4h11v1'), check: L('M4.5 12.5 10 18 20 6.5'), print: L('M7 9V3h10v6 M7 17H4V9h16v8h-3 M7 14h10v7H7z'),
    pause: L('M8 5v14 M16 5v14'), play: F('M7 4.5v15l12.5-7.5z'), plus: L('M12 5v14 M5 12h14'), minus: L('M5 12h14'), reset: L('M4 5v5h5 M4.6 9.6A8 8 0 1 1 4 13'), full: L('M4 9V4h5 M15 4h5v5 M20 15v5h-5 M9 20H4v-5'), box: L('M4 8l8-4 8 4v8l-8 4-8-4z M4 8l8 4 8-4 M12 12v8'), mesh: L('M12 3 21 8v8l-9 5-9-5V8z M3 8l18 8 M21 8 3 16 M12 3v18'), plant: L('M3 20h18 M5 20v-8l5 3v-3l5 3V5h4v15'),
    real: '<circle cx="12" cy="12" r="8" fill="currentColor"/>', simulation: '<circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="M12 4a8 8 0 0 1 0 16z" fill="currentColor"/>', software: L('M8.5 7 3.5 12l5 5 M15.5 7l5 5-5 5'), cad: L('M4 20 12 4l8 16 M7 14h10')
  };
  const icon = id => `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${ICONS[id] || ''}</svg>`;

  /* ---------- the name as engraved single-stroke lettering (DIN / ISO 3098 proportions) ---------- */
  const GLYPH = { A: [62, 'M0 100 31 0 62 100M11 68H51'], B: [57, 'M0 50H32A25 25 0 0 0 32 0H0V100H34A25 25 0 0 0 34 50'], C: [56, 'M56 24A28 28 0 0 0 0 28V72A28 28 0 0 0 56 76'], D: [58, 'M0 0V100H28A30 30 0 0 0 58 70V30A30 30 0 0 0 28 0Z'], E: [50, 'M50 0H0V100H50M0 49H42'], F: [48, 'M48 0H0V100M0 50H40'], G: [58, 'M57 24A29 29 0 0 0 0 29V71A29 29 0 0 0 58 71V54H34'], H: [56, 'M0 0V100M56 0V100M0 50H56'], I: [0, 'M0 0V100'], J: [40, 'M40 0V74A20 26 0 0 1 0 74'], K: [56, 'M0 0V100M54 0 0 62M20 40 56 100'], L: [48, 'M0 0V100H48'], M: [70, 'M0 100V0L35 62 70 0V100'], N: [58, 'M0 100V0L58 100V0'], O: [58, 'M0 30A29 30 0 0 1 58 30V70A29 30 0 0 1 0 70Z'], P: [56, 'M0 100V0H30A27 27 0 0 1 30 55H0'], Q: [58, 'M0 30A29 30 0 0 1 58 30V70A29 30 0 0 1 0 70ZM36 78 60 104'], R: [59, 'M0 100V0H32A27 27 0 0 1 32 54H0M30 54 58 100'], S: [54, 'M53 20A25 24 0 0 0 27 0A26 24 0 0 0 27 49A27 25.500 0 0 1 27 100A27 24 0 0 1 0 79'], T: [60, 'M0 0H60M30 0V100'], U: [56, 'M0 0V70A28 30 0 0 0 56 70V0'], V: [62, 'M0 0 31 100 62 0'], W: [88, 'M0 0 22 100 44 20 66 100 88 0'], X: [58, 'M0 0 58 100M58 0 0 100'], Y: [60, 'M0 0 30 50 60 0M30 50V100'], Z: [54, 'M0 0H54L0 100H54'] };
  const KERN = { KA: -9, AI: 2, BU: 1, UL: 3, LA: -4, AT: -17, TO: -9, OV: -8, ZA: -7, EK: 2, KZ: -4, IR: 4 };
  function lettering(name) {
    const words = String(name).toUpperCase().split(/\s+/), S = 13.5, GAP = 29, LINE = 141; let out = '', W = 0, n = 0;
    words.forEach((w, row) => { let x = 0; [...w].forEach((c, i) => { const g = GLYPH[c]; if (!g) { x += 40; return; } if (i) x += GAP + (KERN[w[i - 1] + c] || 0); out += `<path style="--i:${n++}" transform="translate(${x.toFixed(1)} ${row * LINE})" d="${g[1]}" pathLength="1"/>`; x += g[0]; }); W = Math.max(W, x); });
    const p = S / 2 + .5, H = (words.length - 1) * LINE + 100;
    return `<svg class="lettering" viewBox="${-p} ${-p} ${(W + 2 * p).toFixed(1)} ${H + 2 * p}" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="${S}" stroke-linecap="round" stroke-linejoin="round">${out}</svg>`;
  }

  /* ---------- small pieces ---------- */
  const tab = url => (/^https?:/.test(url) ? ' target="_blank" rel="noopener"' : ''), hint = url => (/^https?:/.test(url) ? '<span class="vh"> (opens in a new tab)</span>' : '');
  const mail = d => { const e = on(d.contacts).find(c => c.id === 'email'); return e ? e.url.replace(/^mailto:/, '') : ''; };
  const copy = d => (mail(d) ? `<button class="copy" type="button" data-copy="${esc(mail(d))}">${icon('copy')}<span class="copy__text">Copy email</span></button>` : '');
  const links = (list, cls) => `<ul class="${cls}">${on(list).map(l => `<li><a href="${esc(l.url)}"${tab(l.url)}>${icon(l.id)}<span>${esc(l.label)}</span>${hint(l.url)}</a></li>`).join('')}</ul>`;
  const flagBody = z => `<span class="flag__body"><span class="flag__no">${esc(z.number)}</span> <span class="flag__name">${esc(z.name)}</span></span>`, flag = (z, tag, attrs) => `<${tag} class="flag flag--${z.number}"${attrs || ''}>${flagBody(z)}</${tag}>`;
  const KIND = { real: 'real', simulation: 'simulation', software: 'software', cad: 'cad' };

  const R = {
    /* first screen of the journey */
    intro: d => `<h1 class="name"><span class="vh">${esc(d.person.name)}</span>${lettering(d.person.name)}</h1>
<p class="role">${role(d)}</p>
<p class="place">${esc(d.person.city)}. ${esc(d.person.study)}</p>
<p class="practice">${txt(d.person.practice)}</p>
<div class="actions"><a class="button button--main" href="resume.html">Full résumé</a><a class="button" href="resume.html#projects">Projects</a><a class="button" href="resume.html#contact" data-open="contact">Contact</a></div>
${links(d.contacts, 'quick')}`,
    flags: d => d.zones.map(z => flag(z, 'a', ` href="resume.html#${esc(z.id)}" data-zone="${esc(z.id)}"`)).join(''),
    contact: d => `<h2 class="contact__title" id="contact-title">Contact</h2>${mail(d) ? `<p class="contact__mail"><a href="mailto:${esc(mail(d))}">${esc(mail(d))}</a>${copy(d)}</p>` : ''}${links(d.contacts, 'contact__list')}<p class="contact__more"><a href="resume.html#links">More links</a></p>`,

    /* resume */
    head: d => `<h1 class="name"><span class="vh">${esc(d.person.name)}</span>${lettering(d.person.name)}</h1><p class="print-name">${esc(d.person.name)}</p>
<p class="role">${role(d)}</p><p class="place">${esc(d.person.city)}. ${esc(d.person.seeking)}</p>`,
    topLinks: d => `${links(d.contacts, 'quick')}<div class="tools">${copy(d)}<button class="copy" type="button" data-print>${icon('print')}<span>Print or save as PDF</span></button></div>`,
    printContacts: d => `<p>${on(d.contacts).map(c => `${esc(c.label)}: ${esc(c.url.replace(/^mailto:|^https?:\/\/(www\.)?/, '').replace(/\/$/, ''))}`).join(' &nbsp;·&nbsp; ')}</p>`,
    zone1: d => flagBody(d.zones[0]), zone2: d => flagBody(d.zones[1]), zone3: d => flagBody(d.zones[2]),
    summary: d => `<p>${txt(d.person.summary)}</p>`,
    experience: d => d.experience.filter(j => j.enabled !== false).map(j => `<article class="job"><header><p class="status">${icon('real')}Real equipment</p><h3>${esc(j.role)}</h3><p class="job__at">${esc(j.company)}, ${esc(j.place)}</p><p class="job__dates">${esc(j.dates)}</p></header><ul>${j.points.map(p => `<li>${txt(p)}</li>`).join('')}</ul></article>`).join(''),
    projectList: d => `<ol class="index">${d.projects.filter(p => p.enabled !== false).map(p => `<li><a href="#${esc(p.id)}">${txt(p.title)}</a><span>${icon(KIND[p.kind])}${esc(p.status)}</span></li>`).join('')}</ol>`,
    projects: (d, results) => d.projects.filter(p => p.enabled !== false).map(p => `<article class="work${p.figure ? ' work--figure' : ''}" id="${esc(p.id)}"><header><p class="status">${icon(KIND[p.kind])}${esc(p.status)}</p><h3>${txt(p.title)}</h3><p class="work__year">${esc(p.year)}</p></header>
<dl class="spec"><div><dt>Task</dt><dd>${txt(p.task)}</dd></div><div><dt>My part</dt><dd>${txt(p.part)}</dd></div><div><dt>Tools</dt><dd${/[.!?]$/.test(p.tools) ? '' : ' class="open"'}>${txt(p.tools)}</dd></div><div><dt>Checked</dt><dd>${txt(p.checked)}</dd></div><div><dt>Limits</dt><dd>${txt(p.limits)}</dd></div></dl>
${p.links.length ? `<p class="work__links">${p.links.map(l => `<a class="link" href="${esc(l.url)}"${tab(l.url)}>${/github\.com/.test(l.url) ? icon('github') : icon('right')}<span>${esc(l.label)}</span>${hint(l.url)}</a>`).join('')}</p>` : ''}
${p.figure && R.figures[p.figure] ? `<figure class="figure figure--${p.figure}" data-figure="${p.figure}">${R.figures[p.figure](results)}</figure>` : ''}</article>`).join('\n'),
    figures: {
      pid: r => `<figcaption><strong>Pressure after a step of the setpoint, three PID settings</strong><span>Computed in your browser from the published plant model. Time in seconds, pressure relative to the setpoint.</span></figcaption><div class="chart" data-chart="pid"></div><div class="table" role="region" aria-label="PID settings compared" tabindex="0"><table><caption>Published results of all four settings</caption><thead><tr><th scope="col">PID setting</th><th scope="col">Rise</th><th scope="col">Settling</th><th scope="col">Overshoot</th><th scope="col">Within limits</th></tr></thead><tbody>${r.pid.rows.map(q => `<tr><th scope="row">${esc(q.name)}</th><td>${q.rise.toFixed(2)} s</td><td>${q.settling.toFixed(2)} s</td><td>${q.overshoot.toFixed(2)}%</td><td>${esc(q.verdict)}</td></tr>`).join('')}</tbody></table></div>`,
      m241: r => `<figcaption><strong>Recorded run: pressure and drive frequency</strong><span>160 samples read over OPC UA. The simulated pump was in manual mode, so the pressure does not follow the setpoint.</span></figcaption><div class="chart" data-chart="m241"></div><details class="table-toggle"><summary>Show the numbers</summary><div class="table"><table><caption>Every 16th sample of the log</caption><thead><tr><th scope="col">Time</th><th scope="col">Pressure</th><th scope="col">Setpoint</th><th scope="col">Frequency</th></tr></thead><tbody>${r.m241.t.map((t, i) => [t, r.m241.pv[i], r.m241.hz[i], i]).filter(q => q[3] % 16 === 0 || q[3] === r.m241.t.length - 1).map(q => `<tr><th scope="row">${q[0].toFixed(2)} s</th><td>${q[1].toFixed(2)} bar</td><td>${r.m241.sp.toFixed(2)} bar</td><td>${q[2].toFixed(1)} Hz</td></tr>`).join('')}</tbody></table></div></details>`,
      ids: r => `<figcaption><strong>Precision and recall by traffic class</strong><span>Precision shows how many alerts were correct. Recall shows how many events were found. CIC-IDS2017 test part.</span></figcaption><div class="chart" data-chart="ids"></div><details class="table-toggle"><summary>Show the numbers</summary><div class="table"><table><caption>Results for each class</caption><thead><tr><th scope="col">Class</th><th scope="col">Precision</th><th scope="col">Recall</th><th scope="col">Test flows</th></tr></thead><tbody>${r.ids.map(q => `<tr><th scope="row">${esc(q.name)}</th><td>${q.precision.toFixed(2)}%</td><td>${q.recall.toFixed(2)}%</td><td>${q.n.toLocaleString('en-US')}</td></tr>`).join('')}</tbody></table></div></details>`,
      gpa: () => `<div class="viewer" data-viewer><img class="viewer__poster" src="assets/img/gpa-16.jpg" width="1180" height="1000" loading="lazy" decoding="async" alt="GPA-16 concept model: white and blue container with an air intake, an exhaust stack and a yellow gas pipe"></div><figcaption><strong>GPA-16 concept model</strong><span class="hint hint--mouse">Drag to rotate. Click the model first if you want to zoom with the wheel. On the keyboard use the arrow keys, plus and minus.</span><span class="hint hint--touch">Drag sideways to rotate. Use two fingers to zoom.</span></figcaption><div class="renders">${[['cutaway', 'Cutaway', 'GPA-16 without the side wall: gas turbine engine, compressor and piping'], ['engine', 'Gas turbine engine', 'Close view of the engine blades and the exhaust diffuser'], ['compressor', 'Compressor and gas piping', 'Close view of the blue centrifugal compressor and the yellow gas pipe']].map(([f, name, alt]) => `<a href="assets/img/gpa-16-${f}.jpg" target="_blank" rel="noopener"><img src="assets/img/gpa-16-${f}-small.jpg" width="640" height="384" loading="lazy" decoding="async" alt="${alt}"><span>${name}</span><span class="vh"> (opens the large picture in a new tab)</span></a>`).join('')}</div>`
    },
    education: d => `<article class="job"><header><h3>${esc(d.education.degree)}</h3><p class="job__at">${esc(d.education.school)}, ${esc(d.education.place)}</p><p class="job__dates">${esc(d.education.dates)}</p></header><p>Coursework: ${d.education.courses.map((c, i) => esc(i ? c.replace(/^(?=[A-Z][a-z])./, m => m.toLowerCase()) : c)).join(', ')}.</p></article>`,
    certificates: d => `<ul class="certs">${d.certificates.filter(c => c.enabled !== false).map(c => `<li><span class="certs__name">${c.proof ? `<a href="${esc(c.proof)}"${tab(c.proof)}>${esc(c.name)}</a>` : esc(c.name)}</span><span>${esc(c.by)}</span><span>${esc(c.date)}</span></li>`).join('')}</ul>${d.inProgress ? `<p class="certs__next">${esc(d.inProgress)}</p>` : ''}`,
    learning: d => `<ul class="profiles">${on(d.learning).map(l => `<li><a href="${esc(l.url)}"${tab(l.url)}>${icon(l.id)}<span>${esc(l.label)}</span>${hint(l.url)}</a><span>${esc(l.note)}</span></li>`).join('')}</ul>`,
    skills: d => `<dl class="skills">${d.skills.map(s => `<div><dt>${esc(s.name)}</dt><dd>${esc(s.text)}</dd></div>`).join('')}<div><dt>Languages</dt><dd>${esc(d.languages)}</dd></div></dl>`,
    contactFull: d => `${mail(d) ? `<p class="contact__mail"><a href="mailto:${esc(mail(d))}">${esc(mail(d))}</a>${copy(d)}</p>` : ''}${links(d.contacts.filter(c => c.id !== 'email'), 'contact__list')}`,
    more: d => links(d.more, 'more'),
    footer: d => `<p>${esc(d.footer)}</p>`
  };

  /* fills every [data-part] on the page; skips parts that were pre-rendered from the same data */
  const hash = s => { let h = 5381; for (let i = 0; i < s.length; i++) h = (h * 33 ^ s.charCodeAt(i)) >>> 0; return h.toString(36); };
  function apply(doc, data, results) { doc.querySelectorAll('[data-part]').forEach(el => { const f = R[el.dataset.part]; if (!f) return; const html = f(data, results), h = hash(html); if (el.dataset.hash === h) return; el.innerHTML = html; el.dataset.hash = h; }); }

  /* copy e-mail with a visible and spoken confirmation */
  function wireCopy(doc) {
    doc.addEventListener('click', async e => {
      const b = e.target.closest('[data-copy]'); if (!b) return; const text = b.dataset.copy; let ok = false;
      try { await navigator.clipboard.writeText(text); ok = true; } catch { const t = doc.createElement('textarea'); t.value = text; t.setAttribute('readonly', ''); t.style.cssText = 'position:fixed;opacity:0'; b.after(t); t.select(); try { ok = doc.execCommand('copy'); } catch { ok = false; } t.remove(); b.focus(); }
      const label = b.querySelector('.copy__text'); b.classList.toggle('is-done', ok); label.textContent = ok ? 'Copied' : text; let live = doc.getElementById('live'); if (live) live.textContent = ok ? `Email address ${text} copied` : 'Copying is blocked. Please select the address by hand.';
      clearTimeout(b._t); b._t = setTimeout(() => { b.classList.remove('is-done'); label.textContent = 'Copy email'; if (live) live.textContent = ''; }, 2600);
    });
  }
  root.SiteRender = { parts: R, apply, icon, flag, esc, txt, on, hash, lettering, wireCopy };
})(typeof window !== 'undefined' ? window : globalThis);
