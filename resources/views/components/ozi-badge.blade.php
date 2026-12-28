{{-- <x-ozi-badge>: a etiqueta de estado. Vazia, não desenha nada; zero aparece. Só CSS. 3.x, B13. --}}
@props(['type' => 'secondary', 'value' => null, 'icon' => null])
@php
    [$attributes, $css] = \OziUI\Core\OziField::parts('badge', $attributes);
    $type = \OziUI\Core\OziField::alertType($type, 'badge');
    $text = \OziUI\Core\OziField::text($value);
@endphp
@if ($text !== '' || \OziUI\Core\OziField::hasContent($slot))
<span {{ $attributes->merge(['data-ozi-badge' => $type]) }}>@if (\OziUI\Core\OziField::filled($icon))<i class="{{ trim("ozi-badge-icon {$icon} {$css['icon']}") }}" aria-hidden="true"></i>@endif{{ $text !== '' ? $text : '' }}{{ \OziUI\Core\OziField::hasContent($slot) ? $slot : '' }}</span>
@endif
