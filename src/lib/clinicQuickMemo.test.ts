import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  MAX_QUICK_MEMO_LENGTH,
  addQuickMemo,
  clearDoneQuickMemos,
  deleteQuickMemo,
  formatMemoTime,
  normalizeQuickMemos,
  toggleQuickMemo,
} from './clinicQuickMemo';

describe('clinicQuickMemo', () => {
  it('ignores blank input and trims whitespace on add', () => {
    assert.deepEqual(addQuickMemo([], '   '), []);
    const items = addQuickMemo([], '  Acheter   anesthésie  ', 1000, () => 'm1');
    assert.equal(items.length, 1);
    assert.equal(items[0].id, 'm1');
    assert.equal(items[0].text, 'Acheter anesthésie');
    assert.equal(items[0].done, false);
    assert.equal(items[0].createdAt, 1000);
  });

  it('caps memo length safely', () => {
    const long = 'a'.repeat(MAX_QUICK_MEMO_LENGTH + 40);
    const items = addQuickMemo([], long, 2000, () => 'm-long');
    assert.equal(items[0].text.length, MAX_QUICK_MEMO_LENGTH);
  });

  it('keeps active memos above done memos, newest first', () => {
    let list = addQuickMemo([], 'Ancien mémo', 1000, () => 'm1');
    list = addQuickMemo(list, 'Nouveau mémo', 2000, () => 'm2');
    list = addQuickMemo(list, 'Troisième mémo', 3000, () => 'm3');
    assert.deepEqual(list.map((i) => i.id), ['m3', 'm2', 'm1']);

    list = toggleQuickMemo(list, 'm3');
    assert.deepEqual(list.map((i) => i.id), ['m2', 'm1', 'm3']);
    assert.equal(list[2].done, true);

    list = clearDoneQuickMemos(list);
    assert.deepEqual(list.map((i) => i.id), ['m2', 'm1']);

    list = deleteQuickMemo(list, 'm2');
    assert.deepEqual(list.map((i) => i.id), ['m1']);
  });

  it('normalizes JSON string or malformed payloads safely', () => {
    assert.deepEqual(normalizeQuickMemos(null), []);
    assert.deepEqual(normalizeQuickMemos('not json'), []);
    const parsed = normalizeQuickMemos(
      JSON.stringify([
        { id: 'a', text: 'Fait', done: true, createdAt: 10 },
        { id: 'b', text: 'À faire', done: false, createdAt: 20 },
        { id: 'b', text: 'Doublon', done: false, createdAt: 30 },
        { id: 'c', text: '   ', done: false, createdAt: 40 },
      ])
    );
    assert.deepEqual(parsed.map((i) => i.id), ['b', 'a']);
  });

  it('formats timestamps as HH:MM', () => {
    const ts = new Date(2026, 11, 29, 9, 5, 0).getTime();
    assert.equal(formatMemoTime(ts), '09:05');
    assert.equal(formatMemoTime(NaN), '');
  });
});
