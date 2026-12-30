<?php

namespace OziUI\Core\Tests;

use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\View;
use OziUI\Core\OziScan;
use PHPUnit\Framework\Attributes\DataProvider;

/** 3.x (#42 item 1, B17): a varredura do que o app usa, o cache dela e a conferência de cache velho. */
class OziScanTest extends TestCase
{
    private const ALWAYS = ['alert', 'confirm', 'modal', 'notify', 'sidebar'];

    private string $base;

    private int $clock;

    protected function setUp(): void
    {
        parent::setUp();
        $this->clock = time() - 1000;
        $this->base = $this->newApp();
        foreach (['app', 'routes', 'resources/views', 'resources/js', 'public'] as $d) $this->age($d);
        $this->useApp($this->base);
        $this->app->setLocale('pt_BR');
    }

    protected function tearDown(): void
    {
        File::deleteDirectory(dirname($this->base));
        parent::tearDown();
    }

    private function newApp(): string
    {
        $base = str_replace('\\', '/', sys_get_temp_dir()) . '/ozi-scan-' . bin2hex(random_bytes(4)) . '/app-v1';
        foreach (['app', 'routes', 'resources/views', 'resources/js', 'public', 'bootstrap/cache', 'storage/framework/cache', 'vendor/composer'] as $d) {
            File::ensureDirectoryExists("$base/$d");
        }
        file_put_contents("$base/vendor/composer/installed.php", '<?php return [];');
        return $base;
    }

    private function useApp(string $base): void
    {
        $this->app->setBasePath($base);
        $this->app->useBootstrapPath("$base/bootstrap");
        $this->app->useStoragePath("$base/storage");
        View::getFinder()->setPaths(["$base/resources/views"]);
        View::getFinder()->flush();
    }

    private function file(string $file, string $src): void
    {
        File::ensureDirectoryExists(dirname("{$this->base}/$file"));
        file_put_contents("{$this->base}/$file", $src);
        $this->age(dirname($file));
    }

    /** Datas antigas e sempre diferentes nas pastas, como num app que não acabou de ser copiado. */
    private function age(string $dir): void
    {
        for (; $dir !== '.' && $dir !== ''; $dir = dirname($dir)) touch("{$this->base}/$dir", $this->clock--);
    }

    /** As chaves achadas, sem as que entram sempre e sem as do Livewire. */
    private function found(): array
    {
        $keys = (new OziScan())->run()['keys'];
        $keys = array_values(array_diff($keys, self::ALWAYS, ['livewire-adapter', 'layer-host']));
        sort($keys);
        return $keys;
    }

    public static function uses(): array
    {
        return [
            'atributo na view'            => ['resources/views/a.blade.php', '<div data-ozi-select="x"></div>', ['select']],
            'atributo no meio da tag'     => ['resources/views/a.blade.php', "<input\n  data-ozi-time-step=\"15\">", ['time']],
            'tag Blade'                   => ['resources/views/a.blade.php', '<x-ozi-time name="h" />', ['time']],
            'tag da senha'                => ['resources/views/a.blade.php', '<x-ozi-auth-pass name="p" />', ['auth']],
            'editor'                      => ['resources/views/a.blade.php', '<x-ozi-editor name="t" />', ['editor']],
            'editor com markdown'         => ['resources/views/a.blade.php', "<x-ozi-editor\n name=\"t\"\n markdown />", ['editor', 'editor-md']],
            'editor que repassa atributos' => ['resources/views/a.blade.php', '<x-ozi-editor :attributes="$attributes" />', ['editor', 'editor-md']],
            'view do ozi-load'            => ['resources/views/parciais/linhas.blade.php', '<tr><td data-ozi-toggle="#x">', ['toggle']],
            'componente Livewire'         => ['app/Livewire/Nota.php', "<?php return <<<'BLADE'\n<div data-ozi-editor-html></div>\nBLADE;", ['editor']],
            'atributo escrito no JS'      => ['resources/js/app.js', "el.setAttribute('data-ozi-check-group', 'a')", ['check']],
            'dataset no JS'               => ['resources/js/app.js', "el.dataset.oziAutocomplete = 'a'", ['autocomplete']],
            'React'                       => ['resources/js/Campo.tsx', 'return <div data-ozi-select="uf" />', ['select']],
            'Vue'                         => ['resources/js/Campo.vue', '<div :data-ozi-select="uf" />', ['select']],
            'JS sem Vite'                 => ['public/js/app.js', "x.innerHTML = '<i data-ozi-toggle>'", ['toggle']],
            'chamada pela API'            => ['resources/js/app.js', "OZI.components.search.trigger('#q', 'a')", ['search', 'search-plugin']],
            'API com nome diferente'      => ['resources/js/app.js', "OZI.modules.passwordRules.check('a')", ['password']],
            'nome entre aspas'            => ['app/Campos.php', "<?php return ['uf' => 'ozi-select'];", ['select']],
            'comentário do Blade não conta' => ['resources/views/a.blade.php', "{{-- <x-ozi-editor /> --}}<b>oi</b>", []],
            'nome que não é do OZI'       => ['resources/views/a.blade.php', '<i data-ozi-meu-app>', []],
            'atributo do validate'        => ['resources/views/a.blade.php', '<input data-ozi-required>', []],
        ];
    }

