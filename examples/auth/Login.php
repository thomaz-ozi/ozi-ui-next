<?php

namespace App\Livewire\Examples\Auth;

use Illuminate\Contracts\View\View;
use Illuminate\Support\Facades\Auth;
use Illuminate\Validation\ValidationException;
use Livewire\Component;

class Login extends Component
{
    public string $email = '';
    public string $password = '';

    public function login(): void
    {
        $data = $this->validate(['email' => 'required|email', 'password' => 'required']);

        // Limit the attempts here (RateLimiter), as the Laravel starter kits do.
        if (! Auth::attempt($data)) {
            throw ValidationException::withMessages(['email' => __('auth.failed')]);
        }

        session()->regenerate();
        $this->redirectIntended('/');
    }

    public function render(): View
    {
        return view('livewire.examples.auth.login');
    }
}
