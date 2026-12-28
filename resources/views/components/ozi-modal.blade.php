{{-- <x-ozi-modal>: o conteúdo de um ozi-modal, com as opções na tag; abre com data-ozi-modal="#id". 3.x, B13. --}}
{{-- manifest: skip=close,id --}}
@props([
    // >>> manifest:props gerado por tools/build-manifest.mjs, não editar à mão
    'open' => null,
    'title' => null,
    'icon' => null,
    'size' => null,
    'scroll' => null,
    'static' => null,
    'keep' => null,
    // <<< manifest:props
    'id' => null,
    'footer' => null,
])
@php
    if (!\OziUI\Core\OziField::filled($id)) {
        throw new InvalidArgumentException('<x-ozi-modal> needs an id: the button opens it with data-ozi-modal="#id"');
    }
    // -id é o da camada aberta (o do <template> já está em uso na página); com ele o keep funciona
    $root = ['id' => $id, 'data-ozi-modal-id' => $id . '-modal'] + \OziUI\Core\OziField::data('modal', [
        // >>> manifest:attrs gerado por tools/build-manifest.mjs, não editar à mão
        'open' => $open,
        'title' => $title,
        'icon' => $icon,
        'size' => $size,
        'scroll' => $scroll === false ? null : $scroll,
        'static' => $static === false ? null : $static,
        'keep' => $keep === false ? null : $keep,
        // <<< manifest:attrs
    ]);
@endphp
<template {{ $attributes->merge($root) }}>
    {{ $slot }}
    @if ($footer !== null)
        <footer>{{ $footer }}</footer>
    @endif
</template>
