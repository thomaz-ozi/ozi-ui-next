<?php

namespace App\Livewire\Examples\Editor;

use App\Models\Post;
use Illuminate\Contracts\View\View;
use Livewire\Component;

class Edit extends Component
{
    public Post $post;
    public string $body = '';
    public string $saved = '';

    public function mount(Post $post): void
    {
        $this->post = $post;
        $this->body = $post->body;
    }

    public function save(): void
    {
        $this->reset('saved');
        $data = $this->validate(['body' => 'required']);

        // The HTML comes from the browser: sanitize it on the server before showing it with {!! !!}.
        $this->post->update($data);
        $this->saved = 'Post saved.';
    }

    public function render(): View
    {
        return view('livewire.examples.editor.edit');
    }
}
