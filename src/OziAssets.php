<?php

namespace OziUI\Core;

class OziAssets
{
    /** Os arquivos de themes/<tema>/. O 'default' já é o visual dos componentes, e só falta o escuro; o de um tema seu, você linka. */
    private const THEME_FILES = [
        'default'    => ['dark'],
        'bootstrap5' => ['tokens', 'overrides', 'dark'],
        'tailwind'   => ['tokens', 'overrides', 'dark'],
    ];

    protected string $base;
    protected string $version;
    protected string $locale;

    /*
     | v2 (2026-07-17): copy/paste descontinuados (fora das listas — substitutos
     | são receitas Alpine, ver ozi-ui-docs/v2/referencia/_meta/receitas-alpine.md).
     | Ordem espelha a load order documentada: modules → components → behaviors.
     | As listas são verificadas contra o _pluginMap do ozi-conf.js (fonte única)
     | pelo comando `php artisan ozi:check`.
     |
     | v2 (2026-07-21): i18n. Este caminho NÃO passa pelo ozi-assets.js, então os
     | dicionários dos plugins precisam ser emitidos aqui — ver $availableLangs.
     | O locale vem do Laravel (resolveLocale), não do oziConf() do blade.
     */
    protected array $availableStyles = [
        'reset'        => 'shared/css/ozi-reset.css',
        'validate'     => 'modules/ozi-validate/css/ozi-validate.css',
        'notify'       => 'modules/ozi-notify/css/ozi-notify.css',   // 3.x (K3): os avisos que aparecem e somem
        'load'         => 'modules/ozi-load/css/ozi-load.css',
        'select'       => 'components/ozi-select/css/ozi-select.css',
        'autocomplete' => 'components/ozi-autocomplete/css/ozi-autocomplete.css',
        'time'         => 'components/ozi-time/css/ozi-time.css',    // 3.x (K5): só as partes do leitor de tela
        'editor'       => 'components/ozi-editor/css/ozi-editor.css',
        'auth'         => 'components/ozi-auth/css/ozi-auth.css',
        'check'        => 'components/ozi-check/css/ozi-check.css',
        'search'       => 'components/ozi-search/css/ozi-search.css',
        'layer'        => 'modules/ozi-layer/css/ozi-layer.css',     // 3.x (K1): o motor do modal e do sidebar
        'modal'        => 'components/ozi-modal/css/ozi-modal.css',  // 3.x (K1)
        'sidebar'      => 'components/ozi-sidebar/css/ozi-sidebar.css',   // 3.x (K1)
        'badge'        => 'components/ozi-badge/css/ozi-badge.css',  // 3.x (B13): só CSS, sem JS
        'card'         => 'components/ozi-card/css/ozi-card.css',    // 3.x (B13): só CSS, sem JS
        'alert'        => 'behaviors/ozi-alert/css/ozi-alert.css',   // 3.x (K4)
        'toggle'       => 'behaviors/ozi-toggle/css/ozi-toggle.css',
    ];

    protected array $availableScripts = [
        'validate'            => 'modules/ozi-validate/js/ozi-validate.js',
        'notify'              => 'modules/ozi-notify/js/ozi-notify.js',   // 3.x (K3); antes do actions (a ação toast o usa, camada 2); X = common.close do core
        'actions'             => 'modules/ozi-actions/js/ozi-actions.js',
        'password'            => 'modules/ozi-password-rules/js/ozi-password-rules.js',
        // motor puro de sanitização do ozi-editor (extraído em 2026-08-28);
        // o editor declara deps:['validate','editor-sanitize'] no _pluginMap,
        // então precisa vir ANTES dele — mesma ordem do _allPlugins
        'editor-sanitize'     => 'modules/ozi-editor-sanitize/js/ozi-editor-sanitize.js',
        'time-engine'         => 'modules/ozi-time-engine/js/ozi-time-engine.js',   // 3.x (K5): o motor de hora, sem DOM
        'load-collector'      => 'modules/ozi-load/js/ozi-load-collector.js',   // 3.x L13: pelo deps
        'load'                => 'modules/ozi-load/js/ozi-load.js',
        'suggest'             => 'modules/ozi-suggest/js/ozi-suggest.js',   // 3.x: depois do load (deps, #48 S17)
        'select'              => 'components/ozi-select/js/ozi-select.js',
        'autocomplete'        => 'components/ozi-autocomplete/js/ozi-autocomplete.js',
        'time'                => 'components/ozi-time/js/ozi-time.js',   // 3.x (K5): o campo de hora
        'editor'              => 'components/ozi-editor/js/ozi-editor.js',
        'editor-md'           => 'components/ozi-editor/js/ozi-editor-md.js',
        // 3.x (#52 E8): ferramentas table/image em módulo. Listadas, chegam no carregamento; sem a chave, o
        // editor pede o arquivo (mesma pasta e mesmo ?v=) quando uma toolbar declara a ferramenta
        'editor-table'        => 'components/ozi-editor/js/ozi-editor-table.js',
        'editor-image'        => 'components/ozi-editor/js/ozi-editor-image.js',
        'auth'              => 'components/ozi-auth/js/ozi-auth.js',
        'check'               => 'components/ozi-check/js/ozi-check.js',
        'search'              => 'components/ozi-search/js/ozi-search.js',
        'layer'               => 'modules/ozi-layer/js/ozi-layer.js',   // 3.x (K1): o motor do modal e do sidebar
        'modal'               => 'components/ozi-modal/js/ozi-modal.js',   // 3.x (K1); rótulo do fechar = common.close do core
        'sidebar'             => 'components/ozi-sidebar/js/ozi-sidebar.js',   // 3.x (K1)
        'alert'               => 'behaviors/ozi-alert/js/ozi-alert.js',   // 3.x (K4); rótulo do fechar = common.close do core
        'confirm'             => 'behaviors/ozi-confirm/js/ozi-confirm.js',   // 3.x (K2 camada 2); deps: modal
        'toggle'              => 'behaviors/ozi-toggle/js/ozi-toggle.js',
        // 'editor-plugin' saiu na 3.x (#52 E1, camada 1 do porte): o controle de formulário genérico do core
        'search-plugin'       => 'integrations/plugins/ozi-search.plugin.js',
        'livewire-adapter'    => 'integrations/adapters/ozi-livewire.adapter.js',
        'layer-host'          => 'integrations/adapters/ozi-layer-host.js',   // 3.x (K1 camada 5): o lado JS do <livewire:ozi-layer-host />
    ];

