<?php

namespace OziUI\Core\Tests;

use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\File;
use OziUI\Core\OziAssets;
use OziUI\Core\OziSatellites;
use OziUI\Core\OziVersion;

/**
 * Porta interna dos satélites (3.x, #63 item 3; ozi-ui-docs/v3/desenho/porta-satelites.md), lado PHP.
 * Satélite de mentira: tests/aceites/_satelite-sonda (o mesmo do aceite-satelite-porta.html).
 */
class OziSatellitesTest extends TestCase
{
    private const SONDA = __DIR__ . '/aceites/_satelite-sonda/ozi-satellite.json';
    private const JS    = 'satellites/sonda/js/ozi-sonda.js';
    private const LOAD  = 'modules/ozi-load/js/ozi-load.js';

    /** @var array<int,string> pastas temporárias de descritores quebrados */
    private array $tmp = [];

    protected function setUp(): void
    {
        OziSatellites::reset();
        // o satélite registra no register() do provider dele, antes do boot do core (rota e publish)
        OziSatellites::register(self::SONDA);
        parent::setUp();
        OziVersion::fakePackage('ozi-ui/sonda', 'v1.0.0', 'abc1234def5678');
    }

    protected function tearDown(): void
    {
        OziSatellites::reset();
        foreach ($this->tmp as $dir) $this->rmrf($dir);
        foreach ($this->cleanup as $fn) $fn();
        parent::tearDown();
    }

    /** Como o pluginPaths() do TestCase, mas com qualquer ?v= (o do satélite é o dele, não o "T" do core). */
    private function paths(string $html): array
    {
        return array_values(array_filter(
            array_keys($this->emitted($html)),
            fn (string $p) => !str_starts_with($p, 'core/') && !str_contains($p, '/lang/')
        ));
    }

    /** Paths emitidos com o ?v= de cada um: [path => v]. */
    private function emitted(string $html): array
    {
        preg_match_all('#(?:src|href)="/p/([^"?]+)\?v=([^"]+)"#', $html, $m);
        return array_combine($m[1], $m[2]);
    }

    // ── @oziScripts / @oziStyles ─────────────────────────────────────

    public function test_satellite_key_loads_with_core_deps_first_and_its_own_version(): void
    {
        $out   = $this->emitted($this->assets()->scripts(['sonda']));
        $paths = array_keys($out);

        $this->assertContains(self::JS, $paths);
        $this->assertContains(self::LOAD, $paths);
        $this->assertLessThan(array_search(self::JS, $paths), array_search(self::LOAD, $paths), 'deps do descritor antes');
        $this->assertSame('1.0.0', $out[self::JS], 'o satélite usa a versão dele no ?v=');
        $this->assertSame('T', $out[self::LOAD], 'o core segue com a dele');
        $this->assertContains('satellites/sonda/lang/pt-BR.js', $paths, 'dicionário do satélite (locale do app)');
    }

    public function test_full_list_puts_satellites_after_core_plugins_and_before_integrations(): void
    {
        $paths = $this->paths($this->assets()->scripts());
        $sat   = array_search(self::JS, $paths);

        $this->assertNotFalse($sat);
        $this->assertGreaterThan(array_search('behaviors/ozi-toggle/js/ozi-toggle.js', $paths), $sat);
        $this->assertLessThan(array_search('integrations/plugins/ozi-search.plugin.js', $paths), $sat);
        $this->assertLessThan(array_search('integrations/adapters/ozi-livewire.adapter.js', $paths), $sat);
    }

    public function test_satellite_enters_only_the_groups_it_declares_and_that_exist(): void
    {
        $this->assertContains(self::JS, $this->paths($this->assets()->scripts(['livewire'])));
        $this->assertNotContains(self::JS, $this->paths($this->assets()->scripts(['forms'])));
    }

    public function test_styles_bring_the_satellite_css(): void
    {
        $this->assertArrayHasKey('satellites/sonda/css/ozi-sonda.css', $this->emitted($this->assets()->styles(['sonda'])));
    }

