<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Post extends Model
{
    protected $connection = 'ozi_examples';
    protected $fillable = ['body'];
    public $timestamps = false;
}
