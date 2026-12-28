<?php

namespace App\Livewire\Examples\Time;

use App\Models\Appointment;
use Illuminate\Contracts\View\View;
use Livewire\Component;

class Range extends Component
{
    public string $starts_at = '08:00';
    public string $ends_at = '';
    public string $saved = '';

    public function save(): void
    {
        $this->reset('saved');
        $data = $this->validate([
            'starts_at' => 'required|date_format:H:i',
            'ends_at'   => 'required|date_format:H:i|after:starts_at',
        ]);

        Appointment::create($data);
        $this->saved = 'Appointment saved.';
    }

    public function render(): View
    {
        return view('livewire.examples.time.range');
    }
}
