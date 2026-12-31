<?php

namespace OziUI\Core\Commands;

use Illuminate\Console\Command;
use OziUI\Core\OziAssets;
use OziUI\Core\OziSatellites;
use OziUI\Core\OziScan;
use OziUI\Core\OziVersion;

/**
 * Verificação do ecossistema ozi-ui (v2).
 *
 * Fonte única de plugins é o `_pluginMap` do ozi-conf.js.
 * Este comando cumpre o item F1 do projeto v2 ("mata a dupla lista"):
 * as listas do OziAssets.php são validadas CONTRA o _pluginMap —
 * qualquer deriva entre as duas (ou arquivo ausente em disco) falha o check.
 *
 * Duas origens de assets (desde a 2.1.0):
 *   - PUBLICADO: arquivos em public/plugins/ozi-ui (via vendor:publish).
 *   - ROTA-FALLBACK: servidos direto do pacote pela rota `ozi-ui.asset`.
 * O check considera um arquivo OK se existir em QUALQUER das duas — assim não
 * acusa falso "não publicado" quando o app usa só a rota.
 *
 * Checks:
 *   1. Arquivos core (ozi.js + subsistemas)
 *   2. Todo js/css do _pluginMap existe em disco
 *   3. Todo path do OziAssets existe em disco
 *   4. Deriva OziAssets ↔ _pluginMap (dois sentidos, com exceções documentadas)
 *   4c. Dependência circular no _pluginMap (B61) e deriva do `deps:` — o $scriptDeps do OziAssets espelha o _pluginMap
 *   5. config/ozi-ui.php disponível (publicado OU merge do pacote)
 *   5b. 3.x (#63): uma linha por satélite instalado (pacote, versão, chaves) e os problemas dos descritores
 *       (OZI-W002, contam como o 6). O --lint usa os manifestos dos satélites e a tabela movedPrefixes.
 *   6. Chaves do @oziScripts/@oziStyles nas views (OZI-W002, só avisa)
 *   7. Com --lint (2.12.0, N7 do roadmap "pronto para IA"): os data-ozi-* / data-zld-* das views
 *      contra o registro dos manifestos (OZI-W001, o mesmo do aviso do navegador, lido de
 *      core/ozi-attrs.json) e os plugins usados que nenhum @oziScripts carrega (OZI-W003).
 *      3.x (#40 B25): o OZI-W004 (data-ozi-required vazio ambíguo, 2.13.1) saiu: a presença liga em todo campo.
 *      3.x (#45 L16/L19/L20): nomes da 2.x do ozi-load no código do app ('zld-load', X-ZLD,
 *      HTTP_X_ZLD, zldJson) em app/, routes/ e resources/ (OZI-W005). Só aponta; nunca edita.
 *      3.x (B13): opção que a tag <x-ozi-…> não tem (OZI-W006, OziTagLint).
 *      3.x (#47): também o ozi:check-change (→ ozi:change) e o detail.query do ozi:search-filtered (→ value).
 *      Achado em 6 ou 7 termina com erro (código 1): serve de verificação no CI e para o agente.
 */
class OziCheckCommand extends Command
{
    use OziCommandText;

    protected $signature   = 'ozi:check {--lint} {--lang=}';
    protected $description = '';

    /** Assinatura e descrição no idioma do app (2.12.1): aparecem no `php artisan list` e no `--help`. */
    public function __construct()
    {
        $l = OziAssets::normalizeLocale((string) app()->getLocale());
        $this->signature   = 'ozi:check
        {--lint : ' . $this->t('check.opt.lint', [], $l) . '}
        {--lang= : ' . $this->t('opt.lang', [], $l) . '}';
        $this->description = $this->t('check.description', [], $l);

        parent::__construct();
    }

    /** Base publicada no app (public/plugins/ozi-ui) — null se não publicado. */
    protected ?string $published = null;

    /** Base do pacote (origem da rota-fallback) — null se inacessível. */
    protected ?string $pkg = null;

    /** Arquivos core (fora do _pluginMap — carregados pelo boot, não pelo loader). */
    protected array $coreFiles = [
        'ozi.js',
        'core/ozi-conf.js',
        'core/ozi-theme.js',
        'core/ozi-hooks.js',
        'core/ozi-attrs.js',         // aviso OZI-W001 (2.10.0)
        'core/ozi-inspect.js',       // OZI.inspect (2.13.0, N8)
        'core/ozi-lang.js',
        'core/helpers/ozi-helpers.js',
        'core/ozi-assets.js',        // ex-ozi-loader.js (3.x, #35 item 1)
        'core/ozi-integrations.js',
        'core/ozi-assets-boot.js',   // boot do @oziScripts (2.8.0, era inline)
        'core/ozi-assets-ready.js',
    ];

    /**
     * Paths do _pluginMap ausentes do OziAssets de propósito.
     * copy/paste: descontinuados na v2 (substitutos = receitas Alpine).
     */
    protected array $mapOnlyAllowed = [
        'behaviors/ozi-copy/js/ozi-copy.js',
        'behaviors/ozi-copy/css/ozi-copy.css',
        'behaviors/ozi-paste/js/ozi-paste.js',
        'behaviors/ozi-paste/css/ozi-paste.css',
        'integrations/plugins/ozi-copy.plugin.js',
    ];

    /**
     * Prefixos de paths do OziAssets que não vivem no _pluginMap de propósito.
     * adapters/: o adapter Livewire é opt-in do lado PHP.
     * shared/: o reset não é plugin.
     */
    protected array $assetsOnlyAllowedPrefixes = [
        'integrations/adapters/',
        'shared/',
    ];

    /**
     * Paths individuais do OziAssets fora do _pluginMap de propósito.
     * 3.x (#42 B18): o CSS do validate saiu daqui; o _pluginMap passou a declará-lo (carrega sempre).
     */
    protected array $assetsOnlyAllowed = [];

    /**
     * Chaves cujo nome diverge entre o _pluginMap (JS) e o OziAssets (PHP).
     * Divergência histórica, mantida por compatibilidade do @oziScripts.
     */
    protected array $mapKeyAliases = [
        'password-rules' => 'password',
        'livewire'       => 'livewire-adapter',
    ];

