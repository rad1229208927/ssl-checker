#!/usr/bin/env node

import { Command } from 'commander';
import chalk from 'chalk';
import { checkSSL, formatCertInfo } from './checker';
import { generateReport, printSummary } from './report';
import { batchCheck, loadDomainsFromFile, printProgress, validateDomains } from './batch';
import * as fs from 'fs';
import * as path from 'path';

const program = new Command();

program
  .name('ssl-checker')
  .description('SSL Certificate Checker CLI Tool')
  .version('1.0.0');

program
  .command('check <domain>')
  .description('Check SSL certificate for a single domain')
  .option('-w, --warn <days>', 'Warning threshold for expiry (default: 30)', '30')
  .option('-t, --timeout <ms>', 'Connection timeout in ms (default: 10000)', '10000')
  .action(async (domain: string, options: any) => {
    console.log(chalk.cyan(`Checking SSL certificate for: ${domain}\n`));
    
    const result = await checkSSL(domain, {
      warnDays: parseInt(options.warn),
      timeout: parseInt(options.timeout)
    });

    console.log(formatCertInfo(result));
    
    if (result.isExpired || result.error) {
      process.exit(1);
    }
  });

program
  .command('batch [file]')
  .description('Check multiple domains from file or arguments')
  .option('-w, --warn <days>', 'Warning threshold for expiry (default: 30)', '30')
  .option('-t, --timeout <ms>', 'Connection timeout in ms (default: 10000)', '10000')
  .option('-c, --concurrency <number>', 'Number of concurrent checks (default: 5)', '5')
  .option('-o, --output <path>', 'Output file path for report')
  .option('-f, --format <type>', 'Report format: text, json, markdown (default: text)', 'text')
  .option('--domain <domains...>', 'Domains to check (alternative to file)')
  .action(async (file: string | undefined, options: any) => {
    let domains: string[] = [];

    if (options.domain) {
      domains = options.domain;
    } else if (file) {
      const filePath = path.resolve(file);
      if (!fs.existsSync(filePath)) {
        console.error(chalk.red(`Error: File not found: ${filePath}`));
        process.exit(1);
      }
      domains = loadDomainsFromFile(filePath);
    } else {
      console.error(chalk.red('Error: Please provide a file or use --domain flag'));
      process.exit(1);
    }

    if (domains.length === 0) {
      console.error(chalk.red('Error: No domains to check'));
      process.exit(1);
    }

    const validation = validateDomains(domains);
    
    if (validation.invalid.length > 0) {
      console.log(chalk.yellow(`Warning: ${validation.invalid.length} invalid domain(s) skipped:`));
      validation.invalid.forEach(d => console.log(chalk.gray(`  - ${d}`)));
    }

    const results = await batchCheck(validation.valid, {
      warnDays: parseInt(options.warn),
      timeout: parseInt(options.timeout),
      concurrency: parseInt(options.concurrency),
      onProgress: printProgress
    });

    console.log('\n');
    results.forEach(result => {
      console.log(formatCertInfo(result));
    });

    printSummary(results);

    if (options.output) {
      generateReport(results, {
        format: options.format as any,
        outputPath: options.output
      });
    }

    const hasIssues = results.some(r => r.isExpired || r.error);
    if (hasIssues) {
      process.exit(1);
    }
  });

program
  .command('export <file> [output]')
  .description('Export domains from file to report')
  .option('-f, --format <type>', 'Report format: text, json, markdown (default: markdown)', 'markdown')
  .option('-w, --warn <days>', 'Warning threshold for expiry (default: 30)', '30')
  .action(async (file: string, output: string | undefined, options: any) => {
    const filePath = path.resolve(file);
    if (!fs.existsSync(filePath)) {
      console.error(chalk.red(`Error: File not found: ${filePath}`));
      process.exit(1);
    }

    const domains = loadDomainsFromFile(filePath);
    const outputPath = output || `ssl-report.${options.format}`;

    console.log(chalk.cyan(`Checking ${domains.length} domains and exporting to ${outputPath}...\n`));

    const results = await batchCheck(domains, {
      warnDays: parseInt(options.warn),
      onProgress: printProgress
    });

    generateReport(results, {
      format: options.format as any,
      outputPath
    });

    printSummary(results);
  });

program
  .command('init')
  .description('Create a sample domains.txt file')
  .action(() => {
    const sampleDomains = `# Sample domains for SSL checking
# Add your domains here (one per line)
# Lines starting with # are comments

google.com
github.com
stackoverflow.com
nodejs.org
typescriptlang.org
`;

    const filePath = path.join(process.cwd(), 'domains.txt');
    fs.writeFileSync(filePath, sampleDomains, 'utf-8');
    console.log(chalk.green(`✓ Created sample domains file: ${filePath}`));
    console.log(chalk.cyan('Edit this file and run: ssl-checker batch domains.txt'));
  });

program.parse(process.argv);

// Show help if no arguments
if (!process.argv.slice(2).length) {
  program.outputHelp();
}
