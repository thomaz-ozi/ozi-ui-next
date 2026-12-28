<form wire:submit="login">
    <x-ozi-input name="email" label="E-mail" type="email" autocomplete="username" wire:model="email" required />
    <x-ozi-auth-pass login label="Password" wire:model="password" required />

    <button type="submit">Log in</button>
</form>