    public function handle(): int
    {
        $this->newLine();
        $this->line('  <fg=red>ozi</><fg=#e67e22>-ui</> ' . $this->t('check.title', ['v' => OziVersion::label()]));
        $this->newLine();

        $this->published = public_path(config('ozi-ui.base_path', 'plugins/ozi-ui'));
        $this->pkg       = realpath(__DIR__ . '/../../public/plugins/ozi-ui') ?: null;
        $allOk           = true;

        // Modo: publicado (assets em public/) vs rota-fallback (servidos do pacote).
        $isPublished = is_file($this->published . '/ozi.js');
        $this->line($isPublished
            ? '  <fg=gray>' . $this->t('check.mode.published', ['base' => config('ozi-ui.base_path', 'plugins/ozi-ui')]) . '</>'
            : '  <fg=gray>' . $this->t('check.mode.route') . '</>');
        if ($this->pkg === null) {
            $this->line('  <fg=yellow>' . $this->t('check.pkg_unreachable') . '</>');
        }

        // Cópia de outra versão (composer update sem o ozi:upgrade): comparar com ela dava dezenas de "deriva", e o
        // --lint lia o registro velho e dizia OK a nome que mudou. O resto do comando confere o pacote.
        $oldCopy = $isPublished && $this->isOldCopy();
        if ($oldCopy) {
            $this->line('  <fg=red>✘</> ' . $this->t('check.old_copy', ['base' => config('ozi-ui.base_path', 'plugins/ozi-ui')]));
            $this->published = null;
            $allOk           = false;
        }
        $this->newLine();

        // ── 1. Core ──────────────────────────────────────────────────────
        foreach ($this->coreFiles as $file) {
            $allOk = $this->checkFile($file, 'core') && $allOk;
        }
        $this->newLine();

        // ── 2. _pluginMap → disco ────────────────────────────────────────
        $mapPaths = $this->parsePluginMap($this->resolvePath('core/ozi-conf.js'));

        if ($mapPaths === null) {
            $this->line('  <fg=red>✘</> ' . $this->t('check.map_unreadable'));
            $allOk = false;
            $mapPaths = [];
        } else {
            $this->line('  <fg=gray>' . $this->t('check.map_count', ['n' => count($mapPaths)]) . '</>');
            foreach ($mapPaths as $file) {
                $allOk = $this->checkFile($file, 'map', quietOk: true) && $allOk;
            }
        }
        $this->newLine();

        // ── 3. OziAssets → disco ─────────────────────────────────────────
        $assets      = app(OziAssets::class);
        // array_values antes do merge: scripts e styles usam as MESMAS chaves
        // string ('validate', 'select'…) — merge direto sobrescreveria o js pelo css
        $assetsPaths = array_values(array_unique(array_merge(
            array_values($assets->getAvailableScripts()),
            array_values($assets->getAvailableStyles())
        )));

        $this->line('  <fg=gray>' . $this->t('check.assets_count', ['n' => count($assetsPaths)]) . '</>');
        foreach ($assetsPaths as $file) {
            $allOk = $this->checkFile($file, 'assets', quietOk: true) && $allOk;
        }
        $this->newLine();

        // ── 4. Deriva OziAssets ↔ _pluginMap ─────────────────────────────
        if (!empty($mapPaths)) {
            // 4a. no map, fora do OziAssets (e fora das exceções) = deriva
            foreach (array_diff($mapPaths, $assetsPaths, $this->mapOnlyAllowed) as $file) {
                $this->line('  <fg=red>✘</> ' . $this->t('check.drift_map', ['file' => $file]));
                $allOk = false;
            }
            // 4b. no OziAssets, fora do map (e fora das exceções) = deriva
            foreach (array_diff($assetsPaths, $mapPaths, $this->assetsOnlyAllowed) as $file) {
                if ($this->hasAllowedPrefix($file)) {
                    continue;
                }
                $this->line('  <fg=red>✘</> ' . $this->t('check.drift_assets', ['file' => $file]));
                $allOk = false;
            }

            // ── 4c. Deriva do `deps:` ────────────────────────────────────
            // O @oziScripts não passa pelo ozi-assets.js (ex-ozi-loader), então o OziAssets tem o
            // seu próprio espelho das dependências ($scriptDeps). Se os dois
            // divergirem, volta a valer o problema que a 2.6.0 corrigiu: uma
            // chave emitida sem a dependência que ela precisa em runtime.
            $allOk = $this->checkDepsDrift($assets) && $allOk;
        }

        // ── 5. Config disponível (publicado OU merge do pacote) ──────────
        if (file_exists(config_path('ozi-ui.php'))) {
            $this->line('  <fg=green>✔</> <fg=white>config/ozi-ui.php</> <fg=gray>' . $this->t('check.config_published') . '</>');
        } elseif (config('ozi-ui') !== null) {
            $this->line('  <fg=green>✔</> <fg=white>config/ozi-ui.php</> <fg=gray>' . $this->t('check.config_merged') . '</>');
        } else {
            $this->line('  <fg=red>✘</> <fg=white>config/ozi-ui.php</> <fg=red>' . $this->t('check.config_missing') . '</>');
            $allOk = false;
        }

        // ── 5b. Satélites (3.x, #63; porta-satelites.md P5) ──────────────
        // Uma linha por satélite instalado e os problemas dos descritores (OZI-W002, como no @oziScripts).
        // Ficam fora da deriva do check 4: o _pluginMap do core não os conhece.
        $w002 = $this->checkSatellites($assets);

        // ── 6. Chaves do @oziScripts/@oziStyles nos Blade (OZI-W002, 2.10.0) ──
        // Só avisa (não muda o código de saída): é a mesma regra do aviso em runtime.
        $w002 += $this->checkBladeKeys(app(OziAssets::class));

        // ── 6b. O que o @oziScripts sem lista carrega, por que e se o cache vale (3.x, #42 item 1) ──
        $this->checkScan();

        // ── 7. --lint: atributos das views e plugins carregados (OZI-W001 / OZI-W003, 2.12.0) ──
        $lintFound = 0;
        if ($this->option('lint')) {
            $this->newLine();
            $lintFound = $w002 + $this->lintBlade(app(OziAssets::class));
            $lintFound += $this->lintAppCode();
        }

        $this->newLine();

        // Com achado do --lint, o "Tudo certo!" contradizia a linha de baixo (e o código de saída 1):
        // a instalação está OK, mas o comando falhou. O resumo diz as duas coisas.
        if ($allOk && $lintFound > 0) {
            $this->line('  <fg=green>' . $this->t('check.install_ok') . '</> ' . $this->t('check.summary_tail'));
        } elseif ($allOk) {
            $this->line('  <fg=green>' . $this->t('check.all_ok') . '</> ' . $this->t('check.summary_tail'));
        } elseif ($oldCopy) {
            $this->line('  <fg=yellow>' . $this->t('check.problems') . '</> ' . $this->t('check.old_copy_fix'));
            $this->newLine();
            $this->line('    <fg=white>php artisan ozi:upgrade</>');
        } else {
            $this->line('  <fg=yellow>' . $this->t('check.problems') . '</> ' . $this->t('check.problems_1'));
            $this->line('  <fg=yellow>  ' . $this->t('check.problems_2') . '</>');
            $this->newLine();
            $this->line('    <fg=white>php artisan vendor:publish --tag=ozi-ui --force</>');
        }

        $this->newLine();

        if ($lintFound > 0) {
            $this->line('  <fg=yellow>' . $this->t('check.lint_found', ['n' => $lintFound]) . '</> ' . $this->t('check.lint_fix'));
            $this->newLine();
        }

        return ($allOk && $lintFound === 0) ? self::SUCCESS : self::FAILURE;
    }

