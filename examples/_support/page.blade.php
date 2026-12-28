{{-- A página de exemplos das bancadas: cada cenário ao vivo e o código do arquivo que está rodando (3.x, B30). --}}
@extends('layouts.app')
@section('title', "Exemplos: {$component}")
@section('content')
    <style>
        .ex-item { margin: 0 0 2.5rem; max-width: 860px; scroll-margin-top: 1rem; }
        .ex-item h2 { font-size: 1.25rem; font-weight: 600; margin: 0 0 .75rem; }
        .ex-nav { display: flex; flex-wrap: wrap; gap: .5rem; margin: 0 0 2rem; padding: 0; list-style: none; }
        .ex-nav.ex-all { margin-bottom: 1rem; }
        .ex-nav a[aria-current] { background: #1f2937; color: #fff; }
        .ex-nav a, .ex-tabs button { display: inline-block; padding: .25rem .75rem; border: 1px solid #d1d5db; border-radius: .375rem; background: #fff; color: #1f2937; font-size: .875rem; text-decoration: none; cursor: pointer; }
        .ex-tabs button[aria-selected="true"] { background: #1f2937; border-color: #1f2937; color: #fff; }
        .ex-live { border: 1px solid #d1d5db; border-radius: .5rem .5rem 0 0; background: #fff; padding: 1.25rem; }
        .ex-live form { max-width: 460px; }
        .ex-live form > * { margin-bottom: 1rem; }
        .ex-live textarea { width: 100%; padding: .5rem .75rem; border: 1px solid #d1d5db; border-radius: .375rem; }
        .ex-live th, .ex-live td { padding: .25rem 1rem .25rem 0; text-align: left; }
        .ex-live label:has(input[type="radio"]) { display: block; }
        .ex-live a { text-decoration: underline; }
        .ex-live button[type="button"]:not([class]), dialog button[type="button"]:not([class]) { padding: .25rem .75rem; border: 1px solid #d1d5db; border-radius: .375rem; background: #fff; color: #1f2937; cursor: pointer; }
        .ex-live button[type="submit"], dialog button[type="submit"] { padding: .5rem 1.25rem; border: 0; border-radius: .375rem; background: #1f2937; color: #fff; cursor: pointer; }
        .ex-tabs { display: flex; gap: .5rem; padding: .5rem; border: 1px solid #d1d5db; border-top: 0; background: #f3f4f6; }
        .ex-tabs .ex-copy { margin-left: auto; }
        .ex-code { margin: 0; padding: 1rem; border-radius: 0 0 .5rem .5rem; background: #111827; color: #e5e7eb; font-size: .8125rem; line-height: 1.6; overflow-x: auto; }
        .ex-code code { color: inherit; white-space: pre; }
    </style>

    <h1 class="page-title">Exemplos: <code>{{ $component }}</code></h1>
    <p>O código abaixo de cada exemplo é o do arquivo que está rodando. Pode salvar: recarregar a página volta os dados ao começo.</p>
    <ul class="ex-nav ex-all">
        @foreach ($components as $name)
            <li><a href="{{ route('exemplos', $name) }}" @if ($name === $component) aria-current="page" @endif>{{ $name }}</a></li>
        @endforeach
    </ul>
    <ul class="ex-nav">
        @foreach ($scenarios as $key => $item)
            <li><a href="#{{ $key }}">{{ $item['title'] }}</a></li>
        @endforeach
    </ul>

    @foreach ($scenarios as $key => $item)
        @php($code = \OziUI\Examples\ExamplesServiceProvider::code($component, $key))
        <section class="ex-item" id="{{ $key }}">
            <h2>{{ $item['title'] }}</h2>
            <div class="ex-live">
                {!! \OziUI\Examples\ExamplesServiceProvider::render($component, $key) !!}
            </div>
            <div x-data="{ tab: 'Blade', copied: false }">
                <div class="ex-tabs" role="tablist">
                    @foreach (array_keys($code) as $tab)
                        <button type="button" role="tab" :aria-selected="(tab === '{{ $tab }}').toString()" @@click="tab = '{{ $tab }}'">{{ $tab }}</button>
                    @endforeach
                    <button type="button" class="ex-copy" x-text="copied ? 'Copiado' : 'Copiar'"
                            @@click="navigator.clipboard.writeText($root.querySelector('[data-tab=&quot;' + tab + '&quot;]').textContent).then(() => { copied = true; setTimeout(() => copied = false, 1500) })">Copiar</button>
                </div>
                @foreach ($code as $tab => $text)
                    <pre class="ex-code" x-show="tab === '{{ $tab }}'" @if (!$loop->first) style="display:none" @endif><code data-tab="{{ $tab }}">{{ $text }}</code></pre>
                @endforeach
            </div>
        </section>
    @endforeach
@endsection
