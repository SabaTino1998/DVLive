import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, writeFileSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { createHmac } from 'node:crypto';

const root = fileURLToPath(new URL('..', import.meta.url));
function fixture(t) {
  const directory = mkdtempSync(join(tmpdir(), 'dvlive-config-'));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  // Deliberately fake credentials: these tests never contact SmartUser.
  // The special characters exercise JSON-to-shell parsing, not authentication.
  const settings = {
    EXPO_PUBLIC_SMARTUSER_APP_ID: 'test.bolt.app',
    EXPO_PUBLIC_SMARTUSER_SECRET: "special'\"$()<>|\\secret\n",
    EXPO_PUBLIC_SMARTUSER_ENV: 'STAG', SMART_USER_USERNAME: 'test@example.test',
    SMART_USER_PASSWORD: '123456', DVLIVE_ENV: 'STAG', DVLIVE_API_TOKEN_DEV: 'dev-bearer', DVLIVE_API_TOKEN_STAG: ' test-bearer ', DVLIVE_API_TOKEN_PROD: 'prod-bearer', SHOW_VOTE_UUID: 'json-show/a',
    SUPABASE_URL: 'http://supabase.test', SUPABASE_ANON_KEY: 'test-key',
  };
  const config = join(directory, 'config.json');
  writeFileSync(config, JSON.stringify(settings));
  const environment = { ...process.env, SMOKE_CONFIG_FILE: config, CAPTURE: join(directory, 'capture.json'), PATH: `${directory}:${process.env.PATH}` };
  for (const key of Object.keys(settings)) delete environment[key];
  return { directory, settings, config, environment };
}
test('SmartUser smokes load JSON and preserve credentials without exporting them', t => {
  const f = fixture(t);
  writeFileSync(join(f.directory, 'node'), `#!/usr/bin/env python3
import sys,json,os
data=json.load(open(os.environ['SMOKE_CONFIG_FILE']))
keys=['EXPO_PUBLIC_SMARTUSER_APP_ID','EXPO_PUBLIC_SMARTUSER_SECRET','EXPO_PUBLIC_SMARTUSER_ENV','SMART_USER_USERNAME','SMART_USER_PASSWORD']
assert sys.stdin.buffer.read().decode().split('\\0')[:-1]==[data[key] for key in keys]
assert not any(key in os.environ for key in keys)
print('N_mock-session')
`, { mode: 0o755 });
  for (const name of ['smoke-smartuser-token.sh', 'smoke-smartuser-signup.sh']) {
    const result = spawnSync('bash', [name], { cwd: join(root, 'script'), env: f.environment, encoding: 'utf8' });
    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.stdout.trim(), 'N_mock-session');
  }
});
test('show smoke uses app JWT while direct add-vote retains upstream bearer', t => {
  const f = fixture(t);
  f.environment.APP_JWT = 'test-app-jwt';
  writeFileSync(join(f.directory, 'curl'), `#!/usr/bin/env python3
import sys,json,os
a=sys.argv[1:]
open(os.environ['CAPTURE'],'w').write(json.dumps(a))
post='POST' in a
if post:
    data={'status':'success','code':201,'message':'Recorded'}
else:
    next_round={'currentRound':7,'startDay':'start','endDay':'end','name':'Round 7',
                'mostVotedOutcome':'SAVED','isPaused':False,'openingVoteStartDate':None}
    candidate={'uuid':'choice','firstname':'First','lastname':'Last','status':'PRESENT'}
    show={'name':'Show','startDate':'start','endDate':'end','timezone':'Europe/Paris',
          'rounds':{'currentRound':None,'nextRound':next_round},'candidates':[candidate]}
    show.pop(os.environ.get('MOCK_OMIT_SHOW_FIELD'), None)
    data={'ok':True,'data':show}
open(a[a.index('--output')+1],'w').write(json.dumps(data))
print('201' if post else '200',end='')
`, { mode: 0o755 });
  for (const name of ['smoke-get-show-vote.sh', 'smoke-add-vote.sh']) {
    const result = spawnSync('bash', [name], { cwd: join(root, 'script'), env: { ...f.environment, USER_REF: 'absolute-user' }, encoding: 'utf8' });
    assert.equal(result.status, 0, result.stderr);
    const args = JSON.parse(readFileSync(f.environment.CAPTURE, 'utf8'));
    if (name.includes('add-vote')) {
      assert.ok(args.includes('Authorization: Bearer test-bearer'));
      assert.match(args.at(-1), /show-vote\/json-show%2Fa\/voter\/absolute-user\/add-vote$/);
      assert.ok(!args.includes('apikey: test-key'));
    } else {
      assert.ok(!args.some(arg => arg.startsWith('bearer-token:')));
      assert.ok(args.includes('Authorization: Bearer test-app-jwt'));
      assert.ok(args.includes('apikey: test-key'));
      assert.equal(new URL(args.at(-1)).searchParams.get('uuid'), f.settings.SHOW_VOTE_UUID);
      assert.match(result.stdout, /"timezone": "Europe\/Paris"/);
    }
  }
  for (const [field, message] of [
    ['timezone', /expected a nonempty show timezone/],
    ['rounds', /expected rounds with currentRound and nextRound/],
    ['candidates', /expected a candidates array/],
  ]) {
    const result = spawnSync('bash', ['smoke-get-show-vote.sh'], {
      cwd: join(root, 'script'), env: { ...f.environment, MOCK_OMIT_SHOW_FIELD: field }, encoding: 'utf8',
    });
    assert.equal(result.status, 1);
    assert.match(result.stderr, message);
  }
});
test('voter smoke signs an app JWT from USER_REF before calling the Edge Function', t => {
  const f = fixture(t);
  const secret = 'dedicated-test-signing-secret';
  const userRef = 'test-voter/reference';
  writeFileSync(f.config, JSON.stringify({ ...f.settings, USER_REF: userRef }));
  const env = { ...f.environment, REPO_ROOT: f.directory };
  delete env.APP_JWT;
  delete env.APP_JWT_SECRET;
  writeFileSync(join(f.directory, 'curl'), `#!/usr/bin/env python3
import sys,json,os
a=sys.argv[1:]
open(os.environ['CAPTURE'],'w').write(json.dumps(a))
data={'uniqRef':json.load(open(os.environ['SMOKE_CONFIG_FILE']))['USER_REF'],'remainingPoints':0,'userFraudStatus':'NONE','balance':{}}
open(a[a.index('--output')+1],'w').write(json.dumps({'ok':True,'data':data}))
print('200',end='')
`, { mode: 0o755 });
  const run = environment => spawnSync('bash', ['script/smoke-get-voter.sh'], {
    cwd: root, env: environment, encoding: 'utf8',
  });

  writeFileSync(f.environment.CAPTURE, '');
  const missingSecret = run(env);
  assert.equal(missingSecret.status, 1);
  assert.match(missingSecret.stderr, /APP_JWT_SECRET is required/);
  assert.equal(readFileSync(f.environment.CAPTURE, 'utf8'), '');

  const result = run({ ...env, APP_JWT_SECRET: secret });
  assert.equal(result.status, 0, result.stderr);
  const args = JSON.parse(readFileSync(f.environment.CAPTURE, 'utf8'));
  const prefix = 'Authorization: Bearer ';
  const token = args.find(arg => arg.startsWith(prefix)).slice(prefix.length);
  const [header, payload, signature] = token.split('.');
  const decode = value => JSON.parse(Buffer.from(value, 'base64url').toString());
  assert.equal(decode(header).alg, 'HS256');
  const claims = decode(payload);
  assert.equal(claims.sub, userRef);
  assert.equal(claims.app_role, 'app_user');
  assert.equal(claims.absolute_reference, userRef);
  assert.equal(claims.exp - claims.iat, 300);
  assert.ok(claims.exp > Date.now() / 1000);
  assert.equal(signature, createHmac('sha256', secret).update(`${header}.${payload}`).digest('base64url'));
  assert.ok(!new URL(args.at(-1)).searchParams.has('userRef'));
  assert.ok(!result.stdout.includes(userRef));
  assert.ok(!result.stdout.includes(token));

  const dotenvDir = join(f.directory, 'supabase');
  mkdirSync(dotenvDir);
  const dotenvSecret = 'quoted # dotenv secret';
  writeFileSync(join(dotenvDir, '.env'), `UNRELATED=ignored\nAPP_JWT_SECRET="${dotenvSecret}"\n`);
  for (const [overrides, expected] of [[{}, dotenvSecret], [{ APP_JWT_SECRET: secret }, secret]]) {
    const signed = run({ ...env, ...overrides });
    if (!overrides.APP_JWT_SECRET && typeof process.loadEnvFile !== 'function') {
      assert.equal(signed.status, 1);
      assert.match(signed.stderr, /requires Node.js 20.12/);
      continue;
    }
    assert.equal(signed.status, 0, signed.stderr);
    const options = JSON.parse(readFileSync(f.environment.CAPTURE, 'utf8'));
    const signedToken = options.find(arg => arg.startsWith(prefix)).slice(prefix.length);
    const [jwtHeader, jwtPayload, jwtSignature] = signedToken.split('.');
    assert.equal(decode(jwtPayload).absolute_reference, userRef);
    assert.equal(jwtSignature, createHmac('sha256', expected).update(`${jwtHeader}.${jwtPayload}`).digest('base64url'));
    assert.ok(!signed.stdout.includes(dotenvSecret));
  }
});

