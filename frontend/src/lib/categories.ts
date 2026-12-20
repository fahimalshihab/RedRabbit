import type { ServiceSummary } from "./services";

export type CategoryTopic = {
  id: string;
  name: string;
};

export type ChallengeCategory = {
  id: string;
  name: string;
  description: string;
  services: ServiceSummary[];
  topics: CategoryTopic[];
};

export type CategoryDefinition = {
  id: string;
  name: string;
  description: string;
  topics?: CategoryTopic[];
  serviceIds?: string[];
};

export const CATEGORY_DEFINITIONS: CategoryDefinition[] = [
  {
    id: "web",
    name: "Web",
    description:
      "PortSwigger Web Security Academy topics with in-tool core lessons, writeups, and ordered practice labs covering SQL injection, XSS, CSRF, SSRF, and more.",
    serviceIds: [],
  },
  {
    id: "services",
    name: "Services",
    description:
      "All exposed network services, including FTP, SSH, HTTP, Tomcat, AJP, Telnet, SMTP, DNS, databases, file sharing, remote access, and more.",
  },
  {
    id: "reconnaissance",
    name: "Reconnaissance",
    description:
      "Passive and active reconnaissance, DNS and subdomain enumeration, and domain and infrastructure mapping.",
    topics: [
      { id: "passive-active-reconnaissance", name: "Passive and active reconnaissance" },
      { id: "dns-subdomain-enumeration", name: "DNS and subdomain enumeration" },
      { id: "domain-infrastructure-mapping", name: "Domain and infrastructure mapping" },
    ],
    serviceIds: [],
  },
  {
    id: "linux-pentesting",
    name: "Linux Penetration Testing",
    description:
      "Linux enumeration, SSH security, file permissions and SUID/SGID, cron and service exploitation, and Linux privilege escalation.",
    topics: [
      { id: "linux-enumeration", name: "Linux enumeration" },
      { id: "ssh-security", name: "SSH security" },
      { id: "file-permissions-suid-sgid", name: "File permissions and SUID/SGID" },
      { id: "cron-service-exploitation", name: "Cron and service exploitation" },
      { id: "linux-privilege-escalation", name: "Linux privilege escalation" },
    ],
    serviceIds: [],
  },
  {
    id: "windows-pentesting",
    name: "Windows Penetration Testing",
    description:
      "Windows enumeration, PowerShell security, Windows services and permissions, credential discovery, and Windows privilege escalation.",
    topics: [
      { id: "windows-enumeration", name: "Windows enumeration" },
      { id: "powershell-security", name: "PowerShell security" },
      { id: "windows-services-permissions", name: "Windows services and permissions" },
      { id: "credential-discovery", name: "Credential discovery" },
      { id: "windows-privilege-escalation", name: "Windows privilege escalation" },
    ],
    serviceIds: [],
  },
  {
    id: "active-directory",
    name: "Active Directory Pentesting",
    description:
      "Active Directory enumeration, LDAP and Kerberos, BloodHound, Kerberoasting, delegation attacks, and domain privilege escalation.",
    topics: [
      { id: "ad-enumeration", name: "AD enumeration" },
      { id: "ldap-kerberos", name: "LDAP and Kerberos" },
      { id: "bloodhound", name: "BloodHound" },
      { id: "kerberoasting", name: "Kerberoasting" },
      { id: "delegation-attacks", name: "Delegation attacks" },
      { id: "domain-privilege-escalation", name: "Domain privilege escalation" },
    ],
    serviceIds: [],
  },
  {
    id: "api-security",
    name: "API Security Testing",
    description:
      "REST and GraphQL testing, BOLA/IDOR, JWT attacks, authentication and authorization testing, and API fuzzing.",
    topics: [
      { id: "rest-graphql", name: "REST and GraphQL" },
      { id: "bola-idor", name: "BOLA / IDOR" },
      { id: "jwt-attacks", name: "JWT attacks" },
      {
        id: "authentication-authorization-testing",
        name: "Authentication and authorization testing",
      },
      { id: "api-fuzzing", name: "API fuzzing" },
    ],
    serviceIds: [],
  },
  {
    id: "exploitation-initial-access",
    name: "Exploitation & Initial Access",
    description:
      "Vulnerability validation, exploit fundamentals, Metasploit Framework, payload concepts, reverse and bind shells, and session management.",
    topics: [
      { id: "vulnerability-validation", name: "Vulnerability validation" },
      { id: "exploit-fundamentals", name: "Exploit fundamentals" },
      { id: "metasploit-framework", name: "Metasploit Framework" },
      { id: "payload-concepts", name: "Payload concepts" },
      { id: "reverse-bind-shells", name: "Reverse and bind shells" },
      { id: "session-management", name: "Session management" },
    ],
    serviceIds: [],
  },
  {
    id: "post-exploitation",
    name: "Post-Exploitation",
    description:
      "Shell stabilization, system enumeration, credential discovery, privilege escalation, persistence concepts, and evidence collection.",
    topics: [
      { id: "shell-stabilization", name: "Shell stabilization" },
      { id: "system-enumeration", name: "System enumeration" },
      { id: "credential-discovery", name: "Credential discovery" },
      { id: "privilege-escalation", name: "Privilege escalation" },
      { id: "persistence-concepts", name: "Persistence concepts" },
      { id: "evidence-collection", name: "Evidence collection" },
    ],
    serviceIds: [],
  },
  {
    id: "pivoting-lateral-movement",
    name: "Pivoting & Lateral Movement",
    description:
      "SSH tunneling, port forwarding, Proxychains, SOCKS proxies, and internal network movement.",
    topics: [
      { id: "ssh-tunneling", name: "SSH tunneling" },
      { id: "port-forwarding", name: "Port forwarding" },
      { id: "proxychains", name: "Proxychains" },
      { id: "socks-proxies", name: "SOCKS proxies" },
      { id: "internal-network-movement", name: "Internal network movement" },
    ],
    serviceIds: [],
  },
  {
    id: "wireless-security",
    name: "Wireless Security",
    description:
      "Wi-Fi fundamentals, WPA/WPA2/WPA3 security, wireless reconnaissance, traffic analysis, and wireless security auditing.",
    topics: [
      { id: "wifi-fundamentals", name: "Wi-Fi fundamentals" },
      { id: "wpa-wpa2-wpa3-security", name: "WPA/WPA2/WPA3 security" },
      { id: "wireless-reconnaissance", name: "Wireless reconnaissance" },
      { id: "traffic-analysis", name: "Traffic analysis" },
      { id: "wireless-security-auditing", name: "Wireless security auditing" },
    ],
    serviceIds: [],
  },
  {
    id: "password-authentication-attacks",
    name: "Password & Authentication Attacks",
    description:
      "Password attacks, hash identification, hash cracking, password spraying, and authentication weaknesses.",
    topics: [
      { id: "password-attacks", name: "Password attacks" },
      { id: "hash-identification", name: "Hash identification" },
      { id: "hash-cracking", name: "Hash cracking" },
      { id: "password-spraying", name: "Password spraying" },
      { id: "authentication-weaknesses", name: "Authentication weaknesses" },
    ],
    serviceIds: [],
  },
  {
    id: "binary-exploitation-reverse-engineering",
    name: "Binary Exploitation & Reverse Engineering",
    description:
      "Assembly fundamentals, ELF analysis, GDB debugging, buffer overflows, and static and dynamic analysis.",
    topics: [
      { id: "assembly-fundamentals", name: "Assembly fundamentals" },
      { id: "elf-analysis", name: "ELF analysis" },
      { id: "gdb-debugging", name: "GDB debugging" },
      { id: "buffer-overflows", name: "Buffer overflows" },
      { id: "static-dynamic-analysis", name: "Static and dynamic analysis" },
    ],
    serviceIds: [],
  },
  {
    id: "cloud-container-security",
    name: "Cloud & Container Security",
    description:
      "AWS/Azure fundamentals, IAM misconfigurations, Docker security, container enumeration, and Kubernetes security.",
    topics: [
      { id: "aws-azure-fundamentals", name: "AWS/Azure fundamentals" },
      { id: "iam-misconfigurations", name: "IAM misconfigurations" },
      { id: "docker-security", name: "Docker security" },
      { id: "container-enumeration", name: "Container enumeration" },
      { id: "kubernetes-security", name: "Kubernetes security" },
    ],
    serviceIds: [],
  },
  {
    id: "mobile-application-pentesting",
    name: "Mobile Application Pentesting",
    description:
      "Android fundamentals, APK analysis, static and dynamic testing, mobile API security, and insecure storage.",
    topics: [
      { id: "android-fundamentals", name: "Android fundamentals" },
      { id: "apk-analysis", name: "APK analysis" },
      { id: "static-dynamic-testing", name: "Static and dynamic testing" },
      { id: "mobile-api-security", name: "Mobile API security" },
      { id: "insecure-storage", name: "Insecure storage" },
    ],
    serviceIds: [],
  },
  {
    id: "source-code-security-review",
    name: "Source Code Security Review",
    description:
      "Code auditing, authentication flaws, injection vulnerabilities, secrets discovery, and dependency vulnerabilities.",
    topics: [
      { id: "code-auditing", name: "Code auditing" },
      { id: "authentication-flaws", name: "Authentication flaws" },
      { id: "injection-vulnerabilities", name: "Injection vulnerabilities" },
      { id: "secrets-discovery", name: "Secrets discovery" },
      { id: "dependency-vulnerabilities", name: "Dependency vulnerabilities" },
    ],
    serviceIds: [],
  },
  {
    id: "professional-red-team-operations",
    name: "Professional Red Team Operations",
    description:
      "Engagement planning, rules of engagement, attack simulation, detection validation, and evidence and reporting.",
    topics: [
      { id: "engagement-planning", name: "Engagement planning" },
      { id: "rules-of-engagement", name: "Rules of engagement" },
      { id: "attack-simulation", name: "Attack simulation" },
      { id: "detection-validation", name: "Detection validation" },
      { id: "evidence-reporting", name: "Evidence and reporting" },
    ],
    serviceIds: [],
  },
];

export function categoryIdForService(serviceId: string): string {
  const def = CATEGORY_DEFINITIONS.find((category) => category.serviceIds?.includes(serviceId));
  if (def) return def.id;
  return "services";
}

export function groupServicesByCategory(services: ServiceSummary[]): ChallengeCategory[] {
  return CATEGORY_DEFINITIONS.map((definition) => ({
    id: definition.id,
    name: definition.name,
    description: definition.description,
    services: services.filter((service) => categoryIdForService(service.id) === definition.id),
    topics: definition.topics ?? [],
  }));
}

export function findCategory(
  services: ServiceSummary[],
  categoryId: string,
): ChallengeCategory | undefined {
  return groupServicesByCategory(services).find((category) => category.id === categoryId);
}