    /*
     | Dicionários i18n dos plugins ({lang} = locale resolvido do Laravel).
     |
     | Espelha as chaves `lang:` do _pluginMap do ozi-conf.js. Fica FORA do
     | $availableScripts de propósito: o `php artisan ozi:check` descarta paths
     | com {lang} ao ler o _pluginMap, então incluí-los ali acusaria deriva falsa.
     |
     | Por que existe: no boot standalone o ozi-assets.js carrega estes arquivos
     | a partir do _pluginMap; o @oziScripts não passa pelo loader, então sem esta
     | lista NENHUM dicionário de plugin era registrado e todo _t() caía no
     | fallback embutido, logando "chave nao encontrada" no console.
     |
     | copy/paste ficam fora (descontinuados na v2, como no $availableScripts).
     */
    protected array $availableLangs = [
        'shared'       => 'shared/lang/{lang}.js',
        'load'         => 'modules/ozi-load/lang/{lang}.js',
        'select'       => 'components/ozi-select/lang/{lang}.js',
        'autocomplete' => 'components/ozi-autocomplete/lang/{lang}.js',
        'time'         => 'components/ozi-time/lang/{lang}.js',   // 3.x (K5)
        'editor'       => 'components/ozi-editor/lang/{lang}.js',
        'auth'         => 'components/ozi-auth/lang/{lang}.js',
        'search'       => 'components/ozi-search/lang/{lang}.js',
        'layer'        => 'modules/ozi-layer/lang/{lang}.js',   // 3.x (K1 camada 2): erro do conteúdo por URL
        'confirm'      => 'behaviors/ozi-confirm/lang/{lang}.js',   // 3.x (K2 camada 2): confirm.default
    ];


    /**
     * Dependências entre chaves de script — espelho PHP do `deps:` do _pluginMap
     * (core/ozi-conf.js, fonte única). O `php artisan ozi:check` valida a deriva
     * entre os dois; ao mexer no `deps:` do JS, mexa aqui também.
     *
     * Existe porque o @oziScripts NÃO passa pelo ozi-assets.js: até a 2.6.0 esta
     * classe era uma tradução literal chave → caminho, então
     * `@oziScripts(['editor'])` emitia um editor SEM o ozi-editor-sanitize —
     * que desde o editor 4.4.0 é módulo à parte e dá `throw` na 1ª sanitização.
     * A mensagem do throw manda declarar `deps:` no ozi-conf, que é justamente
     * o mecanismo que não se aplica a quem chegou por aqui.
     *
     * ⚠️ Nome divergente: o _pluginMap chama `password-rules`; a chave pública
     * do @oziScripts é `password` (mantida por compatibilidade). O ozi:check
     * conhece o alias.
     */
    protected array $scriptDeps = [
        'load'                => ['validate', 'actions', 'load-collector'],
        'suggest'             => ['load'],   // 3.x (#48 S17): o transporte da busca é o ozi-load
        'select'              => ['load', 'suggest', 'validate'],
        'autocomplete'        => ['load', 'suggest', 'validate'],
        'time'                => ['time-engine', 'validate'],   // 3.x (K5)
        'editor'              => ['validate', 'editor-sanitize'],
        'editor-md'           => ['editor'],
        'editor-table'        => ['editor'],
        'editor-image'        => ['editor'],
        'auth'                => ['password'],
        'search-plugin'       => ['search'],
        'layer'               => ['load'],    // 3.x (K1 camada 2): conteúdo por URL pelo ozi-load
        'modal'               => ['layer'],   // 3.x (K1)
        'sidebar'             => ['layer'],   // 3.x (K1)
        'layer-host'          => ['modal', 'sidebar', 'confirm', 'alert', 'notify'],   // 3.x (K1 camada 5; K2 camada 3: o wire:confirm assumido lê as opções do ozi-confirm; K3 camada 2: oziAlert() pelo ozi-alert, oziNotify() pelo ozi-notify)
        'actions'             => ['notify'],  // 3.x (K3 camada 2): a ação notify (toast = apelido) usa o OZI.modules.notify
        'confirm'             => ['modal'],   // 3.x (K2 camada 2)
    ];

    protected array $groups = [
        'auth'     => ['validate', 'password', 'auth', 'check', 'toggle'],
        'forms'    => ['validate', 'actions', 'load', 'select', 'autocomplete'],
        // 3.x (#63): o 'audio' entra aqui pelo descritor do satélite ozi-device/audio ("groups": { "livewire": [...] })
        'livewire' => ['select', 'autocomplete', 'auth', 'editor', 'search-plugin', 'livewire-adapter', 'layer-host'],
        'full'     => [], // array vazio = todos
    ];

    /*
     | 2.10.0 (N2 do roadmap "pronto para IA"): chave desconhecida no @oziScripts/@oziStyles
     | era descartada em silêncio (`@oziScripts(['ozi-validate'])` não carregava nada e nada
     | avisava). Agora vira o aviso OZI-W002: com APP_DEBUG, comentário HTML + console.warn;
     | em produção, só Log::warning (decisão #25: o visitante nunca vê). Nunca exceção: uma
     | chave errada não pode derrubar a página de quem atualizar o pacote.
     */

