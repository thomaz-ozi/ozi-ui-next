#!/usr/bin/env node
// Manifesto por plugin ({tipo}/ozi-{nome}/ozi-{nome}.manifest.json) — roadmap pronto-para-ia, N3.
//
// O manifesto é a fonte única dos atributos `data-ozi-*` de um plugin (nome, grupo, tipo, valores,
// padrão, descrição em pt-BR/en/es), dos eventos, das chaves i18n e das dependências. Este script:
//
//   1. valida o formato de cada manifesto;
//   2. gera o registro do plugin no core/ozi-attrs.js (aviso OZI-W001), entre os marcadores
//      `// >>> manifest:{ns}` e `// <<< manifest:{ns}`;
//   3. confere a DERIVA com o código, que é o motivo de o manifesto existir:
//      - todo `data-ozi-{ns}-*` / `dataset.ozi{Ns}*` lido ou escrito em qualquer JS do pacote tem
//        de estar no manifesto (attributes ou internal), e todo atributo do manifesto tem de
//        aparecer em algum JS (senão é atributo morto, ensinado na doc e sem efeito);
//      - eventos `emit('ozi:...')` do JS do plugin = `events` do manifesto;
//      - chaves de lang/{pt-BR,en,es}.js do plugin = `lang` do manifesto, e toda chave é lida
//        (literal 'ns.chave') pelo JS do plugin;
//      - `deps` = deps do plugin no _pluginMap do core/ozi-conf.js, e nenhuma dependência circular no mapa (B61).
//
// Prefixo próprio (2.11.4, ozi-loaddata): `"prefix": "data-zld"` troca o `data-ozi-{ns}` dos nomes
// (e o `dataset.zld*`); `"langNamespace": "loadData"` troca o bloco de lang/*.js. Plugin com prefixo
// fora de `data-ozi-` não entra no registro do W001 (o aviso só varre `data-ozi-*`): a deriva é
// conferida igual, o registro não é gerado.
//
// [3.x] Formato 2 (#41 B15/B34, piloto ozi-toggle): `"format": 2` no lugar de `"manifest": 1`. Soma:
//   - atributos com padrão tipado (`default` número/booleano/null; `int` aceita `"empty"` = valor da
//     presença sem valor, e `"min"`);
//   - `events[].detail` como objeto { campo: tipo };
//   - `api` (funções públicas: name, args, returns, desc), `slots`, `value` (contrato de controle de
//     formulário; null = o plugin não tem valor de formulário, como o toggle);
//   - a FATIA DE EXECUÇÃO (sem as descrições) é embutida no JS principal do plugin
//     ({tipo}/ozi-{nome}/js/ozi-{nome}.js) entre `// >>> manifest:runtime` e `// <<< manifest:runtime`.
//     O core resolve a configuração por ela, sem rede (#41: nada de JSON buscado a cada plugin).
//   O formato 1 continua valendo para quem ainda não foi portado.
//
// Uso:  node tools/build-manifest.mjs [dir plugins/ozi-ui] [--check]   (padrão: public/plugins/ozi-ui)
//   --check  não grava; sai com 1 se o registro gerado estiver desatualizado ou houver deriva (CI).
//       node tools/build-manifest.mjs --satellite <raiz do satélite> [--check]
//   [3.x, porta dos satélites] mesmas conferências para os plugins de um satélite (ozi-ui/<nome>): os manifestos e
//   os arquivos vêm do ozi-satellite.json (campos manifest, js, lang), o código conferido é o da pasta "assets" dele e
//   as deps são as do descritor. Não toca no registro do core (o W001 do satélite sai da fatia, no navegador).
// Sem dependência npm. Saída determinística.

import { readdirSync, readFileSync, writeFileSync, existsSync, statSync } from 'node:fs';
import { join, resolve, relative, sep } from 'node:path';

const args  = process.argv.slice(2);
const check = args.includes('--check');
const satAt = args.indexOf('--satellite');
const SAT   = satAt > -1 ? resolve(args[satAt + 1] || '.') : null;
let satDesc = null;
if (SAT) {
    const descFile = join(SAT, 'ozi-satellite.json');
    try { satDesc = JSON.parse(readFileSync(descFile, 'utf8').replace(/^﻿/, '')); }
    catch (e) { console.error(`build-manifest: ${descFile} ausente ou inválido (${e.message})`); process.exit(2); }
}
// satélite: o código conferido é o da pasta "assets" do descritor (fora tests/, tools/, vendor/)
const root  = SAT ? join(SAT, satDesc.assets || 'public')
    : resolve(args.find((a) => !a.startsWith('--')) || 'public/plugins/ozi-ui');
const ATTRS_FILE = join(root, 'core', 'ozi-attrs.js');

const LANGS = ['pt-BR', 'en', 'es'];
// flag = a presença liga (select, autocomplete); bool = exige "true"/"false" (OZI.helpers.parseBool:
// editor, validate). Os dois convivem na 2.x; na 3.0 tudo vira flag (decisão B25 do desenho da v3).
const TYPES = ['flag', 'bool', 'string', 'int', 'enum', 'url', 'list', 'map', 'time'];   // time: K5 (HH:MM)
const KINDS = ['components', 'modules', 'behaviors'];

if (!SAT && !existsSync(ATTRS_FILE)) {
    console.error(`build-manifest: não achei ${ATTRS_FILE}`);
    process.exit(2);
}

const read = (f) => readFileSync(f, 'utf8').replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
const rel  = (f) => relative(root, f).split(sep).join('/');

let problems = 0;
const fail = (msg) => { problems++; console.log(`ERRO     ${msg}`); };

// ─── manifestos ──────────────────────────────────────────────────────────────────────────────

