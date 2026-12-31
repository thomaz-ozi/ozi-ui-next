<?php

namespace OziUI\Core\Tests;

use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\File;

/**
 * `php artisan ozi:check --lint` (2.12.0, N7): atributos data-ozi-* / data-zld-* das views contra
 * o registro dos manifestos (OZI-W001) e plugins usados que nenhum @oziScripts carrega (OZI-W003).
 */
class OziCheckLintTest extends TestCase
{
    private string $views;

    protected function setUp(): void
    {
        parent::setUp();
        $this->app->setLocale('pt_BR'); // as asserções conferem o texto em português (2.12.1: o comando fala no idioma do app)
        $this->views = resource_path('views/ozi-lint-fixture');
        File::deleteDirectory($this->views);
        File::ensureDirectoryExists($this->views);
    }

    protected function tearDown(): void
    {
        File::deleteDirectory($this->views);
        File::deleteDirectory(app_path('OziLintFixture'));
        File::delete(resource_path('js/ozi-lint-fixture.js'));
        parent::tearDown();
    }

    /** 3.x (#45 L16/L19/L20, OZI-W005): nomes da 2.x do ozi-load que o PHP/JS do app lê ou devolve. */
    public function test_app_code_with_old_load_names(): void
    {
        File::ensureDirectoryExists(app_path('OziLintFixture'));
        file_put_contents(app_path('OziLintFixture/Controller.php'), implode("\n", [
            '<?php',
            "if (\$request->header('X-ZLD') || \$request->hasHeader('x-zld')) {",      // 2: duas
            "    \$rows = \$request->input('zldJson', []);",                            // 3
            "    return ['actions' => [['type' => 'zld-load', 'payload' => []]]];",   // 4
            '}',
            "\$ajax = isset(\$_SERVER['HTTP_X_ZLD']);",                                  // 6
            "// não são nomes antigos: X-ZLD-Trace, \$zldJsonExtra, 'data-zld-url', 'load'",
        ]) . "\n");
        File::ensureDirectoryExists(resource_path('js'));
        file_put_contents(resource_path('js/ozi-lint-fixture.js'), "fetch(u, { headers: { 'X-ZLD': 'true' } });\n");
        $this->writeView('layout', "@oziScripts(['load'])\n");

        [$exit, $out] = $this->lint();

        $this->assertSame(1, $exit, $out);
        $this->assertStringContainsString("OZI-W005 app/OziLintFixture/Controller.php:2 X-ZLD mudou para X-OZI-Load na 3.0 — o ozi-load não manda mais o X-ZLD", $out);
        $this->assertStringContainsString("Controller.php:3 zldJson mudou para ozi_json na 3.0 — durante a migração, oziConf({ modules: { load: { legacyNames: true } } })", $out);
        $this->assertStringContainsString("Controller.php:4 'zld-load' mudou para 'load' na 3.0 (o nome antigo ainda funciona", $out);
        $this->assertStringContainsString('Controller.php:6 HTTP_X_ZLD mudou para HTTP_X_OZI_LOAD', $out);
        $this->assertStringContainsString('resources/js/ozi-lint-fixture.js:1 X-ZLD mudou para X-OZI-Load', $out);
        $this->assertStringNotContainsString('OZI-W005 app/OziLintFixture/Controller.php:7', $out);
        $this->assertSame(5, substr_count($out, 'OZI-W005'), $out);   // linha 2 tem duas leituras: um achado por linha
        $this->assertStringContainsString('--lint: 5 achado(s) nas views e no código do app.', $out);
        // só aponta: o código do app fica como estava
        $this->assertStringContainsString("header('X-ZLD')", (string) file_get_contents(app_path('OziLintFixture/Controller.php')));
    }

    /** 3.x (B13): badge e card são só CSS: quem os carrega é o @oziStyles. */
    public function test_badge_and_card_need_the_styles(): void
    {
        $this->writeView('layout', "@oziStyles(['select'])\n<x-ozi-badge>1</x-ozi-badge>\n<div data-ozi-card class=\"x\"></div>\n@oziScripts(['select'])\n");
        [$exit, $out] = $this->lint();
        $this->assertSame(1, $exit, $out);
        $this->assertStringContainsString("layout.blade.php:2 'badge' usado e nenhum @oziStyles das views o carrega", $out);
        $this->assertStringContainsString("layout.blade.php:3 'card' usado e nenhum @oziStyles", $out);
        $this->assertStringNotContainsString("plugin 'badge'", $out);

        foreach (["@oziStyles(['select', 'badge', 'card'])", '@oziStyles'] as $ok) {
            $this->writeView('layout', $ok . "\n<x-ozi-badge>1</x-ozi-badge>\n<x-ozi-card />\n@oziScripts(['select'])\n");
            [, $out] = $this->lint();
            $this->assertStringNotContainsString('OZI-W003', $out, $ok);
        }
    }

