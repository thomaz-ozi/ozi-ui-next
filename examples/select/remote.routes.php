<?php

use App\Models\Customer;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

// Give this route the same middleware as the page that uses it (auth, can...): it lists customers.
Route::get('/customers/search', function (Request $request) {
    return Customer::where('name', 'like', '%' . $request->input('search') . '%')
        ->orderBy('name')
        ->paginate(20, ['id as value', 'name as label']);
})->name('customers.search');
