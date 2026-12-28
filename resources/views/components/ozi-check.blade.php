{{-- <x-ozi-check>: lista de caixas de marcar com :options, "todas", mínimo e máximo. 3.x, B13. --}}
{{-- manifest: skip=switch,group,item,scope --}}
@props([
    // >>> manifest:props gerado por tools/build-manifest.mjs, não editar à mão
    'min' => null,
    'max' => null,
    'minMessage' => null,
    // <<< manifest:props
    'name' => null,
    'label' => null,
    'hint' => null,
    'id' => null,
    'value' => null,
    'required' => null,
    'requiredMessage' => null,
    'options' => null,
    'optionValue' => null,
    'optionLabel' => null,
    'all' => null,
    'disabled' => null,
])
@php
    [$attributes, $css] = \OziUI\Core\OziField::parts('check', $attributes);
    $field = \OziUI\Core\OziField::make('check', $name, $id, $hint, $attributes, $errors ?? null);
    $items = \OziUI\Core\OziField::select(\OziUI\Core\OziField::options('check', $options, ['value' => $optionValue, 'label' => $optionLabel]), $field->value($value));
    $rule = \OziUI\Core\OziField::required($required, $requiredMessage);
    if (isset($rule['data-ozi-required'])) {
        $min ??= 1;
        unset($rule['data-ozi-required']);
    }
    // o modelo é de cada caixa; o resto dos atributos, do elemento que contém a lista
    $isModel = fn ($v, $k) => (bool) preg_match('/^(wire:model|x-model)(\.|$)/', $k);
    $off = $disabled !== null && $disabled !== false;
    // o nome do grupo é o do campo (o `name` do ozi:change, como no select); o escopo separa duas listas de mesmo nome
    $group = $field->name;
    $box = fn (array $own) => $attributes->filter($isModel)->class(\OziUI\Core\OziField::css('checkInput', $css['input']))
        ->merge(['type' => 'checkbox', 'disabled' => $off] + $own);
    $root = ['id' => $field->id, 'role' => 'group', 'data-ozi-check-scope' => ''] + \OziUI\Core\OziField::data('check', [
        // >>> manifest:attrs gerado por tools/build-manifest.mjs, não editar à mão
        'min' => $min,
        'max' => $max,
        'min-message' => $minMessage,
        // <<< manifest:attrs
    ]) + $rule;
    if (\OziUI\Core\OziField::filled($label)) $root['aria-labelledby'] = $field->id . '-label';
    if ($field->hintId) $root['aria-describedby'] = $field->hintId;
    $frame = ['data-ozi-field' => ''] + array_filter(['data-ozi-error' => $field->error]);
    $plainName = preg_replace('/\[\]$/', '', $name ?? $field->name);
@endphp
<div {{ $attributes->only('wire:key')->class(\OziUI\Core\OziField::css('field', $css['field']))->merge($frame) }}>
    @if (\OziUI\Core\OziField::filled($label))
        <div class="{{ \OziUI\Core\OziField::css('label', $css['label']) }}" id="{{ $field->id }}-label">{{ $label }}</div>
    @endif
    @if (!$field->bound)
        {{-- nenhuma marcada: o navegador não manda nada; com este campo o servidor recebe vazio --}}
        <input type="hidden" name="{{ $plainName }}" value="" @disabled($off)>
    @endif
    <div {{ $attributes->except('wire:key')->filter(fn ($v, $k) => !$isModel($v, $k))->merge($root) }}>
        @if (\OziUI\Core\OziField::filled($all))
            <div class="{{ \OziUI\Core\OziField::css('check', $css['item']) }}">
                <input {{ (new \Illuminate\View\ComponentAttributeBag())->class(\OziUI\Core\OziField::css('checkInput', $css['input']))->merge(['type' => 'checkbox', 'id' => $field->id . '-all', 'data-ozi-check-group' => $group, 'disabled' => $off]) }}>
                <label class="{{ \OziUI\Core\OziField::css('checkLabel', $css['item-label']) }}" for="{{ $field->id }}-all">{{ $all }}</label>
            </div>
        @endif
        @foreach ($items as $i => $item)
            <div class="{{ \OziUI\Core\OziField::css('check', $css['item']) }}" wire:key="{{ $field->id }}-{{ $item['value'] }}">
                <input {{ $box(['id' => $field->id . '-' . $i, 'name' => $plainName . '[]', 'value' => (string) $item['value'], 'data-ozi-check-item' => $group, 'checked' => !empty($item['selected'])]) }}>
                <label class="{{ \OziUI\Core\OziField::css('checkLabel', $css['item-label']) }}" for="{{ $field->id }}-{{ $i }}">{{ $item['label'] }}</label>
            </div>
        @endforeach
    </div>
    @if ($field->hintId)
        <small class="{{ \OziUI\Core\OziField::css('hint', $css['hint']) }}" id="{{ $field->hintId }}">{{ $hint }}</small>
    @endif
</div>
