import { test } from 'node:test';
import assert from 'node:assert/strict';
import { formatSummary, pageNameFor } from './wiki-sync.ts';

void test('pageNameFor maps index.md to the wiki home page', () => {
  assert.equal(pageNameFor('index.md'), 'index');
});

void test('pageNameFor nests topic pages under index/pages/', () => {
  assert.equal(pageNameFor('getting-started.md'), 'index/pages/getting-started');
  assert.equal(pageNameFor('dns-adguard.md'), 'index/pages/dns-adguard');
});

void test('formatSummary reports counts and wiki version', () => {
  const line = formatSummary({
    wikiVersion: 'v2',
    created: ['index'],
    updated: ['index/vpn'],
    unchanged: ['index/faq', 'index/wifi'],
    failed: [],
  });
  assert.equal(line, 'Wiki sync (v2 wiki, 1 updated, 1 created, 2 unchanged)');
});

void test('formatSummary mentions failures', () => {
  const line = formatSummary({
    wikiVersion: 'v1',
    created: [],
    updated: [],
    unchanged: [],
    failed: ['index/vpn'],
  });
  assert.equal(line, 'Wiki sync (v1 wiki, 0 updated, 0 created, 0 unchanged, 1 failed)');
});
