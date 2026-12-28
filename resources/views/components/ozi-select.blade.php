{{-- <x-ozi-select>: o ozi-select na moldura, com wire:ignore, lista em PHP e erro do servidor. 3.x, B13. --}}
@props([
    // >>> manifest:props gerado por tools/build-manifest.mjs, não editar à mão
    'as' => null,
    'multiple' => null,
    'multipleGroup' => null,
    'multipleLabel' => null,
    'multipleCount' => null,
    'check' => null,
    'valuePlaceholder' => null,
    'valueIcon' => null,
    'searchPlaceholder' => null,
    'searchIcon' => null,
    'list' => null,
    'imageDimension' => null,
    'template' => null,
    'submitName' => null,
    'submitMode' => null,
    'submitExtra' => null,
    'disabled' => null,
    'loadUrl' => null,
    'loadMethod' => null,
    'loadParam' => null,
    'loadItemName' => null,
    'loadMin' => null,
    'loadDelay' => null,
    'loadPageParam' => null,
    'loadCache' => null,
    'creatable' => null,
    'creatableLabel' => null,
    'creatableSublabel' => null,
    'footerLabel' => null,
    'footerIcon' => null,
    'footerCall' => null,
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
    'optionImage' => null,
    'optionGroup' => null,
    'footer' => null,
])
@php
    [$attributes, $css, $partData] = \OziUI\Core\OziField::parts('select', $attributes);
    $field = \OziUI\Core\OziField::make('select', $name, $id, $hint, $attributes, $errors ?? null);
    // com "as", os nomes dos campos são os do app: a lista vai como veio e o componente traduz
    $current = $field->value($value);
    $items = $as !== null ? \OziUI\Core\OziField::aliased('select', $options, $as, $current) : \OziUI\Core\OziField::select(
        \OziUI\Core\OziField::options('select', $options, ['value' => $optionValue, 'label' => $optionLabel,
            'subLabel' => $optionSubLabel, 'image' => $optionImage, 'group' => $optionGroup]),
        $current);
    $root = ['id' => $field->id, 'data-ozi-select' => $field->name] + \OziUI\Core\OziField::data('select', [
        // >>> manifest:attrs gerado por tools/build-manifest.mjs, não editar à mão
        'as' => $as,
        'multiple' => $multiple,
        'multiple-group' => $multipleGroup,
        'multiple-label' => $multipleLabel,
        'multiple-count' => $multipleCount,
        'check' => $check === false ? null : $check,
        'value-placeholder' => $valuePlaceholder,
        'value-icon' => $valueIcon,
        'search-placeholder' => $searchPlaceholder,
        'search-icon' => $searchIcon,
        'list' => $list,
        'image-dimension' => $imageDimension,
        'template' => $template,
        'submit-name' => $submitName,
        'submit-mode' => $submitMode,
        'submit-extra' => $submitExtra,
        'disabled' => $disabled,
        'load-url' => $loadUrl,
        'load-method' => $loadMethod,
        'load-param' => $loadParam,
        'load-item-name' => $loadItemName,
        'load-min' => $loadMin,
        'load-delay' => $loadDelay,
        'load-page-param' => $loadPageParam,
        'load-cache' => $loadCache,
        'creatable' => $creatable,
        'creatable-label' => $creatableLabel,
        'creatable-sublabel' => $creatableSublabel,
        'footer-label' => $footerLabel,
        'footer-icon' => $footerIcon,
        'footer-call' => $footerCall,
        'log' => $log,
        // <<< manifest:attrs
    ]) + \OziUI\Core\OziField::required($required, $requiredMessage) + $partData;
    if ($field->hintId) $root['aria-describedby'] = $field->hintId;
    $frame = ['data-ozi-field' => ''] + array_filter(['data-ozi-error' => $field->error,
        'data-ozi-missing' => \OziUI\Core\OziField::missing($items, $current, \OziUI\Core\OziField::alias($as, 'value'))]);
@endphp
<div {{ $attributes->only('wire:key')->class(\OziUI\Core\OziField::css('field', $css['field']))->merge($frame) }}>
    @if (\OziUI\Core\OziField::filled($label))
        <label class="{{ \OziUI\Core\OziField::css('label', $css['label']) }}" for="{{ $field->id }}">{{ $label }}</label>
    @endif
    <div wire:ignore>
        <div {{ $attributes->except('wire:key')->merge($root) }}></div>
        @if ($footer !== null)
            <template data-ozi-select-footer="{{ $field->name }}">{{ $footer }}</template>
        @endif
    </div>
    @if ($options !== null)
        <script type="application/json" data-ozi-select-options="{{ $field->name }}">{{ \OziUI\Core\OziField::json($items) }}</script>
    @endif
    @if ($field->hintId)
        <small class="{{ \OziUI\Core\OziField::css('hint', $css['hint']) }}" id="{{ $field->hintId }}">{{ $hint }}</small>
    @endif
</div>