    /**
     * --lint (2.12.0): percorre as views Blade e confere cada atributo `data-ozi-*` / `data-zld-*`
     * contra o registro gerado dos manifestos (core/ozi-attrs.json). Depois confere se os plugins
     * usados nas views são carregados por algum `@oziScripts([...])`. Devolve quantos achou.
     */
    protected function lintBlade(OziAssets $assets): int
    {
        $regPath = $this->resolvePath('core/ozi-attrs.json');
        $reg     = $regPath ? json_decode((string) file_get_contents($regPath), true) : null;
        if (!is_array($reg) || empty($reg['known'])) {
            $this->line('  <fg=yellow>⚠</> ' . $this->t('check.lint_no_registry'));
            return 0;
        }

        $dir = resource_path('views');
        if (!is_dir($dir)) {
            $this->line('  <fg=gray>' . $this->t('check.lint_no_views') . '</>');
            return 0;
        }

        $found     = 0;
        $reg       = $this->withSatellites($reg, $assets, $found);
        $known     = array_flip($reg['known']);
        $zldKnown  = array_flip($reg['zld']['known'] ?? []);
        $used      = [];   // chave do @oziScripts => "arquivo:linha" do 1º uso
        $loaded    = [];   // chaves carregadas (união de todos os @oziScripts)
        $loadsAll  = false;
        $hasScript = false;
        // 3.x (B13): badge e card são só CSS; quem os carrega é o @oziStyles
        [$usedCss, $loadedCss, $allCss, $hasStyles] = [[], [], false, false];

        $tagLint = new OziTagLint();
        $files = new \RecursiveIteratorIterator(new \RecursiveDirectoryIterator($dir, \FilesystemIterator::SKIP_DOTS));
        $list  = [];
        foreach ($files as $file) {
            if (str_ends_with($file->getFilename(), '.blade.php')) $list[] = $file->getPathname();
        }
        sort($list);

        foreach ($list as $path) {
            $src = (string) file_get_contents($path);
            $rel = ltrim(str_replace([base_path(), '\\'], ['', '/'], $path), '/');

            // @oziScripts das views: o que fica carregado
            if (preg_match_all('/@oziScripts\b(\s*\(\s*(\[(.*?)\])?\s*\))?/s', $src, $calls, PREG_SET_ORDER)) {
                foreach ($calls as $call) {
                    $hasScript = true;
                    $only = [];
                    if (!empty($call[3])) {
                        preg_match_all('/[\'"]([^\'"]+)[\'"]/', $call[3], $k);
                        $only = $k[1];
                    }
                    $keys = $assets->scriptKeysFor($only);
                    if ($keys === null) $loadsAll = true;
                    else foreach ($keys as $key) $loaded[$key] = true;
                }
            }

            if (preg_match_all('/@oziStyles\b(\s*\(\s*(\[(.*?)\])?\s*\))?/s', $src, $calls, PREG_SET_ORDER)) {
                $hasStyles = true;
                foreach ($calls as $call) {
                    preg_match_all('/[\'"]([^\'"]+)[\'"]/', $call[3] ?? '', $k);
                    $keys = $assets->styleKeysFor($k[1]);
                    if ($keys === null) $allCss = true;
                    else $loadedCss += array_flip($keys);
                }
            }
            foreach (preg_split('/\R/', $src) as $i => $line) {
                if (!preg_match_all('/(?:<x-ozi-|\sdata-ozi-)(badge|card)(?=[\s=\/>]|$)/', $line, $tags)) continue;
                foreach ($tags[1] as $key) $usedCss[$key] ??= $rel . ':' . ($i + 1);
            }

            // 3.x (B13): <x-ozi-select> usa o plugin select; a moldura e o campo comum usam o validate
            foreach (preg_split('/\R/', $src) as $i => $line) {
                if (!preg_match_all('/<x-ozi-([a-z][a-z0-9-]*)/', $line, $tags)) continue;
                foreach ($tags[1] as $tag) {
                    $key = in_array($tag, ['field', 'input'], true) ? 'validate' : ($tag === 'alerts' ? 'alert'
                        : $this->lintPluginKey('data-ozi-' . $tag, $reg['namespaces'] ?? []));
                    if ($key !== null && !isset($used[$key])) $used[$key] = $rel . ':' . ($i + 1);
                }
            }
            // <x-ozi-editor markdown> (a tag pode ter várias linhas): o Markdown é um plugin à parte
            if (preg_match('/<x-ozi-editor\b(?:[^"\'>]|"[^"]*"|\'[^\']*\')*?\s:?markdown(?=[\s=\/>])/', $src, $md, PREG_OFFSET_CAPTURE)) {
                $used['editor-md'] ??= $rel . ':' . (substr_count($src, "\n", 0, $md[0][1]) + 1);
            }

            // 3.x (OZI-W006): opção que a tag <x-ozi-…> não tem
            foreach ($tagLint->check($src) as $f) {
                $found++;
                $hint = $f['suggest'] ? $this->t('check.hint.suggest', ['list' => $this->lintQuote($f['suggest'])]) : $this->t('check.w006_none');
                $this->line('  <fg=yellow>⚠</> ' . $this->t('check.w006', [
                    'where' => $rel . ':' . $f['line'], 'tag' => 'x-ozi-' . $f['tag'], 'name' => $f['name']]) . $hint);
            }

            // atributos: só em posição de atributo HTML (espaço antes; =, espaço ou > depois).
            // Nome montado no Blade (`data-ozi-{{ $x }}`) e string de JS ('[data-ozi-x]') ficam de fora.
            foreach (preg_split('/\R/', $src) as $i => $line) {
                if (!preg_match_all('/(?<=\s)(data-(?:ozi|zld)-[a-z0-9][a-z0-9-]*)(?=\s*=|\s|\/?>|$)/i', $line, $m)) continue;
                foreach ($m[1] as $raw) {
                    $name  = strtolower($raw);
                    $where = $rel . ':' . ($i + 1);
                    $isZld = str_starts_with($name, 'data-zld');

                    // 3.x (#35 L1): data-zld-* foi renomeado para data-ozi-load-*; o nome antigo ainda funciona
                    if ($isZld && isset($known['data-ozi-load-' . substr($name, 9)])) {
                        $found++;
                        $this->line('  <fg=yellow>⚠</> ' . $this->t('check.renamed', [
                            'where' => $where, 'old' => $raw, 'new' => 'data-ozi-load-' . substr($name, 9)]));
                        if (!isset($used['load'])) $used['load'] = $where;
                        continue;
                    }

                    // 3.x (#63): prefixo de um plugin que saiu do core para um satélite não instalado
                    $moved = $isZld || isset($known[$name]) ? null : $this->movedTo($name, $reg);
                    if ($moved !== null) {
                        $found++;
                        $this->line('  <fg=yellow>⚠</> ' . $this->t('check.moved', [
                            'where' => $where, 'name' => $raw, 'package' => $moved['package'], 'since' => $moved['since'] ?? '3.0']));
                        continue;
                    }

                    if ($isZld ? !isset($zldKnown[$name]) : !isset($known[$name])) {
                        $found++;
                        $this->line('  <fg=yellow>⚠</> '
                            . $this->t('check.w001', ['where' => $where, 'name' => $raw])
                            . $this->lintHint($name, $reg));
                        continue;
                    }

                    $key = $this->lintPluginKey($name, $reg['namespaces'] ?? []);
                    if ($key !== null && !isset($used[$key])) $used[$key] = $where;
                }

                // 3.x (#40 B25): o OZI-W004 ("data-ozi-required vazio é ambíguo") saiu. A presença liga em
                // todo campo; a mudança para quem vem da 2.x está no CHANGELOG (decisão do autor, 09/12).
            }
        }

        // plugins usados que nenhum @oziScripts carrega (OZI-W003)
        if (!$hasScript) {
            $this->line('  <fg=gray>' . $this->t('check.lint_no_script') . '</>');
        } elseif (!$loadsAll) {
            ksort($used);
            foreach ($used as $key => $where) {
                if (isset($loaded[$key])) continue;
                $found++;
                $tip = $key === 'livewire-adapter' ? $this->t('check.w003_group') : "'{$key}'";
                $this->line('  <fg=yellow>⚠</> ' . $this->t('check.w003', ['where' => $where, 'key' => $key, 'tip' => $tip]));
            }
        }

        if ($hasStyles && !$allCss) {
            foreach (array_diff_key($usedCss, $loadedCss) as $key => $where) {
                $found++;
                $this->line('  <fg=yellow>⚠</> ' . $this->t('check.w003_css', ['where' => $where, 'key' => $key]));
            }
        }

        if ($found === 0) {
            $this->line('  <fg=green>✔</> <fg=white>' . $this->t('check.lint_ok') . '</> <fg=gray>OK</>');
        }

        return $found;
    }

