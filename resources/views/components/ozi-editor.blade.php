{{-- <x-ozi-editor>: o ozi-editor na moldura, em HTML ou Markdown. Sem wire:ignore (o editor atravessa o redesenho). 3.x, B13. --}}
{{-- manifest: skip=html,md,required,required-message,disabled rename=class:classes --}}
@props([
    // >>> manifest:props gerado por tools/build-manifest.mjs, não editar à mão
    'theme' => null,
    'tools' => null,
    'toolsSm' => null,
    'toolsMd' => null,
    'toolsLg' => null,
    'toolsXl' => null,
    'toolsXxl' => null,
    'toolsScroll' => null,
    'toolsScrollSm' => null,
    'toolsScrollMd' => null,
    'toolsScrollLg' => null,
    'toolsScrollXl' => null,
    'toolsScrollXxl' => null,
    'classes' => null,
    'uploadUrl' => null,
    'uicolor' => null,
    'placeholder' => null,
    'height' => null,
    'counter' => null,
    'maxlength' => null,
    'ctrlEnter' => null,
    'sanitize' => null,
    'log' => null,
    // <<< manifest:props
    'name' => null,
    'label' => null,
    'hint' => null,
    'id' => null,
    'value' => null,
    'required' => null,
    'requiredMessage' => null,
    'markdown' => false,
])
@php
    [$attributes, $css, $partData] = \OziUI\Core\OziField::parts('editor', $attributes);
    $field = \OziUI\Core\OziField::make('editor', $name, $id, $hint, $attributes, $errors ?? null);
    // ['lead' => 'Destaque'] → "lead:Destaque", como o atributo lê; o class="…" da tag é o da moldura
    if (is_array($classes)) {
        $classes = implode(', ', array_map(static fn ($k, $v) => is_int($k) ? $v : $k . ':' . $v, array_keys($classes), $classes));
    }
    $area = ['id' => $field->id, 'name' => $name ?? $field->name, 'data-ozi-editor-' . ($markdown ? 'md' : 'html') => $field->name] + \OziUI\Core\OziField::data('editor', [
        // >>> manifest:attrs gerado por tools/build-manifest.mjs, não editar à mão
        'theme' => $theme,
        'tools' => $tools,
        'tools-sm' => $toolsSm,
        'tools-md' => $toolsMd,
        'tools-lg' => $toolsLg,
        'tools-xl' => $toolsXl,
        'tools-xxl' => $toolsXxl,
        'tools-scroll' => $toolsScroll,
        'tools-scroll-sm' => $toolsScrollSm,
        'tools-scroll-md' => $toolsScrollMd,
        'tools-scroll-lg' => $toolsScrollLg,
        'tools-scroll-xl' => $toolsScrollXl,
        'tools-scroll-xxl' => $toolsScrollXxl,
        'class' => $classes,
        'upload-url' => $uploadUrl,
        'uicolor' => $uicolor,
        'placeholder' => $placeholder,
        'height' => $height,
        'counter' => $counter,
        'maxlength' => $maxlength,
        'ctrl-enter' => $ctrlEnter,
        'sanitize' => $sanitize,
        'log' => $log,
        // <<< manifest:attrs
    ]) + \OziUI\Core\OziField::required($required, $requiredMessage) + $partData;
    if ($field->hintId) $area['aria-describedby'] = trim($field->hintId . ' ' . html_entity_decode((string) $attributes->get('aria-describedby'), ENT_QUOTES));
    $frame = ['data-ozi-field' => ''] + array_filter(['data-ozi-error' => $field->error]);
@endphp
<div {{ \OziUI\Core\OziField::main($attributes->only(['wire:key', 'class']), \OziUI\Core\OziField::css('field', $css['field']))->merge($frame) }}>
    @if (\OziUI\Core\OziField::filled($label))
        <label class="{{ \OziUI\Core\OziField::css('label', $css['label']) }}" for="{{ $field->id }}">{{ $label }}</label>
    @endif
    <textarea {{ $attributes->except(array_merge(['wire:key', 'class'], $field->hintId ? ['aria-describedby'] : []))->class(\OziUI\Core\OziField::css('input'))->merge($area) }}>{{ $field->inputValue('text', $value) }}</textarea>
    @if ($field->hintId)
        <small class="{{ \OziUI\Core\OziField::css('hint', $css['hint']) }}" id="{{ $field->hintId }}">{{ $hint }}</small>
    @endif
</div>
