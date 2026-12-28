{{-- <x-ozi-time>: o ozi-time na moldura. Sem wire:ignore: o servidor troca min, max e disabled quando quiser. 3.x, B13. --}}
{{-- manifest: skip=total --}}
@props([
    // >>> manifest:props gerado por tools/build-manifest.mjs, não editar à mão
    'seconds' => null,
    'step' => null,
    'min' => null,
    'max' => null,
    'exclude' => null,
    'list' => null,
    'duration' => null,
    'start' => null,
    'overnight' => null,
    'hintMessage' => null,
    // <<< manifest:props
    'name' => null,
    'label' => null,
    'hint' => null,
    'id' => null,
    'value' => null,
    'required' => null,
    'requiredMessage' => null,
    'total' => null,
])
@php
    [$attributes, $css, $partData] = \OziUI\Core\OziField::parts('time', $attributes);
    if ($total !== null) {
        throw new InvalidArgumentException('<x-ozi-time>: "total" goes on the element that shows it, not on the field:'
            . ' <strong data-ozi-time-total="end-field-name"></strong>');
    }
    $field = \OziUI\Core\OziField::make('time', $name, $id, $hint, $attributes, $errors ?? null);
    $current = $field->inputValue('text', \OziUI\Core\OziField::clock($value));
    [$min, $max] = [\OziUI\Core\OziField::clock($min), \OziUI\Core\OziField::clock($max)];
    // name sempre: é por ele que o fim (start="…") e o total acham o campo
    $input = ['type' => 'text', 'id' => $field->id, 'name' => $name ?? $field->name, 'data-ozi-time' => $field->name] + \OziUI\Core\OziField::data('time', [
        // >>> manifest:attrs gerado por tools/build-manifest.mjs, não editar à mão
        'seconds' => $seconds === false ? null : $seconds,
        'step' => $step,
        'min' => $min,
        'max' => $max,
        'exclude' => $exclude,
        'list' => $list,
        'duration' => $duration,
        'start' => $start,
        'overnight' => $overnight === false ? null : $overnight,
        'hint-message' => $hintMessage,
        // <<< manifest:attrs
    ]) + \OziUI\Core\OziField::required($required, $requiredMessage) + $partData;
    if ($current !== null) $input['value'] = $current;
    if ($field->hintId) $input['aria-describedby'] = trim($field->hintId . ' ' . html_entity_decode((string) $attributes->get('aria-describedby'), ENT_QUOTES));
    $frame = ['data-ozi-field' => ''] + array_filter(['data-ozi-error' => $field->error]);
@endphp
<div {{ $attributes->only('wire:key')->class(\OziUI\Core\OziField::css('field', $css['field']))->merge($frame) }}>
    @if (\OziUI\Core\OziField::filled($label))
        <label class="{{ \OziUI\Core\OziField::css('label', $css['label']) }}" for="{{ $field->id }}">{{ $label }}</label>
    @endif
    <input {{ \OziUI\Core\OziField::main($attributes->except(array_merge(['wire:key'], $field->hintId ? ['aria-describedby'] : [])), \OziUI\Core\OziField::css('input'))->merge($input) }}>
    @if ($field->hintId)
        <small class="{{ \OziUI\Core\OziField::css('hint', $css['hint']) }}" id="{{ $field->hintId }}">{{ $hint }}</small>
    @endif
</div>
