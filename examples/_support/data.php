<?php

use Illuminate\Database\ConnectionInterface;
use Illuminate\Database\Schema\Blueprint;

/** As tabelas e os dados de mentira dos exemplos, criados quando alguém abre a conexão. */
return static function (ConnectionInterface $db): void {
    $schema = $db->getSchemaBuilder();
    $schema->create('customers', function (Blueprint $t) {
        $t->id();
        $t->string('name');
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
    });
    $schema->create('order_tag', function (Blueprint $t) {
        $t->unsignedBigInteger('order_id');
        $t->unsignedBigInteger('tag_id');
    });

    // 60 clientes: a busca tem mais de uma página
    $customers = [];
    foreach (['Smith', 'Brown', 'Garcia', 'Miller', 'Davis', 'Wilson'] as $last) {
        foreach (['Ana', 'Ben', 'Carla', 'David', 'Emma', 'Frank', 'Grace', 'Henry', 'Iris', 'Jack'] as $first) {
            $customers[] = ['name' => "{$first} {$last}"];
        }
    }
    $db->table('customers')->insert($customers);

    foreach (['CA' => ['Los Angeles', 'San Diego'], 'NY' => ['Buffalo', 'New York'], 'TX' => ['Austin', 'Houston']] as $state => $names) {
        foreach ($names as $name) $db->table('cities')->insert(['name' => $name, 'state' => $state]);
    }
    foreach (['Fragile', 'Gift', 'Priority', 'Return'] as $name) $db->table('tags')->insert(['name' => $name]);

    $db->table('orders')->insert(['customer_id' => 12]);
    $db->table('order_tag')->insert([['order_id' => 1, 'tag_id' => 2], ['order_id' => 1, 'tag_id' => 3]]);
};
