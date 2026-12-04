import test from 'node:test';
import assert from 'node:assert/strict';
import { canEnter, createAccessController } from '../access-policy.js';

const claims = email => ({ email, email_verified: true, firebase: { sign_in_provider: 'google.com' } });

test('solo permite las dos cuentas verificadas por Google', () => {
  assert.equal(canEnter(claims('alexludenah@gmail.com')), true);
  assert.equal(canEnter(claims('coord.fis@sacooliveros.edu.pe')), true);
  assert.equal(canEnter(claims('otro@sacooliveros.edu.pe')), false);
  assert.equal(canEnter(claims('alexludenah+otra@gmail.com')), false);
  assert.equal(canEnter({ ...claims('alexludenah@gmail.com'), email_verified: false }), false);
  assert.equal(canEnter({ ...claims('alexludenah@gmail.com'), firebase: { sign_in_provider: 'password' } }), false);
  assert.equal(canEnter(undefined), false);
});

function harness(overrides = {}) {
  const events = [];
  const controller = createAccessController({
    getClaims: async () => claims('alexludenah@gmail.com'),
    clearPortal: () => events.push('clear'),
    showLogin: message => events.push(['login', message]),
    showPortal: (email, role) => events.push(['portal', email, role]),
    signOut: async () => events.push('signOut'),
    ...overrides
  });
  return { ...controller, events };
}

test('impide el ingreso sin sesión o con una cuenta ajena', async () => {
  const h = harness({ getClaims: async () => claims('otro@gmail.com') });
  await h.update(null);
  await h.update({});
  assert.ok(h.events.includes('signOut'));
  assert.equal(h.events.some(e => Array.isArray(e) && e[0] === 'portal'), false);
});

test('una lectura pendiente no vuelve a abrir el portal después de salir', async () => {
  let finish;
  const h = harness({ getClaims: () => new Promise(resolve => { finish = resolve; }) });
  const loading = h.update({});
  await new Promise(resolve => setImmediate(resolve));
  h.cancel();
  finish(claims('alexludenah@gmail.com'));
  await loading;
  assert.equal(h.events.some(e => Array.isArray(e) && e[0] === 'portal'), false);
});

test('una respuesta de una cuenta anterior se descarta al cambiar de sesión', async () => {
  let finish;
  const h = harness({ getClaims: () => new Promise(resolve => { finish = resolve; }) });
  const loading = h.update({});
  await new Promise(resolve => setImmediate(resolve));
  await h.update(null);
  finish(claims('alexludenah@gmail.com'));
  await loading;
  assert.equal(h.events.some(e => Array.isArray(e) && e[0] === 'portal'), false);
});

test('un fallo al verificar la identidad mantiene el portal cerrado', async () => {
  const h = harness({ getClaims: async () => { throw new Error('network'); } });
  await h.update({});
  assert.equal(h.events.some(e => Array.isArray(e) && e[0] === 'portal'), false);
});

test('entrega a la interfaz el rol de la cuenta verificada', async () => {
  for (const [email, role] of [
    ['AlexLudenah@gmail.com', 'area'],
    ['coord.fis@sacooliveros.edu.pe', 'fisica']
  ]) {
    const sessions = [];
    const h = harness({
      getClaims: async () => claims(email),
      showPortal: (...args) => sessions.push(args)
    });
    await h.update({});
    assert.deepEqual(sessions, [[email, role]]);
  }
});
