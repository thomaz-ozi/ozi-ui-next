<?php

namespace OziUI\Core\Tests;

use OziUI\Core\OziAssets;
use OziUI\Core\OziVersion;

class OziAssetsTest extends TestCase
{
    private const VALIDATE  = 'modules/ozi-validate/js/ozi-validate.js';
    private const SANITIZE  = 'modules/ozi-editor-sanitize/js/ozi-editor-sanitize.js';
    private const EDITOR    = 'components/ozi-editor/js/ozi-editor.js';
    private const SELECT    = 'components/ozi-select/js/ozi-select.js';
    private const LOADDATA  = 'modules/ozi-load/js/ozi-load.js';             // 3.x: ozi-loaddata → ozi-load
    private const COLLECTOR = 'modules/ozi-load/js/ozi-load-collector.js';   // 3.x L13: pelo deps
    private const ACTIONS   = 'modules/ozi-actions/js/ozi-actions.js';
    private const SUGGEST   = 'modules/ozi-suggest/js/ozi-suggest.js';

    // ── deps: (2.6.0) ────────────────────────────────────────────────

    public function test_editor_pulls_its_deps_before_itself(): void
    {
        $paths = $this->pluginPaths($this->assets()->scripts(['editor']));

        $this->assertContains(self::VALIDATE, $paths);
        $this->assertContains(self::SANITIZE, $paths);
        $this->assertLessThan(array_search(self::EDITOR, $paths), array_search(self::SANITIZE, $paths));
        $this->assertLessThan(array_search(self::EDITOR, $paths), array_search(self::VALIDATE, $paths));
    }

    /**
     * 3.x (#52 E8): table e image do editor são módulos. A chave traz o editor antes; sem ela, o editor
     * sozinho não emite os módulos (ele os pede na hora, quando a toolbar declara a ferramenta).
     */
    public function test_editor_tool_modules_come_after_the_editor_and_only_when_asked(): void
    {
        $table = 'components/ozi-editor/js/ozi-editor-table.js';
        $image = 'components/ozi-editor/js/ozi-editor-image.js';

        $paths = $this->pluginPaths($this->assets()->scripts(['editor-image', 'editor-table']));
        $this->assertContains(self::EDITOR, $paths);
        $this->assertLessThan(array_search($table, $paths), array_search(self::EDITOR, $paths));
        $this->assertLessThan(array_search($image, $paths), array_search(self::EDITOR, $paths));

        $only = $this->pluginPaths($this->assets()->scripts(['editor']));
        $this->assertNotContains($table, $only);
        $this->assertNotContains($image, $only);
    }

    public function test_deps_are_resolved_transitively(): void
    {
        // select → loaddata → actions (actions não é dep direta do select)
        $paths = $this->pluginPaths($this->assets()->scripts(['select']));

        foreach ([self::LOADDATA, self::COLLECTOR, self::SUGGEST, self::VALIDATE, self::ACTIONS, self::SELECT] as $path) {
            $this->assertContains($path, $paths);
        }
    }

    /** 3.x (#48 S17): o transporte da busca do suggest é o ozi-load, que vem antes dele. */
    public function test_suggest_pulls_load_before_itself(): void
    {
        $paths = $this->pluginPaths($this->assets()->scripts(['suggest']));

        $this->assertContains(self::LOADDATA, $paths);
        $this->assertContains(self::COLLECTOR, $paths);
        $this->assertLessThan(array_search(self::SUGGEST, $paths), array_search(self::LOADDATA, $paths));
    }

    public function test_key_order_does_not_change_output(): void
    {
        $this->assertSame(
            $this->assets()->scripts(['editor', 'editor-sanitize']),
            $this->assets()->scripts(['editor-sanitize', 'editor'])
        );
    }

