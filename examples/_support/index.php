<?php

/**
 * Os exemplos, na ordem em que aparecem: componente → cenário → título e, se precisar, o que o componente Livewire recebe.
 * Código em inglês (vai para a doc nos três idiomas); os títulos servem à página das bancadas.
 */
return [
    'select' => [
        'simple'    => ['title' => 'Simples'],
        'multiple'  => ['title' => 'Múltiplo', 'props' => fn () => ['order' => \App\Models\Order::first()]],
        'remote'    => ['title' => 'Remoto'],
        'edit'      => ['title' => 'Edição', 'props' => fn () => ['order' => \App\Models\Order::first()]],
        'dependent' => ['title' => 'Dependente'],
    ],
];