    /** 3.0 (B2/B3, #58, OZI-W005): o ozi-core e os nomes da v0 saíram do pacote. */
    public function test_app_code_with_removed_v1_entry_point(): void
    {
        $this->writeView('layout', implode("\n", [
            '<link rel="stylesheet" href="/plugins/ozi-ui/core/ozi-core.css">',       // 1
            '<script src="/plugins/ozi-ui/core/ozi-core.js?v=1"></script>',           // 2
            "<script>oziCore('/ozi-ui/'); window.OziFrameworks.rescan();</script>",   // 3: duas
            '{{-- não são nomes antigos: OziCoreServiceProvider, meu-ozi-core.js, oziCoreX --}}',
            "@oziScripts(['load'])",
        ]) . "\n");

        [$exit, $out] = $this->lint();

        $this->assertSame(1, $exit, $out);
        $this->assertStringContainsString(':1 ozi-core.css mudou para @oziStyles na 3.0 — saiu do pacote', $out);
        $this->assertStringContainsString(':2 ozi-core.js mudou para ozi.js na 3.0 — saiu do pacote', $out);
        $this->assertStringContainsString(':3 oziCore mudou para oziConf / OZI na 3.0', $out);
        $this->assertStringContainsString(':3 OziFrameworks mudou para OZI.integrations na 3.0', $out);
        $this->assertSame(4, substr_count($out, 'OZI-W005'), $out);
    }

    public function test_app_code_clean_says_ok(): void
    {
        $this->writeView('layout', "@oziScripts(['load'])\n");

        [$exit, $out] = $this->lint();

        $this->assertSame(0, $exit, $out);
        $this->assertStringContainsString('--lint: código do app sem nomes da 2.x (', $out);
    }

    /** 3.x (#47 C9 e autor 09/12, OZI-W005): ozi:check-change e o detail.query do ozi:search-filtered. */
    public function test_app_code_with_old_check_search_names(): void
    {
        File::ensureDirectoryExists(resource_path('js'));
        file_put_contents(resource_path('js/ozi-lint-fixture.js'), implode("\n", [
            "document.addEventListener('ozi:check-change', e => salvar(e.detail.name));",   // 1
            "busca.addEventListener('ozi:search-filtered', e => contar(e.detail.query));",  // 2
            "// não são: e.detail.queryText, ozi:check-changed-ish, ozi:change",
        ]) . "\n");
        // detail.query sem o ozi:search-filtered no arquivo é outra coisa (não aponta)
        File::ensureDirectoryExists(app_path('OziLintFixture'));
        file_put_contents(app_path('OziLintFixture/Outro.js'), "const q = evt.detail.query;\n");
        $this->writeView('layout', "@oziScripts(['check', 'search'])\n"
            . "<div x-on:ozi:check-change=\"\$wire.set('ok', true)\"></div>\n");

        [$exit, $out] = $this->lint();

        $this->assertSame(1, $exit, $out);
        $this->assertStringContainsString('resources/js/ozi-lint-fixture.js:1 ozi:check-change mudou para ozi:change na 3.0 — o ozi-check não emite mais o nome antigo', $out);
        $this->assertStringContainsString('resources/js/ozi-lint-fixture.js:2 detail.query mudou para detail.value na 3.0 — o ozi:search-filtered não traz mais o query', $out);
        $this->assertStringContainsString('ozi-lint-fixture/layout.blade.php:2 ozi:check-change mudou para ozi:change', $out);
        $this->assertStringNotContainsString('ozi-lint-fixture.js:3', $out);
        $this->assertStringNotContainsString('Outro.js', $out);
        $this->assertSame(3, substr_count($out, 'OZI-W005'), $out);
    }

    private function writeView(string $name, string $src): void
    {
        file_put_contents($this->views . '/' . $name . '.blade.php', $src);
    }

    /** @return array{0:int,1:string} */
    private function lint(bool $lint = true): array
    {
        // Artisan::call: o texto sai em várias linhas e com tags de cor removidas no output
        $exit = Artisan::call('ozi:check', $lint ? ['--lint' => true] : []);
        return [$exit, Artisan::output()];
    }