    public function test_output_follows_canonical_order(): void
    {
        $paths    = $this->pluginPaths($this->assets()->scripts(['toggle', 'select', 'validate']));
        $expected = array_values(array_filter(
            array_values($this->assets()->getAvailableScripts()),
            fn (string $path) => in_array($path, $paths, true)
        ));

        $this->assertSame($expected, $paths);
    }

    public function test_every_declared_dep_is_a_known_key(): void
    {
        $scripts = $this->assets()->getAvailableScripts();

        foreach ($this->assets()->getScriptDeps() as $key => $deps) {
            $this->assertArrayHasKey($key, $scripts, "deps de chave desconhecida: {$key}");
            foreach ($deps as $dep) {
                $this->assertArrayHasKey($dep, $scripts, "{$key} depende de chave desconhecida: {$dep}");
            }
        }
    }

    // ── grupos e chaves ──────────────────────────────────────────────

    public function test_empty_list_and_full_group_emit_everything(): void
    {
        $all = count($this->assets()->getAvailableScripts());

        $this->assertCount($all, $this->pluginPaths($this->assets()->scripts()));
        $this->assertCount($all, $this->pluginPaths($this->assets()->scripts(['full'])));
    }

    public function test_forms_group_brings_suggest(): void
    {
        $this->assertContains(self::SUGGEST, $this->pluginPaths($this->assets()->scripts(['forms'])));
    }

    public function test_livewire_group_brings_the_components_it_adapts(): void
    {
        $paths = $this->pluginPaths($this->assets()->scripts(['livewire']));

        $this->assertContains('integrations/adapters/ozi-livewire.adapter.js', $paths);
        $this->assertContains(self::SELECT, $paths);
        $this->assertContains(self::EDITOR, $paths);
    }

    /** 3.x (B2): a ponte da v1 e o jQuery saíram; as chaves antigas avisam que saíram e não carregam nada. */
    public function test_v1_bridge_is_gone_and_its_keys_warn(): void
    {
        config(['app.debug' => true]);
        foreach (['shims-v1', 'change-v1-shim', 'check-v1-shim'] as $key) {
            $html = $this->assets()->scripts([$key]);

            $this->assertSame([], $this->pluginPaths($html), $key);
            $this->assertStringContainsString('OZI-W002', $html, $key);
            $this->assertStringContainsString('3.0', $html, $key);
        }

        $root = dirname(__DIR__) . '/public/plugins/ozi-ui';
        $this->assertSame([], glob($root . '/core/jquery*'));
        $this->assertSame([], glob($root . '/integrations/adapters/*.shim.js'));
    }

    public function test_keys_are_trimmed_and_case_insensitive(): void
    {
        $this->assertContains(self::SELECT, $this->pluginPaths($this->assets()->scripts(['  Select '])));
    }

    public function test_unknown_key_emits_no_plugin(): void
    {
        $html = $this->assets()->scripts(['does-not-exist']);

        $this->assertSame([], $this->pluginPaths($html));
        $this->assertStringContainsString('core/ozi-conf.js', $html, 'o boot do core sai sempre');
    }

    public function test_styles_emit_only_what_was_asked_plus_the_reset(): void
    {
        // 2.11.1: o reset sai sempre, primeiro (igual ao standalone); o resto, só o pedido.
        // Plugin sem dependência: só ele.
        $this->assertSame(
            ['shared/css/ozi-reset.css', 'behaviors/ozi-toggle/css/ozi-toggle.css'],
            $this->pluginPaths($this->assets()->styles(['toggle']))
        );
    }

    /** 3.x (#42 B18): o CSS segue as dependências, como o @oziScripts (o select valida: o CSS do validate vem junto). */
    public function test_styles_follow_the_dependencies(): void
    {
        $this->assertSame(
            // K3 camada 2: load → actions → notify (a ação notify)
            ['shared/css/ozi-reset.css', 'modules/ozi-validate/css/ozi-validate.css', 'modules/ozi-notify/css/ozi-notify.css',
             'modules/ozi-load/css/ozi-load.css', 'components/ozi-select/css/ozi-select.css'],
            $this->pluginPaths($this->assets()->styles(['select']))
        );
    }

