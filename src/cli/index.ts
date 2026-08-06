#!/usr/bin/env node

import {program} from 'commander';
import {CMD_InitConfig} from '@/cli/commands/cmd-init.ts';
import {CMD_Generate} from "@/cli/commands/cmd-generate.ts";
import {readFileSync} from 'fs';
import {join, dirname} from 'path';
import {fileURLToPath} from 'url';

export function createCli() {
    // Read version from package.json
    const __filename = fileURLToPath(import.meta.url);
    const __dirname = dirname(__filename);
    const packageJson = JSON.parse(readFileSync(join(__dirname, '../package.json'), 'utf8'));
    
    program
        .name('route-shape')
        .description('CLI to manage language translations')
        .version(packageJson.version);

    program
        .command('generate')
        .alias('g')
        .description('Generate stuff, TODO description')
        .action(CMD_Generate);

    program
        .command('init')
        .alias('i')
        .description('Initialize project with default configuration')
        .action(CMD_InitConfig);

    return program;
}

createCli().parse();