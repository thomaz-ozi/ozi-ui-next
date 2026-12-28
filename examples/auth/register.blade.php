<form wire:submit="save">
    <x-ozi-alert type="success" :message="$saved" />

    <x-ozi-input name="name" label="Name" autocomplete="name" wire:model="name" required />
    <x-ozi-input name="email" label="E-mail" type="email" autocomplete="username" wire:model="email" required />
    <x-ozi-auth-pass label="Password" min="12" meter generate wire:model="password" required />
    <x-ozi-auth-confirm label="Confirm the password" wire:model="password_confirmation" required />

    <button type="submit">Create account</button>
</form>
