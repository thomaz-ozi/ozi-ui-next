#!/usr/bin/env node
// Provas da B17 (#42 item 1) num Laravel + Livewire de verdade, no navegador: @oziScripts sem lista, APP_DEBUG=false.
//   1 HTML do ozi-load · 2 componente Livewire que aparece depois · 3 atributo montado em JS · 4 view de pacote ·
//   5 notify só por código · 6 HTML do banco (o que ela não vê: aviso em desenvolvimento) · 7 cache velho ·
//   8 wire:navigate de uma tela sem editor para outra com editor
// Uso: node tests/app-b17/run.mjs      (PHP no PATH; BROWSER=/caminho/do/navegador)
import { spawn, execFileSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync, renameSync } from 'node:fs';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url)), PKG = resolve(HERE, '../..');
const raiz = mkdtempSync(join(tmpdir(), 'ozi-b17-'));
let app = join(raiz, 'v1');
cpSync(join(PKG, 'vendor/orchestra/testbench-core/laravel'), app, { recursive: true });
rmSync(join(app, 'vendor'), { recursive: true, force: true });
const put = (f, s) => { mkdirSync(dirname(join(app, f)), { recursive: true }); writeFileSync(join(app, f), s); };
writeFileSync(join(app, 'index.php'), readFileSync(join(HERE, 'index.php')));
for (const d of ['storage/framework/views', 'storage/framework/sessions', 'storage/framework/cache/data', 'storage/logs']) mkdirSync(join(app, d), { recursive: true });

put('vendor/composer/installed.php', '<?php return [];');
put('vendor/acme/pag/views/campo.blade.php', '<input id="hora" name="hora" data-ozi-time value="08:30">');
put('storage/conteudo.txt', '<div id="busca"><input data-ozi-search=".item"></div>');
put('app/Livewire/Depois.php', `<?php
namespace App\\Livewire;
class Depois extends \\Livewire\\Component
{
    public bool $aberto = false;
    public function render() { return view('livewire.depois'); }
}
`);
put('resources/views/livewire/depois.blade.php', `<div><button id="abrir" wire:click="$set('aberto', true)">abrir</button>
@if ($aberto)<div wire:ignore><div id="sel" data-ozi-select="uf"><option value="1">Um</option></div></div>@endif</div>`);
put('resources/views/parciais/linha.blade.php', '<button type="button" id="tg" data-ozi-toggle-trigger="cx">abre</button><div id="cx" data-ozi-toggle-content="cx" style="display:none">conteudo</div>');
put('public/js/app.js', `window.montar = function () {
    var d = document.createElement('div');
    d.innerHTML = '<label><input type="checkbox" id="todos">todos</label><input type="checkbox" id="c1"><input type="checkbox" id="c2">';
    d.id = 'grupo'; d.setAttribute('data-ozi-check-scope', '');
    d.querySelector('#todos').setAttribute('data-ozi-check-group', 'g');
    ['c1', 'c2'].forEach(function (i) { d.querySelector('#' + i).setAttribute('data-ozi-check-item', 'g'); });
    document.getElementById('js').appendChild(d);
};`);
const layout = (corpo) => `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><title>b17</title>@oziStyles @livewireStyles</head>
<body>${corpo}@oziScripts @livewireScripts<script src="/js/app.js"></script>@include('parciais.rodape')</body></html>`;
put('resources/views/parciais/rodape.blade.php', '<footer>rodape</footer>');
put('resources/views/inicio.blade.php', layout(`<h1>inicio</h1><a id="ir" href="/editor" wire:navigate>editor</a>
<button type="button" id="carrega" data-ozi-load-url="/parcial" data-ozi-load-mode-method="GET" data-ozi-load-destiny-id="destino">carrega</button><div id="destino"></div>
<livewire:depois /><div id="js"></div>@include('acme::campo')`));
put('resources/views/editor.blade.php', layout('<h1>editor</h1><a id="volta" href="/" wire:navigate>volta</a><textarea id="ed" name="texto" data-ozi-editor-html="ed"><p>oi</p></textarea>'));
put('resources/views/banco.blade.php', layout('<h1>banco</h1>{!! $html !!}<i class="item">a</i>'));

