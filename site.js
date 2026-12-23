// Optional enhancements. All content and primary links work without this file.
const header = document.querySelector('.site-header');
const menu = document.querySelector('.menu-toggle');
const nav = document.querySelector('#navigation');
const links = [header.querySelector('.monogram'), ...nav.querySelectorAll('a')];
const sections = links.map(link => document.querySelector(link.hash));
document.documentElement.classList.add('enhanced');
menu.hidden = false;

function setMenu(expanded) {
  nav.classList.toggle('open', expanded);
  menu.setAttribute('aria-expanded', String(expanded));
}
menu.addEventListener('click', event => {
  const expanded = !nav.classList.contains('open');
  setMenu(expanded);
  if (expanded && event.detail === 0) nav.querySelector('a').focus();
});
document.addEventListener('click', event => {
  if (!menu.contains(event.target)) setMenu(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && nav.classList.contains('open')) {
    setMenu(false);
    menu.focus();
  }
});
header.addEventListener('focusout', event => {
  if (!header.contains(event.relatedTarget)) setMenu(false);
});
matchMedia('(max-width: 47.5rem)').addEventListener('change', () => setMenu(false));

// Keep the current section marked even when the short contact section is at the bottom.
function highlightSection() {
  header.classList.toggle('scrolled', window.scrollY > 12);
  const offset = header.offsetHeight + Math.min(160, innerHeight * 0.2);
  const atEnd = Math.ceil(scrollY + innerHeight) >= document.documentElement.scrollHeight - 2;
  let index = 0;
  sections.forEach((section, i) => {
    if (section.getBoundingClientRect().top <= offset) index = i;
  });
  if (atEnd) index = links.length - 1;
  links.forEach((link, i) => {
    if (i === index) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });
}
window.addEventListener('scroll', highlightSection, { passive: true });
window.addEventListener('resize', highlightSection);
window.addEventListener('load', highlightSection);
highlightSection();

const roles = [...document.querySelectorAll('.roles details')];
const expand = document.querySelector('.expand');
expand.hidden = false;
const allOpen = () => roles.every(role => role.open);
function syncDetails() {
  expand.textContent = allOpen() ? 'Collapse all' : 'Expand all';
  highlightSection();
}
roles.forEach(role => role.addEventListener('toggle', syncDetails));
expand.addEventListener('click', () => {
  const open = !allOpen();
  roles.forEach(role => { role.open = open; });
  syncDetails();
});
syncDetails();

const copy = document.querySelector('.copy');
const feedback = document.querySelector('.copy-result');
let timer;
if (navigator.clipboard?.writeText) {
  copy.hidden = false;
  copy.addEventListener('click', async () => {
    clearTimeout(timer);
    try {
      await navigator.clipboard.writeText(document.querySelector('[data-email]').textContent.trim());
      feedback.textContent = 'Email copied';
    } catch {
      feedback.textContent = 'Select the address to copy it.';
    }
    timer = setTimeout(() => { feedback.textContent = ''; }, 2500);
  });
}
document.getElementById('year').textContent = new Date().getFullYear();

// Logos on organization websites may be unavailable on an offline device.
document.querySelectorAll('.org-logo img').forEach(image => {
  function showLabel() {
    image.hidden = true;
    image.nextElementSibling.hidden = false;
  }
  image.addEventListener('error', showLabel);
  if (image.complete && !image.naturalWidth) showLabel();
});