    /** 3.x (K4): o ozi-alert é chave do @oziScripts/@oziStyles, sem deps e sem lang próprio (o fechar usa o common.close). */
    public function test_alert_key_emits_its_script_and_style(): void
    {
        $scripts = $this->assets()->scripts(['alert']);

        $this->assertSame(['behaviors/ozi-alert/js/ozi-alert.js'], $this->pluginPaths($scripts));
        $this->assertStringNotContainsString('ozi-alert/lang', $scripts);
        $this->assertStringNotContainsString('OZI-W002', $scripts);
        $this->assertSame(
            ['shared/css/ozi-reset.css', 'behaviors/ozi-alert/css/ozi-alert.css'],
            $this->pluginPaths($this->assets()->styles(['alert']))
        );
    }

    public function test_notify_key_brings_the_module_alone(): void
    {
        // K3 camada 1: sem deps e sem lang próprio (o X usa o common.close do core)
        $scripts = $this->assets()->scripts(['notify']);

        $this->assertSame(['modules/ozi-notify/js/ozi-notify.js'], $this->pluginPaths($scripts));
        $this->assertStringNotContainsString('ozi-notify/lang', $scripts);
        $this->assertStringNotContainsString('OZI-W002', $scripts);
        $this->assertSame(
            ['shared/css/ozi-reset.css', 'modules/ozi-notify/css/ozi-notify.css'],
            $this->pluginPaths($this->assets()->styles(['notify']))
        );
    }

    public function test_actions_key_brings_notify_before_it(): void
    {
        // K3 camada 2: a ação notify (toast = apelido) usa o OZI.modules.notify; o CSS vem junto (styles segue as deps)
        $paths = $this->pluginPaths($this->assets()->scripts(['actions']));
        $notify = 'modules/ozi-notify/js/ozi-notify.js';
        $this->assertContains($notify, $paths);
        $this->assertLessThan(array_search(self::ACTIONS, $paths), array_search($notify, $paths), 'notify antes do actions');
        $this->assertContains('modules/ozi-notify/css/ozi-notify.css', $this->pluginPaths($this->assets()->styles(['actions'])));
        $this->assertContains($notify, $this->pluginPaths($this->assets()->scripts(['load'])), 'o load traz o actions e o notify');
    }

    public function test_time_key_brings_the_engine_and_the_validate(): void
    {
        // K5 camada 1: o campo de hora depende do motor (sem DOM) e do validate (adapter com check)
        $scripts = $this->assets()->scripts(['time']);
        $paths   = $this->pluginPaths($scripts);

        $this->assertContains('modules/ozi-time-engine/js/ozi-time-engine.js', $paths);
        $this->assertContains('modules/ozi-validate/js/ozi-validate.js', $paths);
        $this->assertContains('components/ozi-time/js/ozi-time.js', $paths);
        $this->assertLessThan(
            array_search('components/ozi-time/js/ozi-time.js', $paths, true),
            array_search('modules/ozi-time-engine/js/ozi-time-engine.js', $paths, true),
            'o motor vem antes do campo'
        );
        $this->assertStringContainsString('components/ozi-time/lang/', $scripts);
        $this->assertStringNotContainsString('OZI-W002', $scripts);
        $this->assertContains('components/ozi-time/css/ozi-time.css', $this->pluginPaths($this->assets()->styles(['time'])));
    }

