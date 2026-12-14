// Private development client. Never logs or places the access key in command arguments.
// node --experimental-strip-types scripts/level-review-cloud.mjs init|pull|push|reply|link|grant|revision|plans|push-plan|remove-plan
import fs from 'node:fs/promises';
import { randomBytes } from 'node:crypto';
import { register } from 'node:module';
register('./ts-extension-hook.mjs', import.meta.url);
const { parseReview, mergeReviews, emptyReview } = await import('../src/game/level-review.ts');
const root = new URL('../', import.meta.url);
const credentials = new URL('.env.level-review', root);
const [command] = process.argv.slice(2);
const flag = name => { const i = process.argv.indexOf(`--${name}`); return i < 0 ? undefined : process.argv[i + 1]; };
const origin = process.env.LEVEL_REVIEW_ORIGIN || 'https://blockplaysg.fun';
const endpoint = new URL((process.argv.includes('--assets') ? '/api/asset-review' : '/api/level-review') + (process.argv.includes('--verification') ? '/verification' : ''), origin);
async function token() {
  const value = process.env.LEVEL_REVIEW_TOKEN || (await fs.readFile(credentials, 'utf8')).match(/^LEVEL_REVIEW_TOKEN=([a-f0-9]{64})$/m)?.[1];
  if (!/^[a-f0-9]{64}$/.test(value || '')) throw new Error('Missing private access. Run init once, or provide LEVEL_REVIEW_TOKEN privately.');
  return value;
}
async function call(document) {
  const response = await fetch(endpoint, { method: document ? 'POST' : 'GET', signal: AbortSignal.timeout(20000), headers: { Authorization: `Bearer ${await token()}`, ...(document ? { 'Content-Type': 'application/json' } : {}) }, ...(document ? { body: JSON.stringify(document) } : {}) });
  const result = await response.json();
  if (!response.ok) throw new Error(`Cloud review ${response.status}: ${result.error || 'Request failed'}`);
  return { ...result, document: parseReview(JSON.stringify(result.document)) };
}
/** Plan drawings on the board (docs/LEVEL-PLANS.md, "Pushing a plan to the board"). */
async function planCall(body) {
  const url = new URL('/api/level-plans' + (process.argv.includes('--verification') ? '/verification' : ''), origin);
  const response = await fetch(url, { method: body ? 'POST' : 'GET', signal: AbortSignal.timeout(20000), headers: { Authorization: `Bearer ${await token()}`, ...(body ? { 'Content-Type': 'application/json' } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}) });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(`Board plans ${response.status}: ${result.error || 'Request failed'}`);
  return result.plans;
}
/** Today's flat map of a district and the key that names this version of the level; see src/game/level-snapshot.ts. */
async function today(district) {
  const [{ getRegion }, { builtMapFeatures }, { encodeLevel, snapshotKey }, { mapRevision }] = await Promise.all([import('../src/game/regions.ts'), import('../src/game/built-map.ts'), import('../src/game/level-snapshot.ts'), import('../src/game/level-review.ts')]);
  const region = getRegion(district), world = region.build(), features = builtMapFeatures(world.obstacles); world.dispose?.();
  const snapshot = encodeLevel(region, features, mapRevision(region), new Date().toISOString());
  return { key: snapshotKey(snapshot), snapshot };
}
/** New level threads are stamped with today's level, and the board is given that level's map if it has none.
 * A thread already on the board is left as it is: its header cannot change. */