    /**
     * Nomes da 2.x do ozi-load que o servidor do app lê ou devolve (3.x, #45 L16/L19/L20; OZI-W005).
     * [regex, nome antigo, nome novo, dica]. O X-ZLD é o que quebra calado: o ozi-load não manda mais
     * esse cabeçalho, então o PHP que o testa deixa de reconhecer as requisições do OZI.
     */
    protected array $appRenames = [
        ['/[\'"]zld-load[\'"]/',            "'zld-load'", "'load'",      'check.w005.action'],
        ['/(?<![\w-])X-ZLD(?![\w-])/i',     'X-ZLD',      'X-OZI-Load',  'check.w005.header'],
        ['/(?<!\w)HTTP_X_ZLD(?!\w)/',       'HTTP_X_ZLD', 'HTTP_X_OZI_LOAD', 'check.w005.header'],
        ['/(?<!\w)zldJson(?!\w)/',          'zldJson',    'ozi_json',    'check.w005.json'],
        // 3.x (#47 C9): o ozi-check emite o ozi:change; o ouvinte do nome antigo fica mudo
        ['/ozi:check-change(?![\w-])/',     'ozi:check-change', 'ozi:change', 'check.w005.event'],
        // 3.x (#47, autor 09/12): o ozi:search-filtered não traz mais o `query` (é o `value`). Só conta
        // em arquivo que fala do evento (5º item: o arquivo precisa conter o texto)
        ['/(?<![\w$])detail\.query(?!\w)/', 'detail.query', 'detail.value', 'check.w005.query', 'ozi:search-filtered'],
        // 3.0 (B2/B3, #58): o entry point da v1 e os nomes da v0 saíram do pacote, sem apelido
        ['/(?<![\w-])ozi-core\.js(?!\w)/',    'ozi-core.js',  'ozi.js',        'check.w005.gone'],
        ['/(?<![\w-])ozi-core\.css(?!\w)/',   'ozi-core.css', '@oziStyles',    'check.w005.gone'],
        ['/(?<![\w$])oziCore(?!\w)/',         'oziCore',      'oziConf / OZI', 'check.w005.gone'],
        ['/(?<![\w$])OziFrameworks(?!\w)/',   'OziFrameworks', 'OZI.integrations', 'check.w005.gone'],
    ];

