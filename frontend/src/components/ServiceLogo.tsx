import type { LucideIcon } from "lucide-react";
import {
  Boxes,
  Cable,
  Database,
  FolderOpen,
  FolderSync,
  Globe,
  HardDrive,
  LogIn,
  Mail,
  MessagesSquare,
  Monitor,
  MonitorPlay,
  PlugZap,
  Server,
  ShieldAlert,
  SquareTerminal,
  Terminal,
  Workflow,
} from "lucide-react";
import apacheLogo from "../assets/logos/apache.svg";
import dnsLogo from "../assets/logos/dns.svg";
import ftpLogo from "../assets/logos/ftp.svg";
import javaLogo from "../assets/logos/java.svg";
import linuxLogo from "../assets/logos/linux.svg";
import mysqlLogo from "../assets/logos/mysql.svg";
import postgresqlLogo from "../assets/logos/postgresql.svg";
import rubyLogo from "../assets/logos/ruby.svg";
import sambaLogo from "../assets/logos/samba.svg";
import sshLogo from "../assets/logos/ssh.svg";
import tomcatLogo from "../assets/logos/tomcat.svg";

type LogoAsset =
  | { kind: "color"; src: string; alt: string }
  | { kind: "mask"; src: string; alt: string };

type ServiceTheme = {
  accent: string;
  glow: string;
  logos?: LogoAsset[];
  icon?: LucideIcon;
};

const COLOR_LOGOS = {
  tomcat: { kind: "color", src: tomcatLogo, alt: "Apache Tomcat" } as LogoAsset,
  mysql: { kind: "color", src: mysqlLogo, alt: "MySQL" } as LogoAsset,
  postgresql: { kind: "color", src: postgresqlLogo, alt: "PostgreSQL" } as LogoAsset,
  ruby: { kind: "color", src: rubyLogo, alt: "Ruby" } as LogoAsset,
  java: { kind: "color", src: javaLogo, alt: "Java" } as LogoAsset,
  linux: { kind: "color", src: linuxLogo, alt: "Linux" } as LogoAsset,
};

const MASK_LOGOS = {
  apache: { kind: "mask", src: apacheLogo, alt: "Apache HTTP Server" } as LogoAsset,
  ftp: { kind: "mask", src: ftpLogo, alt: "FTP file transfer" } as LogoAsset,
  ssh: { kind: "mask", src: sshLogo, alt: "SSH" } as LogoAsset,
  samba: { kind: "mask", src: sambaLogo, alt: "Samba" } as LogoAsset,
  dns: { kind: "mask", src: dnsLogo, alt: "DNS" } as LogoAsset,
};

