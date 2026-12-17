<?php

namespace OziUI\Core\Livewire;

use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;
use Livewire\Attributes\On;
use Livewire\Component;
use OziUI\Core\OziLayer;

/**
 * <livewire:ozi-layer-host />: o hospedeiro das camadas Livewire (K1 camada 5, decidido com o autor, 17/12,
 * ozi-modal.md §11). Uma vez no layout. Guarda a lista das camadas abertas (modal e sidebar, na ordem da pilha) e
 * desenha cada uma no servidor, com a casca inteira e o componente pedido dentro do corpo; o JS
 * (integrations/adapters/ozi-layer-host.js) só pede ao motor para assumi-la. Nada é movido no DOM.
 *
 * Só abre pedido assinado (OziLayer). A entrada sai quando o JS avisa que a camada fechou (depois da animação);
 * com keep ela fica, oculta, e o mesmo id a mostra de novo.
 */
class OziLayerHost extends Component
{
    /** @var array<int, array{id:string, type:string, component:string, params:array, options:array, hidden?:bool}> */
    public array $layers = [];

    #[On(OziLayer::EVENT)]
    public function openLayer(string $type = '', string $name = '', array $params = [], array $options = [], string $signature = ''): void
    {
        $component = $name;
        $payload = ['type' => $type, 'name' => $name, 'params' => $params, 'options' => $options];
        if (!OziLayer::verify($payload, $signature)) {
            Log::warning('ozi-layer-host: refused to open "' . $component . '" (request without a valid signature)');
            if (config('app.debug')) {
                $this->dispatch('ozi-layer-refused', name: $component);
            }
            $this->skipRender();

            return;
        }

        $id = trim((string) ($options['id'] ?? ''));
        if ($id === '') {
            $id = 'ozi-lw-' . Str::lower(Str::random(10));
        }
        foreach ($this->layers as $i => $layer) {
            if ($layer['id'] !== $id) {
                continue;
            }
            if (!empty($layer['hidden'])) {   // a guardada (keep) volta pelo id, com o estado que tinha
                $this->layers[$i]['hidden'] = false;
                $this->dispatch('ozi-layer-show', type: $layer['type'], id: $id);
            }
            $this->skipRender();

            return;
        }

        $options['id'] = $id;
        $this->layers[] = ['id' => $id, 'type' => $type, 'component' => $component, 'params' => $params, 'options' => $options];
    }

    /** O JS avisa que a camada fechou (depois da animação): sai da lista, ou fica oculta com keep. */
    public function closed(string $id): void
    {
        foreach ($this->layers as $i => $layer) {
            if ($layer['id'] !== $id) {
                continue;
            }
            if (!empty($layer['options']['keep'])) {
                $this->layers[$i]['hidden'] = true;
                $this->skipRender();

                return;
            }
            unset($this->layers[$i]);
            $this->layers = array_values($this->layers);

            return;
        }
        $this->skipRender();
    }

    public function render()
    {
        return view('ozi::livewire.ozi-layer-host');
    }

    /** As opções no formato do JS (os nomes dos atributos: `noBackdrop` → `no-backdrop`). */
    public static function jsOptions(array $options): array
    {
        $out = [];
        foreach ($options as $key => $value) {
            $out[$key === 'noBackdrop' ? 'no-backdrop' : $key] = $value;
        }

        return $out;
    }

    /** O rótulo do X no idioma do app (o motor usa o common.close do core; aqui o servidor desenha). */
    public static function closeLabel(): string
    {
        $locale = strtolower((string) app()->getLocale());

        return match (true) {
            str_starts_with($locale, 'pt') => 'Fechar',
            str_starts_with($locale, 'es') => 'Cerrar',
            default                        => 'Close',
        };
    }
}