    public function test_modal_and_sidebar_keys_bring_the_layer_engine(): void
    {
        $paths = $this->pluginPaths($this->assets()->scripts(['modal', 'sidebar']));
        $this->assertSame(
            ['modules/ozi-layer/js/ozi-layer.js', 'components/ozi-modal/js/ozi-modal.js', 'components/ozi-sidebar/js/ozi-sidebar.js'],
            array_values(array_slice($paths, -3))
        );
        // K1 camada 2: o conteúdo por URL vem pelo ozi-load, que chega antes do motor
        $this->assertContains(self::LOADDATA, $paths);
        $this->assertLessThan(array_search('modules/ozi-layer/js/ozi-layer.js', $paths), array_search(self::LOADDATA, $paths));
        $this->assertSame(
            ['shared/css/ozi-reset.css', 'modules/ozi-validate/css/ozi-validate.css', 'modules/ozi-notify/css/ozi-notify.css',
             'modules/ozi-load/css/ozi-load.css', 'modules/ozi-layer/css/ozi-layer.css', 'components/ozi-sidebar/css/ozi-sidebar.css'],
            $this->pluginPaths($this->assets()->styles(['sidebar']))
        );
    }

    public function test_reset_is_not_duplicated_when_asked(): void
    {
        $paths = $this->pluginPaths($this->assets()->styles(['reset', 'toggle']));

        $this->assertSame(['shared/css/ozi-reset.css', 'behaviors/ozi-toggle/css/ozi-toggle.css'], $paths);
    }

    public function test_reset_comes_alone_when_every_key_is_unknown(): void
    {
        $this->assertSame(
            ['shared/css/ozi-reset.css'],
            $this->pluginPaths($this->assets()->styles(['ozi-nada']))
        );
    }

    // ── versão e base ────────────────────────────────────────────────

    /** 3.x (#56): sem "version" no composer.json, o ?v= vem da tag instalada (InstalledVersions). */
    public function test_cache_busting_uses_the_installed_release(): void
    {
        OziVersion::fake('v3.0.0-alpha.1', 'b18d7ba397584bf0b905a30254bea2363da503ee');

        $this->assertStringContainsString('ozi-select.js?v=3.0.0-alpha.1', (new OziAssets())->scripts(['select']));
    }

    /** Num branch (3.x-dev) o ?v= leva o commit: muda a cada commit instalado, não fica preso em "dev". */
    public function test_cache_busting_on_a_development_branch_carries_the_commit(): void
    {
        OziVersion::fake('3.x-dev', 'b18d7ba397584bf0b905a30254bea2363da503ee');

        $this->assertStringContainsString('ozi-select.js?v=3.x-dev.b18d7ba', (new OziAssets())->scripts(['select']));
    }

    public function test_cache_busting_without_installed_versions_falls_back_to_dev(): void
    {
        OziVersion::fake(null);

        $this->assertStringContainsString('ozi-select.js?v=dev', (new OziAssets())->scripts(['select']));
    }

    /** Sem fake: o pacote no próprio repositório é a raiz do Composer, num branch; nunca "dev" fixo. */
    public function test_cache_busting_reads_the_real_installed_versions(): void
    {
        $this->assertStringContainsString(
            'ozi-select.js?v=' . OziVersion::cacheKey(),
            (new OziAssets())->scripts(['select'])
        );
        $this->assertNotSame('dev', OziVersion::cacheKey());
    }

    public function test_base_follows_config(): void
    {
        config(['ozi-ui.base_path' => 'assets/ozi']);

        $this->assertStringContainsString('/assets/ozi/core/ozi-conf.js', (new OziAssets())->scripts([]));
    }

    // ── locale ───────────────────────────────────────────────────────

    public function test_locale_is_normalized_from_laravel(): void
    {
        $cases = ['pt_BR' => 'pt-BR', 'pt-br' => 'pt-BR', 'pt-PT' => 'pt-BR', 'es_ES' => 'es', 'en_US' => 'en', 'fr' => 'en'];

        foreach ($cases as $appLocale => $expected) {
            $this->app->setLocale($appLocale);

            $this->assertStringContainsString(
                'data-ozi-locale="' . $expected . '"',
                (new OziAssets())->scripts([]),
                "locale {$appLocale}"
            );
        }
    }

