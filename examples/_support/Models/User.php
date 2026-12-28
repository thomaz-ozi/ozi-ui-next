<?php

namespace App\Models;

use Illuminate\Foundation\Auth\User as Authenticatable;

/** Só onde o app não tem o seu (os testes do pacote); a conexão é a padrão, trocada enquanto o exemplo roda. */
class User extends Authenticatable
{
    protected $fillable = ['name', 'email', 'password'];
}