    public function test_boot_tag_carries_the_satellite_entries(): void
    {
        $html = $this->assets()->scripts(['sonda']);
        $this->assertSame(1, preg_match('#<script src="/p/core/ozi-assets-boot\.js\?v=T"[^>]* data-ozi-satellites="([^"]+)"#', $html, $m));
        $data = json_decode(html_entity_decode($m[1], ENT_QUOTES), true);

        $this->assertSame('ozi-ui/sonda', $data['sonda']['package']);
        $this->assertSame('1.0.0', $data['sonda']['version']);
        $this->assertSame('/p/satellites/sonda/', $data['sonda']['base']);
        $this->assertSame('3.0', $data['sonda']['core'], 'B63: a versão mínima do core vai para o navegador');
        $this->assertSame(['load'], $data['sonda']['plugins']['sonda']['deps']);
        $this->assertSame('js/ozi-sonda.js', $data['sonda']['plugins']['sonda']['js']);
        $this->assertSame('svg/', $data['sonda']['plugins']['sonda']['icons']);
    }

    /** Entrada `themes` (CSS por tema, ozi-device/audio 1.0): só arquivos de dentro do satélite e nomes válidos. */
    public function test_themes_entry_keeps_valid_files_and_warns_the_rest(): void
    {
        OziSatellites::reset();
        config(['app.debug' => true]);
        $file = $this->descriptor([
            'format'  => 1,
            'package' => 'ozi-ui/tem',
            'plugins' => ['tem' => ['js' => 'js/x.js', 'themes' => [
                'default'    => 'css/t.css',
                'bootstrap5' => 'css/falta.css',
                'tailwind'   => '../fora.css',
                'Mau Nome'   => 'css/t.css',
            ]]],
        ]);
        file_put_contents(dirname($file) . '/public/css/t.css', '/* t */');
        OziSatellites::register($file);

        $this->assertSame(['default' => 'css/t.css'], OziSatellites::all()['tem']['plugins']['tem']['themes']);

        $html = $this->assets()->scripts(['tem']);
        $text = $this->inPtBr($html);
        $this->assertStringContainsString('"themes.bootstrap5" aponta "css/falta.css"', $text);
        $this->assertStringContainsString('"themes.tailwind" aponta "../fora.css"', $text);
        $this->assertStringContainsString('"themes.Mau Nome"', $text);

        $this->assertSame(1, preg_match('# data-ozi-satellites="([^"]+)"#', $html, $m));
        $data = json_decode(html_entity_decode($m[1], ENT_QUOTES), true);
        $this->assertSame(['default' => 'css/t.css'], $data['tem']['plugins']['tem']['themes'], 'o JS recebe o mapa (o _themeCss põe o do tema ativo)');
    }

    public function test_branch_install_shows_branch_and_hash(): void
    {
        OziVersion::fakePackage('ozi-ui/sonda', '1.x-dev', 'abc1234def5678');
        $out = $this->emitted($this->assets()->scripts(['sonda']));
        $this->assertSame('1.x-dev.abc1234', $out[self::JS]);
        $this->assertSame('1.x-dev (abc1234)', OziVersion::labelOf('ozi-ui/sonda'));
        // o boot leva o rótulo (inspect) e o ?v= (o _themeCss põe o mesmo no CSS por tema)
        $this->assertSame(1, preg_match('# data-ozi-satellites="([^"]+)"#', $this->assets()->scripts(['sonda']), $m));
        $data = json_decode(html_entity_decode($m[1], ENT_QUOTES), true);
        $this->assertSame('1.x-dev (abc1234)', $data['sonda']['version']);
        $this->assertSame('1.x-dev.abc1234', $data['sonda']['cache']);
        $this->assertSame('dev', OziVersion::cacheKeyOf('ozi-ui/nao-instalado'));
    }

    public function test_core_lists_for_ozi_check_do_not_include_satellites(): void
    {
        $assets = $this->assets();
        $this->assertArrayNotHasKey('sonda', $assets->getAvailableScripts());
        $this->assertArrayNotHasKey('sonda', $assets->getAvailableStyles());
        $this->assertArrayHasKey('sonda', $assets->getSatellites());
        $this->assertContains('sonda', $assets->knownKeys());
    }

