{{-- <x-ozi-card>: título, ações, corpo e rodapé; só sai a parte usada. Só CSS. 3.x, B13. --}}
@props(['title' => null, 'icon' => null, 'heading' => 3, 'actions' => null, 'footer' => null])
@php
    [$attributes, $css] = \OziUI\Core\OziField::parts('card', $attributes);
    if (!in_array((string) $heading, ['1', '2', '3', '4', '5', '6'], true)) {
        throw new InvalidArgumentException("<x-ozi-card>: heading=\"{$heading}\"; use 1 to 6 (the level of the title: <h1> to <h6>)");
    }
    $has = fn ($part) => \OziUI\Core\OziField::hasContent($part);
    $cls = fn ($part) => trim("ozi-card-{$part} {$css[$part]}");
@endphp
<div {{ $attributes->merge(['data-ozi-card' => '']) }}>
    @if ($has($title) || $has($actions) || \OziUI\Core\OziField::filled($icon))
        <div class="{{ $cls('header') }}">
            @if (\OziUI\Core\OziField::filled($icon))
                <i class="{{ trim("ozi-card-icon {$icon} {$css['icon']}") }}" aria-hidden="true"></i>
            @endif
            @if ($has($title))
                <h{{ $heading }} class="{{ $cls('title') }}">{{ $title }}</h{{ $heading }}>
            @endif
            @if ($has($actions))
                <div class="{{ $cls('actions') }}">{{ $actions }}</div>
            @endif
        </div>
    @endif
    @if ($has($slot))
        <div class="{{ $cls('body') }}">{{ $slot }}</div>
    @endif
    @if ($has($footer))
        <div class="{{ $cls('footer') }}">{{ $footer }}</div>
    @endif
</div>