const manifests = [];
// satélite: { entry do descritor } por manifesto; a pasta do código é a "assets" do descritor
if (SAT) {
    for (const [key, entry] of Object.entries(satDesc.plugins || {})) {
        if (!entry.manifest) { console.log(`info     ${key}: sem "manifest" no descritor (nada a conferir)`); continue; }
        const file = join(root, entry.manifest);
        let data;
        try { data = JSON.parse(read(file)); }
        catch (e) { fail(`${rel(file)}: ausente ou JSON inválido (${e.message})`); continue; }
        if (data.namespace !== key) fail(`${rel(file)}: "namespace" "${data.namespace}" ≠ chave "${key}" do descritor`);
        manifests.push({ file, dir: root, kind: `${data.type}s`, data, entry });
    }
}
for (const kind of SAT ? [] : KINDS) {
    const kindDir = join(root, kind);
    if (!existsSync(kindDir)) continue;
    for (const dir of readdirSync(kindDir).sort()) {
        const file = join(kindDir, dir, `${dir}.manifest.json`);
        if (!existsSync(file)) continue;
        let data;
        try { data = JSON.parse(read(file)); }
        catch (e) { fail(`${rel(file)}: JSON inválido (${e.message})`); continue; }
        manifests.push({ file, dir: join(kindDir, dir), kind, data });
    }
}
// [2.11.9] integrações: integrations/adapters/{nome}.manifest.json ("type": "integration"). O JS
// do plugin vem da lista "js" do manifesto (o adapter não fica numa pasta própria com js/).
const adaptersDir = join(root, 'integrations', 'adapters');
if (!SAT && existsSync(adaptersDir)) {
    for (const f of readdirSync(adaptersDir).sort()) {
        if (!f.endsWith('.manifest.json')) continue;
        const file = join(adaptersDir, f);
        let data;
        try { data = JSON.parse(read(file)); }
        catch (e) { fail(`${rel(file)}: JSON inválido (${e.message})`); continue; }
        manifests.push({ file, dir: adaptersDir, kind: 'integrations', data });
    }
}

if (!manifests.length) {
    console.log('nenhum manifesto encontrado');
    process.exit(0);
}

// ─── 1. formato ──────────────────────────────────────────────────────────────────────────────

// prefixo dos nomes: `data-ozi-{ns}` por padrão; `"prefix"` no manifesto troca (ozi-loaddata: data-zld)
const prefixOf = (d) => d.prefix || `data-ozi-${d.namespace}`;
// no W001 só entra quem usa o prefixo padrão (o ozi-attrs.js varre `data-ozi-*`)
const inW001 = (d) => prefixOf(d) === `data-ozi-${d.namespace}`;

