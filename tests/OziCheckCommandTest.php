<?php

namespace OziUI\Core\Tests;

use Illuminate\Support\Facades\File;
use OziUI\Core\OziAssets;

class OziCheckCommandTest extends TestCase
{
    private string $published;

    protected function setUp(): void
    {
        parent::setUp();
        $this->app->setLocale('pt_BR'); // as asserções conferem o texto em português (2.12.1: o comando fala no idioma do app)

        $this->published = public_path('plugins/ozi-ui');
        File::deleteDirectory(public_path('plugins'));
    }

    protected function tearDown(): void
    {
        File::deleteDirectory(public_path('plugins'));

        parent::tearDown();
    }

    public function test_passes_on_a_clean_install(): void
    {
        $this->artisan('ozi:check')->assertSuccessful();
    }

    public function test_fails_when_deps_drift_from_the_plugin_map(): void
    {
        // O ozi:check prefere a cópia publicada: publicar um ozi-conf.js com o
        // deps: do editor esvaziado simula a deriva sem tocar no pacote.
        $conf    = file_get_contents(__DIR__ . '/../public/plugins/ozi-ui/core/ozi-conf.js');
        $drifted = preg_replace("/('editor'\s*:\s*\{\s*deps:\s*)\[[^\]]*\]/", '$1[]', $conf, 1, $count);
        $this->assertSame(1, $count, 'fixture: entrada do editor não encontrada no _pluginMap');

        File::ensureDirectoryExists($this->published . '/core');
        file_put_contents($this->published . '/core/ozi-conf.js', $drifted);

        $this->artisan('ozi:check')
            ->expectsOutputToContain('deriva de deps: editor')
            ->assertFailed();
    }

    public function test_fails_on_a_circular_dependency_and_shows_the_path(): void
    {
        $conf  = file_get_contents(__DIR__ . '/../public/plugins/ozi-ui/core/ozi-conf.js');
        $cycle = preg_replace("/('notify'\s*:\s*\{\s*deps:\s*)\[[^\]]*\]/", "$1['actions']", $conf, 1, $count);
        $this->assertSame(1, $count, 'fixture: entrada do notify não encontrada no _pluginMap');

        File::ensureDirectoryExists($this->published . '/core');
        file_put_contents($this->published . '/core/ozi-conf.js', $cycle);

        $this->artisan('ozi:check')
            ->expectsOutputToContain('dependência circular: ')
            ->assertFailed();
    }

    public function test_deps_cycle_finds_the_path_and_ignores_shared_deps(): void
    {
        $this->assertSame(['b', 'c', 'b'], OziAssets::depsCycle(['a' => ['b'], 'b' => ['c'], 'c' => ['b']]));
        $this->assertSame(['a', 'a'], OziAssets::depsCycle(['a' => ['a']]));
        $this->assertNull(OziAssets::depsCycle(['a' => ['b', 'c'], 'b' => ['d'], 'c' => ['d'], 'd' => []]), 'losango não é ciclo');
    }

    public function test_fails_when_the_plugin_map_declares_a_missing_file(): void
    {
        $conf    = file_get_contents(__DIR__ . '/../public/plugins/ozi-ui/core/ozi-conf.js');
        $drifted = str_replace(
            "'components/ozi-select/js/ozi-select.js'",
            "'components/ozi-select/js/ozi-select-renomeado.js'",
            $conf,
            $count
        );
        $this->assertGreaterThan(0, $count, 'fixture: path do select não encontrado no _pluginMap');

        File::ensureDirectoryExists($this->published . '/core');
        file_put_contents($this->published . '/core/ozi-conf.js', $drifted);

        $this->artisan('ozi:check')->assertFailed();
    }
}