    public function test_dictionaries_are_emitted_without_vendor_publish(): void
    {
        // Modo rota-fallback (só composer require): os dicionários existem no pacote
        // e precisam sair, senão todo _t() cai no fallback embutido.
        $this->app->setLocale('pt_BR');
        $paths = $this->langPaths((new OziAssets())->setBase('/p/')->setVersion('T')->scripts(['select']));

        $this->assertContains('shared/lang/pt-BR.js', $paths);
        $this->assertContains('components/ozi-select/lang/pt-BR.js', $paths);
        $this->assertNotContains('components/ozi-editor/lang/pt-BR.js', $paths, 'só o lang do que foi carregado');
    }

    /** K1 camada 2: o modal traz o dicionário do motor (o erro do conteúdo por URL) e o do load. */
    public function test_modal_brings_the_layer_and_load_dictionaries(): void
    {
        $this->app->setLocale('pt_BR');
        $paths = $this->langPaths((new OziAssets())->setBase('/p/')->setVersion('T')->scripts(['modal']));

        $this->assertContains('modules/ozi-layer/lang/pt-BR.js', $paths);
        $this->assertContains('modules/ozi-load/lang/pt-BR.js', $paths);
    }

    public function test_dictionaries_come_after_the_boot_and_before_the_plugins(): void
    {
        // os arquivos de lang chamam OZI.lang.register(), que só existe depois do boot
        $html = $this->assets()->scripts(['select']);

        $this->assertLessThan(strpos($html, 'shared/lang/'), strpos($html, 'core/ozi-assets-boot.js'));
        $this->assertLessThan(strpos($html, 'components/ozi-select/js/'), strpos($html, 'components/ozi-select/lang/'));
    }

    // ── boot externo ([OZI-11], 2.8.0) ───────────────────────────────

    public function test_the_only_inline_script_is_the_bridge(): void
    {
        // No wire:navigate o navegador executa os inline ANTES dos externos. Qualquer lógica de
        // boot inline roda antes do core existir; só a ponte (OZI + fila do oziConf) pode ser inline.
        $html = $this->assets()->scripts(['select']);

        $this->assertSame(1, substr_count($html, '<script>'), 'um único <script> inline');
        $this->assertStringContainsString('window.__oziConfQueue=[]', $html);
        $this->assertStringNotContainsString('OziConf.init()', $html, 'o boot não é mais inline');
    }

    public function test_boot_runs_after_the_core_and_ready_runs_last(): void
    {
        $html = $this->assets()->scripts(['select']);

        $this->assertLessThan(strpos($html, 'core/ozi-assets-boot.js'), strpos($html, 'core/ozi-hooks.js'));
        $this->assertLessThan(strpos($html, 'components/ozi-select/js/'), strpos($html, 'core/ozi-assets-boot.js'));
        $this->assertLessThan(strpos($html, 'core/ozi-assets-ready.js'), strpos($html, 'components/ozi-select/js/'));
        $this->assertStringEndsWith('/p/core/ozi-assets-ready.js?v=T"></script>', $html);
    }

    public function test_boot_tag_carries_base_and_locale(): void
    {
        $this->app->setLocale('pt_BR');
        $html = (new OziAssets())->setBase('/p/')->setVersion('T')->scripts([]);

        $this->assertStringContainsString(
            '<script src="/p/core/ozi-assets-boot.js?v=T" data-ozi-base="/p/" data-ozi-locale="pt-BR" data-ozi-debug="0"></script>',
            $html
        );
    }

    public function test_unsupported_locale_falls_back_to_english_dictionaries(): void
    {
        $this->app->setLocale('fr');

        $this->assertContains(
            'components/ozi-select/lang/en.js',
            $this->langPaths((new OziAssets())->setBase('/p/')->setVersion('T')->scripts(['select']))
        );
    }
}
