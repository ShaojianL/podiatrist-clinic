// Populate all matching page elements with plain text from clinic-data.js.
const statusMessage = document.getElementById('clinic-status');
const fields = document.querySelectorAll('[data-clinic-field]');

if (typeof clinicData === 'undefined' || !clinicData ||
    Array.from(fields).some(element => {
      const value = clinicData[element.dataset.clinicField];
      return typeof value !== 'string' || !value.trim();
    })) {
  statusMessage.textContent = 'Unable to load clinic information. Please check clinic-data.js.';
  statusMessage.classList.add('error');
} else {
  for (const element of fields) {
    element.textContent = clinicData[element.dataset.clinicField];
  }
  statusMessage.hidden = true;
}
