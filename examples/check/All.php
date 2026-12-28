<?php

namespace App\Livewire\Examples\Check;

use App\Models\Order;
use App\Models\Tag;
use Illuminate\Contracts\View\View;
use Illuminate\Support\Collection;
use Illuminate\Validation\Rule;
use Livewire\Attributes\Computed;
use Livewire\Component;

class All extends Component
{
    public array $tags = [];
    public string $saved = '';

    #[Computed]
    public function allTags(): Collection
    {
        return Tag::orderBy('name')->get();
    }

    public function save(): void
    {
        $this->reset('saved');
        $this->validate(['tags' => 'required|array', 'tags.*' => Rule::exists(Tag::class, 'id')]);

        Order::create()->tags()->attach($this->tags);
        $this->saved = 'Order created.';
    }

    public function render(): View
    {
        return view('livewire.examples.check.all');
    }
}
