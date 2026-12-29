'use strict';
// The public HTTPS page deliberately makes no network request to a LAN IP.
// Only an explicit user submit may navigate the active tab to the PC host.
function parseLinkPlayAddress(input) {
  const typed = input.trim();
  const raw = /^http:\/\/([0-9]{1,3}(?:\.[0-9]{1,3}){3}):([0-9]{1,5})\/join(#[a-f0-9]{32})?$/.exec(typed);
  if (!raw) throw Error('Use the local PC pairing link: http://private-IP:port/join (with its optional pairing token).');
  const octets = raw[1].split('.').map(Number), port = Number(raw[2]);
  if (octets.some(n => n > 255) || raw[1] !== octets.join('.') || port < 1 || port > 65535 || raw[2] !== String(port)) throw Error('Enter a plain IPv4 address and a valid room port.');
  const [a,b] = octets;
  if (!(a === 10 || a === 172 && b >= 16 && b <= 31 || a === 192 && b === 168 || a === 169 && b === 254)) throw Error('This companion only joins private local network addresses.');
  const url = new URL(typed);
  if (url.protocol !== 'http:' || url.username || url.password || url.search || url.pathname !== '/join' || url.hostname !== raw[1]) throw Error('The local pairing link is not valid.');
  return url.href;
}
if (typeof module !== 'undefined') module.exports = {parseLinkPlayAddress};
if (typeof document !== 'undefined') {
  const form = document.getElementById('join-form'), field = document.getElementById('join-link'), status = document.getElementById('status');
  form.addEventListener('submit', event => {
    event.preventDefault();
    try { const address = parseLinkPlayAddress(field.value); status.textContent = ''; field.removeAttribute('aria-invalid'); field.value = ''; location.assign(address); }
    catch (err) { status.textContent = err.message; field.setAttribute('aria-invalid','true'); field.focus(); }
  });
  field.addEventListener('input', () => {status.textContent='';field.removeAttribute('aria-invalid');});
}
