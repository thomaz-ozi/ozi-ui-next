<?php

namespace App\Enums;

enum OrderStatus: string
{
    case Pending = 'pending';
    case Paid = 'paid';
    case Canceled = 'canceled';

    // The badge shows this text
    public function label(): string
    {
        return match ($this) {
            self::Pending  => 'Waiting for payment',
            self::Paid     => 'Paid',
            self::Canceled => 'Canceled',
        };
    }

    public function color(): string
    {
        return match ($this) {
            self::Pending  => 'warning',
            self::Paid     => 'success',
            self::Canceled => 'danger',
        };
    }
}