    #[DataProvider('uses')]
    public function test_finds_what_the_app_uses(string $file, string $src, array $keys): void
    {
        $this->file($file, $src);
        $scan = (new OziScan())->run();

        $this->assertNull($scan['all'], (string) $scan['all']);
        $this->assertSame($keys, $this->found());
    }

    /** O notify só por código: os cinco entram sempre, pela marca "always" do manifesto. */
    public function test_plugins_called_by_code_are_always_in(): void
    {
        $this->assertSame([], array_diff(self::ALWAYS, (new OziScan())->run()['keys']));
    }

    public function test_livewire_adds_its_two_keys(): void
    {
        if (!class_exists(\Livewire\Livewire::class)) $this->markTestSkipped('sem Livewire');
        $this->assertSame([], array_diff(['livewire-adapter', 'layer-host'], (new OziScan())->run()['keys']));
    }

    public function test_view_of_a_package(): void
    {
        $pkg = $this->base . '/vendor/acme/pag/views';
        $this->file('vendor/acme/pag/views/campo.blade.php', '<div data-ozi-time>');
        View::addNamespace('acme', $pkg);

        $scan = (new OziScan())->run();
        $this->assertContains('time', $scan['keys']);
        $this->assertSame('vendor/acme/pag/views/campo.blade.php:1', $scan['why']['time']);
        // o pacote é conferido pelo installed.php, não arquivo por arquivo
        $this->assertArrayNotHasKey('vendor/acme/pag/views/campo.blade.php', $scan['files']);
        $this->assertArrayHasKey('vendor/composer/installed.php', $scan['files']);
    }

    /** As views do próprio pacote escrevem todos os atributos: não podem contar como uso do app. */
    public function test_own_views_do_not_count(): void
    {
        $this->assertSame([], $this->found());
    }

    public static function doubts(): array
    {
        return [
            'Blade'                 => ['resources/views/a.blade.php', '<div data-ozi-{{ $tipo }}="x">'],
            'Blade sem escape'      => ['resources/views/a.blade.php', '<div data-ozi-{!! $tipo !!}="x">'],
            'PHP'                   => ['app/Campo.php', "<?php \$a = 'data-ozi-' . \$tipo;"],
            'PHP interpolado'       => ['app/Campo.php', '<?php $a = "data-ozi-{$tipo}";'],
            'JS somado'             => ['resources/js/app.js', "el.setAttribute('data-ozi-' + tipo, '')"],
            'JS com crase'          => ['resources/js/app.js', 'el.setAttribute(`data-ozi-${tipo}`, "")'],
            'componente dinâmico'   => ['resources/views/a.blade.php', '<x-dynamic-component :component="$campo" />'],
            'dinâmico com prefixo'  => ['resources/views/a.blade.php', "<x-dynamic-component\n :component=\"'ozi-' . \$campo\" />"],
        ];
    }

    #[DataProvider('doubts')]
    public function test_what_it_cannot_read_loads_everything(string $file, string $src): void
    {
        $this->file($file, "\n" . $src);
        $this->assertSame($file . ':2', (new OziScan())->run()['all']);
    }

