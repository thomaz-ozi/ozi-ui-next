<?php

namespace App\Livewire\Examples\Auth;

use Illuminate\Contracts\View\View;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rules\Password;
use Livewire\Component;

class ChangePassword extends Component
{
    public string $current_password = '';
    public string $password = '';
    public string $password_confirmation = '';
    public string $saved = '';

    public function save(): void
    {
        $this->reset('saved');
        $data = $this->validate([
            'current_password' => 'required|current_password',
            'password'         => ['required', 'confirmed', Password::min(12)->mixedCase()->numbers()->symbols()],
        ]);

        Auth::user()->update(['password' => Hash::make($data['password'])]);
        $this->reset();
        $this->saved = 'Password changed.';
    }

    public function render(): View
    {
        return view('livewire.examples.auth.change-password');
    }
}
