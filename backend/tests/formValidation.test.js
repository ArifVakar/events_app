import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { validateAnswers, validateFieldValue } from '../src/utils/formValidation.js';

const field = (overrides) => ({ fieldId: 'f', label: 'Field', type: 'text', required: false, options: [], ...overrides });

describe('validateFieldValue', () => {
  it('requires required fields', () => {
    assert.match(validateFieldValue(field({ required: true }), ''), /required/);
    assert.match(validateFieldValue(field({ required: true, type: 'checkbox', options: ['a'] }), []), /required/);
    assert.equal(validateFieldValue(field({ required: false }), ''), null);
  });

  it('checks email and phone format', () => {
    assert.equal(validateFieldValue(field({ type: 'email' }), 'a@b.co'), null);
    assert.ok(validateFieldValue(field({ type: 'email' }), 'not-an-email'));
    assert.equal(validateFieldValue(field({ type: 'phone' }), '+91 98765 43210'), null);
    assert.ok(validateFieldValue(field({ type: 'phone' }), '12345'));
    assert.ok(validateFieldValue(field({ type: 'phone' }), 'call me'));
  });

  it('applies min/max length and number range', () => {
    const name = field({ validation: { minLength: 3, maxLength: 5 } });
    assert.ok(validateFieldValue(name, 'ab'));
    assert.ok(validateFieldValue(name, 'abcdef'));
    assert.equal(validateFieldValue(name, 'abcd'), null);

    const age = field({ type: 'number', validation: { min: 18, max: 60 } });
    assert.ok(validateFieldValue(age, '17'));
    assert.ok(validateFieldValue(age, 'abc'));
    assert.equal(validateFieldValue(age, '30'), null);
  });

  it('only accepts listed options', () => {
    const year = field({ type: 'select', options: ['1st', '2nd'] });
    assert.equal(validateFieldValue(year, '1st'), null);
    assert.ok(validateFieldValue(year, '5th'));
    const interests = field({ type: 'checkbox', options: ['Web', 'AI'] });
    assert.equal(validateFieldValue(interests, ['Web']), null);
    assert.ok(validateFieldValue(interests, ['Web', 'Hacking']));
  });

  it('rejects impossible dates', () => {
    assert.equal(validateFieldValue(field({ type: 'date' }), '2027-02-28'), null);
    assert.ok(validateFieldValue(field({ type: 'date' }), '2027-02-31'));
  });

  it('checks file size', () => {
    const resume = field({ type: 'file', validation: { maxFileSizeMB: 1 } });
    assert.equal(validateFieldValue(resume, { size: 500 * 1024 }), null);
    assert.ok(validateFieldValue(resume, { size: 2 * 1024 * 1024 }));
  });
});

describe('validateAnswers', () => {
  const fields = [
    field({ fieldId: 'fullName', label: 'Full Name', required: true }),
    field({ fieldId: 'email', label: 'Email', type: 'email', required: true }),
    field({ fieldId: 'age', label: 'Age', type: 'number' }),
  ];

  it('returns errors per field', () => {
    const result = validateAnswers(fields, { fullName: '', email: 'bad' });
    assert.equal(result.isValid, false);
    assert.ok(result.errors.fullName);
    assert.ok(result.errors.email);
  });

  it('cleans values and drops unknown keys', () => {
    const result = validateAnswers(fields, { fullName: '  Asha  ', email: 'ASHA@Example.com', age: '21', hacker: 'x' });
    assert.equal(result.isValid, true);
    assert.deepEqual(result.values, { fullName: 'Asha', email: 'asha@example.com', age: 21 });
  });
});
