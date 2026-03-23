import { checkSSL, CertInfo, CheckOptions } from './checker';
import chalk from 'chalk';

export interface BatchOptions extends CheckOptions {
  concurrency?: number;
  onProgress?: (current: number, total: number, domain: string) => void;
}

export async function batchCheck(
  domains: string[], 
  options: BatchOptions = {}
): Promise<CertInfo[]> {
  const { concurrency = 5, onProgress, ...checkOptions } = options;
  
  const results: CertInfo[] = [];
  const total = domains.length;

  console.log(chalk.cyan(`\nChecking ${total} domain(s)...`));

  // Process in batches
  for (let i = 0; i < domains.length; i += concurrency) {
    const batch = domains.slice(i, i + concurrency);
    const batchPromises = batch.map(async (domain) => {
      if (onProgress) {
        onProgress(i + batch.indexOf(domain) + 1, total, domain);
      }
      return await checkSSL(domain, checkOptions);
    });

    const batchResults = await Promise.all(batchPromises);
    results.push(...batchResults);
  }

  return results;
}

export function loadDomainsFromFile(filePath: string): string[] {
  const fs = require('fs');
  const content = fs.readFileSync(filePath, 'utf-8');
  
  return content
    .split('\n')
    .map((line: string) => line.trim())
    .filter((line: string) => line && !line.startsWith('#'));
}

export function printProgress(current: number, total: number, domain: string): void {
  const percentage = Math.round((current / total) * 100);
  const barLength = 30;
  const filledLength = Math.round((barLength * current) / total);
  const bar = '█'.repeat(filledLength) + '░'.repeat(barLength - filledLength);
  
  process.stdout.write(`\r${chalk.cyan(`[${bar}] ${percentage}% (${current}/${total})`)} - Checking: ${chalk.yellow(domain)}  `);
  
  if (current === total) {
    process.stdout.write('\n');
  }
}

export function validateDomains(domains: string[]): { valid: string[]; invalid: string[] } {
  const valid: string[] = [];
  const invalid: string[] = [];

  domains.forEach(domain => {
    // Simple domain validation
    const domainRegex = /^[a-zA-Z0-9]([a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(\.[a-zA-Z0-9]([a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*$/;
    
    if (domainRegex.test(domain) && domain.includes('.')) {
      valid.push(domain);
    } else {
      invalid.push(domain);
    }
  });

  return { valid, invalid };
}
