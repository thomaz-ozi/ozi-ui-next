<?php

namespace App\Livewire\Examples\Alert;

use App\Models\Customer;
use Illuminate\Contracts\View\View;
use Livewire\Component;

class AfterSave extends Component
{
    public string $name = '';
    public string $email = '';
    public string $saved = '';

    public function save(): void
    {
        $this->reset('saved');
        $data = $this->validate(['name' => 'required', 'email' => 'required|email']);

        Customer::create($data);
        $this->reset();
        $this->saved = 'Customer saved.';
    }

    public function render(): View
    {
        return view('livewire.examples.alert.after-save');
    }
}
