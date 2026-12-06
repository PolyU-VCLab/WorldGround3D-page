(() => {
  'use strict';

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  /* Mobile navigation */
  const toggle = $('.menu-toggle');
  const nav = $('#main-nav');
  toggle?.addEventListener('click', () => {
    const open = nav.classList.toggle('is-open');
    toggle.setAttribute('aria-expanded', String(open));
  });
  $$('#main-nav a').forEach((a) => a.addEventListener('click', () => {
    nav.classList.remove('is-open');
    toggle?.setAttribute('aria-expanded', 'false');
  }));

  /* Scroll spy */
  const links = $$('#main-nav a');
  const sections = links.map((a) => $(a.getAttribute('href'))).filter(Boolean);
  const spy = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      links.forEach((a) => a.toggleAttribute('aria-current', a.getAttribute('href') === `#${entry.target.id}`));
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  sections.forEach((s) => spy.observe(s));

  /* Tabs */
  $$('[role="tablist"]').forEach((list) => {
    const tabs = $$('[role="tab"]', list);
    const select = (tab) => {
      tabs.forEach((t) => {
        const on = t === tab;
        t.setAttribute('aria-selected', String(on));
        t.tabIndex = on ? 0 : -1;
        document.getElementById(t.getAttribute('aria-controls')).hidden = !on;
      });
    };
    tabs.forEach((tab, i) => {
      tab.addEventListener('click', () => select(tab));
      tab.addEventListener('keydown', (e) => {
        if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
        const next = tabs[(i + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length];
        next.focus();
        select(next);
      });
    });
  });

  /* Prompt explorer (examples from the paper teaser) */
  const PROMPTS = [
    { id: 'category', group: 0, label: 'Category', family: 'Direct · Category', count: '×2',
      query: 'Detect all objects in 3D that match “dining table”.',
      encoding: 'Category names fill a fixed template: <code>Detect all objects in 3D that match this query: c.</code>' },
    { id: 'point', group: 0, label: 'Point', family: 'Direct · 2D point', count: '×1',
      query: 'A click (u, v) on the floor lamp → its metric 3D box.',
      encoding: 'Point coordinates are passed in [0, 1000]-normalized form; the query anchor starts at the click, one box per prompt.' },
    { id: 'box', group: 0, label: 'Box', family: 'Direct · 2D box', count: '×1',
      query: 'A 2D box (x₁, y₁, x₂, y₂) on the nightstand → its metric 3D box.',
      encoding: 'Box coordinates are passed in [0, 1000]-normalized form; the query anchor starts at the box center.' },
    { id: 'freeform', group: 0, label: 'Free-form text', family: 'Direct · Free-form text', count: '×1',
      query: '“the person in an orange t-shirt and dark shorts standing behind and to the right of the wooden bulletin board”',
      encoding: 'Free-form expressions are passed to the VLM verbatim; 600 parallel queries decode the target set.' },
    { id: 'multi', group: 0, label: 'Multiple targets', family: 'Direct · Multiple targets', count: '×7',
      query: '“all of the red and white plastic barriers on the road” → every instance.',
      encoding: 'Every candidate with targetness s ≥ 0.35 is kept, so one prompt can return many boxes.' },
    { id: 'notarget', group: 0, label: 'No target', family: 'Zero-target', count: '∅',
      query: '“the green watermelon on the white bedside table” → empty set.',
      encoding: 'When no candidate reaches s ≥ 0.35, the answer is the empty set instead of a hallucinated box.' },
    { id: 'appearance', group: 1, label: 'Appearance', family: 'Appearance', count: '×1',
      query: '“the large bed with light blue bedding”',
      encoding: 'Attribute-based referring: color, material, size, and state.' },
    { id: 'relative', group: 1, label: 'Relative position', family: 'Spatial · Relative position', count: '×2',
      query: '“the monitors visually above the desk”',
      encoding: 'Spatial referring resolved against the scene layout.' },
    { id: 'ordering', group: 1, label: 'Ordering', family: 'Spatial · Ordering', count: '×3',
      query: '“the first three cars parked on the left side of the street”',
      encoding: 'Ordinal and counting constraints fix the cardinality of the answer set.' },
    { id: 'intent', group: 1, label: 'Functional intent', family: 'Intent · Functional', count: '×1',
      query: '“I want to commute using public transit. Which vehicle here is designed to carry a large number of passengers along a set route?”',
      encoding: 'The target is implied by a goal rather than named.' },
    { id: 'multihop', group: 1, label: 'Multi-hop', family: 'Composition · Multi-hop', count: '×1',
      query: '“Which chair is closest to the printer that is near the pillow?”',
      encoding: 'Chained relations through intermediate anchor objects.' },
    { id: 'union', group: 1, label: 'Set union', family: 'Composition · Set union', count: '×2',
      query: '“the armchair in the corner by the window and the brown leather armchair in the center of the room”',
      encoding: 'Several sub-descriptions combined into one target set.' },
  ];

  const explorer = $('#prompt-explorer');
  if (explorer) {
    const groups = $$('[data-prompt-group]', explorer);
    const img = $('#prompt-image');
    const buttons = PROMPTS.map((p) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = p.label;
      b.setAttribute('aria-pressed', 'false');
      b.addEventListener('click', () => show(p));
      groups[p.group].append(b);
      return b;
    });
    PROMPTS.forEach((p) => { const pre = new Image(); pre.src = `static/images/prompts/${p.id}.jpg`; });
    const show = (p) => {
      buttons.forEach((b, i) => b.setAttribute('aria-pressed', String(PROMPTS[i] === p)));
      img.src = `static/images/prompts/${p.id}.jpg`;
      img.alt = `WorldGround3D prediction for: ${p.query}`;
      $('#prompt-family').textContent = p.family;
      $('#prompt-query').textContent = p.query;
      $('#prompt-encoding').innerHTML = p.encoding;
    };
    show(PROMPTS[0]);
  }

  /* WorldGround3D-Bench chart (Table 2 of the paper) */
  const BENCH = [
    ['GPT-6 Astra', 'prop', 15.14, 21.98, 28.81, 21.22, 28.71, 20.61, 41.79, 22.61],
    ['Gemini 4 Argon', 'prop', 23.4, 29.41, 39.29, 29.88, 35.23, 31.16, 58.18, 30.76],
    ['MiMo-Embodied-7B', 'open', 0.61, 0.62, 1.24, 0.62, 0.43, 0.27, 37.25, 0.85],
    ['HY-Embodied VLM 1.0', 'open', 0.67, 1.23, 1.46, 1.15, 1.52, 0.44, 29.38, 1.14],
    ['RynnBrain-1.1-9B', 'open', 1.76, 2.83, 6.8, 2.7, 1.04, 1.99, 75.05, 3.78],
    ['Nemotron-3.5-VL-120B', 'open', 3.52, 6.59, 7.34, 6.57, 11.09, 5.8, 78.41, 6.53],
    ['Cosmos3-Nano Reasoner', 'open', 15.19, 14.85, 22.51, 15.15, 20.36, 16.11, 51.48, 16.46],
    ['Qwen3.5-9B', 'open', 29.88, 23.23, 34.43, 24.35, 16.94, 20.81, 0.61, 24.88],
    ['GLM-5.3', 'open', 0.94, 1.36, 1.81, 1.09, 1.08, 0.56, 52.88, 1.24],
    ['Kimi K3', 'open', 10.53, 14.77, 17.1, 14.23, 18.36, 14.03, 81.89, 14.6],
    ['WildDet3D', 'det', 48.99, 39.2, 37.76, 37.41, 35.0, 29.53, 4.91, 37.51],
    ['WildDet3D-Agent', 'det', 46.28, 39.48, 47.22, 39.98, 40.56, 47.91, 12.67, 42.06],
    ['WorldGround3D', 'ours', 57.81, 53.39, 60.98, 53.59, 52.45, 59.15, 77.98, 56.31],
  ];
  const METRICS = {
    appear: [2, 'Appearance-family ODS (%).'],
    spatial: [3, 'Spatial-family ODS (%).'],
    intent: [4, 'Intent-family ODS (%).'],
    comp: [5, 'Composition-family ODS (%).'],
    ood: [6, 'ODS (%) on the unseen OOD split (ScanNet and Argoverse 2 queries).'],
    ap: [7, 'Center-distance AP (%).'],
    zt: [8, 'Zero-target rejection accuracy (%) on 3,788 queries with no matching object. VLMs that reject more often score far lower overall.'],
    ods: [9, 'ODS combines center-distance AP with translation, scale, and orientation errors.'],
  };
  const COLORS = { prop: '#b3a9a4', open: '#dcd5d0', det: '#4a4446', paper: '#d79aa5', ours: '#8f1329' };

  const barRow = (name, value, max, color, ours, label = value.toFixed(2)) => {
    const row = document.createElement('div');
    row.className = `bar-row${ours ? ' ours' : ''}`;
    row.innerHTML = `<span class="name" title="${name}">${name}</span><div class="bar-track"><div class="bar-fill" style="width:0;background:${color}"></div></div><b>${label}</b>`;
    requestAnimationFrame(() => requestAnimationFrame(() => { row.querySelector('.bar-fill').style.width = `${Math.max(0.4, (value / max) * 100)}%`; }));
    return row;
  };

  const chart = $('#bench-chart');
  if (chart) {
    const draw = (key) => {
      const [col, caption] = METRICS[key];
      const rows = BENCH.map((r) => ({ name: r[0], group: r[1], value: r[col] })).sort((a, b) => b.value - a.value);
      const max = Math.max(...rows.map((r) => r.value));
      chart.replaceChildren(...rows.map((r) => barRow(r.name, r.value, max, COLORS[r.group], r.group === 'ours' || r.group === 'paper')));
      $('#bench-caption').textContent = caption;
    };
    $$('#metric-controls button').forEach((b) => b.addEventListener('click', () => {
      $$('#metric-controls button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      draw(b.dataset.metric);
    }));
    draw('ods');
  }

  /* Zero-shot OOD mini charts (Table 4) */
  const OOD = {
    av2: [['Cube R-CNN', 8.9], ['OVM3D-Det', 8.8], ['3D-MOOD', 23.8], ['WildDet3D', 40.3], ['WorldGround3D', 46.5, true]],
    scannet: [['Cube R-CNN', 19.5], ['OVM3D-Det', 16.3], ['3D-MOOD', 31.5], ['WildDet3D', 48.9], ['WorldGround3D', 55.2, true]],
  };
  $$('[data-mini-chart]').forEach((el) => {
    const rows = OOD[el.dataset.miniChart];
    const max = Math.max(...rows.map((r) => r[1]));
    el.replaceChildren(...rows.map(([n, v, ours]) => barRow(n, v, max, ours ? COLORS.ours : COLORS.prop, ours, v.toFixed(1))));
  });

  /* Ablation delta charts (Table 6) */
  const ABL = {
    bench: { base: 50.87, rows: [['w/o multi-layer fuse', 48.00], ['w/o query denoising', 47.59], ['w/o virtual depth', 48.08], ['w/o surface lifting', 49.38], ['Pixel depth head', 46.13], ['w/o WorldGround3D-1M', 40.95], ['Full data', 56.31]] },
    av2: { base: 45.28, rows: [['w/o multi-layer fuse', 40.27], ['w/o query denoising', 39.12], ['w/o virtual depth', 25.70], ['w/o surface lifting', 40.14], ['Pixel depth head', 32.14], ['w/o WorldGround3D-1M', 41.13], ['Full data', 46.50]] },
  };
  $$('[data-delta-chart]').forEach((el) => {
    const { base, rows } = ABL[el.dataset.deltaChart];
    const deltas = rows.map(([n, v]) => [n, v - base]);
    const max = Math.max(...deltas.map((d) => Math.abs(d[1])));
    el.replaceChildren(...deltas.map(([n, d]) => {
      const sign = d >= 0 ? '+' : '−';
      return barRow(n, Math.abs(d), max, d >= 0 ? COLORS.ours : COLORS.prop, d >= 0, `${sign}${Math.abs(d).toFixed(2)}`);
    }));
  });

  /* Lightbox */
  const box = $('#lightbox');
  if (box && typeof box.showModal === 'function') {
    const boxImg = $('img', box);
    $$('[data-lightbox]').forEach((img) => img.addEventListener('click', () => {
      boxImg.src = img.currentSrc || img.src;
      boxImg.alt = img.alt;
      box.showModal();
    }));
    box.addEventListener('click', (e) => { if (e.target === box || e.target.hasAttribute('data-close')) box.close(); });
  }

  /* Copy BibTeX */
  $('#copy-bibtex')?.addEventListener('click', async () => {
    const status = $('#copy-status');
    try {
      await navigator.clipboard.writeText($('#bibtex-code').textContent);
      status.textContent = 'Copied to clipboard.';
    } catch {
      status.textContent = 'Copy failed; please select the text manually.';
    }
  });
})();
