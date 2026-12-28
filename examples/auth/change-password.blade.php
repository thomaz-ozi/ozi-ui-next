<form wire:submit="save">
    <x-ozi-alert type="success" :message="$saved" />

    <x-ozi-auth-pass login name="current_password" label="Current password"
                     wire:model="current_password" required />
    <x-ozi-auth-pass label="New password" min="12" meter generate wire:model="password" required />
    <x-ozi-auth-confirm label="Confirm the new password" wire:model="password_confirmation" required />

    <button type="submit">Change password</button>
</form>
