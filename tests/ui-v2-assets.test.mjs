import test from 'node:test';
import assert from 'node:assert/strict';
import {auditUiV2Assets} from '../scripts/audit_ui_v2_assets.mjs';

test('UI-v2 asset manifest resolves cleanly with zero unreferenced or broken files', () => {
 const res = auditUiV2Assets();
 assert.equal(res.ok, true, res.errors.join('\n'));
 assert.ok(res.checked >= 20, `Expected at least 20 registered UI-v2 assets, got ${res.checked}`);
});
