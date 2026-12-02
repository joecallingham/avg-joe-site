/* Project pages: hovering a project in the end list shows its picture top left */
(() => {
  const end = document.querySelector('.pj-end'); if (!end) return;
  const img = end.querySelector('.pj-peek img');
  end.querySelectorAll('.pj-li[data-img]').forEach(li => {
    li.addEventListener('mouseenter', () => { img.src = li.dataset.img; end.classList.add('peek'); });
    li.addEventListener('mouseleave', () => end.classList.remove('peek'));
  });
})();