const env = { ...process.env, OZI_PKG: PKG, XDEBUG_MODE: 'off' };
const artisan = (c) => execFileSync('php', [join(app, 'index.php'), c], { env });
const porta = await new Promise((ok) => { const s = createServer().listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => ok(p)); }); });
const base = `http://127.0.0.1:${porta}`;
let php;
const sobe = async () => {
    // OPcache como em produção, que não olha o disco a cada página (Windows: OZI_PHP_ARGS="-d zend_extension=opcache")
    php = spawn('php', [...(process.env.OZI_PHP_ARGS || '').split(' ').filter(Boolean), '-d', 'opcache.enable=1', '-d', 'opcache.enable_cli=1', '-d', 'opcache.revalidate_freq=60', '-S', `127.0.0.1:${porta}`, join(app, 'index.php')], { env, cwd: raiz, stdio: 'ignore' });
    let r = '';
    for (let i = 0; i < 60; i++) {
        r = await fetch(base + '/parcial').then(async (x) => x.ok || x.status + ' ' + (await x.text()).replace(/<style[\s\S]*?<\/style>|<[^>]+>|\s+/g, ' ').slice(0, 400), (e) => String(e));
        if (r === true) return;
        if (/^\d/.test(r)) break;   // respondeu com erro: repetir não muda
        await sleep(100);
    }
    writeFileSync(join(app, 'debug'), '');   // a página de erro com o motivo
    throw new Error('o PHP não respondeu: ' + r + ' ' + await fetch(base + '/parcial', { headers: { Accept: 'application/json' } }).then((x) => x.text(), String).then((t) => t.slice(0, 700)));
};
const desce = () => new Promise((ok) => { php.on('exit', ok); php.kill(); });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const exe = process.env.BROWSER || ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find((p) => existsSync(p));
let br, ws, s, seq = 0, ruim = 0, logs = [];
const pend = new Map();
const cdp = (method, params = {}, sessionId = s) => new Promise((ok, fail) => { const id = ++seq; pend.set(id, { ok, fail }); ws.send(JSON.stringify({ id, method, params, ...(sessionId ? { sessionId } : {}) })); });
const ev = async (x) => { const r = await cdp('Runtime.evaluate', { expression: x, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) throw new Error(x + ' → ' + r.exceptionDetails.exception?.description); return r.result.value; };
const until = async (x, ms = 6000) => { for (const fim = Date.now() + ms; Date.now() < fim;) { if (await ev(x).catch(() => false)) return true; await sleep(60); } return false; };
const abre = async (p) => { logs = []; await cdp('Page.navigate', { url: base + p }); if (!await until(`location.pathname === '${p}' && document.readyState === 'complete' && window.OZI && OZI.isReady === true`, 20000)) throw new Error(p + ' não terminou de carregar'); await sleep(150); };
const ok = (n, c, x) => { if (!c) ruim++; console.log((c ? '✓ ' : '✗ ') + n + (!c && x !== undefined ? ' — ' + JSON.stringify(x) : '')); };
const lista = async (p) => [...(await fetch(base + p).then((r) => r.text())).matchAll(/\/(ozi-[a-z-]+)\.js\?v=/g)].map((m) => m[1]);
const clica = (id) => ev(`(function (e) { if (e) e.click(); })(document.getElementById('${id}'))`);
const erros = () => logs.filter((l) => /^(error|EXCEPTION)/.test(l));

try {
    artisan('ozi:cache');
    await sobe();
    br = spawn(exe, ['--headless=new', '--disable-gpu', '--no-sandbox', '--no-first-run', '--remote-debugging-port=0', `--user-data-dir=${join(raiz, 'perfil')}`, 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
    const url = await new Promise((r) => { let b = ''; br.stderr.on('data', (d) => { b += d; const m = b.match(/DevTools listening on (ws:\/\/\S+)/); if (m) r(m[1]); }); });
    ws = new WebSocket(url); await new Promise((r) => (ws.onopen = r));
    ws.onmessage = (e) => {
        const m = JSON.parse(e.data);
        if (m.id && pend.has(m.id)) { const p = pend.get(m.id); pend.delete(m.id); m.error ? p.fail(new Error(m.error.message)) : p.ok(m.result); }
        if (m.method === 'Runtime.consoleAPICalled') logs.push(m.params.type + ': ' + m.params.args.map((a) => a.value ?? a.description).join(' '));
        if (m.method === 'Runtime.exceptionThrown') logs.push('EXCEPTION: ' + (m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text));
    };
    const { targetId } = await cdp('Target.createTarget', { url: 'about:blank' });
    ({ sessionId: s } = await cdp('Target.attachToTarget', { targetId, flatten: true }));
    await cdp('Runtime.enable'); await cdp('Page.enable');

    // a lista é do app inteiro
    const a = await lista('/'), b = await lista('/editor');
    ok('0. a mesma lista em todas as páginas, sem o que o app não usa', a.join() === b.join() && a.includes('ozi-editor') && !a.includes('ozi-search') && !a.includes('ozi-auth') && !a.includes('ozi-autocomplete'), a);

    await abre('/');
    await clica('carrega');
    await until(`!!document.getElementById('tg')`);
    await clica('tg');
    ok('1. HTML do ozi-load: o toggle do pedaço funciona', await until(`getComputedStyle(document.getElementById('cx')).display !== 'none'`, 3000), [await ev(`document.getElementById('destino').innerHTML + document.getElementById('carrega').outerHTML`), await ev(`performance.getEntriesByType('resource').filter(e=>/parcial/.test(e.name)).map(e=>e.name+' '+e.responseStatus)`), logs]);
    await clica('abrir');
    ok('2. Livewire que aparece depois: o select montou', await until(`!!document.querySelector('#sel [role=combobox], #sel[role=combobox], [data-ozi-select] button')`));
    await ev(`montar(), OZI.components.check && OZI.components.check.init && OZI.components.check.init(document.getElementById('grupo')), document.getElementById('todos').click()`);
    ok('3. atributo montado em JS: o "todos" marca os itens', await until(`document.getElementById('c1').checked && document.getElementById('c2').checked`, 3000));
    ok('4. view de pacote: o campo de hora montou', await until(`document.getElementById('hora').classList.contains('ozi-time-input')`, 3000), await ev(`document.getElementById('hora').outerHTML`));
    await ev(`OZI.modules.notify.success('Salvo')`);
    ok('5. notify só por código', await until(`/Salvo/.test(document.body.textContent)`, 3000));

    // 8. vindo de uma tela sem editor
    await ev(`window.__mesma = true, document.getElementById('ir').click()`);
    const chegou = await until(`location.pathname === '/editor' && !!document.querySelector('[contenteditable=true]')`);
    ok('8. wire:navigate da tela sem editor para a com editor: montou, sem recarregar', chegou && await ev(`window.__mesma === true`), [await ev(`location.pathname + document.body.innerHTML.slice(0, 500)`), logs]);
    await clica('volta');
    ok('8b. e a volta', await until(`location.pathname === '/' && document.getElementById('hora') && document.getElementById('hora').classList.contains('ozi-time-input')`));
    ok('8c. console sem erro', erros().length === 0, erros());

    // 6. HTML do banco
    await abre('/banco');
    ok('6. HTML do banco: em produção o search não vem (limite conhecido)', await ev(`!OZI.components.search`));
    writeFileSync(join(app, 'debug'), '');
    await abre('/banco');
    ok('6b. em desenvolvimento vem, com o aviso da chave', await ev(`!!OZI.components.search`) && logs.filter((l) => /data-ozi-search/.test(l) && /'search'/.test(l) && /@oziScripts/.test(l)).length === 1, logs);
    rmSync(join(app, 'debug'));

    // 7. cache velho: a view nova, incluída DEPOIS do @oziScripts, já conta na primeira página
    put('resources/views/parciais/rodape.blade.php', '<footer><input data-ozi-search=".x"></footer>');
    const c = await lista('/');
    ok('7. cache velho: a primeira página já carrega tudo', c.includes('ozi-search') && c.includes('ozi-auth'), c);
    await lista('/'); await lista('/editor');
    const log = existsSync(join(app, 'storage/logs/app.log')) ? readFileSync(join(app, 'storage/logs/app.log'), 'utf8') : '';
    ok('7b. um aviso no log em três páginas, com o que fazer', (log.match(/rodape\.blade\.php/g) || []).length === 1 && /php artisan optimize/.test(log), log);
    artisan('ozi:cache');
    const d = await lista('/');
    ok('7c. depois do ozi:cache, a lista nova', d.includes('ozi-search') && !d.includes('ozi-auth'), d);

    // deploy que troca a pasta
    await desce(); await sleep(200);
    renameSync(app, join(raiz, 'v2')); app = join(raiz, 'v2');
    await sobe();
    ok('9. o app em outra pasta: o cache continua valendo', !(await lista('/')).includes('ozi-auth'));
} catch (e) {
    ok('sem exceção', false, String(e && e.stack || e));
} finally {
    if (php) php.kill();
    if (br) br.kill();
    await sleep(500);
    try { rmSync(raiz, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch {}
}
console.log(ruim ? `\n✗ B17: ${ruim} falha(s)` : '\n✓ B17: PASSOU');
process.exit(ruim ? 1 : 0);