    public function test_without_register_the_key_is_unknown(): void
    {
        OziSatellites::reset();
        config(['app.debug' => true]);
        $html = $this->assets()->scripts(['sonda']);

        $this->assertNotContains(self::JS, $this->paths($html));
        $this->assertStringContainsString("OZI-W002 chave desconhecida 'sonda'", $this->inPtBr($html));
        $this->assertStringNotContainsString('data-ozi-satellites', $html);
    }

    // ── rota-fallback ────────────────────────────────────────────────

    public function test_route_serves_satellite_files(): void
    {
        $js = $this->get('/plugins/ozi-ui/satellites/sonda/js/ozi-sonda.js')->assertOk();
        $this->assertStringStartsWith('text/javascript', $js->headers->get('Content-Type'));
        $this->get('/plugins/ozi-ui/satellites/sonda/svg/icons.json')->assertOk();
        $this->get('/plugins/ozi-ui/satellites/sonda/ozi-sonda.manifest.json')->assertOk();
    }

    public function test_route_does_not_leave_the_satellite_folder(): void
    {
        $this->get('/plugins/ozi-ui/satellites/sonda/../ozi-satellite.json')->assertNotFound();
        $this->get('/plugins/ozi-ui/satellites/sonda/%2e%2e/ozi-satellite.json')->assertNotFound();
        $this->get('/plugins/ozi-ui/satellites/outro/js/ozi-sonda.js')->assertNotFound();
        $this->get('/plugins/ozi-ui/ozi.js')->assertOk();   // o core segue servido
    }

    // ── descritor quebrado: aviso, nunca exceção ─────────────────────

    public function test_broken_descriptors_warn_and_the_page_goes_on(): void
    {
        OziSatellites::reset();
        config(['app.debug' => true]);

        OziSatellites::register('/nao/existe/ozi-satellite.json');
        OziSatellites::register($this->descriptor(['format' => 1, 'package' => 'acme/x', 'plugins' => ['x' => ['js' => 'js/x.js']]]));
        OziSatellites::register($this->descriptor(['format' => 2, 'package' => 'ozi-ui/f2', 'plugins' => []]));
        $sem  = OziSatellites::register($this->descriptor(['format' => 1, 'package' => 'ozi-ui/semjs', 'plugins' => ['semjs' => ['js' => 'js/nao.js']]]));
        $bom  = OziSatellites::register($this->descriptor([
            'format'  => 1,
            'package' => 'ozi-ui/bom',
            'plugins' => [
                'select' => ['js' => 'js/x.js'],                          // chave do core
                'bom'    => ['js' => 'js/x.js', 'deps' => ['load', 'naoexiste'], 'css' => 'css/falta.css'],
            ],
            'groups'  => ['inventado' => ['bom']],
        ]));

        $this->assertNull($sem, 'sem o JS, o plugin cai e o satélite (sem plugin) fica de fora');
        $this->assertSame('bom', $bom);

        $html = $this->assets()->scripts(['bom', 'select']);
        $text = $this->inPtBr($html);

        $this->assertStringContainsString('descritor de satélite não encontrado', $text);
        $this->assertStringContainsString('a porta só aceita pacotes ozi-ui/<nome>', $text);
        $this->assertStringContainsString('"format" 2', $text);
        $this->assertStringContainsString('"js" aponta "js/nao.js"', $text);
        $this->assertStringContainsString('"css" aponta "css/falta.css"', $text);
        $this->assertStringContainsString('a chave "select" já existe no core', $text);
        $this->assertStringContainsString('dependência "naoexiste" desconhecida', $text);
        $this->assertStringContainsString('o grupo "inventado" não existe no core', $text);

        $paths = $this->paths($html);
        $this->assertContains('satellites/bom/js/x.js', $paths);
        $this->assertContains('components/ozi-select/js/ozi-select.js', $paths, 'a chave do core continua a do core');
        $this->assertNotContains('satellites/bom/css/falta.css', $paths);
        $this->assertStringEndsWith('ozi-assets-ready.js?v=T"></script>', $html, 'a página segue');
    }