    /** Chaves desconhecidas da chamada atual (zeradas a cada styles()/scripts()). */
    protected array $unknownKeys = [];

    /** Nomes que parecem certos e não são, com a chave certa. */
    protected array $keyAliases = [
        'password-rules'     => 'password',
        'ozi-password-rules' => 'password',
        'sanitize'           => 'editor-sanitize',
        'markdown'           => 'editor-md',
        'md'                 => 'editor-md',
        'all'                => 'full',
    ];

    /** Plugins que saíram, com a versão. */
    // 3.x: 'toggle-plugin' saiu (o toggle não tem valor de formulário; #44, piloto etapa 2)
    // 3.x: 'check-plugin' saiu (nunca funcionou; o Livewire liga pelos itens, #47 C1; camada 1)
    // 3.x: 'select-plugin' saiu (controle de formulário genérico no core + adapter Livewire; #48, camada 3)
    // 3.x: chave antiga que continua valendo (carrega a nova) e avisa, como o W002 (#35 L14)
    protected array $renamedKeys = ['loaddata' => 'load'];

    /** @var array<string,string> renomeadas usadas na última chamada: antiga => nova */
    protected array $renamedUsed = [];

    // 3.x (#63): chave de um plugin que saiu do core para um satélite; sem o satélite instalado, o W002 diz qual
    // pacote instalar (com ele, a chave vem do descritor e não chega aqui). Mesma tabela do MOVED_PREFIXES do JS.
    protected array $movedKeys = ['audio' => ['package' => 'ozi-device/audio', 'since' => '3.0']];

    // 3.x: a ponte da v1 (eventos do OZI para código em jQuery) saiu com o jQuery distribuído (B2); 'utilities' (CSS), na B18
    protected array $removedKeys = ['shims-v1' => '3.0', 'change-v1-shim' => '3.0', 'check-v1-shim' => '3.0', 'copy' => '2.0', 'paste' => '2.0', 'toggle-plugin' => '3.0', 'check-plugin' => '3.0', 'utilities' => '3.0', 'select-plugin' => '3.0', 'autocomplete-plugin' => '3.0', 'audio-plugin' => '3.0', 'auth-plugin' => '3.0', 'editor-plugin' => '3.0'];

    protected const W002_TEXT = [
        'pt-BR' => ['unknown' => "OZI-W002 chave desconhecida '%s' em %s.", 'suggest' => "Você quis dizer '%s'?",
                    'removed' => 'Ela saiu na %s.', 'more' => 'Lista de chaves: %s',
                    'moved' => 'Saiu do core na %s e é do pacote %s: instale com composer require %s.',
                    'renamed' => "OZI-W002 a chave '%s' em %s foi renomeada para '%s' na 3.0 (ainda funciona; sai na 4.0)."],
        'en'    => ['unknown' => "OZI-W002 unknown key '%s' in %s.", 'suggest' => "Did you mean '%s'?",
                    'removed' => 'It was removed in %s.', 'more' => 'Key list: %s',
                    'moved' => 'It moved out of the core in %s and belongs to the %s package: install it with composer require %s.',
                    'renamed' => "OZI-W002 the key '%s' in %s was renamed to '%s' in 3.0 (it still works; removed in 4.0)."],
        'es'    => ['unknown' => "OZI-W002 clave desconocida '%s' en %s.", 'suggest' => "¿Quiso decir '%s'?",
                    'removed' => 'Se eliminó en la %s.', 'more' => 'Lista de claves: %s',
                    'moved' => 'Salió del core en la %s y es del paquete %s: instálelo con composer require %s.',
                    'renamed' => "OZI-W002 la clave '%s' en %s se renombró a '%s' en la 3.0 (todavía funciona; se elimina en la 4.0)."],
    ];

    /*
     | 3.x (porta dos satélites, #63 item 3): as chaves de cada satélite registrado (OziSatellites) entram nas
     | listas acima no construtor, com o caminho `satellites/<nome>/<arquivo>` (mesma base, mesma rota-fallback).
     | As listas só do core ficam guardadas para o `ozi:check` (a deriva _pluginMap ↔ OziAssets é do core).
     */

    /** @var array{scripts:array,styles:array,deps:array} as listas do core, sem os satélites */
    protected array $core = ['scripts' => [], 'styles' => [], 'deps' => []];

    /** @var array<string,array> nome => { package, version, plugins } dos satélites que entraram */
    protected array $satellites = [];

    /** @var array<string,string> nome do satélite => ?v= dele */
    protected array $satelliteVersions = [];

    /** Primeira chave de integração: os satélites entram antes dela (core → satélites → integrações). */
    protected const FIRST_INTEGRATION = 'search-plugin';

    /** Chave do _pluginMap (JS) → chave do @oziScripts, onde diferem. */
    protected const JS_KEYS = ['password-rules' => 'password', 'livewire' => 'livewire-adapter'];

    public function __construct()
    {
        $this->base    = rtrim(asset(config('ozi-ui.base_path', 'plugins/ozi-ui')), '/') . '/';
        $this->version = $this->resolveVersion();
        $this->locale  = $this->resolveLocale();
        $this->core    = ['scripts' => $this->availableScripts, 'styles' => $this->availableStyles, 'deps' => $this->scriptDeps];
        $this->mergeSatellites();
    }