const SERVICE_THEMES: Record<string, ServiceTheme> = {
  "ftp-anonymous-audit": {
    accent: "#f97316",
    glow: "rgba(249, 115, 22, 0.28)",
    logos: [MASK_LOGOS.ftp],
  },
  "ssh-basic-audit": {
    accent: "#2ecc83",
    glow: "rgba(46, 204, 131, 0.28)",
    logos: [MASK_LOGOS.ssh],
  },
  "telnet-clear-text-audit": {
    accent: "#a06bff",
    glow: "rgba(160, 107, 255, 0.28)",
    icon: Cable,
  },
  "smtp-service-audit": {
    accent: "#3aa3ff",
    glow: "rgba(58, 163, 255, 0.28)",
    icon: Mail,
  },
  "dns-bind-service-audit": {
    accent: "#3aa3ff",
    glow: "rgba(58, 163, 255, 0.28)",
    logos: [MASK_LOGOS.dns],
  },
  "web-service-audit": {
    accent: "#ff5c5c",
    glow: "rgba(255, 92, 92, 0.26)",
    logos: [MASK_LOGOS.apache],
  },
  "rpcbind-service-audit": {
    accent: "#a06bff",
    glow: "rgba(160, 107, 255, 0.28)",
    icon: Workflow,
  },
  "samba-share-audit": {
    accent: "#38bdf8",
    glow: "rgba(56, 189, 248, 0.26)",
    logos: [MASK_LOGOS.samba],
  },
  "rexec-service-audit": {
    accent: "#f59e0b",
    glow: "rgba(245, 158, 11, 0.26)",
    icon: SquareTerminal,
  },
  "rlogin-service-audit": {
    accent: "#f59e0b",
    glow: "rgba(245, 158, 11, 0.26)",
    icon: LogIn,
  },
  "rsh-service-audit": {
    accent: "#f59e0b",
    glow: "rgba(245, 158, 11, 0.26)",
    icon: Terminal,
  },
  "java-rmi-service-audit": {
    accent: "#e76f00",
    glow: "rgba(231, 111, 0, 0.26)",
    logos: [COLOR_LOGOS.java],
  },
  "bindshell-service-audit": {
    accent: "#ff2d42",
    glow: "rgba(255, 45, 66, 0.3)",
    icon: ShieldAlert,
  },
  "nfs-service-audit": {
    accent: "#facc15",
    glow: "rgba(250, 204, 21, 0.24)",
    icon: HardDrive,
  },
  "proftpd-service-audit": {
    accent: "#facc15",
    glow: "rgba(250, 204, 21, 0.24)",
    icon: FolderSync,
  },
  "mysql-service-audit": {
    accent: "#00758f",
    glow: "rgba(0, 117, 143, 0.32)",
    logos: [COLOR_LOGOS.mysql],
  },
  "distcc-service-audit": {
    accent: "#38bdf8",
    glow: "rgba(56, 189, 248, 0.26)",
    icon: Boxes,
  },
  "postgresql-service-audit": {
    accent: "#336791",
    glow: "rgba(51, 103, 145, 0.34)",
    logos: [COLOR_LOGOS.postgresql],
  },
  "vnc-service-audit": {
    accent: "#3aa3ff",
    glow: "rgba(58, 163, 255, 0.28)",
    icon: MonitorPlay,
  },
  "x11-service-audit": {
    accent: "#a06bff",
    glow: "rgba(160, 107, 255, 0.28)",
    icon: Monitor,
  },
  "unrealircd-service-audit": {
    accent: "#a06bff",
    glow: "rgba(160, 107, 255, 0.28)",
    icon: MessagesSquare,
  },
  "ajp-connector-audit": {
    accent: "#f59e0b",
    glow: "rgba(245, 158, 11, 0.26)",
    icon: PlugZap,
  },
  "tomcat-service-audit": {
    accent: "#eab308",
    glow: "rgba(234, 179, 8, 0.25)",
    logos: [COLOR_LOGOS.tomcat],
  },
  "ruby-drb-service-audit": {
    accent: "#e11d48",
    glow: "rgba(225, 29, 72, 0.26)",
    logos: [COLOR_LOGOS.ruby],
  },
};

const CATEGORY_FALLBACK: Record<string, ServiceTheme> = {
  dns: { accent: "#3aa3ff", glow: "rgba(58, 163, 255, 0.28)", logos: [MASK_LOGOS.dns], icon: Globe },
  smb: { accent: "#38bdf8", glow: "rgba(56, 189, 248, 0.26)", logos: [MASK_LOGOS.samba], icon: Server },
  mail: { accent: "#3aa3ff", glow: "rgba(58, 163, 255, 0.28)", icon: Mail },
  database: { accent: "#3aa3ff", glow: "rgba(58, 163, 255, 0.28)", icon: Database },
  irc: { accent: "#a06bff", glow: "rgba(160, 107, 255, 0.28)", icon: MessagesSquare },
  rpc: { accent: "#f59e0b", glow: "rgba(245, 158, 11, 0.26)", icon: Workflow },
  ftp: { accent: "#f97316", glow: "rgba(249, 115, 22, 0.28)", icon: FolderOpen },
  terminal: { accent: "#f59e0b", glow: "rgba(245, 158, 11, 0.26)", icon: Terminal },
  "database-services": { accent: "#3aa3ff", glow: "rgba(58, 163, 255, 0.28)", icon: Database },
  "web-services": { accent: "#ff5c5c", glow: "rgba(255, 92, 92, 0.26)", logos: [MASK_LOGOS.apache] },
  misconfigurations: { accent: "#ff2d42", glow: "rgba(255, 45, 66, 0.3)", icon: ShieldAlert },
  "network-services": { accent: "#a06bff", glow: "rgba(160, 107, 255, 0.28)", icon: Workflow },
  "application-services": { accent: "#f59e0b", glow: "rgba(245, 158, 11, 0.26)", icon: Boxes },
  "remote-access-services": { accent: "#3aa3ff", glow: "rgba(58, 163, 255, 0.28)", icon: LogIn },
  "chat-services": { accent: "#a06bff", glow: "rgba(160, 107, 255, 0.28)", icon: MessagesSquare },
  "file-sharing-services": { accent: "#38bdf8", glow: "rgba(56, 189, 248, 0.26)", icon: HardDrive },
  default: { accent: "#ff2d42", glow: "rgba(255, 45, 66, 0.28)", icon: Server },
};

