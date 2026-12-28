<?php

use App\Http\Controllers\OrderController;
use Illuminate\Support\Facades\Route;

// Behind auth in a real app: anyone who reaches these routes changes the order.
Route::get('/orders/{order}/edit', [OrderController::class, 'edit'])->name('orders.edit');
Route::put('/orders/{order}', [OrderController::class, 'update'])->name('orders.update');
