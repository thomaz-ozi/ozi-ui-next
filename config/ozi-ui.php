<?php

return [

    // 'default' (visual próprio), 'bootstrap5' ou 'tailwind'. Vale para tudo: o CSS que o @oziStyles põe na página, as
    // classes que os componentes Blade escrevem e o JavaScript. O oziConf({ theme }) de uma página ainda vence nela.
    'theme' => 'default',

    // Componentes Blade (<x-ozi-*>): classes suas no lugar das do tema. Troque só o que quiser: 'field' (moldura),
    // 'label', 'input', 'hint' e, nas caixas de marcar, 'check', 'checkInput' e 'checkLabel'.
    'blade' => [
        'classes' => [],
    ],

    // Tailwind 4: o CSS do OZI numa camada, para a classe que você escreve (class="py-6") vencer a dele.
    // null = ligado com o tema 'tailwind'; true ou false decide. No navegador: oziConf({ cssLayer: false }).
    'css_layer' => null,

    // Pasta dos assets, dentro de public/.
    'base_path' => 'plugins/ozi-ui',

];