    /** Junta os satélites registrados às listas; o que não cabe vira problema (OZI-W002) e fica de fora. */
    protected function mergeSatellites(): void
    {
        $coreKeys = array_keys($this->availableScripts);
        $scripts  = [];

        foreach (OziSatellites::all() as $name => $sat) {
            $prefix = 'satellites/' . $name . '/';
            $own    = array_keys($sat['plugins']);
            $kept   = [];

            foreach ($sat['plugins'] as $key => $entry) {
                if (in_array($key, $coreKeys, true) || isset($this->availableStyles[$key]) || isset($this->groups[$key])) {
                    OziSatellites::problem('clash', ['package' => $sat['package'], 'key' => $key]);
                    continue;
                }
                $deps = [];
                foreach ($entry['deps'] as $dep) {
                    $php = self::JS_KEYS[$dep] ?? $dep;
                    if (in_array($php, $coreKeys, true) || in_array($dep, $own, true)) { $deps[] = $php; continue; }
                    OziSatellites::problem('dep', ['package' => $sat['package'], 'key' => $key, 'dep' => $dep]);
                }
                $scripts[$key] = $prefix . $entry['js'];
                if ($entry['css'])  $this->availableStyles[$key] = $prefix . $entry['css'];
                if ($entry['lang']) $this->availableLangs[$key]  = $prefix . $entry['lang'];
                if ($deps !== [])   $this->scriptDeps[$key]      = $deps;
                $kept[$key] = $entry;
            }
            if ($kept === []) continue;

            foreach ($sat['groups'] as $group => $keys) {
                // só grupo que já existe no core; o 'full' (vazio = todos) já os inclui
                if (!isset($this->groups[$group]) || $this->groups[$group] === []) {
                    if (!isset($this->groups[$group])) OziSatellites::problem('group', ['package' => $sat['package'], 'group' => $group]);
                    continue;
                }
                foreach ($keys as $k) {
                    if (isset($kept[$k]) && !in_array($k, $this->groups[$group], true)) $this->groups[$group][] = $k;
                }
            }

            $this->satellites[$name] = [
                'package' => $sat['package'],
                'version' => OziVersion::labelOf($sat['package']),
                'core'    => $sat['core'],
                'plugins' => $kept,
            ];
            $this->satelliteVersions[$name] = OziVersion::cacheKeyOf($sat['package']);
        }

        if ($scripts === []) return;

        // ordem canônica: plugins do core → plugins dos satélites → integrações
        $merged = [];
        foreach ($this->availableScripts as $key => $file) {
            if ($key === self::FIRST_INTEGRATION) $merged += $scripts;
            $merged[$key] = $file;
        }
        $this->availableScripts = $merged + $scripts;
    }

    /**
     * Locale do JS = locale do Laravel, normalizado para os dicionários publicados.
     *
     * Resolver no servidor tira o i18n da dependência de ordem entre o @oziScripts
     * (que roda no HEAD) e o oziConf({lang}) do blade (que roda depois). Um
     * oziConf({lang}) posterior continua válido e sobrescreve — o blade tem a
     * última palavra.
     */
    protected function resolveLocale(): string
    {
        return self::normalizeLocale(function_exists('app') ? (string) app()->getLocale() : '');
    }

    /**
     * 'pt_BR' | 'pt-br' | 'pt' → 'pt-BR'; 'es_ES' → 'es'; qualquer outro → 'en'.
     * Pública e estática desde a 2.12.1: os comandos `ozi:check`/`ozi:upgrade` falam no
     * idioma do app com a MESMA regra dos dicionários do JS.
     */
    public static function normalizeLocale(string $raw): string
    {
        $supported = ['pt-BR', 'en', 'es'];
        $norm      = str_replace('_', '-', trim($raw));

        foreach ($supported as $s) {
            if (strcasecmp($norm, $s) === 0) {
                return $s;
            }
        }

        // casa só o idioma, ignorando a região ('pt-PT' → 'pt-BR')
        $lang = strtolower(explode('-', $norm)[0] ?? '');

        foreach ($supported as $s) {
            if ($lang !== '' && $lang === strtolower(explode('-', $s)[0])) {
                return $s;
            }
        }

        return 'en';
    }
    public function styles(array $only = []): string
    {
        $this->unknownKeys = [];
        $this->renamedUsed = [];
        // 3.x (#42 B18): com dependências, como o @oziScripts. As classes de validação moram no CSS do
        // ozi-validate, e todo plugin que valida (select, editor, load…) precisa dele na página.
        $map = $this->resolveKeys($this->availableStyles, $only, true);

        // 2.11.1: o ozi-reset.css sai SEMPRE, também com lista de chaves, como no standalone
        // (ozi-assets.js). Sem ele, o mesmo componente tinha `box-sizing` diferente no Blade e no
        // ozi.js (foi a causa do `max-height` do popover da 2.7.2). Ele é escopado a
        // `[class*="ozi-"]`, então não toca no CSS do app.
        $reset = $this->availableStyles['reset'];
        if (!in_array($reset, $map, true)) {
            array_unshift($map, $reset);
        }

        $layer = $this->cssLayer();

        return $this->unknownKeysWarning('@oziStyles') . implode("\n", [...array_map(
            fn($file) => $layer ? $this->layeredStyle($this->url($file)) : '<link rel="stylesheet" href="' . $this->url($file) . '">',
            $map
        ), ...$this->themeStyles($layer)]);
    }

    /** 3.x: o tema do app, dito uma vez em config('ozi-ui.theme'): CSS do tema, classes do Blade e o oziConf() do navegador. */
    public static function theme(): string
    {
        return trim((string) config('ozi-ui.theme')) ?: 'default';
    }

    /**
     * O CSS do tema, depois dos componentes. O `data-ozi-theme-file` deixa o core/ozi-conf.js [7d] trocar os arquivos se a
     * página pedir outro tema no oziConf(), e desligar o repetido se o app já linka o mesmo arquivo. Na camada só entra o
     * overrides.css: tokens e dark são variáveis, e as do app têm de continuar vencendo.
     *
     * @return list<string>
     */
    protected function themeStyles(bool $layer): array
    {
        $theme = self::theme();
        return array_map(function (string $name) use ($theme, $layer) {
            $url = $this->url("themes/{$theme}/{$name}.css");
            return $layer && $name === 'overrides'
                ? $this->layeredStyle($url, $theme)
                : '<link rel="stylesheet" data-ozi-theme-file="' . $theme . '" href="' . $url . '">';
        }, self::THEME_FILES[$theme] ?? []);
    }