function validate(m) {
    const d = m.data, where = rel(m.file);
    const ns = d.namespace;
    const f2 = d.format === 2;
    if (!f2 && d.manifest !== 1) fail(`${where}: "manifest" deve ser 1 (ou "format": 2)`);
    if (f2 && d.manifest !== undefined) fail(`${where}: formato 2 usa "format": 2, sem "manifest"`);
    if (!ns || !/^[a-z]+$/.test(ns)) { fail(`${where}: "namespace" ausente ou inválido`); return false; }
    if (d.plugin !== `ozi-${ns}`) fail(`${where}: "plugin" deve ser "ozi-${ns}"`);
    if (!KINDS.concat('integrations').includes(m.kind)) fail(`${where}: "type" inválido (${d.type})`);
    else if (m.kind.slice(0, -1) !== d.type) fail(`${where}: "type" deve ser "${m.kind.slice(0, -1)}" (pasta ${m.kind}/)`);
    if (m.kind === 'integrations') {
        if (!Array.isArray(d.js) || !d.js.length) fail(`${where}: integração precisa de "js" (arquivos do plugin, relativos a plugins/ozi-ui)`);
        else for (const j of d.js) if (!existsSync(join(root, j))) fail(`${where}: "js" aponta "${j}", que não existe`);
    }

    const groups = new Set();
    for (const g of d.groups || []) {
        if (!g.id || groups.has(g.id)) fail(`${where}: grupo sem id ou repetido (${g.id})`);
        groups.add(g.id);
        for (const l of LANGS) if (!g.title || !g.title[l]) fail(`${where}: grupo "${g.id}" sem título ${l}`);
    }

    if (d.prefix !== undefined && !/^data-[a-z]+(-[a-z]+)*$/.test(d.prefix)) fail(`${where}: "prefix" inválido (${d.prefix})`);
    if (d.langNamespace !== undefined && !/^[a-zA-Z]+$/.test(d.langNamespace)) fail(`${where}: "langNamespace" inválido`);
    const base = prefixOf(d), seen = new Set();
    for (const a of d.attributes || []) {
        const n = a.name || '';
        // "shared": true = atributo sem o prefixo do plugin que ele documenta (data-ozi-required no
        // validate); fica fora do registro por plugin (o ozi-attrs.js o tem em SHARED_*)
        if (a.shared) {
            if (!/^data-ozi-[a-z]+(-[a-z0-9]+)*$/.test(n) || n.startsWith(base + '-') || n === base) fail(`${where}: "${n}" marcado shared mas tem o prefixo do plugin (ou nome inválido)`);
        } else if (n !== base && !n.startsWith(base + '-')) fail(`${where}: "${n}" fora do namespace ${base}`);
        if (seen.has(n)) fail(`${where}: "${n}" repetido`);
        seen.add(n);
        if (n.includes('{') && !(Array.isArray(a.variants) && a.variants.length)) fail(`${where}: "${n}" é família ({x}) sem "variants"`);
        if (a.variants && !n.includes('{')) fail(`${where}: "${n}": "variants" só em família ({x} no nome)`);
        if (!groups.has(a.group)) fail(`${where}: "${n}" com grupo desconhecido "${a.group}"`);
        if (!TYPES.includes(a.type)) fail(`${where}: "${n}" com tipo "${a.type}" (aceitos: ${TYPES.join(', ')})`);
        if (a.type === 'enum' && !(Array.isArray(a.values) && a.values.length)) fail(`${where}: "${n}" é enum sem "values"`);
        if (a.values && !['enum', 'flag', 'bool'].includes(a.type)) fail(`${where}: "${n}": "values" só em enum/flag`);
        if (a.type === 'enum' && a.default !== undefined && !a.values.includes(a.default)) fail(`${where}: "${n}": default fora de values`);
        if (!f2 && a.default !== undefined && typeof a.default !== 'string') fail(`${where}: "${n}": default deve ser texto`);
        if (f2 && a.default !== undefined && a.default !== null && !['string', 'number', 'boolean'].includes(typeof a.default)) fail(`${where}: "${n}": default deve ser texto, número, booleano ou null`);
        if (a.type === 'int' && a.default != null && !Number.isInteger(a.default) && !(typeof a.default === 'string' && /^-?\d+$/.test(a.default))) fail(`${where}: "${n}": default de int deve ser inteiro`);
        // [3.x K4] enum também aceita "empty" (data-ozi-alert sem valor = info), desde que seja um dos values
        if (a.empty !== undefined && !(f2 && ((a.type === 'int' && Number.isInteger(a.empty)) || (a.type === 'enum' && Array.isArray(a.values) && a.values.includes(a.empty))))) fail(`${where}: "${n}": "empty" só em int (inteiro) ou enum (um dos values) do formato 2`);
        // time + "wide" (K5 camada 3): o atributo que, presente, faz o valor ser duração (sem teto, com sinal)
        if (a.wide !== undefined && !(a.type === 'time' && typeof a.wide === 'string')) fail(`${where}: "${n}": "wide" só em time, com o nome do atributo`);
        if (a.min !== undefined && !(a.type === 'int' && Number.isInteger(a.min))) fail(`${where}: "${n}": "min" só em int, inteiro`);
        for (const l of LANGS) if (!a.desc || !String(a.desc[l] || '').trim()) fail(`${where}: "${n}" sem descrição ${l}`);
    }
    if (f2) {
        for (const e of d.events || []) {
            if (!e.detail || typeof e.detail !== 'object' || Array.isArray(e.detail)) fail(`${where}: evento "${e.name}": no formato 2, "detail" é { campo: tipo }`);
            else for (const [k, t] of Object.entries(e.detail)) if (typeof t !== 'string' || !t) fail(`${where}: evento "${e.name}": tipo de "${k}" ausente`);
        }
        if (!Array.isArray(d.api)) fail(`${where}: formato 2 precisa de "api" (lista; vazia se não houver)`);
        else for (const a of d.api) {
            if (!a.name || !/^[a-zA-Z]\w*$/.test(a.name)) fail(`${where}: api com nome inválido (${a.name})`);
            for (const l of LANGS) if (!a.desc || !String(a.desc[l] || '').trim()) fail(`${where}: api "${a.name}" sem descrição ${l}`);
        }
        if (!Array.isArray(d.slots)) fail(`${where}: formato 2 precisa de "slots" (lista; vazia se não houver)`);
        // [3.x #43 B22] partes públicas (opcional): { name, class, states[], desc } — só elas são contrato de CSS
        if (d.parts !== undefined) {
            if (!Array.isArray(d.parts)) fail(`${where}: "parts" é uma lista`);
            else {
                const pn = new Set();
                for (const p of d.parts) {
                    if (!p || !/^[a-z][a-z-]*$/.test(p.name || '') || pn.has(p.name)) fail(`${where}: parte sem nome, inválida ou repetida (${p && p.name})`);
                    else pn.add(p.name);
                    // o ozi-audio usa BEM (.ozi-audio__play): aceito na parte (autor 11/12, camada 4 do audio; sem renomear)
                    if (!/^ozi-[a-z][a-z0-9-]*(__[a-z][a-z0-9-]*)?$/.test((p && p.class) || '')) fail(`${where}: parte "${p && p.name}" sem "class" .ozi-*`);
                    if (p && p.states !== undefined && !(Array.isArray(p.states) && p.states.every((x) => /^[a-z][a-z-]*$/.test(x)))) fail(`${where}: parte "${p.name}": "states" é uma lista de classes`);
                    for (const l of LANGS) if (!p || !p.desc || !String(p.desc[l] || '').trim()) fail(`${where}: parte "${p && p.name}" sem descrição ${l}`);
                }
            }
        }
        if (!('value' in d)) fail(`${where}: formato 2 precisa de "value" (null se o plugin não tem valor de formulário)`);
        // [3.x, B51 / porta dos satélites] de onde vem a chave da instância no OZI.inspect quando não é o valor do
        // atributo do plugin (o audio guarda pelo id). Só "id" por enquanto.
        if (d.instanceKey !== undefined && d.instanceKey !== 'id') fail(`${where}: "instanceKey" só aceita "id"`);
    }
    for (const n of d.internal || []) {
        if (!n.startsWith(base + '-')) fail(`${where}: interno "${n}" fora do namespace ${base}`);
        if (seen.has(n)) fail(`${where}: "${n}" está em attributes e em internal`);
        seen.add(n);
    }
    return true;
}

// ─── leitura do código (sem comentários) ─────────────────────────────────────────────────────

// Tira comentários /* */ e // respeitando strings ('', "", ``) e regex literal (/[&<>"']/g). Os
// cabeçalhos e changelogs dos plugins citam atributos antigos e novos, e não podem contar como "lido
// pelo código". [2.11.4] Antes a regex literal não era reconhecida: as aspas de `/[&<>"']/g` (ozi-
// loaddata) abriam uma string falsa e o resto do arquivo sumia da conferência.
// `/` abre regex quando o último token significativo não termina uma expressão (identificador,
// número, `)`, `]`, `}`), ou quando é uma palavra como `return`/`typeof`.
const REGEX_AFTER_WORD = new Set(['return', 'typeof', 'instanceof', 'in', 'of', 'new', 'delete', 'void',
    'throw', 'case', 'do', 'else', 'yield', 'await']);
