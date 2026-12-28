<?php

namespace OziUI\Core\Tests;

use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Blade;
use OziUI\Core\Commands\OziAgentsCommand;
use OziUI\Core\Livewire\WithOziLayers;
use OziUI\Core\OziAssets;

/**
 * O texto para assistentes de IA (3.x, B13 camada 5): `resources/boost/guidelines/core.blade.php`, usado pelo Laravel
 * Boost e pelo `ozi:agents`. Tudo que ele cita tem de existir, e todo trecho de código tem de montar.
 */
class BoostGuidelineTest extends TestCase
{
    protected function getPackageProviders($app): array
    {
        return [\Livewire\LivewireServiceProvider::class, ...parent::getPackageProviders($app)];
    }

    protected function defineEnvironment($app): void
    {
        $app['config']->set('app.key', 'base64:' . base64_encode(str_repeat('k', 32)));
    }

    private function root(): string
    {
        return dirname(__DIR__);
    }

    /** @return list<string> */
    private function all(string $pattern): array
    {
        preg_match_all($pattern, OziAgentsCommand::text(), $m);
        $this->assertNotEmpty($m[1], $pattern);

        return array_values(array_unique($m[1]));
    }

    /** O Boost renderiza o arquivo como Blade; sem o @verbatim, as diretivas e as tags do texto rodariam. */
    public function test_boost_reads_the_same_text_as_the_command(): void
    {
        $file = file_get_contents($this->root() . '/resources/boost/guidelines/core.blade.php');

        $this->assertSame(OziAgentsCommand::text(), trim(str_replace("\r\n", "\n", Blade::render($file))));
        $this->assertStringNotContainsString('verbatim', OziAgentsCommand::text());
    }

    public function test_it_is_short(): void
    {
        $this->assertLessThan(1300, str_word_count(OziAgentsCommand::text()));
    }

    public function test_every_attribute_exists(): void
    {
        $reg = json_decode((string) file_get_contents($this->root() . '/public/plugins/ozi-ui/core/ozi-attrs.json'), true);
        // "data-ozi-*" é a família inteira; "data-ozi-load-*", o prefixo
        foreach ($this->all('/(data-ozi-[a-z0-9-]*\*?)/') as $name) {
            $found = str_ends_with($name, '*')
                ? array_filter($reg['known'], fn ($k) => str_starts_with($k, rtrim($name, '*')))
                : in_array($name, $reg['known'], true);
            $this->assertNotEmpty($found, "\"{$name}\" não está no registro dos manifestos");
        }
    }

    public function test_every_tag_and_folder_of_examples_exists(): void
    {
        $views = $this->root() . '/resources/views/components/';
        $tags  = $this->all('/<x-(ozi-[a-z-]+)/');
        foreach ($tags as $tag) $this->assertFileExists("{$views}{$tag}.blade.php");
        // e nenhuma tag do pacote ficou de fora
        foreach (glob($views . '*.blade.php') as $file) $this->assertContains(basename($file, '.blade.php'), $tags);

        $folders = $this->all('#`((?:[a-z]+/)(?:[\w-]+(?:\.blade)?\.php)?)`#');
        foreach ($folders as $path) $this->assertFileExists($this->root() . '/examples/' . $path);
        foreach (glob($this->root() . '/examples/[!_]*', GLOB_ONLYDIR) as $dir) $this->assertContains(basename($dir) . '/', $folders);
    }

    public function test_every_path_command_method_and_key_exists(): void
    {
        foreach ($this->all('#vendor/ozi-ui/core/([\w./-]*)#') as $path) $this->assertFileExists($this->root() . '/' . $path);
        foreach ($this->all('/php artisan (ozi:[a-z]+)/') as $command) $this->assertArrayHasKey($command, Artisan::all());
        foreach ($this->all('/\b(ozi[A-Z]\w+)\(/') as $method) {
            if (!in_array($method, ['oziStyles', 'oziScripts'], true)) $this->assertTrue(method_exists(WithOziLayers::class, $method), $method);
        }
        preg_match_all("/@oziScripts\(\[(.*?)\]\)/", OziAgentsCommand::text(), $m);
        preg_match_all("/'([\w-]+)'/", implode(',', $m[1]), $keys);
        $this->assertNotEmpty($keys[1]);
        $this->assertSame([], array_diff($keys[1], app(OziAssets::class)->knownKeys()));
    }

    public function test_every_code_block_works(): void
    {
        preg_match_all('/^```(\w+)\n(.*?)^```$/ms', OziAgentsCommand::text(), $blocks, PREG_SET_ORDER);
        $this->assertSame(['blade', 'php'], array_column($blocks, 1));
        foreach ($blocks as [, $lang, $code]) {
            if ($lang === 'blade') {
                $html = Blade::render($code);
                $this->assertStringNotContainsString('<x-', $html);
                $this->assertStringContainsString('California', $html);
                continue;
            }
            eval(preg_replace(['/class Customers/', '/\}\s*$/'],
                ['class GuidelineCustomers', 'public function render() { return "<div></div>"; } }'], $code));
            $c = \Livewire\Livewire::test('GuidelineCustomers')->call('edit', 5)->assertDispatched('ozi-layer-open');
            $c->call('askToDelete', 5)->assertHasNoErrors()->call('delete', 5)->assertHasNoErrors();
        }
    }
}
