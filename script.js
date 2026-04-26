// =================================================
// IGARASHI · website behavior
// =================================================

const CONFIG = {

  API_URL: 'http://localhost:3000',

  DISCORD_INVITE: 'https://discord.gg/eAgyWzdVZ',
  APPLY_FORM:     'https://forms.gle/your-form',
};

(() => {
  const loader = document.getElementById('loader');
  if (!loader) return;
  const fill  = document.getElementById('loaderFill');
  const wave1 = document.getElementById('loaderWave1');
  const wave2 = document.getElementById('loaderWave2');
  const bar   = document.getElementById('loaderBar');
  const pct   = document.getElementById('loaderPct');

  const DURATION = 3000;
  const start = performance.now();
  const ease = (t) => 1 - Math.pow(1 - t, 1.8);

  function tick(now) {
    const t = Math.min((now - start) / DURATION, 1);
    const p = ease(t);
    const offset = (1 - p) * 100;
    fill.style.transform  = `translateY(${offset}%)`;
    wave1.style.transform = `translateY(${offset - 2}%)`;
    wave2.style.transform = `translateY(${offset - 4}%)`;
    bar.style.right = `${(1 - p) * 100}%`;
    pct.textContent = `${Math.floor(p * 100)}%`;
    if (t < 1) requestAnimationFrame(tick);
    else dismiss();
  }
  function dismiss() {
    setTimeout(() => loader.classList.add('done'), 300);
    setTimeout(() => loader.remove(), 1200);
  }
  if (document.readyState === 'complete') requestAnimationFrame(tick);
  else window.addEventListener('load', () => requestAnimationFrame(tick), { once: true });
})();

(() => {
  const glow = document.getElementById('cursorGlow');
  if (!glow || matchMedia('(hover: none)').matches) return;
  let x = innerWidth / 2, y = innerHeight / 2, tx = x, ty = y;
  document.addEventListener('mousemove', (e) => {
    tx = e.clientX; ty = e.clientY;
    glow.style.opacity = '1';
  });
  document.addEventListener('mouseleave', () => { glow.style.opacity = '0'; });
  function animate() {
    x += (tx - x) * 0.12;
    y += (ty - y) * 0.12;
    glow.style.left = `${x}px`;
    glow.style.top  = `${y}px`;
    requestAnimationFrame(animate);
  }
  animate();
})();

const io = new IntersectionObserver((entries) => {
  entries.forEach((e) => {
    if (e.isIntersecting) {
      e.target.classList.add('visible');
      io.unobserve(e.target);
    }
  });
}, { threshold: 0.15, rootMargin: '0px 0px -80px 0px' });
document.querySelectorAll('.reveal').forEach((el) => io.observe(el));

function watchReveals(root) {
  (root || document).querySelectorAll('.reveal:not(.visible)').forEach((el) => io.observe(el));
}

function wireCardLights(root) {
  (root || document).querySelectorAll('.bento-card, .rank-card, .member-card').forEach((card) => {
    if (card.dataset.lit) return;
    card.dataset.lit = '1';
    card.addEventListener('mousemove', (e) => {
      const r = card.getBoundingClientRect();
      card.style.setProperty('--mx', `${e.clientX - r.left}px`);
      card.style.setProperty('--my', `${e.clientY - r.top}px`);
    });
  });
}
wireCardLights();

(() => {
  const sections = document.querySelectorAll('section[id]');
  const links = document.querySelectorAll('.island-link');
  const nav = document.getElementById('nav');

  const spy = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting) {
        const id = e.target.id;
        links.forEach((l) => {
          if (l.classList.contains('island-cta')) return;
          l.classList.toggle('active', l.dataset.section === id);
        });
      }
    });
  }, { rootMargin: '-40% 0px -55% 0px', threshold: 0 });
  sections.forEach((s) => spy.observe(s));

  addEventListener('scroll', () => {
    nav.classList.toggle('scrolled', scrollY > 60);
  }, { passive: true });
})();