    public function test_clean_views_pass(): void
    {
        $this->writeView('layout', "<body>\n@oziScripts(['select', 'editor-md', 'livewire'])\n</body>\n");
        $this->writeView('form', implode("\n", [
            '<div data-ozi-select="uf" data-ozi-select-value-placeholder="Estado"',
            '     data-ozi-livewire-model="uf" data-ozi-required="true"></div>',
            '<textarea data-ozi-editor-md="texto"></textarea>',
            '<button data-ozi-load-url="/salvar" data-ozi-load-form-busy>Salvar</button>',
        ]) . "\n");

        [$exit, $out] = $this->lint();

        $this->assertSame(0, $exit, $out);
        $this->assertStringContainsString('--lint: atributos data-ozi-* e plugins carregados nas views OK', $out);
        $this->assertStringNotContainsString('OZI-W001', $out);
        $this->assertStringNotContainsString('OZI-W003', $out);
    }

    public function test_unknown_attribute_with_suggestion_fails(): void
    {
        $this->writeView('layout', "@oziScripts(['select'])\n");
        $this->writeView('form', "<div\n  data-ozi-select=\"uf\" data-ozi-select-multple=\"true\"></div>\n");

        [$exit, $out] = $this->lint();

        $this->assertSame(1, $exit, $out);
        $this->assertStringContainsString(
            "OZI-W001 resources/views/ozi-lint-fixture/form.blade.php:2 atributo desconhecido 'data-ozi-select-multple' — você quis dizer 'data-ozi-select-multiple'?",
            $out
        );
        $this->assertStringContainsString('--lint: 1 achado(s) nas views e no código do app.', $out);
        // o resumo não pode dizer "Tudo certo!" quando o comando termina com código 1
        $this->assertStringNotContainsString('Tudo certo!', $out);
        $this->assertStringContainsString('Instalação OK', $out);
    }

    public function test_without_lint_the_attribute_check_does_not_run(): void
    {
        $this->writeView('form', "<div data-ozi-select-placehlder=\"x\"></div>\n");

        [$exit, $out] = $this->lint(false);

        $this->assertSame(0, $exit, $out);
        $this->assertStringNotContainsString('OZI-W001', $out);
    }

    public function test_removed_and_renamed_attributes_say_so(): void
    {
        $this->writeView('layout', "@oziScripts()\n");
        $this->writeView('form', implode("\n", [
            '<div data-ozi-audio="recorder" data-ozi-audio-preview="true"></div>',
            '<input type="checkbox" data-ozi-check-all="g">',
            '<button data-ozi-copy="x">copiar</button>',
        ]) . "\n");

        [, $out] = $this->lint();

        // 3.x (#63): sem o satélite ozi-device/audio, data-ozi-audio-* diz qual pacote instalar; o que já tinha saído
        // antes (data-ozi-audio-preview, 2.2) fica com a dica de "saiu", como o aviso do navegador
        $this->assertStringContainsString("'data-ozi-audio' é do pacote ozi-device/audio (saiu do core na 3.0): instale com composer require ozi-device/audio", $out);
        $this->assertStringContainsString("'data-ozi-audio-preview' — ele saiu na 2.2", $out);
        $this->assertStringNotContainsString("'data-ozi-audio-preview' é do pacote", $out);
        $this->assertStringContainsString("'data-ozi-check-all' — você quis dizer 'data-ozi-check-group'?", $out);
        $this->assertStringContainsString("'data-ozi-copy' — saiu na 2.0 (receitas Alpine)", $out);
    }

    /** 3.x (#35 L1): data-zld-* foi renomeado para data-ozi-load-*; o lint aponta o nome novo e confere o novo. */
    public function test_zld_names_point_to_ozi_load(): void
    {
        $this->writeView('layout', "@oziScripts(['load'])\n");
        $this->writeView('form', "<button data-zld-url=\"/a\">ok</button>\n<button data-ozi-load-url=\"/b\" data-ozi-load-destny-id=\"d\">ok</button>\n");

        [$exit, $out] = $this->lint();

        $this->assertSame(1, $exit, $out);
        $this->assertStringContainsString("form.blade.php:1 'data-zld-url' foi renomeado para 'data-ozi-load-url' na 3.0", $out);
        $this->assertStringContainsString("atributo desconhecido 'data-ozi-load-destny-id' — você quis dizer 'data-ozi-load-destiny-id'?", $out);
        $this->assertStringNotContainsString('OZI-W003', $out);
    }