test('loader rejects invalid JSON and ignores unknown shell variable names', t => {
  const f = fixture(t);
  writeFileSync(f.config, '{invalid');
  let result = spawnSync('bash', ['script/smoke-smartuser-token.sh'], { cwd: root, env: f.environment, encoding: 'utf8' });
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /JSON object/);
  writeFileSync(f.config, JSON.stringify({ ...f.settings, HOME: '/should-not-change' }));
  result = spawnSync('bash', ['-c', 'source script/smoke-config.sh; printf "%s" "$HOME"'], { cwd: root, env: f.environment, encoding: 'utf8' });
  assert.equal(result.status, 0, result.stderr);
  assert.notEqual(result.stdout, '/should-not-change');
});

test('direct add-vote selects only the matching environment token and rejects missing or blank values', t => {
  const f = fixture(t);
  writeFileSync(join(f.directory, 'curl'), `#!/usr/bin/env python3
import sys,json,os
a=sys.argv[1:]
open(os.environ['CAPTURE'],'w').write(json.dumps(a))
open(a[a.index('--output')+1],'w').write(json.dumps({'status':'success','code':201,'message':'Recorded'}))
print('201',end='')
`, { mode: 0o755 });
  for (const [environment, host] of [['DEV', 'dev-webshow-engine.dv-live.com'], ['STAG', 'stag-webshow-engine.dv-live.com'], ['PROD', 'webshow-engine.dv-live.com']]) {
    const key = `DVLIVE_API_TOKEN_${environment}`;
    for (const token of [' selected-token ', undefined, '', ' \n\t ']) {
      writeFileSync(f.config, JSON.stringify({ ...f.settings, DVLIVE_ENV: environment, DVLIVE_API_TOKEN: 'legacy-token', DVLIVE_BEARER_TOKEN: 'old-bearer', [key]: token }));
      // Empty the capture so failure cases also prove curl was not invoked.
      writeFileSync(f.environment.CAPTURE, '');
      const result = spawnSync('bash', ['script/smoke-add-vote.sh'], { cwd: root, env: { ...f.environment, USER_REF: 'absolute-user' }, encoding: 'utf8' });
      assert.equal(result.status, token?.trim() ? 0 : 1, result.stderr);
      if (token?.trim()) {
        const args = JSON.parse(readFileSync(f.environment.CAPTURE, 'utf8'));
        assert.ok(args.includes('Authorization: Bearer selected-token'));
        assert.equal(new URL(args.at(-1)).hostname, host);
      } else {
        assert.ok(result.stderr.includes(key));
        assert.equal(readFileSync(f.environment.CAPTURE, 'utf8'), '');
      }
    }
  }
});

