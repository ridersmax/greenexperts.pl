(function (root) {
  "use strict";

  const serviceAliases = {
    "Heat pump": "Pompa ciepła", "Solar PV": "Fotowoltaika", "Battery storage": "Magazyn energii",
    "Complete renewable energy system": "Kompletny system OZE",
    "Air conditioning or heat recovery ventilation": "Klimatyzacja lub rekuperacja", "Service": "Serwis",
  };
  const initializedForms = new WeakSet();

  function selectedServices(form) {
    return [...form.querySelectorAll('input[name="services"]:checked')].map(input => serviceAliases[input.value] || input.value);
  }

  function syncFields(form) {
    const services = selectedServices(form);
    const complete = services.includes("Kompletny system OZE");
    const heat = complete || services.includes("Pompa ciepła");
    const pv = complete || services.includes("Fotowoltaika");
    const battery = complete || services.includes("Magazyn energii");
    const other = services.includes("Serwis") || services.includes("Klimatyzacja lub rekuperacja");
    const relevant = { area: heat || other, heating: heat || other, leadPvKwp: pv, leadStorageKwh: battery, leadUsageKwh: heat || pv || battery, bill: heat || pv || battery };
    Object.entries(relevant).forEach(([id, enabled]) => {
      const input = form.querySelector('#' + id);
      if (!input) return;
      input.disabled = !enabled;
      input.closest('.field').hidden = !enabled;
    });
  }

  function validate(form, showStep) {
    const invalid = [...form.elements].find(input => !input.disabled && input.willValidate && !input.checkValidity());
    if (!invalid) return true;
    const step = invalid.closest('.form-step');
    if (step) showStep(Number(step.dataset.step));
    invalid.focus();
    invalid.reportValidity();
    return false;
  }

  function init(form, invalidateEstimate) {
    if (initializedForms.has(form)) return;
    initializedForms.add(form);
    const lang = document.documentElement.lang;
    const phone = form.querySelector('#phone'), name = form.querySelector('#name');
    const messages = ({pl:['Podaj od 7 do 15 cyfr numeru telefonu.','Podaj imię i nazwisko (co najmniej 2 znaki).'],en:['Enter a telephone number containing 7 to 15 digits.','Enter your name (at least 2 characters).'],de:['Geben Sie eine Telefonnummer mit 7 bis 15 Ziffern ein.','Geben Sie Ihren Namen ein (mindestens 2 Zeichen).']})[lang] || ['Enter 7 to 15 digits.','Enter at least 2 characters.'];
    phone.addEventListener('input', () => { const length=phone.value.replace(/\D/g,'').length; phone.setCustomValidity(phone.value && (length<7 || length>15) ? messages[0] : ''); });
    name.addEventListener('input', () => name.setCustomValidity(name.value && name.value.trim().length<2 ? messages[1] : ''));
    const limits = {name:120,email:160,street:200,city:120,message:3000};
    Object.entries(limits).forEach(([id,limit])=>{form.querySelector('#'+id).maxLength=limit;});
    const maxima = {area:100000,bill:1000000,leadUsageKwh:10000000};
    Object.entries(maxima).forEach(([id,limit])=>{form.querySelector('#'+id).max=String(limit);});
    ['bill','leadPvKwp','leadStorageKwh','leadUsageKwh'].forEach(id=>{form.querySelector('#'+id).step='any';});
    form.querySelector('#serviceError').setAttribute('role','alert');
    const invalidate = event => {
      if (event.target.name === 'services' || event.target.closest('[data-step="2"]')) invalidateEstimate();
      if (event.target.name === 'services') syncFields(form);
    };
    form.addEventListener('input', invalidate);
    form.addEventListener('change', invalidate);
    form.addEventListener('reset', () => queueMicrotask(() => syncFields(form)));
    syncFields(form);
    document.querySelectorAll('.range-row').forEach((row, index) => {
      const label = row.querySelector('.range-head span'), input = row.querySelector('input,select'), output = row.querySelector('output');
      if (!label || !input) return;
      label.id ||= 'calculator-label-' + index;
      input.setAttribute('aria-labelledby', label.id);
      if (output) output.setAttribute('for', input.id);
    });
    const estimate = document.querySelector('.calc-result');
    estimate?.setAttribute('role', 'status');
    estimate?.setAttribute('aria-live', 'polite');
    estimate?.setAttribute('aria-atomic', 'true');
    const menuButton = document.querySelector('.mobile-toggle'), menu = document.querySelector('.menu');
    if (menuButton && menu) {
      const labels = ({ pl: ['Otwórz menu', 'Zamknij menu'], en: ['Open menu', 'Close menu'], de: ['Menü öffnen', 'Menü schließen'] })[lang] || ['Open menu', 'Close menu'];
      menu.id ||= 'main-menu';
      menuButton.type = 'button';
      menuButton.setAttribute('aria-controls', menu.id);
      menuButton.setAttribute('aria-expanded', 'false');
      const setMenu = open => { menu.classList.toggle('open', open); menuButton.setAttribute('aria-expanded', String(open)); menuButton.setAttribute('aria-label', labels[open ? 1 : 0]); };
      // The German page already uses the shared content navigation script.
      if (lang !== 'de') {
        menuButton.removeAttribute('onclick');
        menuButton.addEventListener('click', () => setMenu(!menu.classList.contains('open')));
        document.addEventListener('click', event => { if (!menu.contains(event.target) && !menuButton.contains(event.target)) setMenu(false); });
        window.matchMedia('(min-width:981px)').addEventListener('change', event => { if (event.matches) setMenu(false); });
      }
      menu.querySelectorAll('a').forEach(link => link.addEventListener('click', () => setMenu(false)));
      document.addEventListener('keydown', event => { if (event.key === 'Escape' && menu.classList.contains('open')) { setMenu(false); menuButton.focus(); } });
    }
    updateProgress(1);
  }

  function updateProgress(step) {
    const progress = document.querySelector('#progressBar').parentElement;
    progress.setAttribute('role','progressbar');
    progress.setAttribute('aria-label',({pl:'Postęp formularza',en:'Form progress',de:'Formularfortschritt'})[document.documentElement.lang]||'Form progress');
    progress.setAttribute('aria-valuemin','1');progress.setAttribute('aria-valuemax','3');progress.setAttribute('aria-valuenow',String(step));
  }

  async function sendLead(payload) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 20000);
    try {
      // Never retry POST automatically: the CRM may have received a request even when its reply is lost.
      return await fetch('https://crm.greenexperts.pl/api/public/leads', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload), signal: controller.signal });
    } finally { clearTimeout(timer); }
  }

  function responseError(detail, fallback) {
    if (typeof detail === 'string') return detail;
    if (Array.isArray(detail)) return detail.map(item => item.msg).filter(Boolean).join('; ').slice(0,300) || fallback;
    return fallback;
  }

  const api = Object.freeze({ init, syncFields, validate, sendLead, responseError, selectedServices, updateProgress });
  root.GreenExpertsHomepage = api;
  if (typeof module === 'object' && module.exports) module.exports = api;
}(typeof globalThis === 'object' ? globalThis : this));
