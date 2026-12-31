import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { softenAgendaColor } from './agendaColorHelpers';

function luminance(hex: string): number {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

describe('softenAgendaColor', () => {
  it('returns null for empty or invalid colors', () => {
    assert.equal(softenAgendaColor(null), null);
    assert.equal(softenAgendaColor(''), null);
    assert.equal(softenAgendaColor('not-a-color'), null);
  });

  it('produces much lighter backgrounds and dark readable text for vivid colors', () => {
    const blue = softenAgendaColor('#2563eb');
    const yellow = softenAgendaColor('#eab308');
    const slate = softenAgendaColor('#64748b');

    assert.ok(blue && yellow && slate);
    assert.ok(luminance(blue.bg) > 0.82, `Expected soft blue bg, got ${blue.bg}`);
    assert.ok(luminance(yellow.bg) > 0.88, `Expected soft yellow bg, got ${yellow.bg}`);
    assert.ok(luminance(slate.bg) > 0.84, `Expected soft slate bg, got ${slate.bg}`);

    assert.ok(luminance(blue.text) < 0.35, `Expected dark blue text, got ${blue.text}`);
    assert.ok(luminance(yellow.text) < 0.35, `Expected dark amber text, got ${yellow.text}`);
    assert.ok(luminance(slate.text) < 0.35, `Expected dark slate text, got ${slate.text}`);
  });

  it('supports 3-digit shorthand hex strings', () => {
    const soft = softenAgendaColor('#f00');
    assert.ok(soft);
    assert.match(soft.bg, /^#[0-9a-f]{6}$/);
    assert.match(soft.accent, /^#[0-9a-f]{6}$/);
  });
});