    public function test_broken_descriptor_only_logs_in_production(): void
    {
        OziSatellites::reset();
        config(['app.debug' => false]);
        OziSatellites::register('/nao/existe/ozi-satellite.json');

        $html = $this->assets()->scripts();
        $this->assertStringNotContainsString('OZI-W002', $html);
    }

    // ── origens da porta (#73): lista fechada, ozi-ui e ozi-device; nome final único no conjunto ──

    public function test_ozi_device_package_enters_with_its_own_version(): void
    {
        $name = OziSatellites::register($this->descriptor([
            'format' => 1, 'package' => 'ozi-device/x', 'plugins' => ['x' => ['deps' => ['load'], 'js' => 'js/x.js']],
        ]));
        OziVersion::fakePackage('ozi-device/x', 'v0.4.0', 'fed9876abc');

        $this->assertSame('x', $name);
        $this->assertSame([], OziSatellites::problemMessages('pt-BR'));
        $this->assertSame('ozi-device/x', OziSatellites::all()['x']['package']);

        $emitted = $this->emitted($this->assets()->scripts(['x']));
        $this->assertArrayHasKey('satellites/x/js/x.js', $emitted);
        $this->assertStringContainsString('0.4.0', $emitted['satellites/x/js/x.js']);
    }

    public function test_the_list_of_origins_is_closed_and_core_is_reserved(): void
    {
        foreach (['acme/x', 'ozi-devices/x', 'xozi-device/x', 'ozi-device/', 'ozi-device/a/b', 'ozi-ui/core', 'ozi-device/core'] as $package) {
            $name = OziSatellites::register($this->descriptor([
                'format' => 1, 'package' => $package, 'plugins' => ['x' => ['js' => 'js/x.js']],
            ]));
            $this->assertNull($name, $package);
        }
        $this->assertSame(['sonda'], array_keys(OziSatellites::all()));
        $this->assertStringContainsString('ozi-ui/<nome> e ozi-device/<nome>', OziSatellites::problemMessages('pt-BR')[0]);
    }

    public function test_same_final_name_from_another_origin_keeps_the_first_and_warns(): void
    {
        $name = OziSatellites::register($this->descriptor([
            'format' => 1, 'package' => 'ozi-device/sonda', 'plugins' => ['x' => ['js' => 'js/x.js']],
        ]));

        $this->assertNull($name);
        $this->assertSame('ozi-ui/sonda', OziSatellites::all()['sonda']['package']);
        foreach (['pt-BR', 'en', 'es'] as $locale) {
            $text = implode("\n", OziSatellites::problemMessages($locale));
            $this->assertStringContainsString('"ozi-device/sonda"', $text, $locale);
            $this->assertStringContainsString('"ozi-ui/sonda"', $text, $locale);
        }
    }

    public function test_registering_the_same_descriptor_twice_is_a_no_op(): void
    {
        $this->assertSame('sonda', OziSatellites::register(self::SONDA));
        $this->assertCount(1, OziSatellites::all());
        $this->assertSame([], OziSatellites::problemMessages('pt-BR'));
    }

    // ── apoio ────────────────────────────────────────────────────────

    /** O texto do aviso no idioma do app: o teste força pt-BR. */
    private function inPtBr(string $html): string
    {
        return html_entity_decode($html, ENT_QUOTES);
    }

    // ── ozi:check / ozi:upgrade (P5) ─────────────────────────────────

    public function test_ozi_check_shows_the_satellite_line(): void
    {
        $this->app->setLocale('pt_BR');
        Artisan::call('ozi:check');
        $out = Artisan::output();

        $this->assertStringContainsString('ozi-ui/sonda 1.0.0 · satélite: sonda', $out);
        $this->assertStringNotContainsString('OZI-W002', $out, 'descritor bom: nenhum aviso');
    }

