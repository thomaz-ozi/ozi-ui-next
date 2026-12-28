{{-- <x-ozi-input>: um <input> nativo na moldura. O que não é prop vai direto para o <input>. 3.x, B13. --}}
@props(['name' => null, 'label' => null, 'hint' => null, 'id' => null, 'type' => 'text', 'value' => null, 'requiredMessage' => null])
@php
    [$attributes, $css] = \OziUI\Core\OziField::parts('input', $attributes);
    $field = \OziUI\Core\OziField::make('input', $name, $id, $hint, $attributes, $errors ?? null);
    $current = $field->inputValue(strtolower($type), $value);
    // name="tags[]" continua com os colchetes no envio
    $input = ['type' => $type, 'id' => $field->id, 'name' => $name ?? $field->name] + \OziUI\Core\OziField::required(null, $requiredMessage);
    if ($current !== null) $input['value'] = $current;
    if ($field->hintId) $input['aria-describedby'] = trim($field->hintId . ' ' . html_entity_decode((string) $attributes->get('aria-describedby'), ENT_QUOTES));
    $frame = ['data-ozi-field' => ''] + array_filter(['data-ozi-error' => $field->error]);
@endphp
<div {{ $attributes->only('wire:key')->class(\OziUI\Core\OziField::css('field', $css['field']))->merge($frame) }}>
    @if (\OziUI\Core\OziField::filled($label))
        <label class="{{ \OziUI\Core\OziField::css('label', $css['label']) }}" for="{{ $field->id }}">{{ $label }}</label>
    @endif
    <input {{ \OziUI\Core\OziField::main($attributes->except($field->hintId ? ['wire:key', 'aria-describedby'] : 'wire:key'), \OziUI\Core\OziField::css('input'))->merge($input) }}>
    @if ($field->hintId)
        <small class="{{ \OziUI\Core\OziField::css('hint', $css['hint']) }}" id="{{ $field->hintId }}">{{ $hint }}</small>
    @endif
</div>