test('candidate smoke validates the candidate response and sends the app JWT', t => {
  const f = fixture(t);
  writeFileSync(join(f.directory, 'curl'), `#!/usr/bin/env python3
import sys,json,os
a=sys.argv[1:]
open(os.environ['CAPTURE'],'w').write(json.dumps(a))
open(a[a.index('--output')+1],'w').write(os.environ['MOCK_RESPONSE'])
print('200',end='')
`, { mode: 0o755 });
  const choice = { uuid: 'choice', showVoteUuid: 'show', firstname: 'First', lastname: 'Last', status: 'ACTIVE', order: 1, isNominated: false };
  for (const [data, error] of [
    [choice],
    [{ ...choice, bio: null, eliminatedRound: null, reintroducedRound: { uuid: 'round', round: 2 } }],
    [{ ...choice, showVoteUuid: undefined }, /expected ShowVoteChoiceResponse/],
    [{ ...choice, uuid: null }, /expected ShowVoteChoiceResponse/],
    [{ ...choice, order: 1.5 }, /expected ShowVoteChoiceResponse/],
    [{ ...choice, isNominated: undefined }, /expected ShowVoteChoiceResponse/],
    [{ ...choice, balance: { standardPoint: 0 } }, /expected candidate detail/],
    [{ ...choice, remainingPoints: 0 }, /expected candidate detail/],
    [{ ...choice, round: null }, /expected candidate detail/],
  ]) {
    const result = spawnSync('bash', ['script/smoke-get-show-vote-choice.sh'], {
      cwd: root, encoding: 'utf8',
      env: { ...f.environment, APP_JWT: 'app-jwt', CHOICE_UUID: 'choice/id', MOCK_RESPONSE: JSON.stringify({ ok: true, data }) },
    });
    assert.equal(result.status, error ? 1 : 0, result.stderr);
    if (error) assert.match(result.stderr, error);
    const args = JSON.parse(readFileSync(f.environment.CAPTURE, 'utf8'));
    assert.ok(args.includes('Authorization: Bearer app-jwt'));
    const url = new URL(args.at(-1));
    assert.equal(url.searchParams.get('mode'), 'getShowVoteChoice');
    assert.equal(url.searchParams.get('uuid'), 'choice/id');
    assert.equal(url.searchParams.has('userRef'), false);
  }
});
