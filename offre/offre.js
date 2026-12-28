// Multiplies the owner's own figures; nothing is sent anywhere.
const form = document.querySelector('.calc form'), out = document.querySelector('.calc output');
const total = () => {
  const n = [...form.querySelectorAll('input')].reduce((t, i) => t * Math.max(0, Math.min(Number(i.max) || Infinity, Number(i.value) || 0)), 1) / (form.dataset.tenths ? 10 : 1);
  out.textContent = Math.round(n).toLocaleString('fr-FR').replace(/\s/g, '\u00a0') + '\u00a0' + form.dataset.unit;
};
form.addEventListener('input', total); form.addEventListener('submit', e => e.preventDefault()); total();