// Use the original photo when opened. Navigation stays inside its own event.
const viewer = document.querySelector('.photo-viewer');
const fullPhoto = viewer.querySelector('img');
const photoCaption = viewer.querySelector('figcaption');
const controls = viewer.querySelector('.viewer-controls');
let album = [];
let photoIndex = 0;
function showPhoto(index) {
  photoIndex = (index + album.length) % album.length;
  const figure = album[photoIndex];
  const source = figure.querySelector('img');
  fullPhoto.alt = source.alt;
  fullPhoto.src = source.src;
  photoCaption.textContent = figure.querySelector('figcaption').textContent;
  viewer.querySelector('.counter').textContent = (photoIndex + 1) + ' of ' + album.length;
  controls.hidden = album.length < 2;
}
const conference = [...document.querySelectorAll('.intro .gallery figure, .leadership .gallery figure')];
const conferenceLink = document.querySelector('.conference-link');
if (conference.length) {
  conferenceLink.hidden = false;
  conferenceLink.addEventListener('click', () => {
    album = conference;
    showPhoto(0);
    viewer.showModal();
  });
}
document.querySelectorAll('.gallery .photo').forEach(button => {
  button.setAttribute('aria-haspopup','dialog');
  button.addEventListener('click', () => {
    album = conference.includes(button.closest('figure')) ? conference : [...button.closest('.gallery').querySelectorAll('figure')];
    showPhoto(album.indexOf(button.closest('figure')));
    viewer.showModal();
  });
});
viewer.querySelector('.close-photo').addEventListener('click', () => viewer.close());
viewer.querySelector('.previous-photo').addEventListener('click', () => showPhoto(photoIndex - 1));
viewer.querySelector('.next-photo').addEventListener('click', () => showPhoto(photoIndex + 1));
viewer.addEventListener('keydown', event => {
  if (event.key === 'ArrowLeft') showPhoto(photoIndex - 1);
  if (event.key === 'ArrowRight') showPhoto(photoIndex + 1);
});
viewer.addEventListener('click', event => {
  if (event.target !== viewer) return;
  const box = viewer.getBoundingClientRect();
  if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) viewer.close();
});
viewer.addEventListener('close', () => { fullPhoto.removeAttribute('src'); });

// Observe each group once. Nothing starts hidden, even if a browser has no observer.
function introduceContent() {
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (calm.matches || !('IntersectionObserver' in window)) return;
  const targets = document.querySelectorAll([
    '.about-copy', '.education', '.section-head', '.roles summary',
    '.roles .description > p', '.roles .scorecard', '.roles .gallery figure', '.skills',
    '.campus > h2', '.projects article', '.project-studies article', '.leadership article', '.contact-grid > div'
  ].join(','));
  const observer = new IntersectionObserver(entries => {
    const arriving = entries.filter(entry => entry.isIntersecting)
      .sort((a,b) => a.boundingClientRect.top - b.boundingClientRect.top);
    // Only stagger elements entering together, never queue the whole page.
    arriving.forEach(({target, boundingClientRect}, i) => {
      observer.unobserve(target);
      if (calm.matches || boundingClientRect.top < 0 || target.contains(document.activeElement)) return;
      target.style.setProperty('--pause', Math.min(i, 2) * 65 + 'ms');
      target.classList.add('reveal-in');
      target.addEventListener('animationend', function finish(event) {
        if (event.target !== target) return;
        target.classList.remove('reveal-in');
        target.style.removeProperty('--pause');
        target.removeEventListener('animationend', finish);
      });
    });
  }, {rootMargin: '0px 0px 10px 0px', threshold: 0});
  targets.forEach(target => observer.observe(target));
  // A role opened explicitly should respond at once, with one short transition.
  roles.forEach(role => {
    role.addEventListener('toggle', () => {
      const body = role.querySelector('.description');
      if (!role.open) {
        body.classList.remove('reopened');
        return;
      }
      if (calm.matches || body.getBoundingClientRect().top > window.innerHeight) return;
      body.querySelectorAll('p,figure,.scorecard').forEach(child => {
        observer.unobserve(child);
        child.classList.remove('reveal-in');
      });
      body.classList.add('reopened');
    });
  });
  calm.addEventListener('change', () => {
    if (!calm.matches) return;
    observer.disconnect();
    document.querySelectorAll('.reveal-in,.reopened').forEach(el => {
      el.classList.remove('reveal-in','reopened');
      el.style.removeProperty('--pause');
    });
  });
}
introduceContent();
