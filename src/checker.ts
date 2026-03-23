import tls from 'tls';
import chalk from 'chalk';
import { parse as parseUrl } from 'url';

export interface CertInfo {
  domain: string;
  valid: boolean;
  issuer: string;
  subject: string;
  validFrom: Date;
  validTo: Date;
  daysUntilExpiry: number;
  isExpired: boolean;
  isExpiringSoon: boolean;
  certChain: string[];
  error?: string;
}

export interface CheckOptions {
  timeout?: number;
  warnDays?: number;
}

const DEFAULT_TIMEOUT = 10000;
const DEFAULT_WARN_DAYS = 30;

export async function checkSSL(domain: string, options: CheckOptions = {}): Promise<CertInfo> {
  const { timeout = DEFAULT_TIMEOUT, warnDays = DEFAULT_WARN_DAYS } = options;
  
  return new Promise((resolve) => {
    const parsedUrl = parseUrl(`https://${domain}`);
    const hostname = parsedUrl.hostname || domain;
    const port = 443;

    const result: CertInfo = {
      domain,
      valid: false,
      issuer: 'Unknown',
      subject: 'Unknown',
      validFrom: new Date(),
      validTo: new Date(),
      daysUntilExpiry: 0,
      isExpired: false,
      isExpiringSoon: false,
      certChain: []
    };

    const socket = tls.connect({
      host: hostname,
      port,
      servername: hostname,
      rejectUnauthorized: false
    }, () => {
      try {
        const cert = socket.getPeerCertificate(true);
        
        if (!cert || Object.keys(cert).length === 0) {
          result.error = 'No certificate received';
          resolve(result);
          socket.destroy();
          return;
        }

        result.valid = true;
        const issuerObj = cert.issuer as any;
        const subjectObj = cert.subject as any;
        
        result.issuer = typeof cert.issuer === 'string' 
          ? cert.issuer 
          : (issuerObj?.CN || issuerObj?.O || 'Unknown');
        
        result.subject = typeof cert.subject === 'string'
          ? cert.subject
          : (subjectObj?.CN || subjectObj?.O || 'Unknown');

        result.validFrom = new Date(cert.valid_from);
        result.validTo = new Date(cert.valid_to);
        
        const now = new Date();
        const timeDiff = result.validTo.getTime() - now.getTime();
        result.daysUntilExpiry = Math.ceil(timeDiff / (1000 * 60 * 60 * 24));
        
        result.isExpired = result.daysUntilExpiry < 0;
        result.isExpiringSoon = !result.isExpired && result.daysUntilExpiry <= warnDays;

        // Build certificate chain
        result.certChain = buildCertChain(cert);

      } catch (error) {
        result.error = error instanceof Error ? error.message : 'Unknown error';
      } finally {
        socket.destroy();
        resolve(result);
      }
    });

    socket.on('error', (error) => {
      result.error = error.message;
      resolve(result);
    });

    socket.setTimeout(timeout, () => {
      result.error = 'Connection timeout';
      socket.destroy();
      resolve(result);
    });
  });
}

function buildCertChain(cert: any, chain: string[] = []): string[] {
  const issuerInfo = cert.issuer?.CN || cert.issuer?.O || 'Unknown';
  chain.push(issuerInfo);
  
  if (cert.issuerCertificate && cert.issuerCertificate !== cert) {
    // Prevent infinite loops
    if (!chain.includes(cert.issuerCertificate.issuer?.CN || '')) {
      buildCertChain(cert.issuerCertificate, chain);
    }
  }
  
  return chain;
}

export function formatCertInfo(info: CertInfo): string {
  const lines: string[] = [];
  
  lines.push(chalk.bold(`\nDomain: ${chalk.cyan(info.domain)}`));
  
  if (info.error) {
    lines.push(chalk.red(`  Error: ${info.error}`));
    return lines.join('\n');
  }

  lines.push(chalk.green(`  Status: Valid`));
  lines.push(`  Issuer: ${chalk.yellow(info.issuer)}`);
  lines.push(`  Subject: ${chalk.yellow(info.subject)}`);
  lines.push(`  Valid From: ${info.validFrom.toLocaleDateString()}`);
  lines.push(`  Valid To: ${info.validTo.toLocaleDateString()}`);
  
  if (info.isExpired) {
    lines.push(chalk.red.bold(`  ⚠ EXPIRED (${Math.abs(info.daysUntilExpiry)} days ago)`));
  } else if (info.isExpiringSoon) {
    lines.push(chalk.yellow.bold(`  ⚠ Expiring in ${info.daysUntilExpiry} days`));
  } else {
    lines.push(chalk.green(`  Days until expiry: ${info.daysUntilExpiry}`));
  }

  if (info.certChain.length > 0) {
    lines.push(chalk.bold(`\n  Certificate Chain:`));
    info.certChain.forEach((issuer, index) => {
      lines.push(`    ${index + 1}. ${issuer}`);
    });
  }

  return lines.join('\n');
}
