const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const app = fs.readFileSync(path.join(__dirname, '../app.js'), 'utf8');
const data = fs.readFileSync(path.join(__dirname, '../clinic-data.js'), 'utf8');

function render(dataScript, keys = ['name', 'tagline', 'welcome', 'services', 'phone', 'address', 'hours', 'name']) {
  const fields = keys
    .map(key => ({ dataset: { clinicField: key }, textContent: '' }));
  const status = {
    hidden: false,
    textContent: '',
    classList: { add(name) { status.errorClass = name; } },
  };
  const document = {
    getElementById: () => status,
    querySelectorAll: () => fields,
  };
  const context = vm.createContext({ document });
  if (dataScript) vm.runInContext(dataScript, context);
  vm.runInContext(app, context);
  return { fields, status, document };
}

test('renders clinic data as text in every matching field', () => {
  const result = render(data.replace('The Foot Clinic', '<Clinic & Co>'));
  assert.equal(result.fields[0].textContent, '<Clinic & Co>');
  assert.equal(result.fields[7].textContent, '<Clinic & Co>');
  assert.equal(result.fields[3].textContent, 'Contact us to learn more about our podiatry services and appointments.');
  assert.equal(result.status.hidden, true);
});

test('uses the same editable staff label for the tab, heading, and title', () => {
  const result = render(data.replace('Doctor Lulu', 'Dr. Example'), ['staffTab', 'staffTab', 'staffTab']);
  assert.deepEqual(result.fields.map(field => field.textContent), ['Dr. Example', 'Dr. Example', 'Dr. Example']);
  assert.equal(result.status.hidden, true);
});

test('shows an error when data is missing or incomplete', () => {
  for (const dataScript of ['', "const clinicData = { name: 'Clinic' };"]) {
    const result = render(dataScript);
    assert.match(result.status.textContent, /Unable to load clinic information/);
    assert.equal(result.status.errorClass, 'error');
    assert.equal(result.status.hidden, false);
    assert.equal(result.fields[0].textContent, '');
  }
});
