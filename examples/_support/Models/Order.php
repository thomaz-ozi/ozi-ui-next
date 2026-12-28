<?php

namespace App\Models;

use App\Enums\OrderStatus;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;

class Order extends Model
{
    protected $connection = 'ozi_examples';
    protected $fillable = ['customer_id', 'delivery', 'notes'];
    protected $casts = ['status' => OrderStatus::class];
    protected $attributes = ['status' => 'pending'];
    public $timestamps = false;

    public function tags(): BelongsToMany
    {
        return $this->belongsToMany(Tag::class);
    }
}
