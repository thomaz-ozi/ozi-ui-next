{{-- <x-ozi-auth-confirm>: a confirmação da senha. 3.x, B13. --}}
@props(['name' => 'password_confirmation', 'label' => null, 'hint' => null, 'id' => null, 'required' => null, 'requiredMessage' => null,
    'toggle' => null])
@php
    [$attributes, $css, $partData] = \OziUI\Core\OziField::parts('auth-confirm', $attributes);
    $field = \OziUI\Core\OziField::make('auth-confirm', $name, $id, $hint, $attributes, $errors ?? null);
    // a senha nunca volta para o HTML (nem o old())
    $input = ['type' => 'password', 'id' => $field->id, 'name' => $name, 'autocomplete' => 'new-password', 'data-ozi-auth-confirm' => '']
        + \OziUI\Core\OziField::data('auth', ['toggle' => $toggle]) + \OziUI\Core\OziField::required($required, $requiredMessage) + $partData;
    if ($field->hintId) $input['aria-describedby'] = trim($field->hintId . ' ' . html_entity_decode((string) $attributes->get('aria-describedby'), ENT_QUOTES));
    $frame = ['data-ozi-field' => ''] + array_filter(['data-ozi-error' => $field->error]);
@endphp
<div {{ $attributes->only('wire:key')->class(\OziUI\Core\OziField::css('field', $css['field']))->merge($frame) }}>
    @if (\OziUI\Core\OziField::filled($label))
        <label class="{{ \OziUI\Core\OziField::css('label', $css['label']) }}" for="{{ $field->id }}">{{ $label }}</label>
    @endif
    <input {{ \OziUI\Core\OziField::main($attributes->except(array_merge(['wire:key', 'value', 'type'], $field->hintId ? ['aria-describedby'] : [])), \OziUI\Core\OziField::css('input'))->merge($input) }}>
    @if ($field->hintId)
        <small class="{{ \OziUI\Core\OziField::css('hint', $css['hint']) }}" id="{{ $field->hintId }}">{{ $hint }}</small>
    @endif
</div>