    public static function notDoubts(): array
    {
        return [
            'nome parcial, plugin conhecido' => ['resources/views/a.blade.php', '<div data-ozi-editor-{{ $x }}="1">'],
            'texto que cita o prefixo'       => ['resources/views/a.blade.php', '<code>data-ozi-*</code> ou data-ozi-…'],
            'comparação'                     => ['resources/js/app.js', "if (n.startsWith('data-ozi-')) return"],
            'dinâmico de outra família'      => ['resources/views/a.blade.php', "<x-dynamic-component :component=\"'icons.' . \$i\" />"],
            'dinâmico com nome fixo'         => ['resources/views/a.blade.php', '<x-dynamic-component component="icone" />'],
            'HTML cru'                       => ['resources/views/a.blade.php', '{!! $html !!}'],
        ];
    }

    #[DataProvider('notDoubts')]
    public function test_what_is_not_a_doubt(string $file, string $src): void
    {
        $this->file($file, $src);
        $this->assertNull((new OziScan())->run()['all']);
    }

    // ── cache ────────────────────────────────────────────────────────────

    private function cached(): array
    {
        $this->file('resources/views/a.blade.php', '<div data-ozi-select>');
        $this->file('resources/views/sub/b.blade.php', '<b>oi</b>');
        $this->file('app/Servico.php', '<?php');
        Artisan::call('ozi:cache');
        $cache = OziScan::load();
        $this->assertIsArray($cache);
        $this->assertNull(OziScan::stale($cache));
        return $cache;
    }

    public static function changes(): array
    {
        return [
            'view editada'        => ['resources/views/a.blade.php', fn ($b) => file_put_contents("$b/resources/views/a.blade.php", '<div data-ozi-time ')],
            'view nova'           => ['resources/views/sub', fn ($b) => file_put_contents("$b/resources/views/sub/c.blade.php", '')],
            'pasta nova'          => ['resources/views', fn ($b) => mkdir("$b/resources/views/nova")],
            'view apagada'        => ['resources/views/sub/b.blade.php', fn ($b) => unlink("$b/resources/views/sub/b.blade.php")],
            'PHP do app editado'  => ['app/Servico.php', fn ($b) => file_put_contents("$b/app/Servico.php", '<?php // x')],
            'JS novo'             => ['resources/js', fn ($b) => file_put_contents("$b/resources/js/n.js", '')],
            'JS novo em public'   => ['public', fn ($b) => file_put_contents("$b/public/n.js", '')],
            'pacote instalado'    => ['vendor/composer/installed.php', fn ($b) => file_put_contents("$b/vendor/composer/installed.php", '<?php return [1];')],
            'mesmo tamanho, outra data' => ['app/Servico.php', fn ($b) => touch("$b/app/Servico.php", time() - 500)],
        ];
    }

    #[DataProvider('changes')]
    public function test_any_change_makes_the_cache_stale(string $where, \Closure $change): void
    {
        $cache = $this->cached();
        $change($this->base);
        clearstatcache();
        $this->assertSame($where, OziScan::stale($cache));
    }

    /** sitemap.xml gerado toda noite em public/ não pode envelhecer o cache: a pasta muda, o que interessa não. */
    public function test_other_files_do_not_make_it_stale(): void
    {
        $cache = $this->cached();
        file_put_contents($this->base . '/public/sitemap.xml', '<x/>');
        file_put_contents($this->base . '/resources/views/.a.swp', '');
        clearstatcache();
        $this->assertNull(OziScan::stale($cache));
    }

    /** A data tem precisão de 1 s: um arquivo criado no mesmo segundo da varredura também envelhece o cache. */
    public function test_new_file_in_the_same_second(): void
    {
        $dir = $this->base . '/resources/views';
        touch($dir, $now = time());
        $cache = (new OziScan())->run();
        file_put_contents($dir . '/n.blade.php', '<div data-ozi-time>');
        touch($dir, $now);
        $this->assertSame('resources/views', OziScan::stale($cache));
    }

    /** Há deploy que troca a pasta a cada versão (Envoyer, Forge): o mesmo app em outra pasta continua valendo. */
    public function test_paths_are_relative_to_the_app(): void
    {
        $this->cached();
        $this->assertStringNotContainsString('app-v1', (string) file_get_contents(OziScan::path()));
        $new = dirname($this->base) . '/app-v2';
        rename($this->base, $new);
        $this->useApp($this->base = $new);
        clearstatcache();
        $this->assertNull(OziScan::stale(OziScan::load()));
    }

