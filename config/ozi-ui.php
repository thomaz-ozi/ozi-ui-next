<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Caminho base dos assets
    |--------------------------------------------------------------------------
    | Caminho relativo ao public_path() onde os assets foram publicados.
    |
    */
    'base_path' => 'plugins/ozi-ui',

    /*
    |--------------------------------------------------------------------------
    | Plugins ativos
    |--------------------------------------------------------------------------
    | Define quais plugins serão carregados pelas diretivas @oziStyles
    | e @oziScripts. Comente ou remova os que não utilizar.
    |
    */
    'plugins' => [
        'ozi-loaddata',
        'ozi-select',
        // 'ozi-select-livewire', // descomente se usar Livewire
        'ozi-search',
        'ozi-editor',
        'ozi-autocomplete',
        'ozi-addons',
    ],

    /*
    |--------------------------------------------------------------------------
    | Debug
    |--------------------------------------------------------------------------
    | Ativa logs detalhados no console do browser.
    |
    */
    'debug' => env('OZI_DEBUG', false),

    // Tailwind 4: o CSS do OZI numa camada, para a classe que você escreve (class="py-6") vencer a dele.
    // null = ligado com blade.theme 'tailwind'; true ou false decide. No navegador: oziConf({ cssLayer: false }).
    'css_layer' => null,

    // Componentes Blade (<x-ozi-*>). O tema do navegador é o do oziConf({ theme }); aqui, o das classes
    // que o PHP escreve: 'default', 'bootstrap5' ou 'tailwind'.
    'blade' => [
        'theme' => 'default',

        // troca só o que quiser: 'field' (moldura), 'label', 'input', 'hint' e, nas caixas de marcar, 'check', 'checkInput', 'checkLabel'
        'classes' => [],
    ],
];