    /**
     * 3.x (B47): no Tailwind 4 o CSS sai na camada `utilities.ozi`, e a classe do app (class="py-6") vence a do OZI.
     * `css_layer` null = segue o `theme`. Só o navegador sabe se a página tem o Tailwind 4: sem ele, o
     * core/ozi-conf.js [7c] troca de volta por <link>.
     */
    protected function cssLayer(): bool
    {
        $own = config('ozi-ui.css_layer');

        return $own === null ? self::theme() === 'tailwind' : (bool) $own;
    }

    /** Um <link> não aceita camada; o <style> com @import, sim. A ordem repete a do Tailwind, para valer se ele vier depois. */
    protected function layeredStyle(string $url, ?string $theme = null): string
    {
        $css = str_replace(['"', '\\', '<', "\n"], ['%22', '%5C', '%3C', ''], $url);

        return '<style data-ozi-css="' . e($url) . '"' . ($theme === null ? '' : ' data-ozi-theme-file="' . e($theme) . '"') . '>@layer properties, theme, base, components, utilities;'
             . '@import url("' . $css . '") layer(utilities.ozi);</style>';
    }

    public function scripts(array $only = []): string
    {
        $this->unknownKeys = [];
        $this->renamedUsed = [];
        $this->compare = null;
        if ($only === []) $only = $this->usedKeys();
        $map = $this->resolveKeys($this->availableScripts, $only, true);

        $helpersUrl      = $this->base . 'core/helpers/ozi-helpers.js?v='  . $this->version;
        $confUrl         = $this->base . 'core/ozi-conf.js?v='             . $this->version;
        $themeUrl        = $this->base . 'core/ozi-theme.js?v='            . $this->version;
        $langUrl         = $this->base . 'core/ozi-lang.js?v='             . $this->version;
        $integrationsUrl = $this->base . 'core/ozi-integrations.js?v='     . $this->version;
        $hooksUrl        = $this->base . 'core/ozi-hooks.js?v='            . $this->version;
        $attrsUrl        = $this->base . 'core/ozi-attrs.js?v='            . $this->version;
        $inspectUrl      = $this->base . 'core/ozi-inspect.js?v='          . $this->version;
        $bootUrl        = $this->base . 'core/ozi-assets-boot.js?v='      . $this->version;
        $readyUrl        = $this->base . 'core/ozi-assets-ready.js?v='     . $this->version;

        // ⚠️ 2.8.0 ([OZI-11] do SNDESK): o boot NÃO pode ser <script> inline. No `wire:navigate`
        // o Livewire reinsere os scripts do <body> de uma vez, e o navegador executa os inline na
        // hora e os externos depois, em ordem. O boot inline rodava antes do core e gravava
        // OZI.hooks = {} (erro "reading 'register'" nos módulos), OZI.helpers = {}, deixava
        // OZI.conf nulo e perdia o oziConf() do blade. Agora o boot é core/ozi-assets-boot.js e
        // core/ozi-assets-ready.js, na fila dos externos.
        //
        // O único inline que sobra é esta ponte, e ela só precisa de duas coisas que valem em
        // qualquer ordem: o window.OZI e uma FILA para o oziConf(). Um oziConf({...}) inline do
        // blade que rode antes do boot (o caso do navigate) é guardado e aplicado pelo boot.
        $bridge = 'window.OZI=window.OZI||{components:{},behaviors:{},modules:{},helpers:{},conf:null,lang:null};'
                . 'window.OZI.helpers=window.OziHelpers||window.OZI.helpers||{};'
                . 'window.__oziConfQueue=[];'
                . 'window.oziConf=function(c){(window.__oziConfQueue=window.__oziConfQueue||[]).push(c);};';

        // base e locale vão por data-* (o arquivo os lê de document.currentScript)
        $bootTag = '<script src="' . $bootUrl . '"'
                 . ' data-ozi-base="' . htmlspecialchars($this->base, ENT_QUOTES) . '"'
                 . ' data-ozi-locale="' . htmlspecialchars($this->locale, ENT_QUOTES) . '"'
                 // 2.10.0: o aviso OZI-W001 (core/ozi-attrs.js) segue o APP_DEBUG (decisão #25)
                 . ' data-ozi-debug="' . ($this->isDebug() ? '1' : '0') . '"'
                 // 3.x (B17): em desenvolvimento, o que a varredura achou; o ozi-attrs.js compara com a página
                 . ($this->compare === null ? '' : ' data-ozi-used="' . e((string) json_encode($this->compare)) . '"')
                 // 3.x: o tema do config, antes do oziConf() da página
                 . (self::theme() === 'default' ? '' : ' data-ozi-preset="' . e(self::theme()) . '"')
                 // 3.x (B47): só quando o config decide; sem ele, o navegador segue o tema do oziConf()
                 . (config('ozi-ui.css_layer') === null ? '' : ' data-ozi-css-layer="' . ($this->cssLayer() ? '1' : '0') . '"')
                 // 3.x (porta dos satélites): as entradas de cada satélite, para o _pluginMap do JS
                 . $this->satellitesAttr() . '></script>';

        $head = '<script src="' . $helpersUrl . '"></script>' . "\n"
              . '<script>' . $bridge . '</script>' . "\n"
              . '<script src="' . $confUrl . '"></script>' . "\n"
              // ozi-theme logo após o conf (2.8.0): o oziConf({themeMode}) do blade chama
              // OziTheme.setMode() de dentro do OziConf.apply(), então ele precisa já existir
              . '<script src="' . $themeUrl . '"></script>' . "\n"
              . '<script src="' . $langUrl . '"></script>' . "\n"
              . '<script src="' . $integrationsUrl . '"></script>' . "\n"
              . '<script src="' . $hooksUrl . '"></script>' . "\n"
              // 2.10.0: logo após o ozi-hooks, para registrar a varredura no afterRender antes dos plugins
              . '<script src="' . $attrsUrl . '"></script>' . "\n"
              // 2.13.0 (N8): OZI.inspect, logo após o ozi-attrs (usa o registro dele). Antes dos plugins:
              // o ouvinte de ozi:change (só grava em desenvolvimento) pega desde o primeiro evento
              . '<script src="' . $inspectUrl . '"></script>' . "\n"
              . $bootTag;

        // Dicionários logo após o boot: os arquivos de lang chamam
        // OZI.lang.register(), que só existe a partir dele. Antes dos plugins,
        // para que qualquer _t() em tempo de init já encontre as chaves.
        $langs = $this->resolveLangs($map);

        if ($langs !== []) {
            $head .= "\n" . implode("\n", array_map(
                fn($file) => '<script src="' . $this->url($file) . '"></script>',
                $langs
            ));
        }

        $body = implode("\n", array_map(
            fn($file) => '<script src="' . $this->url($file) . '"></script>',
            $map
        ));

        // ready por último: liga os hooks do Livewire e sobe OZI.isReady depois dos plugins
        // o aviso vai no TOPO: o fim da saída é sempre o ozi-assets-ready.js
        return $this->unknownKeysWarning('@oziScripts', true)
             . $head . "\n" . $body . "\n" . '<script src="' . $readyUrl . '"></script>';
    }