    public function test_ozi_check_lists_descriptor_problems_as_w002(): void
    {
        OziSatellites::register($this->descriptor([
            'format' => 1, 'package' => 'ozi-ui/quebrado',
            'plugins' => ['quebrado' => ['js' => 'js/x.js', 'deps' => ['nao-existe']]],
        ]));
        $this->app->forgetInstance(OziAssets::class);
        $this->app->setLocale('pt_BR');

        $exit = Artisan::call('ozi:check', ['--lint' => true]);
        $out  = Artisan::output();

        $this->assertMatchesRegularExpression('/OZI-W002 .*ozi-ui\/quebrado.*nao-existe/', $out);
        $this->assertSame(1, $exit, 'com --lint, problema de descritor é achado');
    }

    public function test_lint_knows_the_satellite_attributes_from_its_manifest(): void
    {
        $this->app->setLocale('pt_BR');
        $this->writeView("@oziScripts(['sonda'])\n<div data-ozi-sonda=\"a\" data-ozi-sonda-label=\"b\" data-ozi-sonda-labl=\"c\"></div>\n");

        Artisan::call('ozi:check', ['--lint' => true]);
        $out = Artisan::output();

        $this->assertStringNotContainsString("desconhecido 'data-ozi-sonda'", $out);
        $this->assertStringNotContainsString("desconhecido 'data-ozi-sonda-label'", $out);
        $this->assertStringContainsString("desconhecido 'data-ozi-sonda-labl' — você quis dizer 'data-ozi-sonda-label'?", $out,
            'o manifesto do satélite também dá as sugestões');
        $this->assertStringContainsString('--lint: 1 achado(s)', $out);
    }

    public function test_lint_says_which_key_loads_the_satellite(): void
    {
        $this->app->setLocale('pt_BR');
        $this->writeView("@oziScripts(['load'])\n<div data-ozi-sonda=\"a\"></div>\n");

        Artisan::call('ozi:check', ['--lint' => true]);

        $this->assertStringContainsString("plugin 'sonda' usado e nenhum @oziScripts das views o carrega — acrescente 'sonda'", Artisan::output());
    }

    public function test_lint_moved_prefix_without_the_satellite_says_install(): void
    {
        OziSatellites::reset();
        $this->app->forgetInstance(OziAssets::class);
        $this->app->setLocale('pt_BR');
        $this->registry(['prefix' => 'data-ozi-sonda', 'package' => 'ozi-ui/sonda', 'since' => '3.0']);
        $this->writeView("@oziScripts\n<div data-ozi-sonda=\"a\"></div>\n");

        Artisan::call('ozi:check', ['--lint' => true]);
        $out = Artisan::output();

        $this->assertStringContainsString("'data-ozi-sonda' é do pacote ozi-ui/sonda (saiu do core na 3.0): instale com composer require ozi-ui/sonda", $out);
        $this->assertStringNotContainsString("desconhecido 'data-ozi-sonda'", $out);
    }

    public function test_lint_moved_prefix_with_the_satellite_is_a_normal_attribute(): void
    {
        $this->app->setLocale('pt_BR');
        $this->registry(['prefix' => 'data-ozi-sonda', 'package' => 'ozi-ui/sonda', 'since' => '3.0']);
        $this->writeView("@oziScripts\n<div data-ozi-sonda=\"a\" data-ozi-sonda-nada=\"b\"></div>\n");

        Artisan::call('ozi:check', ['--lint' => true]);
        $out = Artisan::output();

        $this->assertStringNotContainsString('composer require', $out);
        $this->assertStringContainsString("desconhecido 'data-ozi-sonda-nada'", $out, 'instalado, o nome errado volta a ser W001 comum');
    }

    public function test_ozi_upgrade_shows_the_satellite_line(): void
    {
        $this->app->setLocale('pt_BR');
        Artisan::call('ozi:upgrade', ['--dry-run' => true, '--no-lint' => true]);

        $this->assertStringContainsString('Satélite: ozi-ui/sonda 1.0.0', Artisan::output());
    }