function themeFor(challengeId: string, category?: string): ServiceTheme {
  if (SERVICE_THEMES[challengeId]) return SERVICE_THEMES[challengeId];
  if (category && CATEGORY_FALLBACK[category]) return CATEGORY_FALLBACK[category];
  const lower = challengeId.toLowerCase();
  if (lower.includes("dns")) return CATEGORY_FALLBACK.dns;
  if (lower.includes("samba") || lower.includes("smb")) return CATEGORY_FALLBACK.smb;
  if (lower.includes("smtp") || lower.includes("mail")) return CATEGORY_FALLBACK.mail;
  if (lower.includes("database") || lower.includes("mysql") || lower.includes("postgres"))
    return CATEGORY_FALLBACK.database;
  if (lower.includes("irc")) return CATEGORY_FALLBACK.irc;
  if (lower.includes("ftp")) return SERVICE_THEMES["ftp-anonymous-audit"];
  if (lower.includes("ssh")) return SERVICE_THEMES["ssh-basic-audit"];
  if (lower.includes("telnet") || lower.includes("rservices") || lower.includes("r-services"))
    return CATEGORY_FALLBACK.terminal;
  return CATEGORY_FALLBACK.default;
}

export function serviceTheme(challengeId: string, category?: string) {
  return themeFor(challengeId, category);
}

export function ServiceLogo({
  challengeId,
  category,
  size = 32,
  className = "",
  onDark = false,
}: {
  challengeId: string;
  category?: string;
  size?: number;
  className?: string;
  onDark?: boolean;
}) {
  const theme = themeFor(challengeId, category);
  const logos = theme.logos ?? [];
  if (logos.length > 0) {
    const perLogo = logos.length > 1 ? Math.round(size * 0.6) : size;
    return (
      <span
        className={`inline-flex flex-none items-center justify-center ${onDark ? "" : "text-ink"} ${className}`}
        style={{
          width: size,
          height: size,
          gap: logos.length > 1 ? Math.max(2, size * 0.05) : 0,
          color: onDark ? "#eef2f8" : undefined,
        }}
        aria-hidden="true"
      >
        {logos.map((logo, index) => {
          if (logo.kind === "mask") {
            return (
              <span
                key={`${logo.alt}-${index}`}
                title={logo.alt}
                className="block flex-none"
                style={{
                  width: perLogo,
                  height: perLogo,
                  backgroundColor: "currentColor",
                  maskImage: `url("${logo.src}")`,
                  WebkitMaskImage: `url("${logo.src}")`,
                  maskRepeat: "no-repeat",
                  WebkitMaskRepeat: "no-repeat",
                  maskPosition: "center",
                  WebkitMaskPosition: "center",
                  maskSize: "contain",
                  WebkitMaskSize: "contain",
                }}
              />
            );
          }
          return (
            <img
              key={`${logo.alt}-${index}`}
              src={logo.src}
              alt=""
              title={logo.alt}
              draggable={false}
              className="block flex-none object-contain select-none"
              style={{ width: perLogo, height: perLogo }}
            />
          );
        })}
      </span>
    );
  }
  const Icon = theme.icon ?? CATEGORY_FALLBACK.default.icon!;
  return (
    <span
      className={`inline-flex flex-none items-center justify-center ${className}`}
      style={{ width: size, height: size, color: theme.accent }}
      aria-hidden="true"
    >
      <Icon size={Math.round(size * 0.88)} strokeWidth={1.6} />
    </span>
  );
}

export function ServiceLogoBadge({
  challengeId,
  category,
  size = 56,
  className = "",
}: {
  challengeId: string;
  category?: string;
  size?: number;
  className?: string;
}) {
  const theme = themeFor(challengeId, category);
  const logoSize = Math.round(size * 0.72);
  return (
    <span
      className={`inline-flex flex-none items-center justify-center rounded-2xl border border-white/10 bg-black/30 ${className}`}
      style={{
        width: size,
        height: size,
        boxShadow: `0 12px 30px rgba(0,0,0,0.38), 0 0 0 1px rgba(255,255,255,0.02), 0 8px 24px ${theme.glow}`,
      }}
    >
      <ServiceLogo challengeId={challengeId} category={category} size={logoSize} onDark />
    </span>
  );
}

