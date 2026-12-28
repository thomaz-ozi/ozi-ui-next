<?php

use App\Models\Customer;
use App\Models\Order;
use App\Models\Post;
use App\Models\Tag;

/**
 * Os exemplos, na ordem em que aparecem: componente → cenário → título e, se precisar:
 *   data   o que o componente Livewire (ou a view, sem ele) recebe
 *   user   true = roda com alguém autenticado
 *   files  arquivos a mais, aba → caminho
 * Código em inglês (vai para a doc nos três idiomas); os títulos servem à página das bancadas.
 */
$order    = static fn () => ['order' => Order::first()];
$customer = ['Formulário (Blade)' => 'modal/customer-form.blade.php', 'Formulário (Livewire)' => 'modal/CustomerForm.php'];

return [
    'select' => [
        'simple'    => ['title' => 'Simples'],
        'multiple'  => ['title' => 'Múltiplo', 'data' => $order],
        'remote'    => ['title' => 'Remoto'],
        'edit'      => ['title' => 'Edição', 'data' => $order],
        'dependent' => ['title' => 'Dependente'],
    ],
    'autocomplete' => [
        'simple' => ['title' => 'Simples'],
        'remote' => ['title' => 'Remoto', 'files' => ['Rota' => 'select/remote.routes.php']],
        'edit'   => ['title' => 'Edição', 'data' => $order, 'files' => ['Rota' => 'select/remote.routes.php']],
    ],
    'input' => [
        'simple' => ['title' => 'Simples'],
        'edit'   => ['title' => 'Edição', 'data' => static fn () => ['customer' => Customer::first()]],
        'field'  => ['title' => 'Um controle seu, na moldura'],
    ],
    'time' => [
        'simple'    => ['title' => 'Simples'],
        'with-list' => ['title' => 'Lista de horários'],
        'range'     => ['title' => 'Início e fim'],
    ],
    'editor' => [
        'simple' => ['title' => 'Simples'],
        'edit'   => ['title' => 'Edição', 'data' => static fn () => ['post' => Post::first()]],
    ],
    'check' => [
        'simple' => ['title' => 'Lista'],
        'all'    => ['title' => 'Marcar todas'],
        'edit'   => ['title' => 'Edição', 'data' => $order],
    ],
    'auth' => [
        'login'           => ['title' => 'Login'],
        'register'        => ['title' => 'Cadastro'],
        'change-password' => ['title' => 'Trocar a senha', 'user' => true],
    ],
    'modal' => [
        'simple'    => ['title' => 'Conteúdo simples'],
        'form'      => ['title' => 'Formulário', 'files' => $customer],
        'table-row' => ['title' => 'Editar uma linha da tabela', 'files' => $customer],
    ],
    'sidebar' => [
        'simple'  => ['title' => 'Conteúdo simples'],
        'filters' => ['title' => 'Filtros de uma lista', 'files' => [
            'Formulário (Blade)' => 'sidebar/filters-form.blade.php', 'Formulário (Livewire)' => 'sidebar/FiltersForm.php']],
    ],
    'alert' => [
        'fixed'      => ['title' => 'Aviso fixo'],
        'after-save' => ['title' => 'Mensagem depois de salvar'],
    ],
    'badge' => [
        'simple' => ['title' => 'Estado de um registro', 'data' => static fn () => ['orders' => Order::take(3)->get()],
            'files' => ['Enum' => 'badge/OrderStatus.php']],
    ],
    'card' => [
        'simple' => ['title' => 'Título, ações e rodapé'],
    ],
    // sem Livewire: o formulário comum do Laravel, com old() e $errors
    'form' => [
        'order' => ['title' => 'Formulário comum', 'files' => ['Controller' => 'form/OrderController.php'], 'data' => static fn () => [
            'order' => Order::first(), 'customers' => Customer::orderBy('name')->get(), 'tags' => Tag::orderBy('name')->get()]],
    ],
];
