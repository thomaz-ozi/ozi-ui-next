{{-- <x-ozi-autocomplete>: o ozi-autocomplete na moldura, com wire:ignore, lista em PHP e erro do servidor. 3.x, B13. --}}
@props([
    // >>> manifest:props gerado por tools/build-manifest.mjs, não editar à mão
    'hiddenName' => null,
    'as' => null,
    'msgEmpty' => null,
    'msgSearch' => null,
    'unique' => null,
    'uniqueMessage' => null,
    'free' => null,
    'loadUrl' => null,
    'loadMethod' => null,
    'loadParam' => null,
    'loadMin' => null,
    'loadDelay' => null,
    'loadItemName' => null,
    'loadPageParam' => null,
    'loadCache' => null,
    'log' => null,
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
    'optionSubLabel' => null,
])
@php
    [$attributes, $css, $partData] = \OziUI\Core\OziField::parts('autocomplete', $attributes);
    $field = \OziUI\Core\OziField::make('autocomplete', $name, $id, $hint, $attributes, $errors ?? null);
    $current = $field->value($value);
    // com "as", os nomes dos campos são os do app: a lista vai como veio e o componente traduz
    $items = $as !== null ? \OziUI\Core\OziField::aliased('autocomplete', $options, $as, $current) : \OziUI\Core\OziField::select(
        \OziUI\Core\OziField::options('autocomplete', $options, ['value' => $optionValue, 'label' => $optionLabel, 'subLabel' => $optionSubLabel]), $current);
    // o texto da opção atual já sai no HTML (a página abre com ele); sem a opção, vai o valor (e o componente avisa)
    $picked = $current === null ? null : (array_values(array_filter($items, static fn ($o) => $o['selected'] ?? false))[0] ?? null);
    $text = $picked !== null ? (string) ($picked[\OziUI\Core\OziField::alias($as, 'label')] ?? '') : $field->inputValue('text', $value);
    // quem envia é o campo oculto do componente; name="itens[]" continua com os colchetes
    if ($hiddenName === null && str_ends_with((string) $name, '[]')) $hiddenName = $name;
    $input = ['type' => 'text', 'id' => $field->id, 'data-ozi-autocomplete' => $field->name] + \OziUI\Core\OziField::data('autocomplete', [
        // >>> manifest:attrs gerado por tools/build-manifest.mjs, não editar à mão
        'hidden-name' => $hiddenName,
        'as' => $as,
        'msg-empty' => $msgEmpty,
        'msg-search' => $msgSearch,
        'unique' => $unique,
        'unique-message' => $uniqueMessage,
        'free' => $free,
        'load-url' => $loadUrl,
        'load-method' => $loadMethod,
        'load-param' => $loadParam,
        'load-min' => $loadMin,
        'load-delay' => $loadDelay,
        'load-item-name' => $loadItemName,
        'load-page-param' => $loadPageParam,
        'load-cache' => $loadCache,
        'log' => $log,
        // <<< manifest:attrs
    ]) + \OziUI\Core\OziField::required($required, $requiredMessage) + $partData;
    if ($text !== null && $text !== '') $input['value'] = $text;
    if ($field->hintId) $input['aria-describedby'] = trim($field->hintId . ' ' . html_entity_decode((string) $attributes->get('aria-describedby'), ENT_QUOTES));
    $frame = ['data-ozi-field' => ''] + array_filter(['data-ozi-error' => $field->error]);
@endphp
<div {{ $attributes->only('wire:key')->class(\OziUI\Core\OziField::css('field', $css['field']))->merge($frame) }}>
    @if (\OziUI\Core\OziField::filled($label))
        <label class="{{ \OziUI\Core\OziField::css('label', $css['label']) }}" for="{{ $field->id }}">{{ $label }}</label>
    @endif
    <div wire:ignore>
        <input {{ \OziUI\Core\OziField::main($attributes->except(array_merge(['wire:key'], $field->hintId ? ['aria-describedby'] : [])), \OziUI\Core\OziField::css('input'))->merge($input) }}>
    </div>
    @if ($options !== null)
        <script type="application/json" data-ozi-autocomplete-options="{{ $field->name }}">{{ \OziUI\Core\OziField::json($items) }}</script>
    @endif
    @if ($field->hintId)
        <small class="{{ \OziUI\Core\OziField::css('hint', $css['hint']) }}" id="{{ $field->hintId }}">{{ $hint }}</small>
    @endif
</div>
