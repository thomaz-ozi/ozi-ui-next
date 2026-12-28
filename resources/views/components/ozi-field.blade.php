{{-- <x-ozi-field>: a moldura (label, dica, erro do servidor) em volta do campo do app. 3.x, B13. --}}
@props(['name' => null, 'label' => null, 'hint' => null, 'id' => null])
@php
    [$attributes, $css] = \OziUI\Core\OziField::parts('field', $attributes);
    $field = \OziUI\Core\OziField::make('field', $name, $id, $hint, $attributes, $errors ?? null);
    $inner = $field->wire((string) $slot);
    $frame = ['data-ozi-field' => ''] + array_filter(['data-ozi-error' => $field->error]);
    if ($inner['group']) $frame += array_filter(['role' => 'group', 'aria-describedby' => $field->hintId,
        'aria-labelledby' => \OziUI\Core\OziField::filled($label) ? $field->id . '-label' : null]);
@endphp
<div {{ \OziUI\Core\OziField::main($attributes, \OziUI\Core\OziField::css('field'))->merge($frame) }}>
    @if (\OziUI\Core\OziField::filled($label) && $inner['group'])
        <div class="{{ \OziUI\Core\OziField::css('label', $css['label']) }}" id="{{ $field->id }}-label">{{ $label }}</div>
    @elseif (\OziUI\Core\OziField::filled($label))
        <label class="{{ \OziUI\Core\OziField::css('label', $css['label']) }}" for="{{ $inner['id'] ?? $field->id }}">{{ $label }}</label>
    @endif
    {{ $inner['html'] }}
    @if ($field->hintId)
        <small class="{{ \OziUI\Core\OziField::css('hint', $css['hint']) }}" id="{{ $field->hintId }}">{{ $hint }}</small>
    @endif
</div>
