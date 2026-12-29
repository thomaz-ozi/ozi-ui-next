<?php

namespace OziUI\Core\Tests;

use App\Models\Appointment;
use App\Models\Customer;
use App\Models\Order;
use App\Models\Post;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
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
        $data = Examples::index()[$folder][$scenario]['data'] ?? null;

        return Livewire::test(Examples::component($folder, $scenario), $data ? Examples::within($data) : []);
    }

    /** @return iterable<array{0:string,1:string}> */
    private function all(): iterable
    {
        foreach (Examples::index() as $folder => $scenarios) {
            foreach (array_keys($scenarios) as $s) yield [$folder, $s];
        }
    }

    public function test_index_and_files_match(): void
    {
        $listed = [];
        foreach ($this->all() as [$folder, $s]) {
            $listed[] = "{$folder}/{$s}.blade.php";
            foreach (['php', 'routes.php'] as $ext) {
                $file = $folder . '/' . ($ext === 'php' ? \Illuminate\Support\Str::studly($s) : $s) . '.' . $ext;
                if (is_file(Examples::path($file))) $listed[] = $file;
            }
            foreach (Examples::index()[$folder][$s]['files'] ?? [] as $file) {
                $this->assertFileExists(Examples::path($file));
                $listed[] = $file;
            }
        }
        $files = array_map(fn ($f) => basename(dirname($f)) . '/' . basename($f), glob(Examples::path('[!_]*/*.php')));
        $listed = array_unique($listed);
        sort($files);
        sort($listed);
        $this->assertSame($files, $listed);
    }

    public function test_the_lint_finds_nothing_in_the_examples(): void
    {
        foreach (glob(Examples::path('[!_]*/*.blade.php')) as $file) {
            $this->assertSame([], (new \OziUI\Core\Commands\OziTagLint())->check(file_get_contents($file)), basename($file));
        }
    }

    /** Linha maior que isto sai cortada na página da doc. */
    public function test_the_tags_fit_on_the_page(): void
    {
        foreach (glob(Examples::path('[!_]*/*.blade.php')) as $file) {
            foreach (file($file) as $n => $line) $this->assertLessThanOrEqual(112, strlen(rtrim($line)), basename($file) . ':' . ($n + 1));
        }
    }

    public function test_every_example_mounts(): void
    {
        foreach ($this->all() as [$folder, $s]) {
            $this->assertMatchesRegularExpression('/data-ozi-|wire:click/', Examples::render($folder, $s), "{$folder}/{$s}");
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
                    // no <x-ozi-input>, o que não é propriedade vai para o <input>
                    if ($tag === 'input' && in_array($name, ['required', 'autofocus'], true)) continue;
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

    /** Dois visitantes ao mesmo tempo: o arquivo que o glob listou pode já ter sumido (aqui, um link quebrado). */
    public function test_starting_over_ignores_a_file_that_is_gone(): void
    {
        $dir = sys_get_temp_dir() . '/ozi-examples';
        if (!is_dir($dir)) mkdir($dir);
        $gone = $dir . '/gone-' . getmypid() . '.sqlite';
        if (!@symlink($dir . '/nothing-here', $gone)) $this->markTestSkipped('No permission to create a symlink here.');
        try {
            $this->assertContains($gone, glob($dir . '/*.sqlite'));
            Examples::startOver();
        } finally {
            @unlink($gone);
        }
    }

    /** O login e o banco padrão do app não podem ser tocados: no site, entrar no exemplo não pode entrar no site. */
    public function test_the_app_keeps_its_own_database_and_login(): void
    {
        $before = [DB::getDefaultConnection(), Auth::getDefaultDriver()];
        $this->open('auth', 'login')->set('email', 'ana@example.com')->set('password', 'Str0ng-Passw0rd!')->call('login')->assertHasNoErrors();
        $this->assertTrue(Auth::guard('ozi_examples')->check());
        $this->assertFalse(Auth::guard('web')->check());
        $this->open('modal', 'form')->call('create');
        $this->getJson('/customers/search?search=a')->assertOk();
        $this->assertSame($before, [DB::getDefaultConnection(), Auth::getDefaultDriver()]);
    }

    public function test_the_page_shows_the_code_of_the_file(): void
    {
        $dir = sys_get_temp_dir() . '/ozi-examples-' . getmypid();
        @mkdir($dir . '/layouts', 0777, true);
        file_put_contents($dir . '/layouts/app.blade.php', "@yield('content')");
        app('view')->addLocation($dir);
        \Illuminate\Support\Facades\Route::get('/exemplos/{component}', fn () => '')->name('exemplos');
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

    // ─── autocomplete ───

    public function test_autocomplete(): void
    {
        $this->open('autocomplete', 'simple')->set('city_id', 99)->call('save')->assertHasErrors('city_id')
            ->set('city_id', 3)->call('save')->assertHasNoErrors()->assertSee('Customer saved.');
        $this->assertSame(3, (int) Customer::latest('id')->first()->city_id);

        $this->open('autocomplete', 'remote')->set('customer_id', 5)->assertSee('Emma Smith')
            ->call('save')->assertHasNoErrors()->assertSee('Order created.');
        $this->assertSame(5, (int) Order::latest('id')->first()->customer_id);

        $this->open('autocomplete', 'edit')->assertSee('Ben Brown')->set('customer_id', 7)->call('save')->assertSee('Order saved.');
        $this->assertSame(7, (int) Order::first()->customer_id);
    }

    // ─── input e field ───

    public function test_input(): void
    {
        $this->open('input', 'simple')->set('name', 'Al')->set('email', 'ana.smith@example.com')->call('save')->assertHasErrors(['name', 'email'])
            ->set('name', 'Alice')->set('email', 'alice@example.com')->call('save')->assertHasNoErrors()
            ->assertSet('name', '')->assertSee('Customer saved.');
        $this->assertSame('Alice', Customer::latest('id')->first()->name);

        // o e-mail dele mesmo não conta como repetido; o de outro, sim
        $this->open('input', 'edit')->assertSet('name', 'Ana Smith')->set('name', 'Ana Lee')->call('save')->assertHasNoErrors()
            ->set('email', 'ben.smith@example.com')->call('save')->assertHasErrors('email');
        $this->assertSame('Ana Lee', Customer::first()->name);

        $this->open('input', 'field')->call('save')->assertHasErrors('delivery')
            ->set('delivery', 'store')->set('notes', 'Ring twice')->call('save')->assertHasNoErrors()->assertSee('Order created.');
        $this->assertSame(['store', 'Ring twice'], array_values(Order::latest('id')->first()->only('delivery', 'notes')));
    }

    // ─── time ───

    public function test_time(): void
    {
        $this->open('time', 'simple')->set('starts_at', '25:00')->call('save')->assertHasErrors('starts_at')
            ->set('starts_at', '08:30')->call('save')->assertHasNoErrors()->assertSee('Appointment saved.');
        $this->open('time', 'with-list')->set('starts_at', '07:30')->call('save')->assertHasErrors('starts_at')
            ->set('starts_at', '18:00')->call('save')->assertHasNoErrors();
        $this->open('time', 'range')->set('ends_at', '07:00')->call('save')->assertHasErrors('ends_at')
            ->set('ends_at', '17:30')->call('save')->assertHasNoErrors();
        $this->assertSame(['08:00', '17:30'], array_values(Appointment::latest('id')->first()->only('starts_at', 'ends_at')));
    }

    // ─── editor ───

    public function test_editor(): void
    {
        $this->open('editor', 'simple')->call('save')->assertHasErrors('body')
            ->set('body', '<p>Hi</p>')->call('save')->assertHasNoErrors()->assertSee('Post saved.');
        $this->open('editor', 'edit')->assertSet('body', '<p>We deliver on <strong>weekdays</strong>.</p>')->set('body', '<p>New</p>')->call('save')->assertHasNoErrors();
        $this->assertSame(['<p>New</p>', '<p>Hi</p>'], Post::orderBy('id')->pluck('body')->all());
    }

    // ─── check ───

    public function test_check(): void
    {
        $this->open('check', 'simple')->set('tags', ['99'])->call('save')->assertHasErrors('tags.0')
            ->set('tags', ['1', '2'])->call('save')->assertHasNoErrors()->assertSee('Order created.');
        $this->assertSame([1, 2], Order::latest('id')->first()->tags->modelKeys());
        $this->open('check', 'all')->call('save')->assertHasErrors('tags')->set('tags', ['1'])->call('save')->assertHasNoErrors();
        $this->open('check', 'edit')->assertSet('tags', [2, 3])->set('tags', [])->call('save')->assertHasNoErrors()->assertSee('Tags saved.');
        $this->assertCount(0, Order::first()->tags);
    }

    // ─── auth ───

    public function test_auth(): void
    {
        $this->open('auth', 'login')->set('email', 'ana@example.com')->set('password', 'errada')->call('login')->assertHasErrors('email')
            ->set('password', 'Str0ng-Passw0rd!')->call('login')->assertHasNoErrors()->assertRedirect();

        $new = 'An0ther-Passw0rd!';
        $this->open('auth', 'register')->set('name', 'Bia')->set('email', 'bia@example.com')->set('password', 'curta')->call('save')->assertHasErrors('password')
            ->set('password', $new)->set('password_confirmation', $new)->call('save')->assertHasNoErrors()
            ->assertSet('password', '')->assertSee('Account created.')->assertDontSee($new);
        $this->open('auth', 'change-password')->set('current_password', 'errada')->set('password', $new)->set('password_confirmation', $new)
            ->call('save')->assertHasErrors('current_password')
            ->set('current_password', 'Str0ng-Passw0rd!')->call('save')->assertHasNoErrors()->assertSee('Password changed.');

        $hash = fn (string $email) => DB::connection('ozi_examples')->table('users')->where('email', $email)->value('password');
        $this->assertTrue(password_verify($new, $hash('bia@example.com')));
        $this->assertTrue(password_verify($new, $hash('ana@example.com')));
    }

    // ─── modal e sidebar ───

    public function test_modal(): void
    {
        $form = \App\Livewire\Examples\Modal\CustomerForm::class;
        $this->open('modal', 'form')->call('create')->assertDispatched('ozi-layer-open')
            ->dispatch('customer-saved', name: 'Zoe')->assertSee('Zoe saved.');
        Livewire::test($form)->call('save')->assertHasErrors(['name', 'state'])->assertNotDispatched('customer-saved')
            ->set('name', 'Zoe')->set('state', 'TX')->call('save')->assertHasNoErrors()->assertDispatched('customer-saved', name: 'Zoe');
        $this->assertSame('Zoe', Customer::latest('id')->first()->name);

        $row = $this->open('modal', 'table-row')->assertSee('Ana Smith')->call('edit', 1)->assertDispatched('ozi-layer-open');
        Livewire::test($form, ['id' => 1])->assertSet('name', 'Ana Smith')->set('name', 'Ana Lee')->call('save')->assertHasNoErrors();
        $row->dispatch('customer-saved', name: 'Ana Lee')->assertSee('Ana Lee')->assertDontSee('Ana Smith');
    }

    public function test_sidebar(): void
    {
        $this->open('sidebar', 'filters')->call('openFilters')->assertDispatched('ozi-layer-open')->assertSee('(CA)')->assertSee('(NY)')
            ->dispatch('filters-applied', state: 'NY')->assertSee('(NY)')->assertDontSee('(CA)')
            ->dispatch('filters-applied', state: null)->assertSee('(CA)');
        Livewire::test(\App\Livewire\Examples\Sidebar\FiltersForm::class, ['state' => 'NY'])->assertSet('state', 'NY')
            ->call('apply')->assertDispatched('filters-applied', state: 'NY');
    }

    // ─── alert, badge e card ───

    public function test_alert_badge_and_card(): void
    {
        $this->open('alert', 'after-save')->assertDontSee('data-ozi-alert', false)->call('save')->assertSee('Please check the form')
            ->set('name', 'Zoe')->set('email', 'zoe@example.com')->call('save')->assertSee('Customer saved.')->assertDontSee('Please check');
        $this->assertSame(2, substr_count(Examples::render('alert', 'fixed'), 'data-ozi-alert='));

        $badge = Examples::render('badge', 'simple');
        foreach (['data-ozi-badge="success"', 'data-ozi-badge="warning"', 'Waiting for payment', '>3<'] as $part) $this->assertStringContainsString($part, $badge);
        foreach (['ozi-card-actions', 'ozi-card-body', 'ozi-card-footer'] as $part) $this->assertStringContainsString($part, Examples::render('card', 'simple'));
    }

    // ─── formulário comum ───

    public function test_plain_form(): void
    {
        $this->from('/orders/1/edit')->put('/orders/1', ['customer_id' => '', 'notes' => 'Digitado'])->assertRedirect('/orders/1/edit')->assertSessionHasErrors('customer_id');
        $this->get('/orders/1/edit')->assertOk()->assertSee('value="Digitado"', false)->assertSee('data-ozi-error', false);

        $this->from('/orders/1/edit')->put('/orders/1', ['customer_id' => 8, 'notes' => 'Ok', 'tags' => ['1']])->assertSessionHasNoErrors();
        $this->assertSame([8, 'Ok', [1]], [(int) Order::first()->customer_id, Order::first()->notes, Order::first()->tags->modelKeys()]);
        $this->get('/orders/1/edit')->assertSee('Order saved.');

        // nada marcado
        $this->put('/orders/1', ['customer_id' => 8, 'tags' => ''])->assertSessionHasNoErrors();
        $this->assertCount(0, Order::first()->tags);
    }
}
