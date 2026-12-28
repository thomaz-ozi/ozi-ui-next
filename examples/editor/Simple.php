<?php

namespace App\Livewire\Examples\Editor;

use App\Models\Post;
use Illuminate\Contracts\View\View;
use Livewire\Component;

class Simple extends Component
{
    public string $body = '';
    public string $saved = '';

    public function save(): void
    {
        $this->reset('saved');
        $data = $this->validate(['body' => 'required']);

        // The HTML comes from the browser: sanitize it on the server before showing it with {!! !!}.
        Post::create($data);
        $this->saved = 'Post saved.';
    }

    public function render(): View
    {
        return view('livewire.examples.editor.simple');
    }
}