document.querySelectorAll('a[href^="#"]').forEach((a) => {
  a.addEventListener('click', (e) => {
    const id = a.getAttribute('href');
    if (id.length <= 1) return;
    const target = document.querySelector(id);
    if (!target) return;
    e.preventDefault();
    target.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
});

const dl = document.getElementById('discord-link');
const al = document.getElementById('apply-link');
if (dl) { dl.href = CONFIG.DISCORD_INVITE; dl.target = '_blank'; dl.rel = 'noopener'; }
if (al) { al.href = CONFIG.APPLY_FORM;     al.target = '_blank'; al.rel = 'noopener'; }

async function loadRoster() {
  try {
    const res = await fetch(`${CONFIG.API_URL}/api/roster`, { cache: 'no-store' });
    if (!res.ok) throw new Error(`status ${res.status}`);
    const data = await res.json();
    renderRanks(data.roles, data.members);
    renderRoster(data.members, data.roles);
    setLiveCount(data.members.length);
    setMeta(`Live · ${data.members.length} members · synced ${new Date().toLocaleTimeString()}`);
    return true;
  } catch (e) {
    console.warn('Live roster unavailable:', e.message);
    renderFallback();
    return false;
  }
}

function setLiveCount(n) {
  const el = document.getElementById('liveCount');
  if (el) el.textContent = n;
}
function setMeta(text) {
  const el = document.getElementById('rosterMeta');
  if (el) el.textContent = text;
}

function renderRanks(roles, members) {
  const grid = document.getElementById('rankGrid');
  if (!grid) return;

  const visible = roles.filter(r => r.memberCount > 0);
  if (visible.length === 0) {
    grid.innerHTML = `<div class="rank-card"><div class="rank-card-bar"></div>
      <div class="rank-card-name">No roles found</div>
      <div class="rank-card-meta">Add roles in Discord first</div></div>`;
    return;
  }

  const byRole = {};
  for (const m of members) {
    if (!m.highestRoleId) continue;
    (byRole[m.highestRoleId] ||= []).push(m);
  }

  grid.innerHTML = visible.map((r) => {
    const list = (byRole[r.id] || []).slice(0, 4);
    const more = (byRole[r.id]?.length || 0) - list.length;
    const avatars = list.map(m => `<img src="${m.avatar}" alt="" loading="lazy">`).join('');
    const moreEl = more > 0 ? `<div class="rank-card-more">+${more}</div>` : '';
    return `
      <div class="rank-card" style="--rank-color:${r.color || '#ff2e4d'}">
        <div class="rank-card-bar"></div>
        <div class="rank-card-name">${escapeHTML(r.name)}</div>
        <div class="rank-card-meta">${r.memberCount} member${r.memberCount !== 1 ? 's' : ''}</div>
        <div class="rank-card-avatars">${avatars}${moreEl}</div>
      </div>
    `;
  }).join('');
  wireCardLights(grid);
}

function renderRoster(members, roles) {
  const grid = document.getElementById('memberGrid');
  const filters = document.getElementById('rosterFilters');
  if (!grid) return;

  const roleMap = Object.fromEntries(roles.map(r => [r.id, r]));

  const sorted = [...members].sort((a, b) => {
    const aPos = roleMap[a.highestRoleId]?.position ?? -1;
    const bPos = roleMap[b.highestRoleId]?.position ?? -1;
    if (bPos !== aPos) return bPos - aPos;
    return a.username.localeCompare(b.username);
  });

  grid.innerHTML = sorted.map((m) => {
    const role = roleMap[m.highestRoleId];
    const color = role?.color || '#ff2e4d';
    return `
      <div class="member-card" data-role="${m.highestRoleId || ''}" style="--rank-color:${color}">
        <img src="${m.avatar}" alt="${escapeHTML(m.username)}" loading="lazy"
             onerror="this.style.opacity='0.2'">
        <h4>${escapeHTML(m.username)}</h4>
        <div class="member-role">${escapeHTML(m.highestRoleName || 'Member')}</div>
      </div>
    `;
  }).join('');
  wireCardLights(grid);

  if (!filters) return;
  const rolesWithMembers = roles.filter(r => r.memberCount > 0);
  filters.innerHTML =
    `<button class="filter-chip active" data-filter="all">All · ${members.length}</button>` +
    rolesWithMembers.map(r =>
      `<button class="filter-chip" data-filter="${r.id}">${escapeHTML(r.name)} · ${r.memberCount}</button>`
    ).join('');

  filters.querySelectorAll('.filter-chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      filters.querySelectorAll('.filter-chip').forEach(c => c.classList.remove('active'));
      chip.classList.add('active');
      const f = chip.dataset.filter;
      grid.querySelectorAll('.member-card').forEach((card) => {
        card.style.display = (f === 'all' || card.dataset.role === f) ? '' : 'none';
      });
    });
  });
}

function renderFallback() {
  const grid = document.getElementById('rankGrid');
  const memberGrid = document.getElementById('memberGrid');
  const filters = document.getElementById('rosterFilters');

  if (grid) {
    grid.innerHTML = `
      <div class="rank-card" style="--rank-color:#ff2e4d">
        <div class="rank-card-bar"></div>
        <div class="rank-card-name">Live data offline</div>
        <div class="rank-card-meta">Bot unreachable at ${escapeHTML(CONFIG.API_URL)}</div>
      </div>`;
  }
  if (memberGrid) {
    memberGrid.innerHTML = `
      <div class="member-card" style="grid-column: 1 / -1; --rank-color:#8a0a22">
        <h4 style="margin-top:0.5rem">Roster offline</h4>
        <div class="member-role">Start the bot · npm start</div>
      </div>`;
  }
  if (filters) filters.innerHTML = '';
  setMeta(`Set CONFIG.API_URL in script.js to your bot endpoint`);
  setLiveCount('—');
}

function escapeHTML(s = '') {
  return String(s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

loadRoster();
setInterval(loadRoster, 60_000);