    /** O que a varredura achou, para o navegador comparar (só com APP_DEBUG); null = nada a comparar. */
    protected ?array $compare = null;

    /**
     * 3.x (#42 item 1, B17): as chaves do `@oziScripts` sem lista. [] = tudo, que é a resposta para toda dúvida: sem
     * cache, cache velho, algo que a varredura não lê, erro. Com APP_DEBUG também: ali só se compara.
     */
    protected function usedKeys(): array
    {
        if (config('ozi-ui.scripts') !== 'used') return [];
        try {
            if ($this->isDebug()) {
                $file = storage_path('framework/cache/ozi-ui-scan.json');
                $scan = OziScan::load($file);
                if ($scan === null || OziScan::stale($scan) !== null) OziScan::save($scan = (new OziScan())->run($scan), $file);
                if ($scan['all'] === null) $this->compare = array_values($this->expandDeps($scan['keys']));
                return [];
            }
            $cache = OziScan::load();
            if ($cache === null) return [];
            $where = OziScan::stale($cache);
            if ($where !== null) $this->logStale($cache['id'], $where);
            return $where === null && $cache['all'] === null ? $cache['keys'] : [];
        } catch (\Throwable) {
            return [];
        }
    }

    /** Uma vez por cache, não a cada página: o id do cache já avisado fica em storage/. */
    protected function logStale(string $id, string $where): void
    {
        $file = storage_path('framework/cache/ozi-ui-stale');
        if (@file_get_contents($file) === $id || @file_put_contents($file, $id) === false) return;
        logger()->warning('[OZI] ' . sprintf([
            'pt-BR' => '%s mudou depois do ozi:cache: o @oziScripts está carregando todos os plugins. Rode php artisan optimize (ou php artisan ozi:cache) no fim do deploy.',
            'es'    => '%s cambió después de ozi:cache: @oziScripts está cargando todos los plugins. Ejecute php artisan optimize (o php artisan ozi:cache) al final del deploy.',
        ][$this->locale] ?? '%s changed after ozi:cache: @oziScripts is loading every plugin. Run php artisan optimize (or php artisan ozi:cache) at the end of the deploy.', $where));
    }

    /**
     * Dicionários a emitir, dado o conjunto de scripts já resolvido.
     *
     * Só entra o lang de plugin que está de fato sendo carregado — @oziScripts(['auth'])
     * não deve puxar o dicionário do select. O 'shared' é global e entra sempre.
     * Arquivo ausente em disco é ignorado (locale sem tradução publicada).
     *
     * A existência é conferida nas DUAS origens, como no ozi:check: a cópia
     * publicada (public/{base_path}) e o próprio pacote (rota-fallback). Até a
     * 2.6.1 só a publicada era olhada, então quem instalou só com
     * `composer require` (o modo recomendado desde a 2.1.0) não recebia nenhum
     * dicionário e todo _t() caía no fallback embutido.
     *
     * @param  array<int,string>  $scriptPaths  paths já resolvidos por resolveKeys()
     * @return array<int,string>
     */
    protected function resolveLangs(array $scriptPaths): array
    {
        $files     = [];
        $published = public_path(trim((string) config('ozi-ui.base_path', 'plugins/ozi-ui'), '/'));
        $package   = __DIR__ . '/../public/plugins/ozi-ui';

        foreach ($this->availableLangs as $key => $template) {
            if ($key !== 'shared') {
                $script = $this->availableScripts[$key] ?? null;

                if ($script === null || !in_array($script, $scriptPaths, true)) {
                    continue;
                }
            }

            $file = str_replace('{lang}', $this->locale, $template);

            if (is_file($published . '/' . $file) || is_file($package . '/' . $file) || $this->isSatelliteFile($file)) {
                $files[] = $file;
            }
        }

        return $files;
    }

