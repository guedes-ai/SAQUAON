(function () {
  try {
    var saved = localStorage.getItem('saquaon:tema');
    var dark = saved ? saved === 'escuro' : window.matchMedia('(prefers-color-scheme: dark)').matches;
    if (dark) document.documentElement.classList.add('dark');
  } catch (e) {}
})();
