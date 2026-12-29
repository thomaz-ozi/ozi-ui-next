<?php

namespace OziUI\Examples;

use Closure;
use Illuminate\Database\Connectors\ConnectionFactory;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Route;
use Illuminate\Support\ServiceProvider;
use Illuminate\Support\Str;
use Illuminate\View\FileViewFinder;
use Livewire\Component;

/**
 * Roda os exemplos de `examples/` fora de um app de verdade: nas bancadas e nos testes do pacote (3.x, B30).
 *
 * Os arquivos são os de um app comum (`App\Livewire\Examples\…`, `App\Models\…`) e não podem ganhar nada só para rodar
 * aqui; quem acha as classes, as views, as rotas e os dados é este provider. A pasta `_support` não vai para quem instala.
 *
 * Os dados ficam num SQLite de cada visitante, refeito quando a página é aberta: salvar funciona, a tabela mostra o que
 * mudou, e recarregar a página volta tudo. Enquanto um exemplo roda, a conexão e o login padrão são os dos exemplos
 * (within): quem entra no exemplo de login não entra no app.
 */
class ExamplesServiceProvider extends ServiceProvider
{
    private const CLASSES = [
        'App\\Enums\\OrderStatus'                 => 'badge/OrderStatus.php',
        'App\\Http\\Controllers\\OrderController' => 'form/OrderController.php',
        UseExamplesData::class                   => '_support/UseExamplesData.php',
    ];

    /** @var array<int,array{0:string,1:string}> o que era padrão antes de cada exemplo aberto (um dentro do outro) */
    private static array $outer = [];

    public function register(): void
    {
        spl_autoload_register(static function (string $class): void {
            $file = match (true) {
                str_starts_with($class, 'App\\Livewire\\Examples\\') => self::classFile(substr($class, 22)),
                str_starts_with($class, 'App\\Models\\') => __DIR__ . '/Models/' . substr($class, 11) . '.php',
                default => isset(self::CLASSES[$class]) ? self::path(self::CLASSES[$class]) : null,
            };
            if ($file && is_file($file)) require_once $file;
        });

        // view('livewire.examples.select.edit') e view('examples.form.order') → examples/select/edit.blade.php
        $this->app->extend('view.finder', static function (FileViewFinder $old, $app) {
            $finder = new class($app['files'], $old->getPaths(), $old->getExtensions()) extends FileViewFinder {
                public function find($name)
                {
                    $file = preg_match('/^(?:livewire\.)?examples\.([a-z-]+)\.([a-z-]+)$/', $name, $m)
                        ? ExamplesServiceProvider::path("{$m[1]}/{$m[2]}.blade.php") : null;

                    return $file && is_file($file) ? $file : parent::find($name);
                }
            };
            foreach ($old->getHints() as $namespace => $paths) $finder->addNamespace($namespace, $paths);

            return $finder;
        });

        config([
            'database.connections.ozi_examples' => ['driver' => 'sqlite', 'database' => ':memory:', 'prefix' => ''],
            'auth.guards.ozi_examples'          => ['driver' => 'session', 'provider' => 'ozi_examples'],
            'auth.providers.ozi_examples'       => ['driver' => 'eloquent', 'model' => 'App\\Models\\User'],
        ]);
    }

    public function boot(): void
    {
        DB::extend('ozi_examples', function (array $config, string $name) {
            if ($file = self::file()) {
                if (!is_dir(dirname($file))) mkdir(dirname($file), 0700, true);
                touch($file);
                $config['database'] = $file;
            }
            $db = $this->app->make(ConnectionFactory::class)->make($config, $name);
            if (!$db->getSchemaBuilder()->hasTable('customers')) (require __DIR__ . '/data.php')($db);

            return $db;
        });

        \Livewire\on('mount', static fn (Component $c) => self::enter($c));
        \Livewire\on('hydrate', static fn (Component $c) => self::enter($c));
        \Livewire\on('dehydrate', static fn (Component $c) => self::isExample($c) ? self::leave() : null);

        if ($this->app->routesAreCached()) return;
        foreach (glob(self::path('*/*.routes.php')) as $file) Route::middleware(['web', UseExamplesData::class])->group($file);
    }

    public static function path(string $file = ''): string
    {
        return dirname(__DIR__) . '/' . $file;
    }