    /**
     * Traduz as chaves pedidas em caminhos de arquivo.
     *
     * Expande grupos, completa as dependências declaradas ($scriptDeps) e emite
     * na ORDEM CANÔNICA de $available — que espelha o `_allPlugins` do ozi-conf,
     * a mesma ordem que o ozi-assets.js usa no boot. A ordem em que o dev escreveu
     * as chaves não define mais a ordem das tags: `['editor', 'editor-sanitize']`
     * e `['editor-sanitize', 'editor']` emitem o mesmo HTML, com o módulo antes
     * do componente nos dois casos.
     */
    protected function resolveKeys(array $available, array $only, bool $withDeps = false): array
    {
        if (empty($only)) {
            return array_values($available);
        }

        $keys = [];

        foreach ($only as $key) {
            $key = strtolower(trim($key));

            if (isset($this->groups[$key])) {
                $groupKeys = $this->groups[$key];

                if (empty($groupKeys)) {
                    return array_values($available);
                }

                foreach ($groupKeys as $gk) {
                    $keys[] = $gk;
                }

                continue;
            }

            if (isset($this->renamedKeys[$key])) {
                $this->renamedUsed[$key] = $this->renamedKeys[$key];
                $key = $this->renamedKeys[$key];
            }

            if (!isset($available[$key]) && !in_array($key, $this->knownKeys(), true)) {
                $this->unknownKeys[$key] = true;   // OZI-W002 (ver unknownKeysWarning)
                continue;
            }

            $keys[] = $key;
        }

        if ($withDeps) {
            $keys = $this->expandDeps($keys);
        }

        $keys   = array_unique($keys);
        $result = [];

        // Ordem canônica: percorre $available, não $keys.
        foreach ($available as $key => $file) {
            if (in_array($key, $keys, true)) {
                $result[] = $file;
            }
        }

        return $result;
    }

    /**
     * Completa a lista com as dependências declaradas, em profundidade.
     *
     * Só acrescenta chaves — nunca remove, nunca reordena (a ordem final é
     * responsabilidade do resolveKeys). Uma dependência cíclica no mapa não
     * trava: cada chave é visitada uma única vez.
     *
     * @param  array<int,string>  $keys
     * @return array<int,string>
     */
    protected function expandDeps(array $keys): array
    {
        $seen  = [];
        $queue = $keys;

        while ($queue !== []) {
            $key = array_shift($queue);

            if (isset($seen[$key])) {
                continue;
            }

            $seen[$key] = true;

            foreach ($this->scriptDeps[$key] ?? [] as $dep) {
                if (!isset($seen[$dep])) {
                    $queue[] = $dep;
                }
            }
        }

        return array_keys($seen);
    }

    protected function url(string $file): string
    {
        return $this->base . $file . '?v=' . ($this->satelliteOf($file) !== null
            ? $this->satelliteVersions[$this->satelliteOf($file)]
            : $this->version);
    }

    /** Nome do satélite dono de `satellites/<nome>/…`, ou null (arquivo do core). */
    protected function satelliteOf(string $file): ?string
    {
        if (!str_starts_with($file, 'satellites/')) return null;
        $name = explode('/', $file)[1] ?? '';
        return isset($this->satelliteVersions[$name]) ? $name : null;
    }

    /** O arquivo `satellites/<nome>/…` existe na pasta do satélite (ou na cópia publicada, conferida antes)? */
    protected function isSatelliteFile(string $file): bool
    {
        $name = $this->satelliteOf($file);
        if ($name === null) return false;
        $root = OziSatellites::roots()[$name] ?? null;
        return $root !== null && is_file($root . '/' . substr($file, strlen('satellites/' . $name . '/')));
    }

