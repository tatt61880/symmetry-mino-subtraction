'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { countCenters } = require('../src/centers.js');

test('枠を広げても解がない形と、枠外に解がある形を区別する', () => {
  const solve = (s) => countCenters(s.split('-').flatMap((line, y) => [...line].flatMap((c, x) => (c === '1' ? [[x, y]] : []))));
  assert.equal(solve('111-11-1'), 0);
  assert.equal(solve('111-11-1-1'), 0);
  assert.equal(solve('11-1-11-01-11-1-11'), Infinity);
  assert.equal(solve('11-1'), Infinity);
  assert.equal(solve('1'), Infinity);
  assert.equal(solve('1001'), 1);
});

test('4マスの有限増殖形は向きや位置を変えても m−1 組', () => {
  for (let m = 3; m <= 12; m++) {
    const a = [
      [0, -1],
      [0, 0],
      [0, 1],
      [m, 0],
    ];
    assert.equal(countCenters(a), m - 1);
    assert.equal(countCenters(a.map(([x, y]) => [20 - y, x - 15])), m - 1);
  }
});
