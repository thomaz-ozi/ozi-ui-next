<form wire:submit="save">
    <x-ozi-alert type="success" :message="$saved" />

    <x-ozi-input name="name" label="Name" wire:model="name" required minlength="3" />
    <x-ozi-input name="email" label="E-mail" type="email" hint="We send the invoice here"
                 wire:model="email" required />

    <button type="submit">Save</button>
</form>