    /**
     * ` data-ozi-satellites='…'` para o boot: por satélite, o pacote, a versão (texto), a base dos arquivos e as
     * entradas no formato do _pluginMap (caminhos relativos à base). Vazio sem satélite.
     */
    protected function satellitesAttr(): string
    {
        if ($this->satellites === []) return '';
        $out = [];
        foreach ($this->satellites as $name => $s) {
            $out[$name] = [
                'package' => $s['package'],
                'version' => $s['version'],
                // versão mínima do core (B63): o navegador compara com o OZI.version e avisa
                'core'    => $s['core'],
                // o ?v= dos arquivos do satélite: o _themeCss usa o mesmo no CSS por tema
                'cache'   => $this->satelliteVersions[$name] ?? null,
                'base'    => $this->base . 'satellites/' . $name . '/',
                'plugins' => $s['plugins'],
            ];
        }
        $json = json_encode($out, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
        return ' data-ozi-satellites="' . htmlspecialchars((string) $json, ENT_QUOTES) . '"';
    }

    /** Satélites que entraram nas listas: nome => { package, version, core, plugins }. Para o ozi:check e testes. */
    public function getSatellites(): array
    {
        return $this->satellites;
    }

    /** ?v= dos assets: versão da tag ou, num branch, branch + hash do commit (3.x, #56; OziVersion). */
    protected function resolveVersion(): string
    {
        return OziVersion::cacheKey();
    }

    /** Toda chave aceita por @oziScripts ou @oziStyles (arquivo ou grupo). */
    public function knownKeys(): array
    {
        return array_values(array_unique(array_merge(
            array_keys($this->availableScripts),
            array_keys($this->availableStyles),
            array_keys($this->groups)
        )));
    }

    /**
     * Para uma chave que não existe: a chave certa, se der para adivinhar. Ordem: nome que
     * parece certo (alias), prefixo `ozi-` sobrando, plural, distância de edição <= 2.
     */
    public function suggestKey(string $key): ?string
    {
        $key   = strtolower(trim($key));
        $known = $this->knownKeys();

        if (isset($this->keyAliases[$key])) {
            return $this->keyAliases[$key];
        }

        foreach (['ozi-', 'ozi_'] as $prefix) {
            if (str_starts_with($key, $prefix)) {
                $rest = substr($key, strlen($prefix));
                if (in_array($rest, $known, true)) return $rest;
                if (isset($this->keyAliases[$rest])) return $this->keyAliases[$rest];
            }
        }

        if (str_ends_with($key, 's') && in_array(substr($key, 0, -1), $known, true)) {
            return substr($key, 0, -1);
        }

        $best = null;
        $bestDistance = 3;
        foreach ($known as $candidate) {
            $distance = levenshtein($key, $candidate);
            // chave curta não ganha sugestão aleatória ('x' está a 2 letras de 'md')
            if ($distance < $bestDistance && $distance < strlen($key)) {
                $bestDistance = $distance;
                $best = $candidate;
            }
        }

        return $best;
    }

    /** Uma mensagem por chave desconhecida da última chamada (vazio = nenhuma). */
    public function unknownKeyMessages(string $directive): array
    {
        $t = self::W002_TEXT[$this->locale] ?? self::W002_TEXT['en'];
        $messages = [];

        foreach (array_keys($this->unknownKeys) as $key) {
            $message = sprintf($t['unknown'], $key, $directive);

            if (isset($this->movedKeys[$key])) {
                $m = $this->movedKeys[$key];
                $message .= ' ' . sprintf($t['moved'], $m['since'], $m['package'], $m['package']);
            } elseif (isset($this->removedKeys[$key])) {
                $message .= ' ' . sprintf($t['removed'], $this->removedKeys[$key]);
            } elseif (($suggestion = $this->suggestKey((string) $key)) !== null) {
                $message .= ' ' . sprintf($t['suggest'], $suggestion);
            }

            $messages[] = '[OZI] ' . $message . ' ' . sprintf($t['more'], 'https://oziui.com/docs/warnings#ozi-w002');
        }

        foreach ($this->renamedUsed as $old => $new) {
            $messages[] = '[OZI] ' . sprintf($t['renamed'], $old, $directive, $new);
        }

        return $messages;
    }

    /**
     * O aviso OZI-W002 da última chamada. Com APP_DEBUG: comentário HTML + console.warn (o resto
     * da página não muda). Sem APP_DEBUG: só Log::warning, e nada vai para o HTML.
     */
    protected function unknownKeysWarning(string $directive, bool $withSatellites = false): string
    {
        $messages = $this->unknownKeyMessages($directive);
        // 3.x: problema de descritor de satélite sai uma vez por página, no @oziScripts
        if ($withSatellites) {
            foreach (OziSatellites::problemMessages($this->locale) as $m) $messages[] = '[OZI] ' . $m;
        }
        if ($messages === []) return '';

        if (!$this->isDebug()) {
            if (function_exists('logger')) {
                foreach ($messages as $message) logger()->warning($message);
            }
            return '';
        }

        $html = '';
        foreach ($messages as $message) {
            // "--" fecharia o comentário antes da hora
            $html .= '<!-- ' . str_replace('--', '- -', htmlspecialchars($message, ENT_QUOTES)) . ' -->' . "\n";
        }
        $flags = JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES;
        $html .= '<script>' . implode('', array_map(
            fn ($message) => 'console.warn(' . json_encode($message, $flags) . ');',
            $messages
        )) . '</script>' . "\n";

        return $html;
    }

    protected function isDebug(): bool
    {
        return function_exists('config') && (bool) config('app.debug');
    }

    /** Exposto para verificação cruzada com o _pluginMap (php artisan ozi:check). Só o core: sem os satélites. */
    public function getAvailableScripts(): array
    {
        return $this->core['scripts'];
    }

    /** Exposto para verificação cruzada com o _pluginMap (php artisan ozi:check). Só o core: sem os satélites. */
    public function getAvailableStyles(): array
    {
        return $this->core['styles'];
    }

    /**
     * Primeira dependência circular do mapa chave => deps, como caminho (['a', 'b', 'a']), ou null (B61).
     *
     * @internal ozi:check e OziSatellites
     */
    public static function depsCycle(array $map): ?array
    {
        $done = [];
        $walk = function (string $key, array $path) use (&$walk, &$done, $map): ?array {
            $at = array_search($key, $path, true);
            if ($at !== false) return [...array_slice($path, $at), $key];
            if (isset($done[$key])) return null;
            foreach ($map[$key] ?? [] as $dep) {
                if ($cycle = $walk((string) $dep, [...$path, $key])) return $cycle;
            }
            $done[$key] = true;
            return null;
        };
        foreach (array_keys($map) as $key) {
            if ($cycle = $walk((string) $key, [])) return $cycle;
        }
        return null;
    }

    /** Exposto para verificação cruzada com o `deps:` do _pluginMap (php artisan ozi:check). Só o core. */
    public function getScriptDeps(): array
    {
        return $this->core['deps'];
    }

    /**
     * Chaves de script que um `@oziScripts($only)` carrega, com grupos e dependências (2.12.0,
     * `ozi:check --lint`). `null` = carrega todos (lista vazia ou o grupo `full`). Chave
     * desconhecida é ignorada aqui (o OZI-W002 já a aponta) e não toca no estado do aviso.
     *
     * @param  array<int,string>  $only
     * @return array<int,string>|null
     */
    public function scriptKeysFor(array $only): ?array
    {
        return $this->keysFor($only, $this->availableScripts);
    }

    /** O mesmo para o @oziStyles: quem é só CSS (badge, card) não passa pelo @oziScripts. */
    public function styleKeysFor(array $only): ?array
    {
        return $this->keysFor($only, $this->availableStyles);
    }

    /** @return array<int,string>|null */
    private function keysFor(array $only, array $available): ?array
    {
        if (empty($only)) {
            return null;
        }

        $keys = [];
        foreach ($only as $key) {
            $key = strtolower(trim((string) $key));
            if (isset($this->groups[$key])) {
                if (empty($this->groups[$key])) {
                    return null;
                }
                foreach ($this->groups[$key] as $gk) {
                    $keys[] = $gk;
                }
                continue;
            }
            // alias ('markdown', 'password-rules') NÃO carrega nada no @oziScripts: aqui também não
            if (isset($available[$key])) {
                $keys[] = $key;
            }
        }

        return $this->expandDeps(array_values(array_unique($keys)));
    }

    public function setBase(string $base): static
    {
        $this->base = rtrim($base, '/') . '/';
        return $this;
    }

    public function setVersion(string $version): static
    {
        $this->version = $version;
        return $this;
    }
}