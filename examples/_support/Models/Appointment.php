<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Appointment extends Model
{
    protected $connection = 'ozi_examples';
    protected $fillable = ['starts_at', 'ends_at'];
    public $timestamps = false;
}
