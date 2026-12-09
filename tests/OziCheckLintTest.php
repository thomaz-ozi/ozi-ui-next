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
        $this->assertStringNotContainsString('Controller.php:7', $out);
        $this->assertSame(5, substr_count($out, 'OZI-W005'), $out);   // linha 2 tem duas leituras: um achado por linha
        $this->assertStringContainsString('--lint: 5 achado(s) nas views e no código do app.', $out);
        // só aponta: o código do app fica como estava
        $this->assertStringContainsString("header('X-ZLD')", (string) file_get_contents(app_path('OziLintFixture/Controller.php')));
    }

    public function test_app_code_clean_says_ok(): void
    {
        $this->writeView('layout', "@oziScripts(['load'])\n");

        [$exit, $out] = $this->lint();

        $this->assertSame(0, $exit, $out);
        $this->assertStringContainsString('--lint: código do app sem nomes da 2.x do ozi-load', $out);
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

        $this->assertStringContainsString("'data-ozi-audio-preview' — ele saiu na 2.2", $out);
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
        $this->writeView('form', "<textarea data-ozi-editor-html=\"x\"></textarea>\n<div data-ozi-audio=\"player\"></div>\n");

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

    /** 2.13.1: data-ozi-required vazio ou sem valor é ambíguo (select/autocomplete: obrigatório; editor/campo: não) */
    public function test_empty_required_is_ambiguous(): void
    {
        $this->writeView('layout', "@oziScripts(['select', 'editor'])\n");
        $this->writeView('form', implode("\n", [
            '<input name="a" data-ozi-required="">',                                   // 1: vazio
            '<div data-ozi-select="uf" data-ozi-required></div>',                     // 2: sem valor
            "<textarea data-ozi-editor-html=\"t\" data-ozi-required=''></textarea>",  // 3: aspas simples
            '<input name="b" data-ozi-required>',                                     // 4: sem valor antes do >
            '<input name="c" data-ozi-required="true" data-ozi-required-message="x">', // ok
            '<input name="d" data-ozi-required = "false">',                           // ok
            '<input name="e" data-ozi-required="{{ $obrigatorio ? \'true\' : \'false\' }}">', // ok
        ]) . "\n");

        [$exit, $out] = $this->lint();

        $this->assertSame(1, $exit, $out);
        foreach ([1, 2, 3, 4] as $n) {
            $this->assertStringContainsString("OZI-W004 resources/views/ozi-lint-fixture/form.blade.php:{$n} data-ozi-required vazio é ambíguo", $out);
        }
        $this->assertSame(4, substr_count($out, 'OZI-W004'), $out);
        $this->assertStringContainsString('--lint: 4 achado(s) nas views e no código do app.', $out);
        $this->assertStringNotContainsString('OZI-W001', $out);
    }
}