function stripComments(src) {
    let out = '', i = 0, q = null, last = '', word = '';
    const regexAllowed = () => {
        if (!last) return true;
        if (/[\w$]/.test(last)) return REGEX_AFTER_WORD.has(word);
        return !/[)\]}]/.test(last);
    };
    while (i < src.length) {
        const c = src[i], n = src[i + 1];
        if (q) {
            out += c;
            if (c === '\\') { out += n || ''; i += 2; continue; }
            if (c === q) { q = null; last = c; word = ''; }
            i++; continue;
        }
        if (c === '"' || c === "'" || c === '`') { q = c; out += c; i++; continue; }
        if (c === '/' && n === '*') { const e = src.indexOf('*/', i + 2); i = e < 0 ? src.length : e + 2; out += ' '; continue; }
        if (c === '/' && n === '/') { const e = src.indexOf('\n', i); i = e < 0 ? src.length : e; continue; }
        if (c === '/' && regexAllowed()) {
            // regex literal até a `/` de fechamento (fora de [...]), copiada como está
            let j = i + 1, cls = false;
            while (j < src.length && src[j] !== '\n') {
                const r = src[j];
                if (r === '\\') { j += 2; continue; }
                if (r === '[') cls = true;
                else if (r === ']') cls = false;
                else if (r === '/' && !cls) break;
                j++;
            }
            if (src[j] === '/') {
                j++;
                while (/[a-z]/i.test(src[j] || '')) j++;
                out += src.slice(i, j); i = j; last = ')'; word = '';
                continue;
            }
        }
        out += c; i++;
        if (/\s/.test(c)) continue;
        if (/[\w$]/.test(c)) word = /[\w$]/.test(last) ? word + c : c;
        else word = '';
        last = c;
    }
    return out;
}

function walk(dir, acc = []) {
    for (const f of readdirSync(dir)) {
        const p = join(dir, f);
        if (statSync(p).isDirectory()) walk(p, acc);
        else if (f.endsWith('.js') && !f.endsWith('.min.js')) acc.push(p);
    }
    return acc;
}

// todo JS do pacote, menos o próprio registro e os dicionários
const codeFiles = walk(root).filter((f) => f !== ATTRS_FILE && !rel(f).includes('/lang/'));
const code = codeFiles.map((f) => ({ f, src: stripComments(read(f)) }));