    /** Trechos que um arquivo precisa ter para valer a pena olhar linha a linha. */
    protected array $appRenameNeedles = ['zld', 'X_ZLD', 'ozi:check-change', 'ozi:search-filtered', 'ozi-core', 'oziCore', 'OziFrameworks'];

    /**
     * --lint (3.x): nomes da 2.x do ozi-load no código do app (app/, routes/, resources/: .php e .js).
     * Só aponta arquivo:linha e a troca; nunca edita o código do app. Devolve quantos achou.
     */
    protected function lintAppCode(): int
    {
        $dirs = array_filter([app_path(), base_path('routes'), resource_path()], 'is_dir');
        $list = [];
        foreach ($dirs as $dir) {
            $it = new \RecursiveIteratorIterator(new \RecursiveDirectoryIterator($dir, \FilesystemIterator::SKIP_DOTS));
            foreach ($it as $file) {
                $path = $file->getPathname();
                if (!preg_match('/\.(php|js|ts|vue|jsx|tsx)$/', $path)) continue;
                // node_modules/vendor só ABAIXO da pasta varrida (o app pode viver dentro de um vendor/)
                if (preg_match('#(^|[\\\\/])(node_modules|vendor)[\\\\/]#', substr($path, strlen($dir)))) continue;
                $list[$path] = true;
            }
        }
        $list = array_keys($list);
        sort($list);

        $found = 0;
        foreach ($list as $path) {
            $src = (string) file_get_contents($path);
            $look = false;
            foreach ($this->appRenameNeedles as $needle) {
                if (stripos($src, $needle) !== false) { $look = true; break; }
            }
            if (!$look) continue;
            $rel = ltrim(str_replace([base_path(), '\\'], ['', '/'], $path), '/');
            foreach (preg_split('/\R/', $src) as $i => $line) {
                foreach ($this->appRenames as $rule) {
                    [$re, $old, $new, $tip] = $rule;
                    if (isset($rule[4]) && strpos($src, $rule[4]) === false) continue;
                    if (!preg_match($re, $line)) continue;
                    $found++;   // um achado por linha impressa (a contagem bate com o que se vê)
                    $this->line('  <fg=yellow>⚠</> ' . $this->t('check.w005', [
                        'where' => $rel . ':' . ($i + 1), 'old' => $old, 'new' => $new,
                    ]) . $this->t($tip));
                }
            }
        }

        $this->lintSelectLabels($list);

        if ($found === 0) {
            $this->line('  <fg=green>✔</> <fg=white>' . $this->t('check.lint_app_ok') . '</> <fg=gray>OK</>');
        }
        return $found;
    }

    /**
     * 3.0: o ozi-select sem submit-mode envia só o valor; na 2.x ia também o rótulo. Se o PHP ou o JS do app lê
     * `cidade_label` ou `cidade_subLabel`, diz para verificar. É um palpite (o nome pode ser uma coluna do banco): não conta
     * como achado nem muda o código de saída. Escrever o submit-mode no select, com qualquer valor, cala o aviso.
     *
     * @param list<string> $list arquivos do app (.php e .js; as views estão entre eles)
     */
    protected function lintSelectLabels(array $list): void
    {
        $rel     = fn (string $path) => ltrim(str_replace([base_path(), '\\'], ['', '/'], $path), '/');
        $selects = [];
        foreach ($list as $path) {
            $src = (string) file_get_contents($path);
            // padrão do site inteiro: oziConf({ components: { select: { 'submit-mode': 'value-label' } } })
            if (preg_match('/[\'"]submit-mode[\'"]\s*:\s*[\'"]value-label[\'"]/', $src)) return;
            if (!str_ends_with($path, '.blade.php')) continue;
            foreach (OziTagLint::selectsWithoutMode($src) as $s) $selects[$s['field']] ??= $s + ['where' => $rel($path) . ':' . $s['line']];
        }
        if (!$selects) return;

        $re = '/(?<![\w-])(' . implode('|', array_map(fn ($f) => preg_quote((string) $f, '/'), array_keys($selects))) . ')_(label|subLabel)(?![\w-])/';
        foreach ($list as $path) {
            if (str_ends_with($path, '.blade.php')) continue;   // na view o nome costuma ser um id ou um <label>
            $src = (string) file_get_contents($path);
            if (!preg_match($re, $src)) continue;
            foreach (preg_split('/\R/', $src) as $i => $line) {
                preg_match_all($re, $line, $hits, PREG_SET_ORDER);
                foreach (array_unique($hits, SORT_REGULAR) as [$name, $field, $part]) {
                    $s = $selects[$field];
                    if (in_array(strtolower($part), $s['extra'], true)) continue;
                    $this->line('  <fg=cyan>?</> ' . $this->t('check.select_label', ['where' => $rel($path) . ':' . ($i + 1),
                        'name' => $name, 'field' => $field, 'view' => $s['where'], 'attr' => $s['attr']]));
                }
            }
        }
    }

