process.env.PORTA_CL = '19815';
const { avvia, chromium, utente, B } = await import('./comune_cl.mjs');
const sim = await avvia(), b = await chromium.launch();
try {
  const p = await utente(b); p.on('pageerror', (e) => console.log('PAGEERROR', e.message, e.stack?.split('\n')[1])); p.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') console.log('CONSOLE', m.type(), m.text().slice(0, 200)); });
  await p.goto(B + '/?prova#/caso/caso-tcia-101'); await p.waitForTimeout(20000);
  console.log('stato', await p.evaluate(() => JSON.stringify({ dbg: !!window.__dbg, img: !!window.__dbg?.V?.img, hash: location.hash, vista: !document.querySelector('#vista-caso')?.hidden })));
} finally { await b.close(); sim.kill(); }
