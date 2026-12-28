{{-- <x-ozi-alerts />: as mensagens que o servidor deixou na sessão (->with('success', '…')). 3.x, B13. --}}
@foreach (['success' => 'success', 'error' => 'danger', 'warning' => 'warning', 'info' => 'info', 'status' => 'success'] as $key => $type)
    <x-ozi-alert :type="$type" :message="session($key)" dismissible {{ $attributes }} />
@endforeach
