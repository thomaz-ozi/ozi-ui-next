<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Tag extends Model
{
    protected $connection = 'ozi_examples';
    protected $fillable = ['name'];
    public $timestamps = false;
}
