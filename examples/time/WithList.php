<?php

namespace App\Livewire\Examples\Time;

use App\Models\Appointment;
use Illuminate\Contracts\View\View;
use Livewire\Component;

class WithList extends Component
{
    public string $starts_at = '';
    public string $saved = '';

    public function save(): void
    {
        $this->reset('saved');
        $data = $this->validate(['starts_at' => 'required|date_format:H:i|after_or_equal:08:00|before_or_equal:18:00']);

        Appointment::create($data);
        $this->saved = 'Appointment saved.';
    }

    public function render(): View
    {
        return view('livewire.examples.time.with-list');
    }
}
