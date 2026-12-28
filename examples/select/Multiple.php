<?php

namespace App\Livewire\Examples\Select;

use App\Models\Order;
use App\Models\Tag;
use Illuminate\Contracts\View\View;
use Illuminate\Support\Collection;
use Illuminate\Validation\Rule;
use Livewire\Attributes\Computed;
use Livewire\Component;

class Multiple extends Component
{
    public Order $order;
    public array $tags = [];
    public string $saved = '';

    public function mount(Order $order): void
    {
        $this->order = $order;
        $this->tags = $order->tags->modelKeys();
    }

    #[Computed]
    public function allTags(): Collection
    {
        return Tag::orderBy('name')->get();
    }

    public function save(): void
    {
        $this->reset('saved');
        $this->validate(['tags' => 'array', 'tags.*' => Rule::exists(Tag::class, 'id')]);

        $this->order->tags()->sync($this->tags);
        $this->saved = 'Tags saved.';
    }

    public function render(): View
    {
        return view('livewire.examples.select.multiple');
    }
}