    public function test_clear_and_broken_file(): void
    {
        $this->cached();
        file_put_contents(OziScan::path(), '{"format":0}');
        $this->assertNull(OziScan::load());
        Artisan::call('ozi:clear');
        $this->assertFileDoesNotExist(OziScan::path());
    }

    /** Entram no `php artisan optimize` (Laravel 11.27+). */
    public function test_registered_in_optimize(): void
    {
        if (!method_exists(\Illuminate\Support\ServiceProvider::class, 'optimizes')) $this->markTestSkipped('Laravel sem optimizes()');
        $this->assertContains('ozi:cache', \Illuminate\Support\ServiceProvider::$optimizeCommands);
        $this->assertContains('ozi:clear', \Illuminate\Support\ServiceProvider::$optimizeClearCommands);
    }

    /** Só o que mudou é lido de novo (desenvolvimento). */
    public function test_reuses_what_did_not_change(): void
    {
        $cache = $this->cached();
        $this->file('resources/views/novo.blade.php', '<div data-ozi-time>');
        $scan  = new OziScan();
        $again = $scan->run($cache);
        $this->assertSame(1, $scan->read);
        $this->assertSame([], array_diff(['select', 'time'], $again['keys']));
    }

    // ── ozi:check ────────────────────────────────────────────────────────

    public function test_check_shows_the_list_why_and_the_state(): void
    {
        $this->file('resources/views/a.blade.php', "\n<div data-ozi-select>");
        $out = $this->check();
        $this->assertStringContainsString('select', $out);
        $this->assertStringContainsString('resources/views/a.blade.php:2', $out);
        $this->assertMatchesRegularExpression('/notify\s+sempre/u', $out);
        $this->assertStringContainsString('sem cache', $out);

        Artisan::call('ozi:cache');
        $this->assertStringContainsString('cache em dia', $this->check());

        $this->file('resources/views/b.blade.php', '<div data-ozi-time>');
        $out = $this->check();
        $this->assertStringContainsString('cache velho', $out);
        $this->assertStringContainsString('php artisan optimize', $out);

        $this->file('resources/views/c.blade.php', '<div data-ozi-{{ $x }}>');
        $this->assertStringContainsString('resources/views/c.blade.php:1', $this->check());
    }

    /** A conferência roda a cada página: acima de 10 ms, o comando sugere a saída. */
    public function test_check_measures_the_cost(): void
    {
        $this->cached();
        $out = $this->check();
        $this->assertMatchesRegularExpression('/conferência a cada página: \d+,\d ms/u', $out);
        $this->assertStringNotContainsString("'scripts' => 'all'", $out);

        \OziUI\Core\Commands\OziCheckCommand::$scanLimit = 0.0;
        try { $out = $this->check(); } finally { \OziUI\Core\Commands\OziCheckCommand::$scanLimit = 10.0; }
        $this->assertStringContainsString("'scripts' => 'all'", $out);

        config(['ozi-ui.scripts' => 'all']);
        $this->assertStringContainsString("'scripts' => 'all' em config/ozi-ui.php: carrega tudo", $this->check());
    }

    private function check(): string
    {
        clearstatcache();
        Artisan::call('ozi:check');
        return Artisan::output();
    }

    // ── custo ────────────────────────────────────────────────────────────

    /** Conferir 2.000 arquivos a cada página: a CI mostra o tempo no Linux; o teto aqui só pega um desastre. */
    public function test_cost_of_checking_2000_files(): void
    {
        for ($i = 0; $i < 2000; $i++) {
            $this->file('resources/views/p' . intdiv($i, 20) . "/v$i.blade.php", '<div data-ozi-select>');
        }
        OziScan::save($cache = (new OziScan())->run());
        $times = [];
        for ($i = 0; $i < 15; $i++) {
            $t = hrtime(true);
            $this->assertNull(OziScan::stale(OziScan::load()));   // como o @oziScripts: lê o cache e confere
            $times[] = (hrtime(true) - $t) / 1e6;
        }
        sort($times);
        fwrite(STDERR, sprintf("\n[B17] ler o cache e conferir %d arquivos e %d pastas: mediana %.2f ms, pior %.2f ms (%s, PHP %s)\n",
            count($cache['files']), count($cache['dirs']), $times[7], $times[14], PHP_OS_FAMILY, PHP_VERSION));
        $this->assertLessThan(500, $times[7]);
    }
}