    /** @return array<string,array<string,array{title:string,data?:Closure,user?:bool,files?:array<string,string>}>> */
    public static function index(): array
    {
        return require __DIR__ . '/index.php';
    }

    public static function component(string $folder, string $scenario): string
    {
        return 'App\\Livewire\\Examples\\' . Str::studly($folder) . '\\' . Str::studly($scenario);
    }

    /** @return array<string,string> aba → código, como está no arquivo */
    public static function code(string $folder, string $scenario): array
    {
        $files = [
            'Blade'    => "{$folder}/{$scenario}.blade.php",
            'Livewire' => $folder . '/' . Str::studly($scenario) . '.php',
        ] + (self::index()[$folder][$scenario]['files'] ?? []) + ['Rota' => "{$folder}/{$scenario}.routes.php"];

        return array_map(static fn ($f) => trim(str_replace("\r\n", "\n", file_get_contents(self::path($f)))),
            array_filter($files, static fn ($f) => is_file(self::path($f))));
    }

    /** `Select\Edit` → examples/select/Edit.php; `AuthPass\Login` → examples/auth-pass/Login.php */
    private static function classFile(string $class): ?string
    {
        $parts = explode('\\', $class);

        return count($parts) === 2 ? self::path(Str::kebab($parts[0]) . '/' . $parts[1] . '.php') : null;
    }

    // ─── os dados e o login dos exemplos ───

    /** O arquivo do visitante; null = em memória (testes, comandos). */
    private static function file(): ?string
    {
        if (app()->runningInConsole() || !app()->bound('session') || !session()->isStarted()) return null;

        return sys_get_temp_dir() . '/ozi-examples/' . sha1(session()->getId()) . '.sqlite';
    }

    /** Página aberta de novo: os dados voltam ao começo. Leva junto os arquivos de visitas de ontem. */
    public static function startOver(): void
    {
        foreach (glob(sys_get_temp_dir() . '/ozi-examples/*.sqlite') ?: [] as $old) {
            // false: outro visitante apagou o arquivo entre o glob e aqui
            $at = @filemtime($old);
            if (basename($old) === basename((string) self::file()) || ($at !== false && $at < time() - 86400)) @unlink($old);
        }
    }

    /** Roda com a conexão e o login dos exemplos como padrão, e devolve os do app no fim. */
    public static function within(Closure $run): mixed
    {
        self::swap(false);
        try {
            return $run();
        } finally {
            self::leave();
        }
    }

    private static function isExample(object $component): bool
    {
        return str_starts_with($component::class, 'App\\Livewire\\Examples\\');
    }

    private static function enter(object $component): void
    {
        if (!self::isExample($component)) return;
        [$folder, $name] = array_map([Str::class, 'kebab'], array_slice(explode('\\', $component::class), -2));
        self::swap(self::index()[$folder][$name]['user'] ?? false);
    }

    private static function swap(bool $user): void
    {
        self::$outer[] = [DB::getDefaultConnection(), Auth::getDefaultDriver()];
        DB::setDefaultConnection('ozi_examples');
        Auth::setDefaultDriver('ozi_examples');
        if ($user && Auth::guest()) Auth::setUser(\App\Models\User::first());
    }

    private static function leave(): void
    {
        if (!$outer = array_pop(self::$outer)) return;
        DB::setDefaultConnection($outer[0]);
        Auth::setDefaultDriver($outer[1]);
    }

    /** A página de um componente, para a bancada: `Route::get('/exemplos/{component}', …)`. */
    public static function page(string $component): \Illuminate\Contracts\View\View
    {
        $all = self::index();
        abort_unless(isset($all[$component]), 404);
        self::startOver();

        return view()->file(__DIR__ . '/page.blade.php', ['component' => $component, 'components' => array_keys($all),
            'scenarios' => $all[$component]]);
    }

    /** Um cenário pronto para a página: o componente Livewire, ou a view quando o exemplo não tem um. */
    public static function render(string $folder, string $scenario): string
    {
        $item = self::index()[$folder][$scenario];
        $data = isset($item['data']) ? self::within($item['data']) : [];

        return is_file(self::path($folder . '/' . Str::studly($scenario) . '.php'))
            ? app('livewire')->mount("examples.{$folder}.{$scenario}", $data, "{$folder}-{$scenario}")
            : view("examples.{$folder}.{$scenario}", $data)->render();
    }
}
