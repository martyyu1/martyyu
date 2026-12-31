// Edit project text in content.json; change layout and behavior here.
const main = document.querySelector('main');
const dialog = document.querySelector('#image-viewer');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const mobileLayout = matchMedia('(max-width: 800px)');
let content, media = {}, sectionObserver, revealObserver, renderedRoute = '';
let viewerTrigger, scrollFrame, lastViewerPoint;
const icons = {
  arrow: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M5 19 19 5M5 5h14v14"/></svg>',
  down: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M12 4v16m-6-6 6 6 6-6"/></svg>',
  back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M20 12H4m6-6-6 6 6 6"/></svg>'
};
const esc = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[c]));
const emailHref = () => `mailto:${content.email.trim()}?subject=Portfolio%20inquiry`;
const theme = slug => `theme-${slug}`;
const coverDescription = p => p.coverAlt || p.shortTitle + ' project preview';
function imageTag(url, alt, {eager = false, className = ''} = {}) {
  const info = media[url];
  return `<img class="${className}" src="${esc(info?.preview || url)}" alt="${esc(alt)}" ${info ? `width="${info.width}" height="${info.height}"` : ''} loading="${eager ? 'eager' : 'lazy'}" decoding="async"${eager ? ' fetchpriority="high"' : ''}>`;
}
function inline(text) {
  return esc(text).replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_, label, url) => {
    if (!/^(assets\/|https:\/\/)/.test(url)) return label;
    return `<a href="${url}" target="_blank" rel="noopener">${label}<span class="sr-only"> (opens in a new tab)</span></a>`;
  }).replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
}
function figure(alt, url) {
  return `<figure><button class="artifact" data-image="${esc(url)}" data-alt="${esc(alt)}" aria-haspopup="dialog" aria-label="Enlarge: ${esc(alt)}">${imageTag(url, alt)}<span class="enlarge" aria-hidden="true">${icons.arrow}</span></button><figcaption>${esc(alt)}</figcaption></figure>`;
}
function blocks(text) {
  const lines = text.trim().split('\n');
  let out = '';
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;
    const img = line.match(/^!\[([^\]]*)\]\(([^)]+)\)$/);
    if (img) { out += figure(img[1], img[2]); continue; }
    if (line.startsWith('### ')) { out += `<h3>${inline(line.slice(4))}</h3>`; continue; }
    if (line.startsWith('|')) {
      const rows = [];
      while (i < lines.length && lines[i].trim().startsWith('|')) {
        rows.push(lines[i].trim().split('|').slice(1, -1).map(x => x.trim())); i++;
      }
      i--;
      const [head, ...body] = rows.filter(r => !r.every(x => /^:?-+:?$/.test(x)));
      out += `<div class="table-scroll" role="region" aria-label="Research comparison table" tabindex="0"><table><thead><tr>${head.map(x => `<th scope="col">${inline(x)}</th>`).join('')}</tr></thead><tbody>${body.map(r => `<tr>${r.map(x => `<td>${inline(x)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
      continue;
    }
    if (line.startsWith('> ')) { out += `<blockquote><p>${inline(line.slice(2))}</p></blockquote>`; continue; }
    const caption = line.startsWith('*') && !line.startsWith('**') && line.endsWith('*');
    out += `<p${caption ? ' class="caption"' : ''}>${inline(caption ? line.slice(1, -1) : line)}</p>`;
  }
  return out;
}
function home() {
  document.title = 'Marty Yu — UX Design & Research';
  const first = content.projects[0];
  main.innerHTML = `<div class="wrap">
    <section class="home-intro" aria-labelledby="home-heading">
      <div class="intro-copy"><h1 id="home-heading">I design clear,<br><em>trustworthy</em><br>experiences for<br>complex systems.</h1>
      <p>Hi, I’m Marty, a UX designer and researcher with an engineering background.</p>
      <a class="text-link work-link" href="#/home/work">Explore selected work ${icons.down}</a></div>
      <div class="evidence-preview">
        <div id="project-preview" role="tabpanel" aria-labelledby="preview-tab-${first.slug}">
          <a class="preview-image ${theme(first.slug)}" href="#/${first.slug}">${imageTag(first.cover, coverDescription(first), {eager:true})}<span class="preview-open" aria-hidden="true">${icons.arrow}</span></a>
          <p class="preview-title">${esc(first.shortTitle)}</p>
        </div>
        <div class="preview-tabs" role="tablist" aria-label="Preview a project">${content.projects.map((p,i) => `<button id="preview-tab-${p.slug}" role="tab" type="button" aria-selected="${i===0}" aria-controls="project-preview" tabindex="${i===0?'0':'-1'}" data-preview="${p.slug}">${({map:'MAP',checkr:'Checkr',greatway:'Greatway',instructure:'Canvas',dearborn:'Dearborn'})[p.slug]}</button>`).join('')}</div>
      </div>
    </section>
    <section class="selected-work" id="work" aria-labelledby="selected-work">
      <div class="section-heading"><h2 id="selected-work">Selected work</h2><p>Research, design, and the thinking in between.</p></div>
      ${content.projects.map(p => `<a class="project-row ${theme(p.slug)}" data-project="${p.slug}" href="#/${p.slug}">
        <div class="project-cover">${imageTag(p.cover, coverDescription(p))}<span class="cover-arrow" aria-hidden="true">${icons.arrow}</span></div>
        <div class="project-copy"><p class="project-meta">${esc(p.category)}</p><h3>${esc(p.title)}</h3><p class="project-description">${esc(p.description)}</p><span class="project-action text-link">Explore the project ${icons.arrow}</span></div>
      </a>`).join('')}
    </section>
    <section id="about" class="about" aria-labelledby="about-heading">
      <div class="portrait-wrap">${imageTag(content.portrait, 'Portrait of Marty Yu', {className:'portrait'})}<p>Marty Yu <span>UX Design & Research</span></p></div>
      <div class="about-copy"><h2 id="about-heading">A research mindset.<br>An engineering perspective.</h2>
      <p>I’m studying User Experience Research and Design at the University of Michigan, with a background in Electrical and Computer Engineering from Shanghai Jiao Tong University.</p>
      <p>I bring together user research, interaction design, and technical understanding to make complex products easier to use. My experience includes UX internships at LLM Strategies and 51 Careers.</p>
      <p class="about-small">Outside of work, you’ll find me playing basketball or listening to music.</p>
      <a class="text-link" data-email-link href="${esc(emailHref())}" aria-label="Email Marty Yu at ${esc(content.email)}">Let’s connect ${icons.arrow}</a></div>
    </section>
  </div>`;
}
function project(p) {
  document.title = p.title + ' — Marty Yu';
  const sections = p.markdown.split(/^## /m);
  const intro = sections.shift().split('\n').filter(x => x.trim());
  const subtitle = intro[1], meta = intro[2].replaceAll('**', '');
  // The cover above already shows the first artifact; do not repeat it in the lead.
  const lead = intro.slice(3).filter(line => !/^!\[/.test(line)).join('\n');
  const idx = content.projects.findIndex(x => x.slug === p.slug);
  const next = content.projects[(idx + 1) % content.projects.length];
  const parsed = sections.map((s,i) => { const k=s.indexOf('\n'); return {id:'section-'+i,title:s.slice(0,k).trim(),body:s.slice(k+1)}; });
  main.innerHTML = `<div class="wrap ${theme(p.slug)}">
    <header class="case-header"><a href="#/home/work" class="back text-link">${icons.back} All projects</a>
      <h1>${esc(p.title)}</h1><div class="case-overview"><p class="case-subtitle">${esc(subtitle)}</p><p class="case-category">${esc(meta)}</p></div>
      <button class="case-hero artifact" data-image="${esc(p.cover)}" data-alt="${esc(coverDescription(p))}" aria-label="Enlarge ${esc(p.shortTitle)} cover" aria-haspopup="dialog">${imageTag(p.cover, coverDescription(p), {eager:true})}<span class="enlarge" aria-hidden="true">${icons.arrow}</span></button>
      ${p.coverSource ? `<p class="cover-credit">Canvas interface shown for product context, not a team-designed screen. Image: <a href="${esc(p.coverSource)}" target="_blank" rel="noopener">Instructure Canvas Guides</a> · <a href="${esc(p.coverLicense)}" target="_blank" rel="noopener">CC BY-NC-SA 4.0</a>. Unmodified screenshot, resized for display.</p>` : ''}
    </header>
    <div class="case-layout"><aside class="case-toc" aria-label="Project contents"><details${mobileLayout.matches?'':' open'}><summary>In this project <span aria-hidden="true">+</span></summary><div class="toc-links"><p class="toc-label">Inside the process</p>${parsed.map(s => `<a href="#/${p.slug}/${s.id}">${esc(s.title)}</a>`).join('')}<div class="reading-track" aria-hidden="true"><span></span></div></div></details></aside>
    <article class="case-body"><div class="case-lead">${blocks(lead)}</div>${parsed.map(s => `<section id="${s.id}"><h2>${esc(s.title)}</h2>${blocks(s.body)}</section>`).join('')}</article></div>
    <a class="case-next ${theme(next.slug)}" href="#/${next.slug}"><div><p>Continue exploring</p><h2>${esc(next.shortTitle)}</h2><span class="text-link">Next project ${icons.arrow}</span></div><div class="next-image">${imageTag(next.cover,coverDescription(next))}</div></a>
  </div>`;
  if ('IntersectionObserver' in window) {
    sectionObserver = new IntersectionObserver(entries => {
      for (const e of entries) if (e.isIntersecting) main.querySelectorAll('.toc-links a').forEach(a => a.setAttribute('aria-current',String(a.hash.endsWith('/'+e.target.id))));
    }, {rootMargin:'-120px 0px -55% 0px'});
    parsed.forEach(s => sectionObserver.observe(document.getElementById(s.id)));
  }
}
function setupReveals() {
  if (reducedMotion.matches || !('IntersectionObserver' in window)) return;
  revealObserver = new IntersectionObserver(entries => entries.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('revealed'); revealObserver.unobserve(e.target); }
  }), {threshold:0.06});
  main.querySelectorAll('.project-row,.about,.case-body section,.case-next').forEach(el => {
    // Never hide content: only a subtle positional settle is added.
    el.classList.add('reveal'); revealObserver.observe(el);
  });
}
function route() {
  const [slug='home',target] = (location.hash.replace(/^#\/?/,'') || 'home').split('/');
  if (location.hash === '#main') { main.focus({preventScroll:true}); return; }
  const key = slug === 'about' ? 'home' : slug;
  const changed = key !== renderedRoute;
  if (changed) {
    sectionObserver?.disconnect(); revealObserver?.disconnect();
    if (dialog.open) dialog.close();
    const p = content.projects.find(item => item.slug === key);
    if (p) project(p); else home();
    renderedRoute = key;
    document.body.dataset.page = p ? 'case' : 'home';
    scrollTo({top:0,left:0,behavior:'instant'});
    setupReveals(); main.focus({preventScroll:true});
  }
  document.querySelectorAll('.site-header nav a').forEach(a => {
    const active = (slug==='about' && a.hash==='#/about') || (slug!=='about' && a.hash==='#/home');
    if (active) a.setAttribute('aria-current','page'); else a.removeAttribute('aria-current');
  });
  const destination = slug === 'about' ? 'about' : target;
  if (!destination && !changed) {
    scrollTo({top:0,left:0,behavior:'instant'});
    main.focus({preventScroll:true});
  }
  if (destination) requestAnimationFrame(() => {
    // Collapse first: otherwise removing the mobile menu shifts the target under the header.
    if (mobileLayout.matches) main.querySelector('.case-toc details')?.removeAttribute('open');
    const el = document.getElementById(destination);
    const nearby = el && Math.abs(el.getBoundingClientRect().top) < innerHeight * 1.5;
    el?.scrollIntoView({behavior:!reducedMotion.matches&&!changed&&nearby?'smooth':'instant'});
    if (el) { el.setAttribute('tabindex','-1'); el.focus({preventScroll:true}); }
  });
  updateProgress();
}
function updatePreview(slug, focus=false) {
  const p = content.projects.find(p => p.slug === slug), panel = document.querySelector('#project-preview');
  if (!p || !panel) return;
  panel.setAttribute('aria-labelledby','preview-tab-'+slug);
  panel.innerHTML = `<a class="preview-image ${theme(slug)}" href="#/${slug}">${imageTag(p.cover,coverDescription(p),{eager:true})}<span class="preview-open" aria-hidden="true">${icons.arrow}</span></a><p class="preview-title">${esc(p.shortTitle)}</p>`;
  document.querySelectorAll('[data-preview]').forEach(b => {
    const active = b.dataset.preview === slug;
    b.setAttribute('aria-selected',String(active)); b.tabIndex=active?0:-1;
    if (active && focus) b.focus();
  });
}
function updateProgress() {
  scrollFrame=null;
  const track=document.querySelector('.reading-track span');
  if (track) {
    const article=document.querySelector('.case-body'), top=article.getBoundingClientRect().top+scrollY-140;
    const length=Math.max(1,article.offsetHeight-innerHeight+140);
    track.style.transform=`scaleX(${Math.max(0,Math.min(1,(scrollY-top)/length))})`;
  }
  document.querySelector('.site-header').classList.toggle('scrolled',scrollY>12);
}
function openViewer(button) {
  viewerTrigger=button;
  document.querySelector('#viewer-image').src=button.dataset.image;
  document.querySelector('#viewer-image').alt=button.dataset.alt;
  document.querySelector('#viewer-caption').textContent=button.dataset.alt;
  document.querySelector('#viewer-original').href=button.dataset.image;
  dialog.classList.remove('actual-size');
  document.querySelector('#viewer-zoom').textContent='Actual size';
  document.querySelector('#viewer-zoom').setAttribute('aria-pressed','false');
  document.body.classList.add('viewer-open'); dialog.showModal();
  document.querySelector('.viewer-scroll').scrollTo(0,0); document.querySelector('#viewer-close').focus();
}
document.addEventListener('click',event => {
  const routeLink=event.target.closest('a[href^="#/"]');
  if (routeLink && routeLink.hash===location.hash) { event.preventDefault(); route(); }
  const image=event.target.closest('[data-image]'); if(image) openViewer(image);
  const tab=event.target.closest('[data-preview]'); if(tab) updatePreview(tab.dataset.preview);
});
document.addEventListener('keydown',event => {
  if(!event.target.matches('[data-preview]') || !['ArrowLeft','ArrowRight','Home','End'].includes(event.key)) return;
  event.preventDefault();
  const tabs=[...document.querySelectorAll('[data-preview]')], i=tabs.indexOf(event.target);
  const next=event.key==='Home'?0:event.key==='End'?tabs.length-1:(i+(event.key==='ArrowRight'?1:-1)+tabs.length)%tabs.length;
  updatePreview(tabs[next].dataset.preview,true);
});
document.querySelector('#viewer-close').onclick=()=>dialog.close();
document.querySelector('#viewer-zoom').onclick=event=>{
  const actual=dialog.classList.toggle('actual-size');
  event.currentTarget.textContent=actual?'Fit to screen':'Actual size'; event.currentTarget.setAttribute('aria-pressed',String(actual));
};
dialog.addEventListener('pointerdown',event=>{lastViewerPoint=event.target;});
dialog.addEventListener('click',event=>{if(event.target===dialog && lastViewerPoint===dialog)dialog.close();});
dialog.addEventListener('close',()=>{document.body.classList.remove('viewer-open');if(viewerTrigger?.isConnected)viewerTrigger.focus({preventScroll:true});});
mobileLayout.addEventListener('change',event=>{const details=main.querySelector('.case-toc details');if(details)details.open=!event.matches;});
window.addEventListener('hashchange',route);
window.addEventListener('scroll',()=>{if(!scrollFrame)scrollFrame=requestAnimationFrame(updateProgress);},{passive:true});
window.addEventListener('resize',updateProgress);
document.querySelector('#copy-email').addEventListener('click', async event => {
  const button = event.currentTarget;
  const email = content?.email.trim() || document.querySelector('[data-email-address]').textContent.trim();
  const status = document.querySelector('#email-status');
  try {
    await navigator.clipboard.writeText(email);
    button.textContent = 'Copied';
    status.textContent = 'Email address copied. Paste it into your preferred email service.';
  } catch {
    button.textContent = 'Copy email';
    status.textContent = `Copy isn’t available in this browser. Select and copy ${email} above.`;
  }
});
Promise.all([
  fetch('content.json?v=checkr1', {cache:'no-cache'}).then(r=>{if(!r.ok)throw Error('Content unavailable');return r.json();}),
  fetch('media.json?v=checkr1').then(r=>r.ok?r.json():{}).catch(()=>({}))
]).then(([data,images])=>{
  content=data;media=images;
  document.querySelectorAll('[data-email-link]').forEach(link=>{
    link.href=emailHref();
    link.setAttribute('aria-label',`Email Marty Yu at ${content.email}`);
    if(link.hasAttribute('data-email-address'))link.textContent=content.email;
  });
  route();
}).catch(()=>{
  main.innerHTML='<div class="wrap load-error"><h1>The project content could not load.</h1><p>Please refresh the page or open this preview through its local web server.</p><button type="button" onclick="location.reload()">Try again</button></div>';
});
