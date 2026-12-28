<ul>
    @foreach ($orders as $order)
        <li>Order {{ $order->id }} <x-ozi-badge :type="$order->status->color()" :value="$order->status" /></li>
    @endforeach
</ul>

<p>Messages <x-ozi-badge type="danger" value="3" /></p>
