<?php

namespace OziUI\Core\Commands;

use Illuminate\Console\Command;
use OziUI\Core\OziScan;

/** 3.x (#42 item 1, B17): grava a lista do que o app usa, para o `@oziScripts` sem argumento. Roda no `optimize`. */
class OziCacheCommand extends Command
{
    use OziCommandText;

    protected $signature = 'ozi:cache';

    protected $description = 'ozi-ui: cache the list of plugins the app uses (part of optimize)';

    public function handle(): int
    {
        $scan = (new OziScan())->run();
        // pasta mexida no último segundo seria comparada nome a nome em toda página: espera e lê de novo só as datas
        if (in_array(0, array_column($scan['dirs'], 0), true)) {
            sleep(2);
            $scan = (new OziScan())->run($scan);
        }
        if (!OziScan::save($scan)) {
            $this->line('  <fg=red>✘</> ' . $this->t('cache.unwritable', ['path' => OziScan::path()]));
            return self::FAILURE;
        }
        $this->line('  <fg=green>✔</> ' . ($scan['all'] === null
            ? $this->t('cache.done', ['list' => implode(', ', $scan['keys'])])
            : $this->t('scan.all', ['where' => $scan['all']])));
        return self::SUCCESS;
    }
}
