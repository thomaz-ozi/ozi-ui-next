<?php

namespace OziUI\Core\Tests;

use App\Models\Customer;
use App\Models\Order;
use Livewire\Livewire;
use Livewire\LivewireServiceProvider;
use OziUI\Core\OziCoreServiceProvider;
use OziUI\Examples\ExamplesServiceProvider as Examples;

require_once __DIR__ . '/../examples/_support/ExamplesServiceProvider.php';

/** Os exemplos da doc (`examples/`, B30) rodam de verdade, em todo Laravel da matriz. */
class ExamplesTest extends TestCase
{
    protected function getPackageProviders($app): array
    {
        return [LivewireServiceProvider::class, OziCoreServiceProvider::class, Examples::class];
    }

    protected function defineEnvironment($app): void
    {
        $app['config']->set('app.key', 'base64:' . base64_encode(str_repeat('k', 32)));
    }

    private function open(string $folder, string $scenario)
    {
        $item = Examples::index()[$folder][$scenario];

        return Livewire::test(Examples::component($folder, $scenario), isset($item['props']) ? $item['props']() : []);
    }

    public function test_index_and_files_match(): void
    {
        $listed = [];
        foreach (Examples::index() as $folder => $scenarios) {
            foreach (array_keys($scenarios) as $s) {
                $this->assertArrayHasKey('Blade', Examples::code($folder, $s), "{$folder}/{$s}");
                $this->assertArrayHasKey('Livewire', Examples::code($folder, $s), "{$folder}/{$s}");
                $listed[] = "{$folder}/{$s}.blade.php";
            }
        }
        $files = array_map(fn ($f) => basename(dirname($f)) . '/' . basename($f), glob(Examples::path('[!_]*/*.blade.php')));
        sort($files);
        sort($listed);
        $this->assertSame($files, $listed);
    }

    public function test_every_example_mounts(): void
    {
        foreach (Examples::index() as $folder => $scenarios) {
            foreach (array_keys($scenarios) as $s) {
                $this->assertStringContainsString("data-ozi-", $this->open($folder, $s)->assertOk()->html(), "{$folder}/{$s}");
            }
        }
    }

    /** Uma propriedade que a tag não tem vira atributo solto no HTML, sem erro: o exemplo ensinaria algo que não existe. */
    public function test_every_property_exists_on_the_tag(): void
    {
        $n = 0;
        foreach (glob(Examples::path('[!_]*/*.blade.php')) as $file) {
            $src = preg_replace('/\{\{--.*?--\}\}/s', '', file_get_contents($file));
            preg_match_all('/<x-ozi-([a-z-]+)((?:\s+[:\w.-]+(?:="[^"]*")?)*)\s*\/?>/', $src, $tags, PREG_SET_ORDER);
            $this->assertSame(substr_count($src, '<x-ozi-'), count($tags), "tag não lida em {$file}");
            foreach ($tags as [, $tag, $attrs]) {
                $view = file_get_contents(__DIR__ . "/../resources/views/components/ozi-{$tag}.blade.php");
                preg_match('/@props\(\[(.*?)\n?\]\)/s', $view, $m);
                preg_match_all("/'(\w+)'\s*=>/", $m[1] ?? '', $props);
                $known = array_map(fn ($p) => strtolower(preg_replace('/(?<!^)[A-Z]/', '-$0', $p)), $props[1]);
                preg_match_all('/\s:?([\w][\w.:-]*)(?:="[^"]*")?/', $attrs, $names);
                foreach ($names[1] as $name) {
                    if (preg_match('/^(wire:|x-|class|id$|data-|aria-|type$|placeholder$|minlength$|maxlength$|autocomplete$)/', $name)) continue;
                    $this->assertContains($name, $known, "<x-ozi-{$tag}> não tem \"{$name}\" (" . basename($file) . ')');
                    $n++;
                }
            }
        }
        $this->assertGreaterThan(20, $n);
    }

    public function test_the_data_starts_over_on_each_request(): void
    {
        Customer::create(['name' => 'X']);
        $this->assertSame(61, Customer::count());
        $this->refreshApplication();
        $this->assertSame(60, Customer::count());
    }

    public function test_the_page_shows_the_code_of_the_file(): void
    {
        $dir = sys_get_temp_dir() . '/ozi-examples-' . getmypid();
        @mkdir($dir . '/layouts', 0777, true);
        file_put_contents($dir . '/layouts/app.blade.php', "@yield('content')");
        app('view')->addLocation($dir);
        foreach (Examples::index() as $folder => $scenarios) {
            $html = Examples::page($folder)->render();
            foreach (array_keys($scenarios) as $s) {
                foreach (Examples::code($folder, $s) as $code) $this->assertStringContainsString(e($code), $html, "{$folder}/{$s}");
            }
        }
        unlink($dir . '/layouts/app.blade.php');
        rmdir($dir . '/layouts');
        rmdir($dir);
    }

    // ─── select ───

    public function test_select_simple(): void
    {
        $this->open('select', 'simple')->call('save')->assertHasErrors('state')->assertSee('data-ozi-error', false)
            ->set('state', 'ZZ')->call('save')->assertHasErrors('state')
            ->set('state', 'TX')->call('save')->assertHasNoErrors()->assertSee('Customer saved.');
        $this->assertSame('TX', Customer::latest('id')->first()->state);
    }

    public function test_select_multiple(): void
    {
        $this->open('select', 'multiple')->assertSet('tags', [2, 3])
            ->set('tags', ['1', '99'])->call('save')->assertHasErrors('tags.1')
            ->set('tags', ['1', '4'])->call('save')->assertHasNoErrors()->assertSee('Tags saved.');
        $this->assertSame([1, 4], Order::first()->tags->modelKeys());
    }

    public function test_select_remote(): void
    {
        $page = $this->getJson('/customers/search?search=smi')->assertOk()->json();
        $this->assertSame(['value' => 1, 'label' => 'Ana Smith'], $page['data'][0]);
        $this->assertNotNull($this->getJson('/customers/search?search=')->json('next_page_url'));

        $this->open('select', 'remote')->set('customer_id', 5)->assertSee('Emma Smith')
            ->call('save')->assertHasNoErrors()->assertSee('Order created.');
        $this->assertSame(5, Order::latest('id')->first()->customer_id);
    }

    public function test_select_edit(): void
    {
        $this->open('select', 'edit')->assertSet('customer_id', 12)->set('customer_id', null)->call('save')
            ->assertHasErrors('customer_id')->assertSee('data-ozi-error', false)
            ->set('customer_id', 7)->call('save')->assertHasNoErrors()->assertSee('Order saved.');
        $this->assertSame(7, Order::first()->customer_id);
    }

    public function test_select_dependent(): void
    {
        $this->open('select', 'dependent')->assertDontSee('Austin')->set('state', 'TX')->assertSee('Austin')->set('city_id', 5)
            ->set('state', 'CA')->assertSet('city_id', null)->assertDontSee('Austin')
            ->set('city_id', 5)->call('save')->assertHasErrors('city_id')   // cidade de outro estado
            ->set('city_id', 1)->call('save')->assertHasNoErrors()->assertSee('Customer saved.');
    }
}
