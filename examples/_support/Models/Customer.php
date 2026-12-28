<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Customer extends Model
{
    protected $connection = 'ozi_examples';
    protected $fillable = ['name', 'state', 'city_id'];
    public $timestamps = false;
}