    /** Chave do @oziScripts que um atributo conhecido exige, ou null (atributo compartilhado). */
    protected function lintPluginKey(string $name, array $namespaces): ?string
    {
        if (str_starts_with($name, 'data-zld')) return 'load';   // 3.x: o plugin é o ozi-load
        if ($name === 'data-ozi-editor-md') return 'editor-md';
        foreach ($namespaces as $ns) {
            $base = 'data-ozi-' . $ns;
            if ($name === $base || str_starts_with($name, $base . '-')) {
                if (isset($this->satelliteKeys[$ns])) return $this->satelliteKeys[$ns];
                return $ns === 'livewire' ? 'livewire-adapter' : $ns;
            }
        }
        return null;
    }

    /** Acima disto (ms por página), a conferência do cache custa mais do que deveria, e o comando sugere 'all'. */
    public static float $scanLimit = 10.0;

    /** A lista da varredura, com o motivo de cada chave e o estado do cache. Só informa. */
    protected function checkScan(): void
    {
        $this->newLine();
        try { $scan = (new OziScan())->run(); }
        catch (\Throwable $e) { $this->line('  <fg=yellow>⚠</> ' . $this->t('scan.failed', ['error' => $e->getMessage()])); return; }

        $this->line('  <fg=white>' . $this->t('scan.title', ['n' => count($scan['keys'])]) . '</>');
        foreach ($scan['why'] as $key => $why) {
            $this->line(sprintf('    <fg=white>%-18s</> <fg=gray>%s</>', $key, in_array($why, ['code', 'livewire'], true) ? $this->t('scan.' . $why) : $why));
        }
        if ($scan['all'] !== null) $this->line('  <fg=yellow>⚠</> ' . $this->t('scan.all', ['where' => $scan['all']]));

        if (config('ozi-ui.scripts') !== 'used') {
            $this->line('  <fg=gray>' . $this->t('scan.off') . '</>');
            return;
        }

        $start = hrtime(true);
        $cache = OziScan::load();
        $where = $cache === null ? null : OziScan::stale($cache);
        $ms    = (hrtime(true) - $start) / 1e6;
        $this->line($cache === null ? '  <fg=gray>' . $this->t('scan.no_cache') . '</>'
            : ($where === null ? '  <fg=green>✔</> ' . $this->t('scan.fresh')
                : '  <fg=yellow>⚠</> ' . $this->t('scan.stale', ['where' => $where])));

        // cache velho para na primeira diferença: o tempo só vale com ele em dia
        if ($cache === null || $where !== null) return;
        $params = ['ms' => number_format($ms, 1, $this->textLocale() === 'en' ? '.' : ',', '')];
        $this->line($ms > self::$scanLimit ? '  <fg=yellow>⚠</> ' . $this->t('scan.slow', $params) : '  <fg=gray>' . $this->t('scan.cost', $params) . '</>');
    }

    /** Namespace de satélite => chave do @oziScripts dele (preenchido pelo withSatellites). */
    protected array $satelliteKeys = [];

    /**
     * Satélites (3.x, #63; porta-satelites.md P5): uma linha por satélite instalado, com a versão e as chaves,
     * e os problemas achados nos descritores (OZI-W002). Sem satélite e sem problema, não escreve nada.
     * Devolve quantos problemas achou.
     */
    protected function checkSatellites(OziAssets $assets): int
    {
        $sats     = $assets->getSatellites();
        $problems = OziSatellites::problemMessages($this->textLocale());
        if ($sats === [] && $problems === []) return 0;

        foreach ($sats as $s) {
            $this->line(sprintf('  <fg=green>✔</> <fg=white>%s</> <fg=gray>%s · %s</>',
                $s['package'], $s['version'], $this->t('check.sat_keys', ['list' => implode(', ', array_keys($s['plugins']))])));
        }
        foreach ($problems as $msg) {
            $this->line('  <fg=yellow>⚠</> ' . $msg);
        }
        $this->newLine();

        return count($problems);
    }

    /**
     * --lint: junta ao registro do core os atributos dos satélites instalados, lidos do manifesto completo de
     * cada plugin (campo `manifest` do descritor), com as mesmas regras do build-manifest: atributo próprio
     * (não `shared`) vale como do autor, o `internal` só como conhecido. Namespace que o core já tem fica com o
     * core. Manifesto ilegível é um achado.
     */
    protected function withSatellites(array $reg, OziAssets $assets, int &$found): array
    {
        $kept = $assets->getSatellites();
        foreach (OziSatellites::all() as $name => $sat) {
            if (!isset($kept[$name])) continue;
            foreach ($kept[$name]['plugins'] as $key => $entry) {
                if (empty($entry['manifest'])) continue;
                $data = json_decode((string) @file_get_contents($sat['root'] . '/' . $entry['manifest']), true);
                if (!is_array($data) || empty($data['namespace']) || !is_string($data['namespace'])) {
                    $found++;
                    $this->line('  <fg=yellow>⚠</> ' . $this->t('check.sat_manifest', [
                        'package' => $sat['package'], 'key' => $key, 'path' => $entry['manifest']]));
                    continue;
                }
                $ns = $data['namespace'];
                if (in_array($ns, $reg['namespaces'] ?? [], true)) continue;
                $reg['namespaces'][]      = $ns;
                $this->satelliteKeys[$ns] = $key;
                foreach ((array) ($data['attributes'] ?? []) as $a) {
                    if (!is_array($a) || !empty($a['shared']) || empty($a['name'])) continue;
                    $names = str_contains($a['name'], '{')
                        ? array_map(fn ($v) => preg_replace('/\{\w+\}/', (string) $v, $a['name'], 1), (array) ($a['variants'] ?? []))
                        : [$a['name']];
                    foreach ($names as $n) { $reg['known'][] = $n; $reg['author'][] = $n; }
                }
                foreach ((array) ($data['internal'] ?? []) as $n) $reg['known'][] = (string) $n;
            }
        }
        return $reg;
    }

