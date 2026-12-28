<?php

namespace OziUI\Examples;

use Closure;
use Illuminate\Http\Request;

/** As rotas dos exemplos rodam com os dados e o login deles, não com os do app. */
class UseExamplesData
{
    public function handle(Request $request, Closure $next): mixed
    {
        return ExamplesServiceProvider::within(static fn () => $next($request));
    }
}
