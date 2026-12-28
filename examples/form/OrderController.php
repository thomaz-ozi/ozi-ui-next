<?php

namespace App\Http\Controllers;

use App\Models\Customer;
use App\Models\Order;
use App\Models\Tag;
use Illuminate\Contracts\View\View;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Arr;
use Illuminate\Validation\Rule;

class OrderController
{
    public function edit(Order $order): View
    {
        return view('examples.form.order', [
            'order'     => $order,
            'customers' => Customer::orderBy('name')->get(),
            'tags'      => Tag::orderBy('name')->get(),
        ]);
    }

    public function update(Request $request, Order $order): RedirectResponse
    {
        $data = $request->validate([
            'customer_id' => ['required', Rule::exists(Customer::class, 'id')],
            'notes'       => 'nullable|max:200',
            'tags'        => 'nullable|array',   // nothing checked arrives as null
            'tags.*'      => Rule::exists(Tag::class, 'id'),
        ]);

        $order->update(Arr::except($data, 'tags'));
        $order->tags()->sync($data['tags'] ?? []);

        return back()->with('success', 'Order saved.');
    }
}
