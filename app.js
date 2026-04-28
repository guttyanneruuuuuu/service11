(() => {
  'use strict';

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));
  const form = $('#ideaForm');
  const emptyState = $('#emptyState');
  const resultState = $('#resultState');
  const tabContent = $('#tabContent');
  const analyticsKey = 'puniscope.analytics.v1';
  const savedKey = 'puniscope.cards.v1';
  let currentPlan = null;
  let currentTab = 'plan';

  const dictionaries = {
    prefixes: ['ぷに', 'ぽよ', 'もふ', 'きら', 'ぴた', 'にゅる', 'もち', 'ふわ'],
    cores: ['ラボ', 'スイッチ', 'パスポート', 'レーダー', 'ポケット', 'リンク', 'ステージ', 'ブースト'],
    mechanics: ['翌朝にだけ届く', '1日1回しか押せない', '匿名なのに温度が残る', '常連が誘うほど育つ', 'スクショで完成する', '7日で消える', '音声なしで伝わる', '失敗も称号になる'],
    values: ['安心感', '続けやすさ', '見せたくなる証拠', '小さな達成', '放課後の居場所', '推しに近づく感覚', '努力の見える化', 'お客さん同士の会話のネタ'],
    ctas: ['今日の1ぷにを置く', 'カードを作って貼る', '3人だけ先行案内する', '明日の自分に送る', '限定リクエストを投げる']
  };

  const safe = (value, max = 180) => String(value || '')
    .replace(/[\u0000-\u001f\u007f]/g, ' ')
    .replace(/https?:\/\/\S+/gi, '[link]')
    .trim()
    .slice(0, max);

  const hashString = (input) => {
    let hash = 2166136261;
    for (let i = 0; i < input.length; i += 1) {
      hash ^= input.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
    return hash >>> 0;
  };

  const pick = (list, seed, offset = 0) => list[(seed + offset) % list.length];

  const clamp = (num, min, max) => Math.max(min, Math.min(max, num));

  function getAnalytics() {
    try { return JSON.parse(localStorage.getItem(analyticsKey)) || []; } catch { return []; }
  }

  function track(name, detail = {}) {
    if (navigator.doNotTrack === '1') return;
    const events = getAnalytics().slice(-180);
    events.push({ name, detail, ts: new Date().toISOString(), path: location.pathname, ref: document.referrer ? 'referrer' : 'direct' });
    localStorage.setItem(analyticsKey, JSON.stringify(events));
  }

  function buildPlan(data) {
    const seedSource = `${data.skill}|${data.twist}|${data.audience}|${data.pain}|${data.time}|${data.money}`;
    const seed = hashString(seedSource);
    const prefix = pick(dictionaries.prefixes, seed, 1);
    const core = pick(dictionaries.cores, seed, 3);
    const mechanic = pick(dictionaries.mechanics, seed, 5);
    const value = pick(dictionaries.values, seed, 7);
    const cta = pick(dictionaries.ctas, seed, 9);
    const rawScores = {
      viral: 58 + (seed % 37),
      build: 60 + ((seed >> 3) % 35),
      money: 54 + ((seed >> 5) % 39),
      safety: data.safeMode ? 88 + ((seed >> 7) % 10) : 70 + ((seed >> 7) % 20)
    };
    const bonus = data.twist.length > 10 ? 4 : 0;
    const scores = Object.fromEntries(Object.entries(rawScores).map(([k, v]) => [k, clamp(v + bonus, 35, 99)]));
    const total = Math.round((scores.viral * .34) + (scores.build * .24) + (scores.money * .26) + (scores.safety * .16));
    const name = `${prefix}${data.skill.replace(/\s/g, '').slice(0, 8)}${core}`;
    const hook = `${data.audience}の「${data.pain.slice(0, 34)}${data.pain.length > 34 ? '…' : ''}」を、${data.twist} × ${mechanic}で${value}に変える。`;
    const price = data.money === 'サブスク' ? '月額300〜780円' : data.money === 'デジタル教材' ? '買い切り480〜1,980円' : data.money === 'スポンサー' ? '月1社 3,000円〜' : '100〜500円の任意課金';

    return {
      id: seed.toString(36), seed, name, hook, total, scores,
      tag: `${data.time}で作る / ${data.money}型`,
      data,
      plan: [
        { title: '一言コンセプト', body: `${data.skill}を売りたい人が、${data.audience}に向けて「${cta}」だけで成果を感じられるマイクロサービス。` },
        { title: 'すげーポイント', body: `投稿・保存したくなる「ぷにカード」を毎回生成。${mechanic}ため、ただの便利ツールではなく日課化しやすい。` },
        { title: '週末MVP', body: `1. 入力フォーム 2. 診断ロジック 3. カード保存 4. 共有文コピー の4機能だけで公開。ログインなしで摩擦を消す。` },
        { title: '差別化メモ', body: `AIっぽい結果を返すだけでなく、SNSカード・収益化・PDCAまで1回で出す「行動変換ツール」にする。` }
      ],
      money: [
        { title: '無料導線', body: `診断とカード保存は無料。生成カードにサービス名を入れ、自然拡散を狙う。` },
        { title: '初期収益', body: `${price}で、テンプレ・深掘り診断・添削枠を販売。高校生でも在庫なしで始めやすい。` },
        { title: '伸びた後', body: `${data.audience}向けの学習/創作/イベント系パートナーを掲載。広告ではなく「おすすめ道具」として体験を壊さない。` },
        { title: 'KPI', body: `カード保存率20%、共有クリック率8%、有料テンプレCV1.5%を最初の目標にする。` }
      ],
      pdca: [
        { title: 'Plan', body: `仮説：${data.audience}は「${data.twist}」なら最初の一歩を投稿しやすい。計測：生成数、保存率、共有率。` },
        { title: 'Do', body: `1日目に既存フォロワー10人へ配布。2日目にX/TikTok向け投稿を3パターン。3日目にLPの見出しを変更。` },
        { title: 'Check', body: `保存率が低いならカードの見た目、共有率が低いなら投稿文、有料反応が低いなら価格/特典を見直す。` },
        { title: 'Act', body: `最も保存されたカードの構成を標準化し、次の7日間は1つの指標だけ改善する。` }
      ],
      shareText: `【${name}】\n${hook}\n\nPUNI SCORE: ${total}\n#PuniScope #個人店開発 #ぷに企画`,
      landing: `「${name}」は、${data.audience}のための${data.skill}×${data.twist}サービスです。\n${hook}\n今すぐ${cta}。登録なし・無料で始められます。`
    };
  }

  function renderScores(scores) {
    const labels = { viral: '拡散性', build: '作りやすさ', money: '収益性', safety: '安全性' };
    $('#scoreBars').replaceChildren(...Object.entries(scores).map(([key, value]) => {
      const item = document.createElement('div');
      item.className = 'score-item';
      const strong = document.createElement('strong');
      strong.append(document.createTextNode(labels[key]));
      const span = document.createElement('span');
      span.textContent = `${value}`;
      strong.append(span);
      const track = document.createElement('div');
      track.className = 'score-track';
      const fill = document.createElement('div');
      fill.className = 'score-fill';
      fill.classList.add(`w-${Math.round(value / 5) * 5}`);
      track.append(fill);
      item.append(strong, track);
      return item;
    }));
  }

  function renderTab(plan) {
    tabContent.replaceChildren();
    const source = currentTab === 'share'
      ? [
          { title: 'X向け投稿', body: plan.shareText },
          { title: 'LPファーストビュー', body: plan.landing },
          { title: '安全チェック', body: '購入者の個人情報を最小化し、誇大表現・二重価格・在庫数の偽装を避ける。問い合わせは記録に残る窓口へ集約する。' }
        ]
      : plan[currentTab];

    source.forEach((item) => {
      const card = document.createElement('article');
      card.className = 'info-card';
      const h4 = document.createElement('h4');
      h4.textContent = item.title;
      const p = document.createElement(currentTab === 'share' && item.title !== '安全チェック' ? 'pre' : 'p');
      p.className = currentTab === 'share' && item.title !== '安全チェック' ? 'copy-block' : '';
      p.textContent = item.body;
      card.append(h4, p);
      tabContent.append(card);
    });
  }

  function renderPlan(plan) {
    currentPlan = plan;
    emptyState.classList.add('hidden');
    resultState.classList.remove('hidden');
    $('#scoreBadge').textContent = `PUNI SCORE ${plan.total}`;
    $('#projectTag').textContent = plan.tag;
    $('#projectName').textContent = plan.name;
    $('#projectHook').textContent = plan.hook;
    renderScores(plan.scores);
    renderTab(plan);
    saveCard(plan);
  }

  function saveCard(plan) {
    try {
      const list = JSON.parse(localStorage.getItem(savedKey)) || [];
      const next = [plan, ...list.filter((item) => item.id !== plan.id)].slice(0, 12);
      localStorage.setItem(savedKey, JSON.stringify(next));
    } catch { /* ignore quota */ }
  }

  function encodePlan(plan) {
    const slim = { data: plan.data };
    const json = JSON.stringify(slim);
    return btoa(unescape(encodeURIComponent(json))).replace(/=+$/g, '');
  }

  function decodeHash() {
    const raw = location.hash.startsWith('#p=') ? location.hash.slice(3) : '';
    if (!raw || raw.length > 1600) return null;
    try {
      const padded = raw + '='.repeat((4 - raw.length % 4) % 4);
      const parsed = JSON.parse(decodeURIComponent(escape(atob(padded))));
      if (!parsed.data) return null;
      return Object.fromEntries(Object.entries(parsed.data).map(([k, v]) => [k, typeof v === 'boolean' ? v : safe(v, 180)]));
    } catch { return null; }
  }

  function drawShareCard(plan) {
    const canvas = $('#shareCanvas');
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const gradient = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
    gradient.addColorStop(0, '#ff62c7');
    gradient.addColorStop(.55, '#7f6cff');
    gradient.addColorStop(1, '#00c99a');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = 'rgba(255,255,255,.24)';
    blob(ctx, 930, 470, 250);
    blob(ctx, 90, 90, 160);
    roundRect(ctx, 70, 70, 1060, 490, 44, 'rgba(255,255,255,.78)');
    ctx.fillStyle = '#27172f';
    ctx.font = '900 34px sans-serif';
    ctx.fillText('PuniScope ぷに企画カード', 112, 132);
    ctx.font = '900 72px sans-serif';
    wrapText(ctx, plan.name, 112, 230, 900, 82, 2);
    ctx.font = '500 34px sans-serif';
    ctx.fillStyle = '#5b4a64';
    wrapText(ctx, plan.hook, 112, 340, 900, 44, 3);
    roundRect(ctx, 112, 480, 300, 70, 35, '#27172f');
    ctx.fillStyle = '#fff';
    ctx.font = '900 32px sans-serif';
    ctx.fillText(`PUNI SCORE ${plan.total}`, 145, 526);
    ctx.fillStyle = '#27172f';
    ctx.font = '700 28px sans-serif';
    ctx.fillText('#PuniScope #ぷに企画', 760, 526);
    return canvas;
  }

  function blob(ctx, x, y, r) {
    ctx.beginPath();
    ctx.ellipse(x, y, r * 1.08, r * .86, .4, 0, Math.PI * 2);
    ctx.fill();
  }

  function roundRect(ctx, x, y, w, h, r, fill) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
  }

  function wrapText(ctx, text, x, y, maxWidth, lineHeight, maxLines = 99) {
    const chars = Array.from(text);
    let line = '';
    let lines = 0;
    chars.forEach((char, index) => {
      const test = line + char;
      if (ctx.measureText(test).width > maxWidth && line) {
        ctx.fillText(line, x, y + lines * lineHeight);
        line = char;
        lines += 1;
      } else {
        line = test;
      }
      if (index === chars.length - 1 && lines < maxLines) ctx.fillText(line, x, y + lines * lineHeight);
    });
  }

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const fd = new FormData(form);
    const data = {
      skill: safe(fd.get('skill'), 60),
      twist: safe(fd.get('twist'), 60),
      audience: safe(fd.get('audience'), 60),
      pain: safe(fd.get('pain'), 180),
      time: safe(fd.get('time'), 40),
      money: safe(fd.get('money'), 40),
      safeMode: fd.get('safeMode') === 'on'
    };
    if (Object.values(data).some((v) => typeof v === 'string' && v.length < 2)) return;
    const plan = buildPlan(data);
    renderPlan(plan);
    history.replaceState(null, '', `#p=${encodePlan(plan)}`);
    track('generate', { score: plan.total, money: data.money });
  });

  $$('.tab').forEach((button) => {
    button.addEventListener('click', () => {
      currentTab = button.dataset.tab;
      $$('.tab').forEach((tab) => tab.classList.toggle('active', tab === button));
      if (currentPlan) renderTab(currentPlan);
      track('tab_open', { tab: currentTab });
    });
  });

  $('#randomDemo').addEventListener('click', () => {
    const demo = {
      skill: '手作りキャンドル', twist: '雨の日だけ香りの名前を買う人が決める', audience: '週末に部屋を整えたい会社員',
      pain: '量産品だと気分が上がらず、誰かに話したくなる買い物体験が少ない', time: '週末だけ', money: '投げ銭', safeMode: true
    };
    Object.entries(demo).forEach(([key, value]) => {
      const el = form.elements[key];
      if (!el) return;
      if (el.type === 'checkbox') el.checked = value;
      else el.value = value;
    });
    form.requestSubmit();
    $('#maker').scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  $('#copyLink').addEventListener('click', async () => {
    if (!currentPlan) return;
    const url = `${location.origin}${location.pathname}#p=${encodePlan(currentPlan)}`;
    try {
      await navigator.clipboard.writeText(`${currentPlan.shareText}\n${url}`);
      $('#copyLink').textContent = 'コピー済み';
      setTimeout(() => { $('#copyLink').textContent = 'URLコピー'; }, 1400);
      track('copy_share');
    } catch {
      alert('コピーできませんでした。ブラウザの共有メニューを使ってください。');
    }
  });

  $('#downloadCard').addEventListener('click', () => {
    if (!currentPlan) return;
    const canvas = drawShareCard(currentPlan);
    const link = document.createElement('a');
    link.download = `puniscope-${currentPlan.id}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
    track('download_card');
  });

  $('#analyticsBtn').addEventListener('click', () => {
    const events = getAnalytics();
    const counts = events.reduce((acc, event) => {
      acc[event.name] = (acc[event.name] || 0) + 1;
      return acc;
    }, {});
    const summary = $('#analyticsSummary');
    summary.replaceChildren(...[
      ['総イベント', events.length],
      ['生成数', counts.generate || 0],
      ['共有コピー', counts.copy_share || 0],
      ['PNG保存', counts.download_card || 0],
      ['直近タブ閲覧', counts.tab_open || 0],
      ['初回訪問', events[0]?.ts?.slice(0, 10) || '-']
    ].map(([label, value]) => {
      const div = document.createElement('div');
      div.className = 'metric';
      const strong = document.createElement('strong');
      strong.textContent = String(value);
      const span = document.createElement('span');
      span.textContent = label;
      div.append(strong, span);
      return div;
    }));
    $('#analyticsDialog').showModal();
    track('analytics_open');
  });

  $('#resetAnalytics').addEventListener('click', () => {
    localStorage.removeItem(analyticsKey);
    $('#analyticsDialog').close();
  });

  const restored = decodeHash();
  if (restored) {
    const plan = buildPlan(restored);
    renderPlan(plan);
    Object.entries(restored).forEach(([key, value]) => {
      const el = form.elements[key];
      if (!el) return;
      if (el.type === 'checkbox') el.checked = Boolean(value);
      else el.value = value;
    });
  }

  track('page_view', { hasHash: Boolean(restored), utm: new URLSearchParams(location.search).get('utm_source') || '' });
})();
