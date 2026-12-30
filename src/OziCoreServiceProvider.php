<?php

namespace OziUI\Core;

use Illuminate\Support\ServiceProvider;
use Illuminate\Support\Facades\Blade;
use Illuminate\Support\Facades\Route;
use Symfony\Component\HttpFoundation\BinaryFileResponse;
use OziUI\Core\Commands\OziAgentsCommand;
use OziUI\Core\Commands\OziCacheCommand;
use OziUI\Core\Commands\OziClearCommand;
use OziUI\Core\Commands\OziCheckCommand;
use OziUI\Core\Commands\OziUpgradeCommand;

class OziCoreServiceProvider extends ServiceProvider
{
    /** Diretório dos assets dentro do próprio pacote (fonte da rota-fallback). */
    protected string $assetsRoot = __DIR__ . '/../public/plugins/ozi-ui';

    /**
     * Extensões servíveis pela rota-fallback. Whitelist proposital:
     * mantém .php/.blade.php (ex.: ozi-usage-example.blade.php) fora do alcance.
     */
    protected array $mimes = [
        'css'  => 'text/css',
        'js'   => 'text/javascript',
        'mjs'  => 'text/javascript',
        'map'  => 'application/json',
        'json' => 'application/json',
        'svg'  => 'image/svg+xml',
    ];

    public function boot(): void
    {
        // Assets físicos: publish continua disponível (produção = webserver serve direto).
        $this->publishes([
            __DIR__ . '/../public/plugins/ozi-ui' => public_path('plugins/ozi-ui'),
        ], 'ozi-ui');

        // Config: no `ozi-ui`, junto dos assets, e sozinho no `ozi-ui-config` (3.x), para quem só quer mudar o tema não
        // ficar com uma cópia dos assets que envelhece.
        $this->publishes([
            __DIR__ . '/../config/ozi-ui.php' => config_path('ozi-ui.php'),
        ], ['ozi-ui', 'ozi-ui-config']);

        // 3.x (porta dos satélites): cada satélite registrado sai no mesmo publish, em satellites/<nome>.
        // Os satélites registram no register() deles, que roda antes de qualquer boot().
        $base = trim((string) config('ozi-ui.base_path', 'plugins/ozi-ui'), '/');
        foreach (OziSatellites::roots() as $name => $root) {
            $this->publishes([$root => public_path($base . '/satellites/' . $name)], 'ozi-ui');
        }

        $this->registerAssetRoute();

        if ($this->app->runningInConsole()) {
            $this->commands([OziCheckCommand::class, OziUpgradeCommand::class, OziAgentsCommand::class, OziCacheCommand::class, OziClearCommand::class]);
            // 3.x (#42 item 1, B17): Laravel 11.27+; antes disso, `php artisan ozi:cache` no deploy
            if (method_exists($this, 'optimizes')) $this->optimizes('ozi:cache', 'ozi:clear', 'ozi-ui');
        }

        // 3.x (K1 camada 5): o hospedeiro das camadas Livewire, só com o Livewire instalado (ele é opcional)
        $this->loadViewsFrom(__DIR__ . '/../resources/views', 'ozi');
        // 3.x (B13): <x-ozi-select>, <x-ozi-input>... Sem prefixo: o nome do arquivo já leva a marca, e um
        // resources/views/components/ozi-select.blade.php do app vence o do pacote
        Blade::anonymousComponentPath(__DIR__ . '/../resources/views/components');
        // (o provider do Livewire registrou os bindings no register(), que roda antes de todo boot())
        if (class_exists(\Livewire\Livewire::class) && $this->app->bound(\Livewire\LivewireManager::class)) {
            \Livewire\Livewire::component('ozi-layer-host', \OziUI\Core\Livewire\OziLayerHost::class);
        }

        Blade::directive('oziStyles', function (string $expression) {
            $expr = empty(trim($expression)) ? '[]' : $expression;
            return "<?php echo app(\OziUI\Core\OziAssets::class)->styles({$expr}); ?>";
        });

        Blade::directive('oziScripts', function (string $expression) {
            $expr = empty(trim($expression)) ? '[]' : $expression;
            return "<?php echo app(\OziUI\Core\OziAssets::class)->scripts({$expr}); ?>";
        });
    }

    public function register(): void
    {
        // Config disponível sem publish (ozi-ui.base_path, plugins, debug).
        $this->mergeConfigFrom(__DIR__ . '/../config/ozi-ui.php', 'ozi-ui');

        $this->app->singleton(OziAssets::class, function () {
            return new OziAssets();
        });
    }

    /**
     * Rota-fallback que serve os assets direto do pacote — instala e funciona
     * com um único `composer require`, sem `vendor:publish`.
     *
     * Em produção, quem rodar o publish coloca os arquivos no public/ e o
     * webserver os entrega antes de chegar ao PHP: esta rota nunca dispara.
     * Ou seja, publish vira otimização, não requisito.
     *
     * O prefixo espelha config('ozi-ui.base_path') — a mesma base que o
     * OziAssets usa em asset('plugins/ozi-ui/...').
     *
     * ⚠️ A closure é `static` e recebe os escalares por `use` DE PROPÓSITO.
     * Uma closure de rota que captura `$this` arrasta o ServiceProvider inteiro
     * — e, com ele, o container — para o `laravel/serializable-closure` quando
     * o app roda `php artisan route:cache`, estourando a memória. A falha não
     * aparece em desenvolvimento: aparece no deploy, que é onde o route:cache
     * roda. Não volte a usar `$this` aqui.
     */
    protected function registerAssetRoute(): void
    {
        $base = trim((string) config('ozi-ui.base_path', 'plugins/ozi-ui'), '/');

        $assetsRoot = $this->assetsRoot;
        $mimes      = $this->mimes;
        // 3.x (porta dos satélites): `satellites/<nome>/…` sai da pasta do satélite. Só escalares no `use`.
        $satellites = OziSatellites::roots();

        Route::get($base . '/{path}', static function (string $path) use ($assetsRoot, $mimes, $satellites) {
            $from = $assetsRoot;
            if (preg_match('#^satellites/([a-z][a-z0-9-]*)/(.+)$#', $path, $m) && isset($satellites[$m[1]])) {
                $from = $satellites[$m[1]];
                $path = $m[2];
            }
            $root = realpath($from);
            $file = realpath($from . '/' . $path);

            // 404 se: base inacessível, path traversal para fora da raiz, ou não é arquivo.
            abort_if(
                $root === false
                    || $file === false
                    || !str_starts_with($file, $root . DIRECTORY_SEPARATOR)
                    || !is_file($file),
                404
            );

            $ext = strtolower(pathinfo($file, PATHINFO_EXTENSION));
            abort_unless(isset($mimes[$ext]), 404);

            $response = new BinaryFileResponse($file);
            $response->headers->set('Content-Type', $mimes[$ext]);
            $response->setAutoLastModified();

            // O OziAssets já faz cache-busting via ?v=; em debug evitamos cache
            // agressivo para o dev ver alterações sem trocar a versão.
            if (config('app.debug')) {
                $response->headers->set('Cache-Control', 'no-cache, must-revalidate');
            } else {
                $response->setPublic();
                $response->setMaxAge(31536000);
                $response->headers->addCacheControlDirective('immutable');
            }

            return $response;
        })
            ->where('path', '.*')
            ->name('ozi-ui.asset');
    }
}
