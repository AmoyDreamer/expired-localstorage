# expired-localstorage

A small, dependency-free wrapper for browser `localStorage` with optional expiration times.

## Installation

Version 1.0.4 adds safe server-side imports and preserves unrecognized storage entries. To try these fixes before the npm release, load the local `index.js` from this repository.

### npm and CommonJS

```bash
npm install expired-localstorage
```

```js
const LS = require('expired-localstorage');
```

### Browser script

Load `index.js` to expose `window.LS`. This example uses version 1.0.3 on unpkg.

```html
<script src="https://unpkg.com/expired-localstorage@1.0.3/index.js"></script>
```

## Usage

```js
LS.set('theme', 'dark');
LS.set('cart', { count: 3 }, 60000); // 1 minute
LS.get('cart');                      // { count: 3 }
LS.remove('cart');
LS.get('cart');                      // undefined
```

## API

| Method | Behavior |
| --- | --- |
| `LS.set(key, value, time)` | Stores a JSON-serializable value under a string key. A positive `time` sets the lifetime in milliseconds. Omit it or pass zero or a negative number for no expiration. Passing `undefined` as the value leaves the key unchanged. |
| `LS.get(key)` | Returns the stored value, including `false`, `0`, `''` and `null`. Returns `undefined` for missing, expired or unrecognized data. Only expired records are removed on read. |
| `LS.remove(key)` | Deletes one key. |
| `LS.isExpired(expires)` | Tests an absolute timestamp in milliseconds. Returns `true` only when the current time is strictly later. The value `-1` never expires. |
| `LS.clear()` | Calls the browser's `localStorage.clear()`. |

**`LS.clear()` deletes every localStorage key for the current origin**, including data stored by other code. Use `LS.remove(key)` to delete a single key.

## Storage behavior

- Records use the original key and the JSON structure `{ "value": "dark", "expires": -1 }`. Pick distinct keys when sharing storage. Other records with the same structure are indistinguishable from this library's records.
- Expiration is checked on read. The value is still available at the exact deadline. No background timer runs.
- Invalid JSON and unrecognized records are left untouched. Normal JSON serialization rules apply. For example, circular references throw.
- You can import the module during server-side rendering. Methods that access storage require a browser with available `window.localStorage`. Access and quota errors propagate to the caller.

## Development

Use Node.js 24 as in CI. Edit `src/index.js`, then rebuild the root `index.js` before running the tests.

```bash
npm ci
npm run build
npm test
npm pack --dry-run
```

Use `npm run watch` to rebuild on source changes.

## License

expired-localstorage is [MIT licensed](https://github.com/AmoyDreamer/expired-localstorage/blob/master/LICENSE).
