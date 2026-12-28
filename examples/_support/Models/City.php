<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class City extends Model
{
    protected $connection = 'ozi_examples';
    protected $fillable = ['name', 'state'];
    public $timestamps = false;
}
