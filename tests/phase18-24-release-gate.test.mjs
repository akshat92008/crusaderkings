import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { SUPPORTED_LOCALES, BASE_STRINGS, t } from '../src/i18n.js';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');

test('Phase 20: i18n localization supports English + priority locales without missing keys', () => {
  for (const req of ['en', 'zh-CN', 'de', 'es', 'pt-BR', 'ru', 'pl', 'fr', 'hi']) {
    assert.ok(SUPPORTED_LOCALES.includes(req), `Missing locale ${req}`);
  }
  for (const locale of SUPPORTED_LOCALES) {
    for (const key of Object.keys(BASE_STRINGS)) {
      const val = t(key, locale);
      assert.ok(typeof val === 'string' && val.length > 0, `Missing translation fallback for ${locale}:${key}`);
    }
  }
  assert.equal(t('start.begin', 'zh-CN'), '开启统治');
  assert.equal(t('start.begin', 'es'), 'COMENZAR REINADO');
});

test('Phase 18-24: offline desktop distribution bundle includes sprites and attribution while excluding raw packs and 0 A.D.', () => {
  const www = path.join(ROOT, 'dist', 'desktop-app', 'www');
  assert.ok(fs.existsSync(path.join(www, 'index.html')), 'Missing desktop www/index.html');
  assert.ok(fs.existsSync(path.join(www, 'assets/battle/sprites/manifest.json')), 'Missing desktop sprite manifest.json');
  assert.equal(fs.existsSync(path.join(www, 'assets/battle/0ad')),false);
  assert.ok(fs.existsSync(path.join(www, 'docs/production/ASSET_LICENSE_REGISTER.md')), 'Missing license register in desktop build');
  assert.equal(fs.existsSync(path.join(www, 'assets/packs')), false, 'Raw packs bloat must NOT be bundled');
  assert.equal(fs.existsSync(path.join(www, 'assets/portraits')), false, 'Raw portrait bloat must NOT be bundled');
});
