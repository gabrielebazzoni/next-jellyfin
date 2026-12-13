// Runs the bootstrap script against a fake localStorage. `npm test` builds dist/ first.
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { bootstrapScript } from '../dist/bootstrap.js';

const SERVER = { serverUrl: 'https://example.com/media-server', serverId: 'abc', serverName: 'Home' };

function run(script, initial) {
    const store = new Map(Object.entries(initial));
    let replaced;
    vm.runInNewContext(script, {
        JSON, Date,
        localStorage: { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)) },
        location: { replace: url => { replaced = url; } }
    });
    return { creds: JSON.parse(store.get('jellyfin_credentials')), store, replaced };
}

const saved = servers => ({ jellyfin_credentials: JSON.stringify({ Servers: servers }) });

test('without a server-side token, the token from a previous sign-in is kept', () => {
    const { creds, replaced } = run(bootstrapScript(SERVER, '/jellyfin/index.html'),
        saved([{ Id: 'abc', UserId: 'u1', AccessToken: 't1', ManualAddress: 'https://old' }, { Id: 'other', AccessToken: 'x' }]));
    assert.equal(creds.Servers.length, 2);
    assert.equal(creds.Servers[0].Id, 'abc');
    assert.equal(creds.Servers[0].AccessToken, 't1');
    assert.equal(creds.Servers[0].UserId, 'u1');
    assert.equal(creds.Servers[0].ManualAddress, 'https://example.com/media-server');
    assert.equal(creds.Servers[1].AccessToken, 'x');
    assert.equal(replaced, '/jellyfin/index.html');
});

test('a server-side token replaces the stored one', () => {
    const { creds, store } = run(bootstrapScript({ ...SERVER, accessToken: 'new', userId: 'u2', deviceId: 'd' }, '/x'),
        saved([{ Id: 'abc', UserId: 'u1', AccessToken: 't1' }]));
    assert.equal(creds.Servers[0].AccessToken, 'new');
    assert.equal(creds.Servers[0].UserId, 'u2');
    assert.equal(store.get('_deviceId2'), 'd');
});

test('first visit: no token, nothing to keep', () => {
    const { creds } = run(bootstrapScript(SERVER, '/x'), {});
    assert.deepEqual(creds.Servers.map(s => [s.Id, s.AccessToken]), [['abc', undefined]]);
});

test('a token for another server is not borrowed', () => {
    const { creds } = run(bootstrapScript(SERVER, '/x'), saved([{ Id: 'other', UserId: 'u', AccessToken: 'x' }]));
    assert.equal(creds.Servers[0].AccessToken, undefined);
});