    public function test_invalid_minimum_core_is_reported_and_the_satellite_stays(): void
    {
        foreach (['^3.0', '3', '3.0.0', 3.0, ''] as $core) {
            OziSatellites::reset();
            $name = OziSatellites::register($this->descriptor([
                'format' => 1, 'package' => 'ozi-ui/x', 'core' => $core, 'plugins' => ['x' => ['js' => 'js/x.js']],
            ]));
            $this->assertSame('x', $name, json_encode($core));
            $this->assertNull(OziSatellites::all()['x']['core']);
            $msg = OziSatellites::problemMessages('pt-BR');
            $this->assertCount(1, $msg, json_encode($core));
            $this->assertStringContainsString('"core" ' . json_encode($core) . ' inválido', $msg[0]);
        }
    }

    public function test_circular_dependency_between_satellite_plugins_is_reported(): void
    {
        OziSatellites::reset();
        OziSatellites::register($this->descriptor([
            'format' => 1, 'package' => 'ozi-ui/x',
            'plugins' => ['x' => ['deps' => ['load', 'y'], 'js' => 'js/x.js'], 'y' => ['deps' => ['x'], 'js' => 'js/x.js']],
        ]));
        $msg = OziSatellites::problemMessages('pt-BR');
        $this->assertCount(1, $msg);
        $this->assertStringContainsString('dependência circular entre os plugins dele: x → y → x', $msg[0]);
        Artisan::call('ozi:check');
        $this->assertStringContainsString('x → y → x', Artisan::output(), 'o ozi:check mostra (e reprova com --lint, como todo W002)');
    }

    public function test_minimum_core_is_optional(): void
    {
        OziSatellites::reset();
        OziSatellites::register($this->descriptor([
            'format' => 1, 'package' => 'ozi-ui/x', 'plugins' => ['x' => ['js' => 'js/x.js']],
        ]));
        $this->assertNull(OziSatellites::all()['x']['core']);
        $this->assertSame([], OziSatellites::problemMessages('pt-BR'));
    }

    /** View de teste em resources/views/ozi-sat-fixture. */
    private function writeView(string $src): void
    {
        File::ensureDirectoryExists(resource_path('views/ozi-sat-fixture'));
        file_put_contents(resource_path('views/ozi-sat-fixture/v.blade.php'), $src);
        $this->cleanup[] = fn () => File::deleteDirectory(resource_path('views/ozi-sat-fixture'));
    }

    /**
     * Registro do core com uma linha a mais no movedPrefixes, posto na origem "publicada" (que o check lê
     * antes da do pacote). Só apaga o que criou.
     */
    private function registry(array $moved): void
    {
        $reg = json_decode((string) file_get_contents(__DIR__ . '/../public/plugins/ozi-ui/core/ozi-attrs.json'), true);
        $reg['movedPrefixes'][] = $moved;
        $file = public_path('plugins/ozi-ui/core/ozi-attrs.json');
        $this->assertFileDoesNotExist($file, 'o app de teste não pode ter cópia publicada');
        $made = !is_dir(public_path('plugins'));
        File::ensureDirectoryExists(dirname($file));
        file_put_contents($file, json_encode($reg));
        $this->cleanup[] = function () use ($file, $made) {
            File::delete($file);
            if ($made) File::deleteDirectory(public_path('plugins'));
        };
    }

    /** @var array<int,callable> */
    private array $cleanup = [];

    protected function assets(): OziAssets
    {
        app()->setLocale('pt_BR');
        return parent::assets();
    }

    private function descriptor(array $data): string
    {
        $dir = sys_get_temp_dir() . '/ozi-sat-' . bin2hex(random_bytes(4));
        mkdir($dir . '/public/js', 0777, true);
        mkdir($dir . '/public/css', 0777, true);
        file_put_contents($dir . '/public/js/x.js', '//');
        file_put_contents($dir . '/ozi-satellite.json', json_encode($data));
        $this->tmp[] = $dir;
        return $dir . '/ozi-satellite.json';
    }

    private function rmrf(string $dir): void
    {
        if (!is_dir($dir)) return;
        foreach (new \RecursiveIteratorIterator(new \RecursiveDirectoryIterator($dir, \FilesystemIterator::SKIP_DOTS), \RecursiveIteratorIterator::CHILD_FIRST) as $f) {
            $f->isDir() ? rmdir($f->getPathname()) : unlink($f->getPathname());
        }
        rmdir($dir);
    }
}
