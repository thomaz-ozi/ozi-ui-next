<?php

namespace App\Livewire\Examples\Input;

use App\Models\Order;
use Illuminate\Contracts\View\View;
use Livewire\Component;

class Field extends Component
{
    public string $delivery = '';
    public string $notes = '';
    public string $saved = '';

    public function save(): void
    {
        $this->reset('saved');
        $data = $this->validate([
            'delivery' => 'required|in:home,store',
            'notes'    => 'nullable|max:200',
        ]);

        Order::create($data);
        $this->saved = 'Order created.';
    }

    public function render(): View
    {
        return view('livewire.examples.input.field');
    }
}
