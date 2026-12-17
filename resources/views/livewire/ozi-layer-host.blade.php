{{--
    <livewire:ozi-layer-host /> (K1 camada 5, ozi-modal.md §11): cada camada pedida, desenhada no servidor com a mesma
    casca que o motor monta em JS (build() de modules/ozi-layer; um aceite compara as duas). O componente pedido fica
    no corpo. wire:ignore.self: o motor põe no elemento as classes, o estilo, o `open` e o estado, e a atualização do
    Livewire não os tira; o que está dentro continua sendo atualizado.
--}}
<div data-ozi-layer-host>
    @foreach ($layers as $layer)
        @php
            $p   = 'ozi-' . $layer['type'];
            $o   = $layer['options'];
            $div = $layer['type'] === 'sidebar' && !empty($o['noBackdrop']);
            $title = (string) ($o['title'] ?? '');
        @endphp
        <{{ $div ? 'div' : 'dialog' }} id="{{ $layer['id'] }}" wire:key="{{ $layer['id'] }}" wire:ignore.self class="{{ $p }}"
            data-ozi-layer-item="{{ json_encode(['type' => $layer['type'], 'options' => \OziUI\Core\Livewire\OziLayerHost::jsOptions($o)], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES) }}"
            @if ($div) popover="manual" role="dialog" @endif>
            <div class="{{ $p }}-panel" tabindex="-1">
                <header class="{{ $p }}-header">
                    @if (!empty($o['icon']))<i class="{{ $p }}-icon {{ $o['icon'] }}" aria-hidden="true"></i>@endif
                    <h2 class="{{ $p }}-title" id="{{ $layer['id'] }}-title" @if ($title === '') hidden @endif>{{ $title }}</h2>
                    <button type="button" class="{{ $p }}-close" data-{{ $p }}-close aria-label="{{ \OziUI\Core\Livewire\OziLayerHost::closeLabel() }}"><svg viewBox="0 0 24 24" width="1em" height="1em" aria-hidden="true" focusable="false"><path fill="currentColor" d="M19,6.41L17.59,5L12,10.59L6.41,5L5,6.41L10.59,12L5,17.59L6.41,19L12,13.41L17.59,19L19,17.59L13.41,12L19,6.41Z"/></svg></button>
                </header>
                <div class="{{ $p }}-body">
                    @livewire($layer['component'], $layer['params'], key($layer['id'] . '-c'))
                </div>
            </div>
        </{{ $div ? 'div' : 'dialog' }}>
    @endforeach
</div>
