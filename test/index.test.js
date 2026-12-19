const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { afterEach, test } = require('node:test');
const { runInNewContext } = require('node:vm');

const entry = require.resolve('..');

afterEach(() => {
    delete global.window;
    delete require.cache[entry];
});

function setup() {
    const items = new Map();
    const storage = {
        getItem: key => items.get(key) ?? null,
        setItem: (key, value) => items.set(key, value),
        removeItem: key => items.delete(key),
        clear: () => items.clear()
    };
    global.window = { localStorage: storage };
    return { LS: require(entry), storage, items };
}

test('CommonJS can load without a window and keeps the LS alias', () => {
    const LS = require(entry);
    assert.equal(LS.LS, LS);
    assert.equal(LS('test').LSwrapped, 'test');
    assert.throws(() => LS.get('key'), ReferenceError);
});

test('storage access is deferred until a method needs it', () => {
    const denied = new Error('Access denied');
    global.window = { get localStorage() { throw denied; } };
    const LS = require(entry);
    assert.throws(() => LS.get('key'), denied);
});

test('a browser script exposes window.LS', () => {
    const { storage } = setup();
    const window = { localStorage: storage };
    window.window = window;
    runInNewContext(readFileSync(entry, 'utf8'), window);
    window.LS.set('key', 'ok');
    assert.equal(window.LS.get('key'), 'ok');
});

test('reads legacy records and round-trips JSON values without expiring them', () => {
    const { LS, items } = setup();
    assert.equal(LS.get('key'), undefined);
    items.set('key', '{"value":"old","expires":-1}');
    assert.equal(LS.get('key'), 'old');
    for (const value of [false, 0, '', null, { nested: [1, 2] }]) {
        for (const time of [undefined, 0, -10]) {
            LS.set('key', value, time);
            LS.set('key', undefined);
            assert.deepEqual(JSON.parse(items.get('key')), { value, expires: -1 });
            assert.deepEqual(LS.get('key'), value);
        }
    }
});

test('expires only after the deadline and removes just that key on read', t => {
    t.mock.timers.enable({ apis: ['Date'], now: 1000 });
    const { LS, items } = setup();
    LS.set('key', 42, 10);
    LS.set('other', 0);
    assert.equal(LS.isExpired(-1), false);
    t.mock.timers.tick(9);
    assert.equal(LS.get('key'), 42);
    t.mock.timers.tick(1);
    assert.equal(LS.isExpired(1010), false);
    assert.equal(LS.get('key'), 42);
    t.mock.timers.tick(1);
    assert.equal(LS.isExpired(1010), true);
    assert.ok(items.has('key'));
    assert.equal(LS.get('key'), undefined);
    assert.equal(items.has('key'), false);
    assert.equal(LS.get('other'), 0);
});

test('get reads a stored value only once', t => {
    const { LS, storage } = setup();
    LS.set('key', 1);
    const get = t.mock.method(storage, 'getItem');
    assert.equal(LS.get('key'), 1);
    assert.equal(get.mock.callCount(), 1);
});

for (const raw of ['', 'dark', 'null', '{"theme":"dark"}', '{"expires":1}', '{"value":0,"expires":"1"}']) {
    test(`leaves unrecognized data untouched: ${JSON.stringify(raw)}`, () => {
        const { LS, items } = setup();
        items.set('key', raw);
        assert.equal(LS.get('key'), undefined);
        assert.equal(items.get('key'), raw);
    });
}

test('remove targets one key, clear removes all keys including unrelated data', () => {
    const { LS, items } = setup();
    items.set('other', 'dark');
    LS.set('key', 1);
    LS.remove('key');
    assert.equal(items.has('key'), false);
    assert.equal(items.get('other'), 'dark');
    LS.clear();
    assert.equal(items.size, 0);
});

test('storage and serialization failures reach the caller', () => {
    const { LS, storage } = setup();
    const failure = new Error('Storage failure');
    storage.getItem = storage.setItem = () => { throw failure; };
    assert.throws(() => LS.get('key'), failure);
    assert.throws(() => LS.set('key', 1), failure);
    const circular = {};
    circular.self = circular;
    assert.throws(() => LS.set('key', circular), TypeError);
});
