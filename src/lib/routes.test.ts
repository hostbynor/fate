import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getRouteTheme,
  isEasternThemeRoute,
  normalizeAppPath,
} from './routes.ts';

test('normalizeAppPath handles trailing slashes, query strings, hashes, and invalid paths', () => {
  assert.equal(normalizeAppPath('/'), '/');
  assert.equal(normalizeAppPath('/tu-vi/'), '/tu-vi');
  assert.equal(normalizeAppPath('/so-sanh#rectification'), '/so-sanh');
  assert.equal(normalizeAppPath('/tarot?spread=celtic_cross'), '/tarot');
  assert.equal(normalizeAppPath('/does-not-exist'), null);
});

test('getRouteTheme maps each discipline to its exact visual identity', () => {
  assert.equal(getRouteTheme('/'), 'eastern');
  assert.equal(getRouteTheme('/tu-vi'), 'eastern');
  assert.equal(getRouteTheme('/bat-tu'), 'eastern');
  assert.equal(getRouteTheme('/ban-do-sao'), 'celestial-indigo');
  assert.equal(getRouteTheme('/hoang-dao'), 'celestial-indigo');
  assert.equal(getRouteTheme('/tarot'), 'velvet-mystique');
  assert.equal(isEasternThemeRoute('/tu-vi'), true);
  assert.equal(isEasternThemeRoute('/tarot'), false);
});
