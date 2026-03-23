import { CertInfo } from './checker';
import chalk from 'chalk';
import * as fs from 'fs';
import * as path from 'path';

export interface ReportOptions {
  format?: 'text' | 'json' | 'markdown';
  outputPath?: string;
}

export function generateReport(results: CertInfo[], options: ReportOptions = {}): string {
  const { format = 'text', outputPath } = options;
  
  let report: string;
  
  switch (format) {
    case 'json':
      report = generateJSONReport(results);
      break;
    case 'markdown':
      report = generateMarkdownReport(results);
      break;
    default:
      report = generateTextReport(results);
  }

  if (outputPath) {
    const dir = path.dirname(outputPath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(outputPath, report, 'utf-8');
    console.log(chalk.green(`\nReport saved to: ${outputPath}`));
  }

  return report;
}

function generateTextReport(results: CertInfo[]): string {
  const lines: string[] = [];
  
  lines.push(chalk.bold.cyan('='.repeat(60)));
  lines.push(chalk.bold.cyan('SSL Certificate Check Report'));
  lines.push(chalk.bold.cyan('='.repeat(60)));
  lines.push(chalk.gray(`Generated: ${new Date().toLocaleString()}`));
  lines.push('');

  const total = results.length;
  const valid = results.filter(r => r.valid && !r.error).length;
  const expired = results.filter(r => r.isExpired).length;
  const expiring = results.filter(r => r.isExpiringSoon && !r.isExpired).length;
  const errors = results.filter(r => r.error).length;

  lines.push(chalk.bold('Summary:'));
  lines.push(`  Total Domains: ${total}`);
  lines.push(chalk.green(`  Valid: ${valid}`));
  lines.push(chalk.red(`  Expired: ${expired}`));
  lines.push(chalk.yellow(`  Expiring Soon: ${expiring}`));
  lines.push(chalk.red(`  Errors: ${errors}`));
  lines.push('');

  if (errors > 0 || expired > 0) {
    lines.push(chalk.red.bold('⚠ ATTENTION REQUIRED!'));
    if (expired > 0) {
      lines.push(chalk.red(`  - ${expired} certificate(s) expired`));
    }
    if (errors > 0) {
      lines.push(chalk.red(`  - ${errors} domain(s) failed to check`));
    }
    lines.push('');
  }

  lines.push(chalk.bold('Detailed Results:'));
  lines.push('-'.repeat(60));

  results.forEach((result, index) => {
    lines.push(`\n[${index + 1}/${total}] ${result.domain}`);
    
    if (result.error) {
      lines.push(chalk.red(`  ERROR: ${result.error}`));
    } else if (result.isExpired) {
      lines.push(chalk.red(`  STATUS: EXPIRED (${Math.abs(result.daysUntilExpiry)} days ago)`));
      lines.push(`  Issuer: ${result.issuer}`);
      lines.push(`  Expired: ${result.validTo.toLocaleDateString()}`);
    } else if (result.isExpiringSoon) {
      lines.push(chalk.yellow(`  STATUS: EXPIRING SOON (${result.daysUntilExpiry} days left)`));
      lines.push(`  Issuer: ${result.issuer}`);
      lines.push(`  Expires: ${result.validTo.toLocaleDateString()}`);
    } else {
      lines.push(chalk.green(`  STATUS: OK (${result.daysUntilExpiry} days left)`));
      lines.push(`  Issuer: ${result.issuer}`);
      lines.push(`  Expires: ${result.validTo.toLocaleDateString()}`);
    }
  });

  lines.push('');
  lines.push(chalk.bold.cyan('='.repeat(60)));

  return lines.join('\n');
}

function generateJSONReport(results: CertInfo[]): string {
  const report = {
    generatedAt: new Date().toISOString(),
    summary: {
      total: results.length,
      valid: results.filter(r => r.valid && !r.error).length,
      expired: results.filter(r => r.isExpired).length,
      expiringSoon: results.filter(r => r.isExpiringSoon && !r.isExpired).length,
      errors: results.filter(r => r.error).length
    },
    results
  };
  
  return JSON.stringify(report, null, 2);
}

function generateMarkdownReport(results: CertInfo[]): string {
  const lines: string[] = [];
  
  lines.push('# SSL Certificate Check Report');
  lines.push('');
  lines.push(`**Generated:** ${new Date().toLocaleString()}`);
  lines.push('');

  const total = results.length;
  const valid = results.filter(r => r.valid && !r.error).length;
  const expired = results.filter(r => r.isExpired).length;
  const expiring = results.filter(r => r.isExpiringSoon && !r.isExpired).length;
  const errors = results.filter(r => r.error).length;

  lines.push('## Summary');
  lines.push('');
  lines.push('| Metric | Count |');
  lines.push('|--------|-------|');
  lines.push(`| Total Domains | ${total} |`);
  lines.push(`| Valid | ${valid} |`);
  lines.push(`| Expired | ${expired} |`);
  lines.push(`| Expiring Soon | ${expiring} |`);
  lines.push(`| Errors | ${errors} |`);
  lines.push('');

  if (errors > 0 || expired > 0) {
    lines.push('## ⚠ Attention Required');
    lines.push('');
    if (expired > 0) {
      lines.push(`- **${expired}** certificate(s) expired`);
    }
    if (errors > 0) {
      lines.push(`- **${errors}** domain(s) failed to check`);
    }
    lines.push('');
  }

  lines.push('## Detailed Results');
  lines.push('');

  results.forEach((result, index) => {
    lines.push(`### ${index + 1}. ${result.domain}`);
    lines.push('');
    
    if (result.error) {
      lines.push(`**ERROR:** ${result.error}`);
    } else {
      lines.push('| Property | Value |');
      lines.push('|----------|-------|');
      lines.push(`| Status | ${result.isExpired ? '❌ Expired' : result.isExpiringSoon ? '⚠ Expiring Soon' : '✅ OK'} |`);
      lines.push(`| Issuer | ${result.issuer} |`);
      lines.push(`| Subject | ${result.subject} |`);
      lines.push(`| Valid From | ${result.validFrom.toLocaleDateString()} |`);
      lines.push(`| Valid To | ${result.validTo.toLocaleDateString()} |`);
      lines.push(`| Days Until Expiry | ${result.daysUntilExpiry} |`);
      
      if (result.certChain.length > 0) {
        lines.push('');
        lines.push('**Certificate Chain:**');
        result.certChain.forEach((issuer, idx) => {
          lines.push(`${idx + 1}. ${issuer}`);
        });
      }
    }
    lines.push('');
  });

  return lines.join('\n');
}

export function printSummary(results: CertInfo[]): void {
  const total = results.length;
  const valid = results.filter(r => r.valid && !r.error).length;
  const expired = results.filter(r => r.isExpired).length;
  const expiring = results.filter(r => r.isExpiringSoon && !r.isExpired).length;

  console.log(chalk.bold('\nQuick Summary:'));
  console.log(`  Total: ${total} | ${chalk.green('Valid: ' + valid)} | ${chalk.red('Expired: ' + expired)} | ${chalk.yellow('Expiring: ' + expiring)}`);
}
