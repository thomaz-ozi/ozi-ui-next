{{-- <x-ozi-sidebar>: o conteúdo de um ozi-sidebar, com as opções na tag; abre com data-ozi-sidebar="#id". 3.x, B13. --}}
{{-- manifest: skip=close,id --}}
@props([
    // >>> manifest:props gerado por tools/build-manifest.mjs, não editar à mão
    'position' => null,
    'width' => null,
    'height' => null,
    'open' => null,
    'title' => null,
    'icon' => null,
    'noBackdrop' => null,
    'static' => null,
    'keep' => null,
    // <<< manifest:props
    'id' => null,
    'footer' => null,
])
@php
    [$attributes, , $partData] = \OziUI\Core\OziField::parts('sidebar', $attributes);
    if (!\OziUI\Core\OziField::filled($id)) {
        throw new InvalidArgumentException('<x-ozi-sidebar> needs an id: the button opens it with data-ozi-sidebar="#id"');
    }
    // -id é o da camada aberta (o do <template> já está em uso na página); com ele o keep funciona
    $root = ['id' => $id, 'data-ozi-sidebar-id' => $id . '-sidebar'] + \OziUI\Core\OziField::data('sidebar', [
        // >>> manifest:attrs gerado por tools/build-manifest.mjs, não editar à mão
        'position' => $position,
        'width' => $width,
        'height' => $height,
        'open' => $open,
        'title' => $title,
        'icon' => $icon,
        'no-backdrop' => $noBackdrop === false ? null : $noBackdrop,
        'static' => $static === false ? null : $static,
        'keep' => $keep === false ? null : $keep,
        // <<< manifest:attrs
    ]) + $partData;
    // a classe da tag é a do painel: o <template> não aparece
    if (\OziUI\Core\OziField::filled($attributes->get('class'))) $root['data-ozi-sidebar-class-panel'] = html_entity_decode(trim((string) $attributes->get('class')), ENT_QUOTES);
@endphp
<template {{ $attributes->except('class')->merge($root) }}>
    {{ $slot }}
    @if ($footer !== null)
        <footer>{{ $footer }}</footer>
    @endif
</template>
