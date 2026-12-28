<?php

use Illuminate\Database\ConnectionInterface;
use Illuminate\Database\Schema\Blueprint;

/** As tabelas e os dados de mentira dos exemplos, criados quando alguém abre a conexão. */
return static function (ConnectionInterface $db): void {
    $schema = $db->getSchemaBuilder();
    $schema->create('customers', function (Blueprint $t) {
        $t->id();
        $t->string('name');
        $t->string('email')->nullable();
        $t->string('state', 2)->nullable();
        $t->unsignedBigInteger('city_id')->nullable();
    });
    $schema->create('cities', function (Blueprint $t) {
        $t->id();
        $t->string('name');
        $t->string('state', 2);
    });
    $schema->create('tags', function (Blueprint $t) {
        $t->id();
        $t->string('name');
    });
    $schema->create('orders', function (Blueprint $t) {
        $t->id();
        $t->unsignedBigInteger('customer_id')->nullable();
        $t->string('status')->default('pending');
        $t->string('delivery')->nullable();
        $t->string('notes')->nullable();
    });
    $schema->create('order_tag', function (Blueprint $t) {
        $t->unsignedBigInteger('order_id');
        $t->unsignedBigInteger('tag_id');
    });
    $schema->create('appointments', function (Blueprint $t) {
        $t->id();
        $t->string('starts_at', 5);
        $t->string('ends_at', 5)->nullable();
    });
    $schema->create('posts', function (Blueprint $t) {
        $t->id();
        $t->text('body');
    });
    // as colunas da tabela users do Laravel (o model é o do app)
    $schema->create('users', function (Blueprint $t) {
        $t->id();
        $t->string('name');
        $t->string('email')->unique();
        $t->timestamp('email_verified_at')->nullable();
        $t->string('password');
        $t->rememberToken();
        $t->timestamps();
    });

    // 60 clientes: a busca tem mais de uma página
    $customers = [];
    foreach (['Smith', 'Brown', 'Garcia', 'Miller', 'Davis', 'Wilson'] as $last) {
        foreach (['Ana', 'Ben', 'Carla', 'David', 'Emma', 'Frank', 'Grace', 'Henry', 'Iris', 'Jack'] as $first) {
            $customers[] = ['name' => "{$first} {$last}", 'email' => strtolower("{$first}.{$last}@example.com"),
                'state' => ['CA', 'NY', 'TX'][count($customers) % 3]];
        }
    }
    $db->table('customers')->insert($customers);

    foreach (['CA' => ['Los Angeles', 'San Diego'], 'NY' => ['Buffalo', 'New York'], 'TX' => ['Austin', 'Houston']] as $state => $names) {
        foreach ($names as $name) $db->table('cities')->insert(['name' => $name, 'state' => $state]);
    }
    foreach (['Fragile', 'Gift', 'Priority', 'Return'] as $name) $db->table('tags')->insert(['name' => $name]);

    $db->table('orders')->insert([
        ['customer_id' => 12, 'status' => 'paid', 'notes' => 'Call before the delivery'],
        ['customer_id' => 3, 'status' => 'pending', 'notes' => null],
        ['customer_id' => 25, 'status' => 'canceled', 'notes' => null],
    ]);
    $db->table('posts')->insert(['body' => '<p>We deliver on <strong>weekdays</strong>.</p>']);
    // Str0ng-Passw0rd! (custo baixo: é só o exemplo)
    $db->table('users')->insert(['name' => 'Ana Smith', 'email' => 'ana@example.com',
        'password' => password_hash('Str0ng-Passw0rd!', PASSWORD_BCRYPT, ['cost' => 4])]);
    $db->table('order_tag')->insert([['order_id' => 1, 'tag_id' => 2], ['order_id' => 1, 'tag_id' => 3]]);
};
