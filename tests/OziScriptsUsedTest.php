<?php

namespace OziUI\Core\Tests;

use Illuminate\Support\Facades\Blade;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Log;
use OziUI\Core\OziScan;

/** 3.x (#42 item 1, B17): o `@oziScripts` sem lista, com config('ozi-ui.scripts') = 'used'. */
class OziScriptsUsedTest extends TestCase
{
    private string $view;

    protected function setUp(): void
    {
        parent::setUp();
        $this->view = resource_path('views/ozi-used-fixture.blade.php');
        file_put_contents($this->view, '<div data-ozi-toggle="#x"></div>');
        config(['ozi-ui.scripts' => 'used', 'app.debug' => false]);
        $this->app->setLocale('pt_BR');
        $this->clean();
    }

    protected function tearDown(): void
    {
        $this->clean();
        File::delete([$this->view, resource_path('views/ozi-used-fixture2.blade.php')]);
        parent::tearDown();
    }

    private function clean(): void
    {
        File::delete([OziScan::path(), storage_path('framework/cache/ozi-ui-stale'), storage_path('framework/cache/ozi-ui-scan.json')]);
    }

    private function paths(array $only = []): array
    {
        return $this->pluginPaths($this->assets()->scripts($only));
    }

    private function all(): array
    {
        return array_values($this->assets()->getAvailableScripts());
    }

    public function test_loads_only_what_the_app_uses(): void
    {
        OziScan::save((new OziScan())->run());
        $paths = $this->paths();
        $this->assertContains('behaviors/ozi-toggle/js/ozi-toggle.js', $paths);
        $this->assertContains('modules/ozi-notify/js/ozi-notify.js', $paths);
        $this->assertContains('modules/ozi-validate/js/ozi-validate.js', $paths, 'as dependências entram junto');
        $this->assertNotContains('components/ozi-editor/js/ozi-editor.js', $paths);
        $this->assertSame(array_values(array_intersect($this->all(), $paths)), $paths, 'na ordem de sempre');
        $this->assertStringNotContainsString('data-ozi-used', $this->assets()->scripts());
    }

    public function test_everything_without_a_cache_or_with_the_option_off(): void
    {
        $this->assertSame($this->all(), $this->paths(), 'sem cache');
        OziScan::save((new OziScan())->run());
        config(['ozi-ui.scripts' => 'all']);
        $this->assertSame($this->all(), $this->paths(), "'scripts' => 'all'");
        config(['ozi-ui.scripts' => 'used']);
        $this->assertSame($this->all(), $this->paths(['full']));
    }

    /** Ligado por padrão no beta; a decisão final sai antes da 3.0.0 (#42 item 1). */
    public function test_used_is_the_default(): void
    {
        $this->assertSame('used', (require __DIR__ . '/../config/ozi-ui.php')['scripts']);
    }

    public function test_a_list_in_the_view_wins(): void
    {
        OziScan::save((new OziScan())->run());
        $this->assertSame(['components/ozi-check/js/ozi-check.js'], $this->paths(['check']));
    }

    public function test_doubt_loads_everything(): void
    {
        file_put_contents($this->view, '<div data-ozi-{{ $x }}>');
        OziScan::save((new OziScan())->run());
        $this->assertSame($this->all(), $this->paths());
    }

    /** Uma vez por cache, e diz o que fazer. */
    public function test_stale_cache_loads_everything_and_logs_once(): void
    {
        Log::spy();
        OziScan::save((new OziScan())->run());
        file_put_contents($this->view, '<div data-ozi-toggle="#outro"></div>');

        for ($i = 0; $i < 3; $i++) $this->assertSame($this->all(), $this->paths());
        Log::shouldHaveReceived('warning')->once()->withArgs(fn ($m) => str_contains($m, 'ozi-used-fixture.blade.php') && str_contains($m, 'php artisan optimize'));

        // cache novo que envelhece de novo: outro aviso
        OziScan::save((new OziScan())->run());
        file_put_contents($this->view, '<div></div>');
        $this->paths();
        $this->paths();
        Log::shouldHaveReceived('warning')->twice();
    }

    /** APP_DEBUG: carrega tudo, ignora o cache e manda a lista para o navegador comparar. */
    public function test_debug_loads_everything_and_sends_the_list(): void
    {
        config(['app.debug' => true]);
        $html = $this->assets()->scripts();
        $this->assertSame($this->all(), $this->pluginPaths($html));
        $this->assertSame(1, preg_match('/ data-ozi-used="([^"]+)"/', $html, $m));
        $used = json_decode(html_entity_decode($m[1]), true);
        $this->assertContains('toggle', $used);
        $this->assertContains('validate', $used, 'com as dependências');
        $this->assertNotContains('editor', $used);

        // a próxima página já vê a view nova
        file_put_contents(resource_path('views/ozi-used-fixture2.blade.php'), '<div data-ozi-editor-html>');
        $this->assertStringContainsString('&quot;editor&quot;', $this->assets()->scripts());

        // com dúvida, em produção carregaria tudo: não há o que comparar
        file_put_contents($this->view, '<div data-ozi-{{ $x }}>');
        $this->assertStringNotContainsString('data-ozi-used', $this->assets()->scripts());
        $this->assertStringNotContainsString('data-ozi-used', $this->assets()->scripts(['select']));
        config(['ozi-ui.scripts' => 'all']);
        $this->assertStringNotContainsString('data-ozi-used', $this->assets()->scripts());
    }

    /** Valor errado no config: carrega tudo. */
    public function test_unknown_value_loads_everything(): void
    {
        OziScan::save((new OziScan())->run());
        config(['ozi-ui.scripts' => 'usado']);
        $this->assertSame($this->all(), $this->paths());
    }
}
