{{-- <x-ozi-alert>: o ozi-alert; sem mensagem e sem conteúdo, não desenha nada. 3.x, B13. --}}
{{-- manifest: skip=close --}}
@props([
    // >>> manifest:props gerado por tools/build-manifest.mjs, não editar à mão
    'dismissible' => null,
    // <<< manifest:props
    'type' => 'info',
    'title' => null,
    'icon' => null,
    'message' => null,
])
@php
    [$attributes, $css, $partData] = \OziUI\Core\OziField::parts('alert', $attributes);
    $type = \OziUI\Core\OziField::alertType($type);
    $text = \OziUI\Core\OziField::message($message);
    $root = ['data-ozi-alert' => $type, 'role' => in_array($type, ['danger', 'warning'], true) ? 'alert' : 'status']
        + \OziUI\Core\OziField::data('alert', [
        // >>> manifest:attrs gerado por tools/build-manifest.mjs, não editar à mão
        'dismissible' => $dismissible === false ? null : $dismissible,
        // <<< manifest:attrs
    ]) + $partData;
@endphp
@if ($text !== '' || \OziUI\Core\OziField::hasContent($slot))
<div {{ $attributes->merge($root) }}>
    @if (\OziUI\Core\OziField::filled($icon))
        <i class="{{ trim("ozi-alert-icon {$icon} {$css['icon']}") }}" aria-hidden="true"></i>
    @endif
    @if (\OziUI\Core\OziField::filled($title))
        <div class="{{ trim("ozi-alert-title {$css['title']}") }}"><strong>{{ $title }}</strong></div>
    @endif
    @if (is_array($text))
        <ul>
            @foreach ($text as $item)
                <li>{{ $item }}</li>
            @endforeach
        </ul>
    @elseif ($text !== '')
        <div>{{ $text }}</div>
    @endif
    {{ $slot }}
</div>
@endif