    public function test_plugin_not_loaded(): void
    {
        $this->writeView('layout', "@oziScripts(['select'])\n");
        $this->writeView('form', implode("\n", [
            '<div data-ozi-select="uf"></div>',
            '<textarea data-ozi-editor-html="corpo"></textarea>',
            '<div data-ozi-select="b" data-ozi-livewire-model="b"></div>',
        ]) . "\n");

        [$exit, $out] = $this->lint();

        $this->assertSame(1, $exit, $out);
        $this->assertStringContainsString(
            "OZI-W003 resources/views/ozi-lint-fixture/form.blade.php:2 plugin 'editor' usado e nenhum @oziScripts das views o carrega — acrescente 'editor'",
            $out
        );
        $this->assertStringContainsString("plugin 'livewire-adapter' usado e nenhum @oziScripts das views o carrega — acrescente o grupo 'livewire'", $out);
        $this->assertStringNotContainsString("plugin 'select'", $out);
    }

    public function test_dependencies_and_groups_count_as_loaded(): void
    {
        // select puxa loaddata/validate; o grupo forms traz autocomplete
        $this->writeView('layout', "@oziScripts(['select', 'forms'])\n");
        $this->writeView('form', implode("\n", [
            '<button data-ozi-load-url="/a">ok</button>',
            '<input data-ozi-validate="cpf">',
            '<input data-ozi-autocomplete="cidade">',
        ]) . "\n");

        [$exit, $out] = $this->lint();

        $this->assertSame(0, $exit, $out);
    }

    public function test_scripts_without_list_load_everything(): void
    {
        $this->writeView('layout', "@oziScripts\n");
        $this->writeView('form', "<textarea data-ozi-editor-html=\"x\"></textarea>\n<div data-ozi-select=\"uf\"></div>\n");

        [$exit, $out] = $this->lint();

        $this->assertSame(0, $exit, $out);
        $this->assertStringNotContainsString('OZI-W003', $out);
    }

    public function test_no_ozi_scripts_skips_the_loaded_check(): void
    {
        $this->writeView('form', "<div data-ozi-select=\"uf\"></div>\n");

        [$exit, $out] = $this->lint();

        $this->assertSame(0, $exit, $out);
        $this->assertStringContainsString('nenhum @oziScripts nas views', $out);
    }

    public function test_js_strings_and_blade_built_names_are_not_attributes(): void
    {
        $this->writeView('layout', "@oziScripts(['select'])\n");
        $this->writeView('form', implode("\n", [
            "<script>document.querySelector('[data-ozi-selcet]'); el.getAttribute('data-ozi-nada');</script>",
            '<div data-ozi-select-{{ $campo }}="x" data-ozi-{{ $p }}="y"></div>',
        ]) . "\n");

        [$exit, $out] = $this->lint();

        $this->assertSame(0, $exit, $out);
        $this->assertStringNotContainsString('OZI-W001', $out);
    }

    public function test_unknown_scripts_key_also_fails_with_lint(): void
    {
        $this->writeView('layout', "@oziScripts(['ozi-validate'])\n");

        [$exit, $out] = $this->lint();

        $this->assertSame(1, $exit, $out);
        $this->assertStringContainsString('OZI-W002', $out);
    }

