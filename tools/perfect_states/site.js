/* PERFECT STATES - the menu: the burger on phones, the State blueprints list, Escape and outside taps close them. */
(function(){
  var hd = document.querySelector('.ps-hd');
  if (!hd) { return; }
  var burger = hd.querySelector('.ps-burger'), has = hd.querySelector('.ps-has'), dd = hd.querySelector('.ps-dd');
  function closeAll(){
    hd.classList.remove('is-open'); burger.setAttribute('aria-expanded', 'false');
    if (has) { has.classList.remove('is-open'); dd.setAttribute('aria-expanded', 'false'); }
  }
  burger.addEventListener('click', function(){
    var open = !hd.classList.contains('is-open');
    hd.classList.toggle('is-open', open); burger.setAttribute('aria-expanded', open ? 'true' : 'false');
  });
  if (dd) {
    dd.addEventListener('click', function(e){
      e.stopPropagation();
      var open = !has.classList.contains('is-open');
      has.classList.toggle('is-open', open); dd.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
  }
  document.addEventListener('click', function(e){ if (!hd.contains(e.target)) { closeAll(); } });
  document.addEventListener('keydown', function(e){ if (e.key === 'Escape') { closeAll(); } });
})();