    /**
     * Tabela `movedPrefixes` do registro (3.x, #63): o atributo é de um plugin que saiu do core para um satélite,
     * e o satélite não está instalado (o namespace dele não entrou no registro). Devolve a linha da tabela ou null.
     */
    protected function movedTo(string $name, array $reg): ?array
    {
        // como o _warnOnce do navegador: nome que saiu (special.gone ou gonePrefixes) fica com a dica de "saiu"
        if (!empty($reg['special'][$name]['gone'])) return null;
        foreach ($reg['gonePrefixes'] ?? [] as $g) {
            if ($name === $g['prefix'] || str_starts_with($name, $g['prefix'] . '-')) return null;
        }
        foreach ($reg['movedPrefixes'] ?? [] as $m) {
            $prefix = (string) ($m['prefix'] ?? '');
            if ($prefix === '' || ($name !== $prefix && !str_starts_with($name, $prefix . '-'))) continue;
            if (in_array(substr($prefix, strlen('data-ozi-')), $reg['namespaces'] ?? [], true)) return null;
            return $m;
        }
        return null;
    }

    /**
     * Sugestão para um nome desconhecido, com as mesmas regras do aviso do navegador
     * (core/ozi-attrs.js): nome que saiu, troca conhecida, `zld-` sobrando ou faltando,
     * distância de edição <= 2 (até 3 candidatos), fim do nome igual a um atributo do plugin.
     */
    protected function lintHint(string $name, array $reg): string
    {
        $special = $reg['special'][$name] ?? null;
        if (!empty($special['suggest'])) {
            return $this->t('check.hint.suggest', ['list' => $this->lintQuote($special['suggest'])]);
        }
        if (!empty($special['gone'])) {
            return $this->t('check.hint.gone', ['since' => $special['gone']]);
        }
        foreach ($reg['gonePrefixes'] ?? [] as $g) {
            if ($name === $g['prefix'] || str_starts_with($name, $g['prefix'] . '-')) {
                // a dica vem do registro em português; as conhecidas têm tradução (check.registry.*)
                $hint = !empty($g['hint']) ? $this->t('check.registry.' . $g['hint']) : '';
                if (str_starts_with($hint, 'check.registry.')) $hint = (string) $g['hint'];
                return $this->t('check.hint.gone_prefix', ['since' => $g['since']]) . ($hint !== '' ? " ({$hint})" : '');
            }
        }

        $isZld  = str_starts_with($name, 'data-zld');
        $author = $isZld ? ($reg['zld']['author'] ?? []) : ($reg['author'] ?? []);

        $ns = null;
        if (!$isZld) {
            $first = explode('-', substr($name, strlen('data-ozi-')))[0];
            if (in_array($first, $reg['namespaces'] ?? [], true)) $ns = $first;
        }
        $base = $ns !== null ? 'data-ozi-' . $ns . '-' : '';
        $tail = $ns !== null ? (string) substr($name, strlen($base)) : '';

        if ($ns !== null && $tail !== '') {
            $alt = str_starts_with($tail, 'zld-') ? $base . substr($tail, 4) : $base . 'zld-' . $tail;
            if (in_array($alt, $author, true)) return $this->t('check.hint.suggest', ['list' => $this->lintQuote([$alt])]);
        }

        $best = 3; $hits = [];
        foreach ($author as $n) {
            if (abs(strlen($n) - strlen($name)) > 2) continue;
            $d = levenshtein($name, $n);
            if ($d > 2) continue;
            if ($d < $best) { $best = $d; $hits = [$n]; }
            elseif ($d === $best) $hits[] = $n;
        }
        if ($hits && count($hits) <= 3) return $this->t('check.hint.suggest', ['list' => $this->lintQuote($hits)]);

        if ($ns !== null && $tail !== '') {
            $ends = array_values(array_filter($author, fn ($n) => str_starts_with($n, $base) && $n !== $name && str_ends_with($n, '-' . $tail)));
            if ($ends && count($ends) <= 3) return $this->t('check.hint.suggest', ['list' => $this->lintQuote($ends)]);
        }

        return '';
    }

    protected function lintQuote(array $names): string
    {
        return implode($this->t('check.hint.or'), array_map(fn ($n) => "<fg=white>'{$n}'</>", $names));
    }

    /**
     * Procura `@oziScripts([...])` e `@oziStyles([...])` nas views e lista as chaves que não
     * existem, com a sugestão. Devolve quantas achou.
     */
    protected function checkBladeKeys(OziAssets $assets): int
    {
        $dir = resource_path('views');
        if (!is_dir($dir)) return 0;

        $known = $assets->knownKeys();
        $found = 0;
        $files = new \RecursiveIteratorIterator(new \RecursiveDirectoryIterator($dir, \FilesystemIterator::SKIP_DOTS));

        foreach ($files as $file) {
            if (!str_ends_with($file->getFilename(), '.blade.php')) continue;

            $src = (string) file_get_contents($file->getPathname());
            if (!preg_match_all('/@(oziScripts|oziStyles)\s*\(\s*\[(.*?)\]\s*\)/s', $src, $calls, PREG_SET_ORDER | PREG_OFFSET_CAPTURE)) {
                continue;
            }

            foreach ($calls as $call) {
                preg_match_all('/[\'"]([^\'"]+)[\'"]/', $call[2][0], $keys);
                foreach ($keys[1] as $key) {
                    $normalized = strtolower(trim($key));
                    if (in_array($normalized, $known, true)) continue;

                    $found++;
                    $line = substr_count(substr($src, 0, $call[0][1]), "\n") + 1;
                    $rel  = ltrim(str_replace([base_path(), '\\'], ['', '/'], $file->getPathname()), '/');
                    $hint = $assets->suggestKey($normalized);
                    $this->line('  <fg=yellow>⚠</> '
                        . $this->t('check.w002', ['where' => $rel . ':' . $line, 'directive' => $call[1][0], 'key' => $key])
                        . ($hint !== null ? $this->t('check.hint.suggest', ['list' => "<fg=white>'{$hint}'</>"]) : ''));
                }
            }
        }

        if ($found === 0) {
            $this->line('  <fg=green>✔</> <fg=white>' . $this->t('check.keys_ok') . '</> <fg=gray>OK</>');
        }

        return $found;
    }

