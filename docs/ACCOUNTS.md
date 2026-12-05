# Accounts

An account is optional. Signed out, the game plays exactly as before: rank,
credits, loadouts and settings live in the browser's local storage and nothing
is sent anywhere. An account keeps a copy of that save online so another device
can carry on from it.

**Settings → Account** creates one, signs in and out, changes the password and
deletes the account. A name is 3 to 20 letters, digits, `-` or `_`; a password
is at least 8 characters. There is no email on an account, so **a forgotten
password cannot be reset**. The local save is never removed by signing out or
by deleting the account.

## What moves between devices

The keys in `SAVE_KEYS` (`src/lib/account-save.ts`): the armory profile (XP,
credits, tokens, owned and rented gear, loadouts, rank set, Encik tone),
tutorial completion, streak loadouts, the last match and district choices,
gameplay and audio settings, the commentary settings and the console's home
folder.

Graphics, the performance overlay, the simulation-thread switch, the menu
layout, shader and load-timing caches, the streamer sandbox profile and the
debug workspace stay with each device. Add a key to `SAVE_KEYS` to carry it;
the Worker ignores keys that are not on the list, so deploy both together.

## How the two copies are kept in step

Local storage stays the save the game plays from. Each key has a revision on
the account, and the browser remembers the revision and a hash of the value it
last agreed on (`blockplay.account.v1`).

- **Creating an account** uploads this browser's save.
- **Signing in** on a browser nobody has played on (0 XP) loads the account's
  save. If both sides have progress, a prompt at the bottom of every screen
  asks which continues, showing each side's level; the other is replaced.
  Nothing is copied either way until it is answered, also across reloads.
- **On every page load**, before anything renders, a signed-in browser reads
  the account (`bootAccount`, 2.5 s at most). Keys changed on one side move to
  the other. A key changed on both goes to whichever changed later: this
  browser's last edit against the time the account took its value.
- **While playing**, local changes are sent every 30 s, when the tab is hidden
  and on leaving. The account only accepts a value from a browser that has
  seen the one it replaces.
- **A newer save from another device**, noticed when the tab regains focus, on
  **Sync now**, or when a send is refused, stops the copying and shows the same
  prompt: load it (the page reloads) or keep this device's save.

Account values are only ever written into local storage during that boot step.
The running game holds its save in memory and writes it back, even while the
page unloads, so anything that needs the account's values records that
(`take`) and reloads.

Limits worth knowing: one whole key wins, there is no merging inside a profile;
two devices played at the same time end with the later one's profile. Clearing
site data signs the browser out but the account keeps its copy.

## Level-review access

An account can hold the level-review board's access
([LEVEL-REVIEW.md](LEVEL-REVIEW.md)). A signed-in browser that connects to the
board saves it on the account automatically; from then on signing in connects
any browser. Rotating `LEVEL_REVIEW_TOKEN` withdraws it from every account, as
it does from old links.

## Server

`server/accounts.ts`: the Worker routes `/api/account/*` to one SQLite Durable
Object (`ACCOUNTS`, class `Accounts`, object `accounts-v1`, migration
`accounts-v1`). It needs no secret of its own.

| Request | Does |
| --- | --- |
| `POST /api/account/register`, `/login` `{name, password}` | Starts a session |
| `POST /api/account/logout` | Ends this session |
| `GET /api/account` | `{name, reviewKey}` |
| `GET /api/account/save` | That, plus `keys: {key: {value, rev, at}}` |
| `POST /api/account/save` `{changes: {key: {value, base}}}` | Writes each key whose `base` is the held revision; returns `saved` and `conflicts` |
| `POST /api/account/password` `{password, next}` | Changes it and signs other devices out |
| `POST /api/account/delete` `{password}` | Removes the account, its save and sessions |
| `POST /api/account/review-key` `{key}` or `{key: null}` | Saves or removes review access |

- Passwords are stored as PBKDF2-SHA-256 with a per-account salt, 100 000
  rounds (the Workers runtime's ceiling). Session tokens are random 256-bit
  values in an `HttpOnly`, `SameSite=Lax`, `Secure` cookie scoped to `/api/`,
  valid for a year; only their SHA-256 is stored. An account keeps its 20
  newest sessions.
- A `POST` must name the site's own origin.
- Ten wrong passwords for a name, or forty from an address, lock sign-in for
  fifteen minutes. An address may create five accounts a day.
- A value is at most 160 000 characters, a request 1.5 MB.
- Review access is stored as a hash of the key. The Worker returns the key to
  the account's browsers while the hash matches the current secret.

Vite proxies `/api/account` to local Wrangler on 8787, like the review
endpoints. Static Sites builds have no accounts and say so in the tab.

Tests: `server/accounts.test.ts` (the API against `node:sqlite`) and
`src/lib/account-save.test.ts` (which side wins). There is no committed browser
smoke; the flows were driven once by hand-written Playwright against local
Wrangler when the feature landed (see `.agents/HANDOFF.md`).
