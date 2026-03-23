# SSL Checker 🔒

A powerful CLI tool for checking SSL certificate status, monitoring expiry dates, and generating comprehensive reports.

![Version](https://img.shields.io/badge/version-1.0.0-blue)
![License](https://img.shields.io/badge/license-ISC-green)

## Features ✨

- **Single Domain Check** - Quick SSL certificate inspection for individual domains
- **Batch Processing** - Check multiple domains concurrently
- **Certificate Details** - View issuer, subject, validity period, and certificate chain
- **Expiry Alerts** - Get warnings for expiring or expired certificates
- **Multiple Report Formats** - Export results in text, JSON, or Markdown
- **Colorful Output** - Easy-to-read colored terminal output
- **Customizable** - Configure timeout, warning thresholds, and concurrency

## Installation 🚀

```bash
# Clone the repository
git clone https://github.com/rad1229208927/ssl-checker.git
cd ssl-checker

# Install dependencies
npm install

# Build the project
npm run build

# (Optional) Install globally
npm install -g .
```

## Usage 📖

### Check a Single Domain

```bash
# Basic check
npx ts-node src/index.ts check google.com

# With custom warning threshold (days)
npx ts-node src/index.ts check github.com --warn 60

# With custom timeout
npx ts-node src/index.ts check example.com --timeout 15000
```

### Check Multiple Domains

```bash
# From a file
npx ts-node src/index.ts batch domains.txt

# From command line arguments
npx ts-node src/index.ts batch --domain google.com github.com stackoverflow.com

# With report export
npx ts-node src/index.ts batch domains.txt --output report.json --format json

# With custom concurrency
npx ts-node src/index.ts batch domains.txt --concurrency 10
```

### Export Reports

```bash
# Export to Markdown (default)
npx ts-node src/index.ts export domains.txt ssl-report.md

# Export to JSON
npx ts-node src/index.ts export domains.txt report.json --format json

# Export to text
npx ts-node src/index.ts export domains.txt report.txt --format text
```

### Create Sample Domain File

```bash
npx ts-node src/index.ts init
```

## Domain File Format 📝

Create a text file with one domain per line. Lines starting with `#` are treated as comments.

```txt
# Production domains
google.com
github.com

# Staging domains
staging.example.com
dev.example.com
```

## Output Example 🖥️

```
============================================================
SSL Certificate Check Report
============================================================
Generated: 3/23/2026, 11:48:00 AM

Summary:
  Total Domains: 3
  Valid: 3
  Expired: 0
  Expiring Soon: 0
  Errors: 0

Detailed Results:
------------------------------------------------------------

[1/3] google.com
  STATUS: OK (256 days left)
  Issuer: Google Trust Services
  Expires: 12/5/2026

[2/3] github.com
  STATUS: OK (189 days left)
  Issuer: DigiCert Inc
  Expires: 9/28/2026

[3/3] expired-example.com
  STATUS: EXPIRED (15 days ago)
  Issuer: Let's Encrypt
  Expired: 3/8/2026

============================================================
```

## CLI Commands 🛠️

```
ssl-checker <command>

Commands:
  check <domain>     Check SSL certificate for a single domain
  batch [file]       Check multiple domains from file or arguments
  export <file>      Export domains from file to report
  init               Create a sample domains.txt file

Options:
  -V, --version      output the version number
  -h, --help         display help for command

Check Command Options:
  -w, --warn <days>     Warning threshold for expiry (default: 30)
  -t, --timeout <ms>    Connection timeout in ms (default: 10000)

Batch Command Options:
  -w, --warn <days>        Warning threshold for expiry (default: 30)
  -t, --timeout <ms>       Connection timeout in ms (default: 10000)
  -c, --concurrency <num>  Number of concurrent checks (default: 5)
  -o, --output <path>      Output file path for report
  -f, --format <type>      Report format: text, json, markdown
  --domain <domains...>    Domains to check (alternative to file)
```

## Report Formats 📄

### Text Format
Human-readable text output with colors (for terminal) or plain text (for files).

### JSON Format
Machine-readable JSON for integration with other tools:
```json
{
  "generatedAt": "2026-03-23T03:48:00.000Z",
  "summary": {
    "total": 3,
    "valid": 3,
    "expired": 0,
    "expiringSoon": 0,
    "errors": 0
  },
  "results": [...]
}
```

### Markdown Format
Formatted Markdown for documentation or sharing:
```markdown
# SSL Certificate Check Report

**Generated:** 3/23/2026, 11:48:00 AM

## Summary

| Metric | Count |
|--------|-------|
| Total Domains | 3 |
| Valid | 3 |
| Expired | 0 |
```

## Exit Codes 🔢

- `0` - All certificates are valid and not expiring soon
- `1` - One or more certificates are expired or errors occurred

## Development 🧑‍💻

```bash
# Install dependencies
npm install

# Build
npm run build

# Run in development mode
npm run dev -- check google.com

# Run compiled version
npm start -- check google.com
```

## Project Structure 📁

```
ssl-checker/
├── src/
│   ├── index.ts      # CLI entry point
│   ├── checker.ts    # SSL certificate checking logic
│   ├── batch.ts      # Batch processing utilities
│   └── report.ts     # Report generation
├── dist/             # Compiled JavaScript (after build)
├── domains.txt       # Sample domain list
├── package.json
├── tsconfig.json
└── README.md
```

## Security 🔐

This tool uses Node.js's built-in `tls` module to establish secure connections and retrieve certificate information. It does not validate certificates by default (`rejectUnauthorized: false`) to allow inspection of expired or self-signed certificates.

## License 📜

ISC License

## Contributing 🤝

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Submit a pull request

## Support 💬

For issues or feature requests, please open an issue on GitHub.

---

**Made with ❤️ for security engineers and DevOps teams**
