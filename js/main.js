const menuButton=document.querySelector('.menu-toggle');const nav=document.querySelector('.site-nav');menuButton.addEventListener('click',()=>{const open=menuButton.getAttribute('aria-expanded')!=='true';menuButton.setAttribute('aria-expanded',String(open));menuButton.setAttribute('aria-label',open?'Close menu':'Open menu');nav.classList.toggle('open',open)});nav.querySelectorAll('a').forEach(link=>link.addEventListener('click',()=>{nav.classList.remove('open');menuButton.setAttribute('aria-expanded','false');menuButton.setAttribute('aria-label','Open menu')}));document.getElementById('year').textContent=new Date().getFullYear();if('IntersectionObserver'in window&&!matchMedia('(prefers-reduced-motion: reduce)').matches){document.documentElement.classList.add('js-ready');const observer=new IntersectionObserver(entries=>entries.forEach(entry=>{if(entry.isIntersecting){entry.target.classList.add('visible');observer.unobserve(entry.target)}}),{threshold:.08});document.querySelectorAll('.reveal').forEach(item=>observer.observe(item))}const heroVideo=document.querySelector('.hero-video');if(heroVideo&&!matchMedia('(prefers-reduced-motion: reduce)').matches){fetch('assets/video/hero.mp4',{method:'HEAD'}).then(response=>{if(response.ok){heroVideo.classList.add('has-video');heroVideo.load();heroVideo.play().catch(()=>{})}}).catch(()=>{})}

document.querySelectorAll(".portrait img").forEach((image) => {
  function showInitials() {
    image.nextElementSibling.hidden = false;
    image.remove();
  }
  image.addEventListener("error", showInitials, { once: true });
  if (image.complete && image.naturalWidth === 0) showInitials();
});