// todo CSS do pacote, sem comentários (para os atributos `"readBy": "css"`)
function walkCss(dir, acc = []) {
    for (const f of readdirSync(dir)) {
        const p = join(dir, f);
        if (statSync(p).isDirectory()) walkCss(p, acc);
        else if (f.endsWith('.css') && !f.endsWith('.min.css')) acc.push(p);
    }
    return acc;
}
const cssFiles = walkCss(root).map((f) => ({ f, src: read(f).replace(/\/\*[\s\S]*?\*\//g, ' ') }));

const kebab = (s) => s.replace(/[A-Z]/g, (c) => '-' + c.toLowerCase());

// Família de nomes: `"name": "data-ozi-editor-tools-{bp}", "variants": ["sm", "md", ...]`. Vira um nome
// por variante no registro, e o código pode montá-los por concatenação ('data-ozi-editor-tools-' + bp):
// a concatenação só é aceita para o prefixo de uma família declarada.
const familyPrefix = (a) => a.name.slice(0, a.name.indexOf('{'));
function expandNames(a) {
    if (!a.name.includes('{')) return [a.name];
    return (a.variants || []).map((v) => a.name.replace(/\{\w+\}/, v));
}

function attrsInCode(base, families = []) {
    const found = new Map();                     // nome -> [arquivos]
    const add = (name, f) => {
        if (!found.has(name)) found.set(name, new Set());
        found.get(name).add(rel(f));
    };
    const reAttr = new RegExp(`${base}((?:-[a-z0-9]+)*)(?![a-z0-9])(-)?`, 'g');
    // data-ozi-select -> dataset.oziSelect; data-zld -> dataset.zld
    const camel = base.slice(5).replace(/-([a-z])/g, (x, c) => c.toUpperCase());
    const reSet = new RegExp(`dataset\\.${camel}([A-Z][A-Za-z0-9]*)?`, 'g');
    for (const { f, src } of code) {
        for (const m of src.matchAll(reAttr)) {
            if (m[2]) {
                const prefix = `${base}${m[1]}-`;
                // [2.11.9] literal que termina em "-" e NÃO é concatenado (`attrPrefix:
                // 'data-ozi-livewire-'` no registerAdapter) declara o prefixo; não é nome montado
                const after = src.slice(m.index + m[0].length, m.index + m[0].length + 8);
                if (/^['"`]\s*[,;)\]}\n]/.test(after)) continue;
                if (families.includes(prefix)) { add(prefix, f); continue; }
                fail(`${rel(f)}: nome montado por concatenação ("${prefix}" + ...): escreva o nome inteiro ou declare a família no manifesto ("${prefix}{x}" com "variants")`);
                continue;
            }
            add(`${base}${m[1]}`, f);
        }
        for (const m of src.matchAll(reSet)) add(`${base}${m[1] ? kebab(m[1]) : ''}`, f);
    }
    return found;
}

// ─── 2/3. por manifesto: registro + deriva ───────────────────────────────────────────────────

const conf = SAT ? '' : stripComments(read(join(root, 'core', 'ozi-conf.js')));
let attrsJs = SAT ? '' : read(ATTRS_FILE);
const attrsJsOriginal = attrsJs;

function wrapList(prefix, items, indent) {
    const lines = [];
    let cur = prefix;
    items.forEach((it, i) => {
        const piece = `'${it}'` + (i < items.length - 1 ? ', ' : '');
        if ((cur + piece).trimEnd().length > 100 && cur.trim() !== prefix.trim()) {
            lines.push(cur.trimEnd());
            cur = indent + piece;
        } else cur += piece;
    });
    lines.push(cur.trimEnd() + ']');
    return lines;
}

for (const m of manifests) {
    if (!validate(m)) continue;
    const d = m.data, ns = d.namespace, base = prefixOf(d), where = rel(m.file);
    const lns = d.langNamespace || ns;
    const suffix = (n) => (n === base ? '' : n.slice(base.length + 1));

    // registro (W001)
    const own      = (d.attributes || []).filter((a) => !a.shared);
    const author   = own.flatMap(expandNames).map(suffix).sort();
    const internal = (d.internal || []).map(suffix).sort();
    const ind = '        ';
    const block = [
        `${ind}// >>> manifest:${ns} — gerado de ${rel(m.file)} por tools/build-manifest.mjs; não editar à mão`,
        `${ind}${ns}: {`,
        ...wrapList(`${ind}    author: [`, author, `${ind}        `).map((l, i, arr) => l + (i === arr.length - 1 ? ',' : '')),
        ...wrapList(`${ind}    internal: [`, internal, `${ind}        `),
        `${ind}},`,
        `${ind}// <<< manifest:${ns}`,
    ].join('\n');
    const reBlock = new RegExp(`^[ \\t]*// >>> manifest:${ns}\\b[^\\n]*\\n[\\s\\S]*?^[ \\t]*// <<< manifest:${ns}[^\\n]*$`, 'm');
    if (SAT) {
        // satélite: sem registro no core (a fatia leva o W001)
    } else if (!inW001(d)) {
        if (reBlock.test(attrsJs)) fail(`core/ozi-attrs.js tem marcadores de ${ns}, mas o prefixo ${base} fica fora do W001`);
    } else if (!reBlock.test(attrsJs)) fail(`core/ozi-attrs.js sem os marcadores // >>> manifest:${ns} ... // <<< manifest:${ns}`);
    else attrsJs = attrsJs.replace(reBlock, block);

    // deriva: atributos
    const families = own.filter((a) => a.name.includes('{'));
    const prefixes = families.map(familyPrefix);
    const declared = new Set([...own.filter((a) => !a.name.includes('{')).map((a) => a.name),
                              ...(d.internal || [])]);
    // compartilhados: o JS do próprio plugin tem de lê-los (literal no código, sem comentários)
    // JS do próprio plugin: a pasta dele, ou a lista "js" (integrações)
    const ownFiles = Array.isArray(d.js) ? new Set(d.js.map((j) => resolve(root, j))) : null;
    const isOwn    = (f) => (ownFiles ? ownFiles.has(resolve(f)) : f.startsWith(m.dir + sep));
    const ownSrcAll = code.filter(({ f }) => isOwn(f)).map(({ src }) => src).join('\n');
    // (entradas `"shared": true` em attributes, documentadas no site, e a lista simples `shared: [...]`)
    const sharedNames = [...(d.attributes || []).filter((x) => x.shared).map((x) => x.name), ...(d.shared || [])];
    for (const n of sharedNames) {
        if (!ownSrcAll.includes(n)) fail(`${where}: compartilhado "${n}" declarado e o JS do plugin não o lê`);
    }
    const found = attrsInCode(base, prefixes);
    const variantNames = new Set(families.flatMap(expandNames));
    for (const [name, files] of found) {
        if (prefixes.includes(name) || variantNames.has(name)) continue;   // família: conferida abaixo
        if (!declared.has(name)) fail(`${where}: o código usa "${name}" (${[...files].join(', ')}) e o manifesto não o declara`);
    }
    // [2.11.7] `"readBy": "css"`: atributo lido só por seletor CSS (o skin clarity tem
    // `[data-ozi-audio-bg="off"]`). A conferência procura o nome nos .css do pacote, não nos JS.
    const cssOnly = new Set(own.filter((a) => a.readBy === 'css').map((a) => a.name));
    for (const name of cssOnly) {
        const inCss = cssFiles.filter(({ src }) => new RegExp(`\\[${name}(?![a-z0-9-])`).test(src)).map(({ f }) => rel(f));
        if (!inCss.length) fail(`${where}: "${name}" marcado readBy css e nenhum CSS do pacote o usa num seletor`);
    }
    for (const name of declared) {
        if (cssOnly.has(name)) continue;
        if (!found.has(name)) fail(`${where}: "${name}" está no manifesto e nenhum JS do pacote o lê (atributo morto?)`);
    }
    for (const a of families) {
        const p = familyPrefix(a);
        if (!found.has(p) && !expandNames(a).every((n) => found.has(n))) {
            fail(`${where}: família "${a.name}": o código não monta "${p}" + ... nem lê cada variante`);
        }
    }

    // deriva: eventos (JS do próprio plugin)
    const ownJs = ownFiles ? code.filter(({ f }) => isOwn(f)) : code.filter(({ f }) => f.startsWith(join(m.dir, 'js') + sep));
    const emitted = new Set();
    // emit('ozi:x'...), _emit('ozi:x'...) e _emitEvent(el, 'ozi:x'...) (editor: o elemento vem antes)
    for (const { src } of ownJs) for (const e of src.matchAll(/[eE]mit\w*\(\s*(?:[\w.$]+\s*,\s*)?'(ozi:[a-z-]+)'/g)) emitted.add(e[1]);
    const evDecl = new Set((d.events || []).map((e) => e.name));
    for (const e of emitted) if (!evDecl.has(e)) fail(`${where}: o JS emite "${e}" e o manifesto não o declara em events`);
    for (const e of evDecl) if (!emitted.has(e)) fail(`${where}: evento "${e}" no manifesto e o JS não o emite`);

    // deriva: chaves i18n (cada lang/{l}.js do plugin)
    const langDecl = new Set(d.lang || []);
    for (const l of LANGS) {
        const lf = m.entry ? (m.entry.lang ? join(m.dir, m.entry.lang.replace('{lang}', l)) : '') : join(m.dir, 'lang', `${l}.js`);
        if (!lf || !existsSync(lf)) { if (langDecl.size) fail(`${where}: falta lang/${l}.js`); continue; }
        const src = stripComments(read(lf));
        // cada lang/{l}.js registra um bloco só (`{ns}: { chave: 'texto', ... }`); o texto pode ter
        // `{query}`, então nada de casar até o primeiro `}`: cada linha `chave: '...'` é uma chave
        const keys = new Set();
        const start = src.search(new RegExp(`\\b${lns}\\s*:\\s*\\{`));
        if (start > -1) for (const k of src.slice(start).matchAll(/^\s*(\w+)\s*:\s*['"`]/gm)) keys.add(`${lns}.${k[1]}`);
        for (const k of keys) if (!langDecl.has(k)) fail(`${where}: lang/${l}.js tem "${k}" e o manifesto não`);
        for (const k of langDecl) if (!keys.has(k)) fail(`${where}: "${k}" no manifesto e não em lang/${l}.js`);
    }

    // deriva: chave i18n declarada e nunca lida pelo JS do plugin (chave morta, e o texto da tela
    // vem de outro lugar). Achado no ozi-autocomplete 4.1.1: lang/*.js tinha `autocomplete.empty`, o
    // JS mostrava "No results" fixo em inglês. Procura a chave como literal ('ns.chave' ou "ns.chave").
    // [2.11.7] Uma chave lida só fora do plugin (o skin clarity lê audio.resume/conclude/discard em
    // themes/clarity/js/) também vale: procura em todo JS do pacote e diz onde.
    const ownSrc = ownJs.map(({ src }) => src).join('\n');
    const readsKey = (src, k) => src.includes(`'${k}'`) || src.includes(`"${k}"`);
    for (const k of langDecl) {
        if (readsKey(ownSrc, k)) continue;
        const elsewhere = code.filter(({ src }) => readsKey(src, k)).map(({ f }) => rel(f));
        if (elsewhere.length) console.log(`info     ${d.plugin}: chave "${k}" lida fora do plugin (${elsewhere.join(', ')})`);
        else fail(`${where}: chave "${k}" declarada e nenhum JS do pacote a lê (texto fixo no lugar?)`);
    }

    // deriva: deps × _pluginMap (satélite: × deps do descritor)
    const pm = m.entry ? [null, (m.entry.deps || []).map((x) => `'${x}'`).join(',')]
        : conf.match(new RegExp(`'${ns}'\\s*:\\s*\\{\\s*deps\\s*:\\s*\\[([^\\]]*)\\]`));
    if (!pm) fail(`${where}: plugin '${ns}' sem deps no _pluginMap do core/ozi-conf.js`);
    else {
        const deps = [...pm[1].matchAll(/'([a-z-]+)'/g)].map((x) => x[1]).sort().join(',');
        const mine = [...(d.deps || [])].sort().join(',');
        if (deps !== mine) fail(`${where}: deps [${mine}] ≠ _pluginMap [${deps}]`);
    }

    // [3.x #43 B22] deriva: a classe de cada parte existe no JS ou no CSS do próprio plugin (parte morta = contrato vazio)
    if (Array.isArray(d.parts)) {
        const ownCss = cssFiles.filter(({ f }) => f.startsWith(m.dir + sep)).map(({ src }) => src).join('\n');
        for (const p of d.parts) {
            if (!p || !p.class) continue;
            const re = new RegExp(`(^|[^a-z0-9-])${p.class}(?![a-z0-9-])`);
            if (!re.test(ownSrcAll) && !re.test(ownCss)) fail(`${where}: parte "${p.name}" (.${p.class}) não aparece no JS nem no CSS do plugin`);
        }
    }

    // [3.x] formato 2: fatia de execução embutida no JS principal do plugin
    if (d.format === 2 && m.kind !== 'integrations') {
        const main = m.entry ? join(m.dir, m.entry.js || '') : join(m.dir, 'js', `${d.plugin}.js`);
        if (!existsSync(main)) fail(`${where}: formato 2 sem o JS principal ${rel(main)}`);
        else {
            const pick = (a) => {
                const o = { name: a.name, type: a.type };
                // `on` (script/template): atributo de outro elemento com a mesma chave; o inspect o mostra em parts
                for (const k of ['default', 'empty', 'min', 'values', 'on', 'wide']) if (a[k] !== undefined) o[k] = a[k];
                return o;
            };
            const slice = {
                format: 2, plugin: d.plugin, namespace: ns,
                attributes: own.map(pick),
                events: (d.events || []).map((e) => ({ name: e.name, detail: e.detail })),
                api: (d.api || []).map((a) => a.name),
                slots: (d.slots || []).map((x) => (typeof x === 'string' ? x : x.name)),
                value: d.value === undefined ? null : d.value,
            };
            // [3.x, porta dos satélites] o W001 de um plugin de satélite sai da fatia (não há REGISTRY gerado para
            // ele no core): os internos vão junto, só quando há. instanceKey: a chave da instância no inspect (B51)
            if ((d.internal || []).length) slice.internal = d.internal.slice().sort();
            if (d.instanceKey) slice.instanceKey = d.instanceKey;
            const mainSrc = read(main);
            const eol = mainSrc.includes('\r\n') ? '\r\n' : '\n';
            const norm = mainSrc.replace(/\r\n/g, '\n');
            const reRt = /^([ \t]*)\/\/ >>> manifest:runtime\b[^\n]*\n[\s\S]*?^[ \t]*\/\/ <<< manifest:runtime[^\n]*$/m;
            const mm = norm.match(reRt);
            if (!mm) fail(`${rel(main)}: formato 2 sem os marcadores // >>> manifest:runtime ... // <<< manifest:runtime`);
            else {
                const ind2 = mm[1];
                // compacto: uma chave por linha; listas de objetos com um objeto por linha
                const one = (v) => JSON.stringify(v).replace(/,"/g, ', "').replace(/":/g, '": ');
                const entries = Object.entries(slice).map(([k, v]) => {
                    if (Array.isArray(v) && v.length && typeof v[0] === 'object') {
                        return `${ind2}    "${k}": [\n` + v.map((o) => `${ind2}        ${one(o)}`).join(',\n') + `\n${ind2}    ]`;
                    }
                    return `${ind2}    "${k}": ${one(v)}`;
                });
                const body = '{\n' + entries.join(',\n') + `\n${ind2}}`;
                const blk = [
                    `${ind2}// >>> manifest:runtime — fatia de execução de ${rel(m.file)}, gerada por tools/build-manifest.mjs; não editar à mão`,
                    `${ind2}var MANIFEST = ${body};`,
                    `${ind2}// <<< manifest:runtime`,
                ].join('\n');
                const next = norm.replace(reRt, () => blk);
                if (next !== norm) {
                    if (check) fail(`${rel(main)}: fatia do manifesto desatualizada: rode node tools/build-manifest.mjs`);
                    else { writeFileSync(main, next.replace(/\n/g, eol)); console.log(`gerado   ${rel(main)} (fatia do manifesto)`); }
                }
            }
        }
    }

    console.log(`ok       ${d.plugin}: ${author.length} atributos, ${internal.length} internos, ${evDecl.size} eventos, ${langDecl.size} chaves` +
        (inW001(d) ? '' : ` (prefixo ${base}: fora do registro do W001)`));
}

// ─── props dos componentes Blade (3.x, B13): resources/views/components/ozi-{ns}.blade.php ──────
// O manifesto é a fonte das propriedades de <x-ozi-*>. Dois trechos por arquivo: a lista do @props e o mapa
// prop → sufixo do atributo. Só mexe em arquivo que já existe; o repositório -vanilla não tem os .blade.php.
// Um comentário no arquivo ajusta a lista: {{-- manifest: skip=html,md rename=class:classes --}} (skip = o componente
// cuida desse atributo à mão; rename = nome da propriedade quando o do atributo não serve numa tag).
{
    const viewsDir = join(SAT || resolve(root, '../../..'), 'resources', 'views', 'components');
    for (const m of manifests) {
        const d = m.data, base = prefixOf(d), file = join(viewsDir, `${d.plugin}.blade.php`);
        if (!existsSync(file)) continue;
        const raw = readFileSync(file, 'utf8'), eolB = raw.includes('\r\n') ? '\r\n' : '\n';
        const tune = (raw.match(/\{\{-- manifest:([^\n]*?)--\}\}/) || [])[1] || '';
        const listOf = (k) => ((tune.match(new RegExp(`\\b${k}=(\\S+)`)) || [])[1] || '').split(',').filter(Boolean);
        const skip = listOf('skip'), rename = Object.fromEntries(listOf('rename').map((p) => p.split(':')));
        const all = (d.attributes || [])
            // a família -class-{part} não é propriedade: na tag ela é class:parte (OziField::parts)
            .filter((a) => !a.shared && !a.on && a.name !== base && !a.name.endsWith('-class-{part}') && !/^\*\*Nome antigo/.test(a.desc['pt-BR'] || ''))
            .flatMap(expandNames).map((n) => n.slice(base.length + 1));
        for (const n of [...skip, ...Object.keys(rename)]) if (!all.includes(n)) fail(`${d.plugin}.blade.php: "${n}" no comentário manifest: não é atributo do manifesto`);
        const names = all.filter((n) => !skip.includes(n));
        const camel = (s) => rename[s] || s.replace(/-([a-z0-9])/g, (x, c) => c.toUpperCase());
        let next = raw.replace(/\r\n/g, '\n');
        const put = (tag, line) => {
            const re = new RegExp(`^([ \\t]*)// >>> manifest:${tag}\\b[^\\n]*\\n[\\s\\S]*?^[ \\t]*// <<< manifest:${tag}[^\\n]*$`, 'm');
            const mm = next.match(re);
            if (!mm) { fail(`${d.plugin}.blade.php sem os marcadores // >>> manifest:${tag}`); return; }
            next = next.replace(re, () => [`${mm[1]}// >>> manifest:${tag} gerado por tools/build-manifest.mjs, não editar à mão`,
                ...names.map((n) => mm[1] + line(n)), `${mm[1]}// <<< manifest:${tag}`].join('\n'));
        };
        put('props', (n) => `'${camel(n)}' => null,`);
        // presença (flag): o valor não conta, então :prop="false" não pode escrever o atributo
        const flags = new Set((d.attributes || []).filter((a) => a.type === 'flag').flatMap(expandNames).map((n) => n.slice(base.length + 1)));
        put('attrs', (n) => flags.has(n) ? `'${n}' => $${camel(n)} === false ? null : $${camel(n)},` : `'${n}' => $${camel(n)},`);
        if (next !== raw.replace(/\r\n/g, '\n')) {
            if (check) fail(`${d.plugin}.blade.php: propriedades desatualizadas: rode node tools/build-manifest.mjs`);
            else { writeFileSync(file, next.replace(/\n/g, eolB)); console.log(`gerado   ${d.plugin}.blade.php (propriedades)`); }
        } else console.log(`ok       ${d.plugin}.blade.php: ${names.length} propriedades`);
    }
}

// ─── gravação ────────────────────────────────────────────────────────────────────────────────

// ─── dependência circular (B61): no _pluginMap inteiro, ou entre os plugins do satélite ─────────
{
    const deps = {};
    if (SAT) for (const [k, e] of Object.entries(satDesc.plugins || {})) deps[k] = e.deps || [];
    else {
        const block = (conf.match(/var\s+_pluginMap\s*=\s*\{([\s\S]*?)\n    \};/) || [])[1] || '';
        for (const [, k, list] of block.matchAll(/'([a-z0-9-]+)'\s*:\s*\{\s*deps\s*:\s*\[([^\]]*)\]/g)) {
            deps[k] = [...list.matchAll(/'([a-z0-9-]+)'/g)].map((x) => x[1]);
        }
        if (!Object.keys(deps).length) fail('core/ozi-conf.js: não consegui ler o _pluginMap (dependência circular não conferida)');
    }
    const done = new Set();
    const walk = (k, path) => {
        if (path.includes(k)) { fail(`dependência circular: ${[...path.slice(path.indexOf(k)), k].join(' → ')}`); return; }
        if (done.has(k)) return;
        for (const d of deps[k] || []) walk(d, [...path, k]);
        done.add(k);
    };
    Object.keys(deps).forEach((k) => walk(k, []));
}

if (SAT) {
    if (problems) { console.log(`\n${problems} problema(s).`); process.exit(1); }
    process.exit(0);
}

if (attrsJs !== attrsJsOriginal) {
    if (check) fail('core/ozi-attrs.js desatualizado: rode node tools/build-manifest.mjs');
    else { writeFileSync(ATTRS_FILE, attrsJs); console.log('gerado   core/ozi-attrs.js (registro dos manifestos)'); }
} else {
    console.log('ok       core/ozi-attrs.js em dia');
}

// ─── 4. registro em JSON: core/ozi-attrs.json (2.12.0, `ozi:check --lint`) ────────────────────
// O lado PHP precisa da mesma lista que o aviso OZI-W001 do navegador. Em vez de duplicá-la, este
// script grava o registro inteiro: os nomes dos manifestos + as listas escritas à mão no
// ozi-attrs.js (SHARED_*, SPECIAL, GONE_PREFIXES, lidas dele). `--check` reprova se estiver velho.

const JSON_FILE = join(root, 'core', 'ozi-attrs.json');

function jsLiteral(name) {
    const src = stripComments(attrsJs);
    const m = src.match(new RegExp(`var\\s+${name}\\s*=\\s*([\\[{][\\s\\S]*?[\\]}])\\s*;`));
    if (!m) { fail(`core/ozi-attrs.js: não achei "var ${name} = ..." para o ozi-attrs.json`); return null; }
    try { return new Function(`return (${m[1]});`)(); }
    catch (e) { fail(`core/ozi-attrs.js: ${name} não é um literal válido (${e.message})`); return null; }
}

const reg = { known: new Set(), author: new Set(), zldKnown: new Set(), zldAuthor: new Set(), namespaces: [] };
for (const m of manifests) {
    const d = m.data;
    if (!d.namespace) continue;
    const own = (d.attributes || []).filter((a) => !a.shared);
    const names = own.flatMap(expandNames);
    if (inW001(d)) {
        reg.namespaces.push(d.namespace);
        names.forEach((n) => { reg.known.add(n); reg.author.add(n); });
        (d.internal || []).forEach((n) => reg.known.add(n));
    } else if (prefixOf(d) === 'data-zld') {
        names.forEach((n) => { reg.zldKnown.add(n); reg.zldAuthor.add(n); });
        (d.internal || []).forEach((n) => reg.zldKnown.add(n));
    }
}
const sharedAuthor   = jsLiteral('SHARED_AUTHOR')   || [];
const sharedInternal = jsLiteral('SHARED_INTERNAL') || [];
sharedAuthor.forEach((n) => { reg.known.add(n); reg.author.add(n); });
sharedInternal.forEach((n) => reg.known.add(n));
// [3.x] atributo `"shared": true` de um manifesto tem de estar no SHARED_AUTHOR do ozi-attrs.js. Achado da demo do
// ozi-check (10/12): os 11 compartilhados da camada 2 do validate (data-ozi-error, data-ozi-match, -{regra}-message)
// ficaram fora, e o OZI-W001 os acusava como desconhecidos em qualquer página.
for (const m of manifests) {
    for (const a of (m.data.attributes || []).filter((x) => x.shared)) {
        if (!sharedAuthor.includes(a.name)) fail(`${rel(m.file)}: "${a.name}" é shared e falta no SHARED_AUTHOR do core/ozi-attrs.js (o OZI-W001 o acusaria)`);
    }
}

const sorted = (s) => [...s].sort();
const special = jsLiteral('SPECIAL') || {};
const registryJson = JSON.stringify({
    _: 'Gerado por tools/build-manifest.mjs a partir dos manifestos e do core/ozi-attrs.js; não editar à mão. Lido pelo `php artisan ozi:check --lint` (o mesmo registro do aviso OZI-W001 do navegador).',
    known:        sorted(reg.known),
    author:       sorted(reg.author),
    special:      Object.fromEntries(Object.keys(special).sort().map((k) => [k, special[k]])),
    gonePrefixes: jsLiteral('GONE_PREFIXES') || [],
    // [3.x, porta dos satélites] plugin que virou satélite: o ozi:check e o ozi:upgrade dizem "instale ozi-ui/<nome>"
    movedPrefixes: jsLiteral('MOVED_PREFIXES') || [],
    namespaces:   reg.namespaces.slice().sort(),
    // [3.x, #42 item 1] "always": true = a API também é chamada só por código; o @oziScripts sem lista carrega sempre
    always:       manifests.filter((m) => m.data.always === true).map((m) => m.data.namespace).sort(),
    zld:          { known: sorted(reg.zldKnown), author: sorted(reg.zldAuthor) },
}, null, 1) + '\n';

const jsonOld = existsSync(JSON_FILE) ? read(JSON_FILE) : '';
if (jsonOld !== registryJson) {
    if (check) fail('core/ozi-attrs.json desatualizado: rode node tools/build-manifest.mjs');
    else { writeFileSync(JSON_FILE, registryJson); console.log('gerado   core/ozi-attrs.json (registro para o ozi:check --lint)'); }
} else {
    console.log('ok       core/ozi-attrs.json em dia');
}

if (problems) {
    console.log(`\n${problems} problema(s).`);
    process.exit(1);
}
