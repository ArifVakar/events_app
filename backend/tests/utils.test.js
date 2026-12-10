import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { toCsv, toCsvCell } from '../src/utils/csv.js';
import { REGISTRATION_ID_PATTERN, generateRegistrationId } from '../src/utils/ids.js';
import { categoryRemaining, getRegistrationState, getSeatsRemaining } from '../src/utils/registrationState.js';
import { slugify, uniqueSlug } from '../src/utils/slug.js';

describe('slug', () => {
  it('makes readable slugs', () => {
    assert.equal(slugify('TechFest 2027!'), 'techfest-2027');
    assert.equal(slugify('  Café   Meetup  '), 'cafe-meetup');
    assert.equal(slugify('!!!'), 'event');
  });

  it('adds a number when the slug is taken', async () => {
    const taken = new Set(['techfest', 'techfest-2']);
    assert.equal(await uniqueSlug('techfest', async (s) => taken.has(s)), 'techfest-3');
  });
});

describe('registration id', () => {
  it('matches the expected format and is random', () => {
    const ids = new Set(Array.from({ length: 1000 }, () => generateRegistrationId()));
    assert.equal(ids.size, 1000);
    for (const id of ids) assert.match(id, REGISTRATION_ID_PATTERN);
  });
});

describe('csv', () => {
  it('escapes commas, quotes and formulas', () => {
    assert.equal(toCsvCell('a,b'), '"a,b"');
    assert.equal(toCsvCell('say "hi"'), '"say ""hi"""');
    assert.equal(toCsvCell('=SUM(A1)'), "'=SUM(A1)");
    assert.equal(toCsvCell('+91 98765 43210'), '+91 98765 43210');
    assert.equal(toCsvCell(['Web', 'AI']), 'Web; AI');
    assert.equal(toCsv(['A', 'B'], [[1, null]]), 'A,B\r\n1,');
  });
});

describe('registration state', () => {
  const future = new Date(Date.now() + 10 * 24 * 3600 * 1000);
  const base = {
    status: 'published',
    registrationsClosed: false,
    takenDown: false,
    startsAt: future,
    maxRegistrations: null,
    registrationsCount: 0,
    ticketCategories: [
      { quantity: 10, sold: 10 },
      { quantity: 5, sold: 2 },
    ],
  };

  it('counts remaining seats', () => {
    assert.equal(getSeatsRemaining(base), 3);
    assert.equal(getSeatsRemaining({ ...base, maxRegistrations: 13, registrationsCount: 12 }), 1);
    assert.equal(categoryRemaining({ ...base, maxRegistrations: 13, registrationsCount: 12 }, base.ticketCategories[1]), 1);
  });

  it('is open for a normal published event', () => {
    assert.equal(getRegistrationState(base).code, 'open');
  });

  it('closes automatically when full or after the end date', () => {
    const full = { ...base, ticketCategories: [{ quantity: 1, sold: 1 }] };
    assert.equal(getRegistrationState(full).code, 'sold_out');
    const ended = { ...base, registrationEnd: new Date(Date.now() - 1000) };
    assert.equal(getRegistrationState(ended).code, 'ended');
  });

  it('respects manual close, drafts and cancellation', () => {
    assert.equal(getRegistrationState({ ...base, registrationsClosed: true }).code, 'closed');
    assert.equal(getRegistrationState({ ...base, status: 'draft' }).code, 'unpublished');
    assert.equal(getRegistrationState({ ...base, status: 'cancelled' }).code, 'cancelled');
  });
});
