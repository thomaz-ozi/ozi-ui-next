#!/usr/bin/env node
// Guarda dos endereços: a organização do projeto no GitHub é `ozistack-tools`. `ozi-stack` e `ozistack` (sem o -tools) são
// contas de outras pessoas: um link, um repositório do Composer ou um CDN com esses nomes levaria a código de terceiros.
//
// Uso:  node tools/check-enderecos.mjs [pasta …]     (padrão: a pasta atual; olha os arquivos do Git, menos vendor/)
// Falha: github.com, git@github.com, raw e api do GitHub, jsDelivr e `repository:` do Actions com um dos dois nomes.
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const ERRADO = /(?:github\.com[/:]|githubusercontent\.com\/|api\.github\.com\/(?:repos|orgs|users)\/|\/gh\/|repository:\s*["']?)(?:ozi-stack|ozistack)(?![\w-])/i;

let ruins = 0, vistos = 0;
for (const pasta of process.argv.slice(2).length ? process.argv.slice(2) : ['.']) {
    const raiz = resolve(pasta);
    const lista = execFileSync('git', ['-C', raiz, 'ls-files', '-z', '--cached', '--others', '--exclude-standard'], { encoding: 'utf8', maxBuffer: 1 << 28 }).split('\0');
    for (const f of lista) {
        if (!f || /(^|\/)(vendor|node_modules)\//.test(f)) continue;
        let t;
        try { t = readFileSync(join(raiz, f)); } catch { continue; }   // apagado ou submódulo
        if (t.includes(0)) continue;                                   // binário
        vistos++;
        t.toString('utf8').split('\n').forEach((l, i) => {
            const m = ERRADO.exec(l);
            if (m) { ruins++; console.log(`✗ ${pasta}/${f}:${i + 1} ${m[0]}  (o endereço é ozistack-tools)`); }
        });
    }
}
if (!vistos) { console.log('✗ check-enderecos: nenhum arquivo lido'); process.exit(1); }
console.log(ruins ? `\n✗ check-enderecos: ${ruins} endereço(s) de conta alheia` : `✓ check-enderecos: ${vistos} arquivos, nenhum endereço de conta alheia`);
process.exit(ruins ? 1 : 0);