async function stamped(document) {
  if (process.argv.includes('--assets') || !document.threads.length) return document;
  const board = (await call()).document, known = new Set(board.threads.map(t => t.id)), maps = { ...document.maps };
  const threads = [...document.threads];
  for (const district of new Set(threads.map(t => t.district))) {
    const fresh = threads.filter(t => t.district === district && !known.has(t.id)); if (!fresh.length) continue;
    const { key, snapshot } = await today(district); let count = 0;
    for (const thread of fresh) if (thread.mapRevision === snapshot.schematic) { threads[threads.indexOf(thread)] = { ...thread, mapRevision: key }; count++; }
    if (!board.maps?.[key] && fresh.some(t => t.mapRevision === key || t.mapRevision === snapshot.schematic)) maps[key] = snapshot;
    console.log(`${district}: ${count} new ${count === 1 ? 'thread' : 'threads'} stamped ${key}${maps[key] ? ', map kept' : ''}.`);
  }
  return parseReview(JSON.stringify({ ...document, threads, ...(Object.keys(maps).length ? { maps } : {}) }));
}
async function write(path, text) { await fs.mkdir(new URL('.cache/', root), { recursive: true }); await fs.writeFile(path, text, { mode: 0o600 }); }
try {
  if (command === 'init') {
    try { await fs.writeFile(credentials, `LEVEL_REVIEW_TOKEN=${randomBytes(32).toString('hex')}\n`, { flag: 'wx', mode: 0o600 }); console.log('Created private .env.level-review (ignored by Git).'); }
    catch (error) { if (error.code !== 'EEXIST') throw error; console.log('Reusing existing private access; no key rotation.'); }
  } else if (command === 'pull') {
    const result = await call(); const path = flag('out') || new URL('.cache/level-review-cloud.json', root);
    await write(path, JSON.stringify(result.document, null, 2)); console.log(`Fetched ${result.document.threads.length} threads at revision ${result.revision}.`);
  } else if (command === 'push') {
    if (!flag('file')) throw new Error('Use push --file review.json');
    const result = await call(await stamped(parseReview(await fs.readFile(flag('file'), 'utf8')))); console.log(`Merged review at revision ${result.revision}.`);
  } else if (command === 'revision') {
    if (!flag('district')) throw new Error('Use revision --district marina-bay');
    const level = await today(flag('district')); console.log(`${level.key} (${level.snapshot.features.length} footprints; older fingerprint ${level.snapshot.schematic})`);
  } else if (command === 'plans') {
    const plans = await planCall();
    console.log(plans.length ? plans.map(p => `${p.plan.district}/${p.plan.id}  pushed ${p.updatedAt}  ${p.plan.title}`).join('\n') : 'No plans on the board.');
  } else if (command === 'push-plan' || command === 'remove-plan') {
    if (!flag('district') || !flag('plan')) throw new Error(`Use ${command} --district orchard --plan bends`);
    if (command === 'remove-plan') { await planCall({ remove: { district: flag('district'), id: flag('plan') } }); console.log(`Removed ${flag('district')}/${flag('plan')} from the board. The site's built-in drawing, if any, shows again.`); }
    else {
      const [{ LEVEL_PLANS }, { planData }, { planProblems }, { getRegion }] = await Promise.all([import('../src/plans/index.ts'), import('../src/game/level-plan-data.ts'), import('../src/game/level-plan.ts'), import('../src/game/regions.ts')]);
      const plan = LEVEL_PLANS.find(p => p.district === flag('district') && p.id === flag('plan'));
      if (!plan) throw new Error('No such plan in src/plans/index.ts.');
      const problems = planProblems(plan, getRegion(plan.district).bounds); if (problems.length) throw new Error(`The plan has problems:\n${problems.join('\n')}`);
      const data = planData(plan); await planCall({ plan: data });
      console.log(`Pushed ${plan.district}/${plan.id} to the board (${Math.round(JSON.stringify(data).length / 1024)} KB). It shows on the review page within a minute${plan.corner ? '; its corner still needs a deploy' : ''}.`);
    }
  } else if (command === 'reply') {
    if (!flag('thread') || !flag('body-file')) throw new Error('Use reply --thread ID --body-file text.txt [--id unique-receipt-id]');
    const result = await call(), thread = result.document.threads.find(t => t.id === flag('thread'));
    if (!thread) throw new Error('Thread not found. Pull the current review first.');
    const body = (await fs.readFile(flag('body-file'), 'utf8')).trim();
    // Persist the exact request before sending. On an ambiguous network result, use
    // push --file with this receipt; generating a new reply would duplicate it.
    const eventId = flag('id') || crypto.randomUUID();
    if (!/^[a-zA-Z0-9_-]{1,100}$/.test(eventId)) throw new Error('Invalid reply receipt ID.');
    const receipt = new URL(`.cache/level-review-reply-${eventId}.json`, root);
    let document;
    try { document = parseReview(await fs.readFile(receipt, 'utf8')); const previous = document.threads.find(t => t.id === thread.id)?.events.find(e => e.id === eventId); if (!previous || previous.body !== body || previous.author !== 'ai') throw new Error('Receipt ID already belongs to a different reply. Use a new ID.'); }
    catch (error) {
      if (error.code !== 'ENOENT') throw error;
      document = mergeReviews(emptyReview(process.argv.includes('--assets') ? 'asset' : 'level'), { ...emptyReview(process.argv.includes('--assets') ? 'asset' : 'level'), threads: [{ ...thread, events: [...thread.events, { id: eventId, at: new Date().toISOString(), author: 'ai', body }] }] });
      await write(receipt, JSON.stringify(document, null, 2));
    }
    const next = await call(document); console.log(`AI reply saved at revision ${next.revision}. Receipt: .cache/level-review-reply-${eventId}.json`);
  } else if (command === 'link') {
    const link = `${origin}/debug?${process.argv.includes('--assets') ? 'asset=prop/vending' : 'review=marina-bay'}${process.argv.includes('--verification') ? '&reviewCloudTest=1' : ''}#review-key=${await token()}`;
    await write(new URL('.cache/level-review-private-link.txt', root), link + '\n');
    console.log('Private collaboration link saved to .cache/level-review-private-link.txt. Anyone with it can read and edit.');
  } else if (command === 'grant') {
    // Saves this review access on a player account, so signing in connects any browser.
    if (!flag('user')) throw new Error('Use grant --user ACCOUNT_NAME');
    const response = await fetch(new URL('/api/account/review-key', origin), { method: 'POST', signal: AbortSignal.timeout(20000), headers: { Authorization: `Bearer ${await token()}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ name: flag('user') }) });
    const result = await response.json();
    if (!response.ok) throw new Error(`Account ${response.status}: ${result.error || 'Request failed'}`);
    console.log(`Review access saved on account ${result.name}. Signing in connects a browser to the board.`);
  } else throw new Error('Use init, pull [--out file], push --file file, reply --thread ID --body-file file, plans, push-plan or remove-plan --district ID --plan ID, link, or grant --user NAME. Add --assets for model discussions; --verification selects the isolated test board.');
} catch (error) { console.error(error.message); process.exitCode = 1; }
