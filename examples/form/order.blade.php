<x-ozi-alerts />

<form method="post" action="{{ route('orders.update', $order) }}">
    @csrf
    @method('put')

    <x-ozi-select name="customer_id" label="Customer" :options="$customers" option-label="name"
                  :value="$order->customer_id" required />
    <x-ozi-check name="tags" label="Tags" :options="$tags" option-label="name" :value="$order->tags" />
    <x-ozi-input name="notes" label="Notes" :value="$order->notes" maxlength="200" />

    <button type="submit">Save</button>
</form>
