<?php

namespace App\Livewire\Examples\Auth;

use App\Models\User;
use Illuminate\Contracts\View\View;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Password;
use Livewire\Component;

class Register extends Component
{
    public string $name = '';
    public string $email = '';
    public string $password = '';
    public string $password_confirmation = '';
    public string $saved = '';

    public function save(): void
    {
        $this->reset('saved');
        $data = $this->validate([
            'name'     => 'required|max:255',
            'email'    => ['required', 'email', Rule::unique(User::class)],
            'password' => ['required', 'confirmed', Password::min(12)->mixedCase()->numbers()->symbols()],
        ]);

        User::create(['password' => Hash::make($data['password'])] + $data);
        $this->reset();
        $this->saved = 'Account created.';
    }

    public function render(): View
    {
        return view('livewire.examples.auth.register');
    }
}
