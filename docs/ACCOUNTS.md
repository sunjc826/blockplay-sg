# Accounts

Everyone plays on an account. A **guest** account is the one every browser
starts with: rank, credits, loadouts and settings live in local storage, a name
of the player's choosing is used in online rooms, and nothing is sent anywhere.
An **online** account keeps a copy of that save on the server so another device
can carry on from it, and adds friends and a profile other players can open.
Signing in never removes the local save, and signing out returns to the guest
with it intact.

The account is on every menu: the banner beside the wallet shows the player's
name (`Guest` until one is chosen) over their rank, with a dot when a friend
request is waiting, and its panel links to the **Account** page (`/account`).
That page shows who is playing and, for a guest, the room name, sign-in and
account creation; signed in, it has Friends, Profile and Security (recovery
email, password, delete) as sections. A name is 3 to 20 letters, digits, `-`
or `_`; a password is at least 8 characters. `usePlayer()`
(`src/lib/account.ts`) is the one answer to "who is playing" for both kinds.

## Recovery email

An email address is optional, and used only to reset a forgotten password.
**Without a confirmed address a forgotten password cannot be reset.**

- Give one when creating the account, or later under **Security → Recovery email** (the
  password is asked again). A confirmation link is mailed to it and works for a
  day; the address counts only once that link is opened.
- **Forgot password** on the sign-in form asks for the address and mails a
  link, valid for an hour and usable once, for each account that confirmed it
  (five at most). The answer on screen is the same whether or not any account
  uses the address.
- Opening a reset link shows a new-password form on whichever screen loads.
  Choosing one signs every device out and this browser in, as an ordinary
  sign-in: the save question is asked if both sides have progress.
- The address itself is not stored. The Worker hashes it, keeps the hash and a
  hint (`s•••@example.com`) and sends the mail; that is why resetting means
  typing the address again. An address is guessable, so treat the hash as a way
  to keep a list of addresses out of the database, not as a secret.

Mail goes out through Cloudflare Email Service: the `EMAIL` `send_email`
binding in `wrangler.jsonc`, from `ACCOUNT_MAIL_FROM`
(`noreply@blockplaysg.fun`). That needs the domain onboarded to Email Sending
in the Cloudflare dashboard, and a plan that may send to addresses other than
the account's own verified ones. Until then adding an address answers "could
not be sent", and accounts work as before without one. Locally, `wrangler dev`
prints each mail's headers and writes its text under `.wrangler/tmp/email/`.

## In online rooms, and profiles

A signed-in player joins and hosts online rooms under their account name. The
Worker reads the session cookie and tells the room server
(`x-room-account`, which it strips from anything a browser sends), so the name
cannot be typed by someone else: the roster and the room list mark it with a
badge. A guest still types any name, including one that belongs to an account,
and gets no badge.

A marked name opens that player's **profile**: name, rank badge and title,
level, experience and the day the account was made. Nothing else about an
account is shown. `/?player=name` opens the same profile as a link, and
the **Account** page has **Find a player by exact name**. There is
no listing or partial search of names, because the name is also what a player
signs in with. Profiles are visible by default; **Let other players see my
profile** hides one, after which it answers exactly like a name nobody has.

Level and experience come from the save the player's own browser sent. They are
what the player claims, not a verified record: fine for a profile, not a basis
for a leaderboard.

## Friends

The **Friends** section of the Account page, and the buttons on any player's profile.

- **Add** by exact name, from a profile, or from **Played with recently**
  (signed-in players met in online rooms; that list is kept in the browser
  only). The other player sees the request the next time their game reads the
  account, and the Friends section opens itself with a count.
- A request is **accepted** or **declined**; asking someone who has already
  asked you makes you friends at once. Either side can **remove** a friend or
  cancel a request. Nobody is told that they were declined, removed or blocked.
- **Block** ends any friendship and pending request. A blocked player cannot
  open the blocker's profile (it answers like a name nobody has), and their
  requests appear to go out but are never delivered.
- Friends see each other's profile even when it is hidden from everyone else.
- A list holds 100 friends, 50 unanswered requests and 200 blocks; an account
  may send 40 requests a day. Adding a name does reveal whether an account
  with that name exists, as creating an account already does.

Friends have no presence or invites yet: the list does not show who is online.

## What moves between devices

The keys in `SAVE_KEYS` (`src/lib/account-save.ts`): the armory profile (XP,
credits, tokens, owned and rented gear, loadouts, rank set, Encik tone),
tutorial completion, the skill rating (`src/game/player-rating.ts`), each gun's record (`src/game/gun-records.ts`), streak loadouts, the last match and district choices,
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
`accounts-v1`). It needs no secret of its own; recovery mail needs the `EMAIL`
binding described above.

| Request | Does |
| --- | --- |
| `POST /api/account/register` `{name, password, email?}`, `/login` `{name, password}` | Starts a session |
| `POST /api/account/email` `{email, password}` or `{email: null, password}` | Mails a confirmation link, or removes the address |
| `POST /api/account/email/confirm` `{token}` | Makes the mailed address the recovery address |
| `POST /api/account/forgot` `{email}` | Mails reset links; always `{ok: true}` |
| `POST /api/account/reset` `{token, password}` | Sets the password, ends every session, starts one |
| `POST /api/account/logout` | Ends this session |
| `GET /api/account` | `{name, reviewKey, email, emailPending, profilePublic, friendRequests}` (the two addresses are hints) |
| `GET /api/account/profile?name=` | `{name, joined, xp, rankSet, own, hidden, signedIn, relation}`, without signing in; 404 when hidden or unknown |
| `POST /api/account/profile` `{public}` | Shows or hides the signed-in account's profile |
| `GET /api/account/friends` | `{friends, incoming, outgoing, blocked}`, display names |
| `POST /api/account/friends` `{name, action}` | `add`, `remove`, `block` or `unblock`; returns the lists |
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
- Ten wrong passwords for a name from one network address, forty from an
  address for any names, or a hundred for a name from everywhere, lock sign-in
  for fifteen minutes. Names are public in rooms, so the per-name lock counts
  per address: a stranger's guesses do not lock the owner out. An address may
  create five accounts a day, and look up sixty profiles a minute.
- Mail links carry a random 256-bit token in the URL fragment, which the page
  removes from the address bar; only its SHA-256 is stored. An account may ask
  for three confirmation mails a day; a recovery address is sent reset mails
  three times a day, and a network address may ask five times in fifteen
  minutes.
- A value is at most 160 000 characters, a request 1.5 MB.
- Review access is stored as a hash of the key. The Worker returns the key to
  the account's browsers while the hash matches the current secret.

Vite proxies `/api/account` to local Wrangler on 8787, like the review
endpoints. Static Sites builds have no accounts and say so in the tab.

Tests: `server/accounts.test.ts` (the API against `node:sqlite`) and
`src/lib/account-save.test.ts` (which side wins). There is no committed browser
smoke; the flows were driven once by hand-written Playwright against local
Wrangler when the feature landed (see `.agents/HANDOFF.md`).