    /**
     * OK se o arquivo existe em QUALQUER origem (publicado ou pacote/rota).
     * Retorna a origem encontrada para exibir no relatório.
     */
    protected function checkFile(string $file, string $label, bool $quietOk = false): bool
    {
        $src = $this->locate($file);

        if ($src !== null && $quietOk) {
            return true;
        }

        if ($src !== null) {
            $this->line(sprintf('  <fg=green>✔</> <fg=white>%-58s</> <fg=gray>%s</>', $file, $this->t('check.file_ok', ['src' => $this->t('check.src.' . $src)])));
            return true;
        }

        $this->line(sprintf('  <fg=red>✘</> <fg=white>%-58s</> <fg=red>%s</>', $file, $this->t('check.file_missing', ['label' => $label])));
        return false;
    }

    /** A cópia em public/ tem o número de versão do ozi.js diferente do pacote? */
    protected function isOldCopy(): bool
    {
        if ($this->pkg === null) return false;
        $read = fn (string $dir) => preg_match("/^\\s*version:\\s*'([^']+)'/m", (string) @file_get_contents($dir . '/ozi.js'), $m) ? $m[1] : null;
        return $read($this->published) !== $read($this->pkg);
    }

    /** Origem onde o arquivo existe: 'published', 'package' ou null (o texto sai pelo t()). */
    protected function locate(string $file): ?string
    {
        if ($this->published !== null && is_file($this->published . '/' . $file)) {
            return 'published';
        }
        if ($this->pkg !== null && is_file($this->pkg . '/' . $file)) {
            return 'package';
        }
        return null;
    }

    /** Caminho absoluto do arquivo na primeira origem que o tiver, ou null. */
    protected function resolvePath(string $file): ?string
    {
        if ($this->published !== null && is_file($this->published . '/' . $file)) {
            return $this->published . '/' . $file;
        }
        if ($this->pkg !== null && is_file($this->pkg . '/' . $file)) {
            return $this->pkg . '/' . $file;
        }
        return null;
    }

    /**
     * Compara o $scriptDeps do OziAssets com o `deps:` do _pluginMap.
     *
     * Só compara chaves que existem nos DOIS lados: `copy`/`paste` (descontinuados)
     * e qualquer chave do map fora do OziAssets são ignoradas aqui — o check 4
     * já cobre esse tipo de ausência.
     */
    protected function checkDepsDrift(OziAssets $assets): bool
    {
        $mapDeps = $this->parsePluginDeps($this->resolvePath('core/ozi-conf.js'));

        if ($mapDeps === null) {
            $this->line('  <fg=yellow>⚠</> ' . $this->t('check.deps_unreadable'));
            return true;
        }

        $phpDeps = $assets->getScriptDeps();
        $scripts = $assets->getAvailableScripts();
        $ok      = true;

        // B61: dependência circular (o navegador avisa e segue; aqui reprova)
        if ($cycle = OziAssets::depsCycle($mapDeps)) {
            $this->line('  <fg=red>✘</> ' . $this->t('check.deps_cycle', ['path' => implode(' → ', $cycle)]));
            $ok = false;
        }

        foreach ($mapDeps as $mapKey => $deps) {
            $key = $this->mapKeyAliases[$mapKey] ?? $mapKey;

            if (!isset($scripts[$key])) {
                continue;
            }

            $expected = [];
            foreach ($deps as $dep) {
                $depKey = $this->mapKeyAliases[$dep] ?? $dep;
                if (isset($scripts[$depKey])) {
                    $expected[] = $depKey;
                }
            }

            $actual = $phpDeps[$key] ?? [];

            sort($expected);
            sort($actual);

            if ($expected !== $actual) {
                $this->line('  <fg=red>✘</> ' . $this->t('check.deps_drift', [
                    'key' => $key, 'map' => implode(', ', $expected), 'php' => implode(', ', $actual),
                ]));
                $ok = false;
            }
        }

        return $ok;
    }

    /**
     * Extrai o `deps:` de cada chave do bloco `var _pluginMap = {...}`.
     * Retorna null se o arquivo/bloco não puder ser lido.
     *
     * @return array<string,array<int,string>>|null
     */
    protected function parsePluginDeps(?string $confPath): ?array
    {
        if ($confPath === null || !file_exists($confPath)) {
            return null;
        }

        $src = file_get_contents($confPath);

        if (!preg_match('/var\s+_pluginMap\s*=\s*\{(.*?)\n    \};/s', $src, $block)) {
            return null;
        }

        // `'chave': { deps: [ ... ]` — deps é sempre a 1ª propriedade da entrada.
        if (!preg_match_all(
            '/[\'"]([a-z0-9-]+)[\'"]\s*:\s*\{\s*deps:\s*\[([^\]]*)\]/i',
            $block[1],
            $matches,
            PREG_SET_ORDER
        )) {
            return null;
        }

        $out = [];

        foreach ($matches as $m) {
            preg_match_all('/[\'"]([a-z0-9-]+)[\'"]/i', $m[2], $deps);
            $out[$m[1]] = $deps[1];
        }

        return $out;
    }

    /**
     * Extrai os paths js/css do bloco `var _pluginMap = {...}` do ozi-conf.js.
     * Retorna null se o arquivo/bloco não puder ser lido.
     */
    protected function parsePluginMap(?string $confPath): ?array
    {
        if ($confPath === null || !file_exists($confPath)) {
            return null;
        }

        $src = file_get_contents($confPath);

        // isola o bloco do _pluginMap (da declaração até o fechamento `};` no mesmo nível)
        if (!preg_match('/var\s+_pluginMap\s*=\s*\{(.*?)\n    \};/s', $src, $block)) {
            return null;
        }

        // captura valores string de `js:` e `css:` (ignora null e placeholders {lang})
        preg_match_all('/\b(?:js|css):\s*\'([^\']+)\'/', $block[1], $matches);

        return array_values(array_unique(array_filter(
            $matches[1],
            fn ($path) => !str_contains($path, '{lang}')
        )));
    }

    protected function hasAllowedPrefix(string $file): bool
    {
        foreach ($this->assetsOnlyAllowedPrefixes as $prefix) {
            if (str_starts_with($file, $prefix)) {
                return true;
            }
        }

        return false;
    }
}