    /**
     * 3.0: sem submit-mode, o ozi-select envia só o valor (na 2.x ia também o cidade_label). O app que lê o rótulo deixa de
     * recebê-lo sem erro nenhum. É um "verifique": o nome pode ser outra coisa, então não muda o código de saída.
     */
    public function test_app_code_reading_the_label_of_a_select(): void
    {
        $this->writeView('layout', "@oziScripts(['select'])\n");
        $this->writeView('form', implode("\n", [
            '<div class="x" title="a > b"',
            '     data-ozi-select="cidade"></div>',
            '<x-ozi-select name="uf" :options="$ufs->all()" />',
            '<div data-ozi-select="k" data-ozi-select-submit-name="bairro"></div>',
            '<div data-ozi-select="pais" data-ozi-select-submit-mode="value-label"></div>',
            '<x-ozi-select name="cor" submit-mode="value" :options="[]" />',
            '<div data-ozi-select="rua" data-ozi-select-submit-extra="subLabel"></div>',
            '<div data-ozi-select="{{ $campo }}"></div>',
            '{{-- <div data-ozi-select="velho"></div> --}}',
        ]) . "\n");
        File::ensureDirectoryExists(app_path('OziLintFixture'));
        file_put_contents(app_path('OziLintFixture/Controller.php'), implode("\n", [
            '<?php',
            "\$a = \$request->input('cidade_label');",                             // 2: avisa
            '$b = $request->uf_subLabel;',                                         // 3: avisa
            "\$c = [\$r['pais_label'], \$r['cor_label'], \$r['rua_subLabel']];",   // 4: quem escolheu o modo não é avisado
            "\$d = [\$r['cidade_labels'], \$r['minha_cidade_label'], \$r['velho_label'], \$r['cidade']];",   // 5: outros nomes
            "\$e = \$r['rua_label'];",                                            // 6: avisa (o extra pede só o subLabel)
        ]) . "\n");
        File::ensureDirectoryExists(resource_path('js'));
        file_put_contents(resource_path('js/ozi-lint-fixture.js'), "form.elements['bairro_label'].value;\n");

        [$exit, $out] = $this->lint();

        $this->assertSame(0, $exit, $out);
        $this->assertStringContainsString("Verifique app/OziLintFixture/Controller.php:2 'cidade_label'", $out);
        $this->assertStringContainsString('resources/views/ozi-lint-fixture/form.blade.php:1', $out);
        $this->assertStringContainsString("Controller.php:3 'uf_subLabel'", $out);
        $this->assertStringContainsString("Controller.php:6 'rua_label'", $out);
        $this->assertStringContainsString("resources/js/ozi-lint-fixture.js:1 'bairro_label'", $out);
        $this->assertSame(4, substr_count($out, 'Verifique '), $out);

        // o padrão do site inteiro também resolve
        file_put_contents(resource_path('js/ozi-lint-fixture.js'), "oziConf({ components: { select: { 'submit-mode': 'value-label' } } });\n");
        $this->assertStringNotContainsString('Verifique ', $this->lint()[1]);
    }

    /**
     * Ensaio do beta: app da 2.x com cópia em public/, logo depois do composer. A cópia velha dizia que os atributos que
     * mudaram na 3.0 estavam OK, e a comparação com ela dava dezenas de "deriva". Vale o pacote, e o passo é o ozi:upgrade.
     */
    public function test_published_copy_of_another_version_is_not_used(): void
    {
        $this->writeView('layout', "@oziScripts(['load'])\n<button data-zld-url=\"/x\">vai</button>\n");
        $copy = public_path('plugins/ozi-ui');
        File::copyDirectory(__DIR__ . '/../public/plugins/ozi-ui', $copy);
        try {
            [, $same] = $this->lint();
            $this->assertStringNotContainsString('é de outra versão', $same, 'cópia igual ao pacote: sem aviso');

            file_put_contents($copy . '/ozi.js', preg_replace("/version:\\s*'[^']+'/", "version: '2.2.0'", file_get_contents($copy . '/ozi.js')));
            file_put_contents($copy . '/core/ozi-attrs.json', json_encode(['known' => [], 'zld' => ['known' => ['data-zld-url']]]));
            file_put_contents($copy . '/core/ozi-conf.js', "var _pluginMap = {\n 'velho': { js: 'modules/velho.js' }\n};\n");
            [$exit, $out] = $this->lint();
        } finally {
            File::deleteDirectory(public_path('plugins'));
        }

        $this->assertSame(1, $exit, $out);
        $this->assertStringContainsString('A cópia em public/plugins/ozi-ui é de outra versão', $out);
        $this->assertStringContainsString('php artisan ozi:upgrade', $out);
        $this->assertStringContainsString("'data-zld-url' foi renomeado para 'data-ozi-load-url'", $out, 'o lint usa o registro do pacote');
        $this->assertStringNotContainsString('deriva', str_replace('sem deriva', '', $out));
        // o --force traria também o config, por cima do que o app mudou
        $this->assertStringNotContainsString('vendor:publish --tag=ozi-ui --force', $out);
    }

    /** 3.x (#40 B25): a presença liga em todo campo; o OZI-W004 ("vazio é ambíguo", 2.13.1) saiu. */
    public function test_empty_required_is_no_longer_flagged(): void
    {
        $this->writeView('layout', "@oziScripts(['select', 'editor'])\n");
        $this->writeView('form', implode("\n", [
            '<input name="a" data-ozi-required="">',
            '<div data-ozi-select="uf" data-ozi-required></div>',
            '<input name="b" data-ozi-required>',
        ]) . "\n");

        [$exit, $out] = $this->lint();

        $this->assertSame(0, $exit, $out);
        $this->assertStringNotContainsString('OZI-W004', $out);
    }
}
