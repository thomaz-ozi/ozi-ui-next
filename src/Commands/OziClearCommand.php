<?php

namespace OziUI\Core\Commands;

use Illuminate\Console\Command;
use OziUI\Core\OziScan;

/** 3.x (#42 item 1, B17): apaga o cache do `ozi:cache`; o `@oziScripts` volta a carregar tudo. Roda no `optimize:clear`. */
class OziClearCommand extends Command
{
    use OziCommandText;

    protected $signature = 'ozi:clear';

    protected $description = 'ozi-ui: remove the list written by ozi:cache (part of optimize:clear)';

    public function handle(): int
    {
        if (is_file(OziScan::path())) @unlink(OziScan::path());
        $this->line('  <fg=green>✔</> ' . $this->t('cache.cleared'));
        return self::SUCCESS;
    }
}
