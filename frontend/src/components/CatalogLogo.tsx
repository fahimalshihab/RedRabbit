import categoryWebLogo from "../assets/logos/categories/web.svg";
import categoryServicesLogo from "../assets/logos/categories/services.svg";
import categoryActiveDirectoryLogo from "../assets/logos/categories/active-directory.svg";
import categoryLabsLogo from "../assets/logos/categories/labs.svg";
import categoryReconnaissanceLogo from "../assets/logos/categories/reconnaissance.svg";
import categoryLinuxLogo from "../assets/logos/categories/linux-pentesting.svg";
import categoryWindowsLogo from "../assets/logos/categories/windows-pentesting.svg";
import categoryApiSecurityLogo from "../assets/logos/categories/api-security.svg";
import categoryExploitationLogo from "../assets/logos/categories/exploitation-initial-access.svg";
import categoryPostExploitationLogo from "../assets/logos/categories/post-exploitation.svg";
import categoryPivotingLogo from "../assets/logos/categories/pivoting-lateral-movement.svg";
import categoryWirelessLogo from "../assets/logos/categories/wireless-security.svg";
import categoryPasswordLogo from "../assets/logos/categories/password-authentication-attacks.svg";
import categoryBinaryLogo from "../assets/logos/categories/binary-exploitation-reverse-engineering.svg";
import categoryCloudLogo from "../assets/logos/categories/cloud-container-security.svg";
import categoryMobileLogo from "../assets/logos/categories/mobile-application-pentesting.svg";
import categorySourceCodeLogo from "../assets/logos/categories/source-code-security-review.svg";
import categoryRedTeamLogo from "../assets/logos/categories/professional-red-team-operations.svg";
import accessControlLogo from "../assets/logos/web/access-control-vulnerabilities.svg";
import apiTestingLogo from "../assets/logos/web/api-testing.svg";
import authenticationLogo from "../assets/logos/web/authentication.svg";
import businessLogicLogo from "../assets/logos/web/business-logic-vulnerabilities.svg";
import clickjackingLogo from "../assets/logos/web/clickjacking.svg";
import corsLogo from "../assets/logos/web/cross-origin-resource-sharing-cors.svg";
import csrfLogo from "../assets/logos/web/cross-site-request-forgery-csrf.svg";
import xssLogo from "../assets/logos/web/cross-site-scripting.svg";
import domLogo from "../assets/logos/web/dom-based-vulnerabilities.svg";
import essentialSkillsLogo from "../assets/logos/web/essential-skills.svg";
import fileUploadLogo from "../assets/logos/web/file-upload-vulnerabilities.svg";
import graphqlLogo from "../assets/logos/web/graphql-api-vulnerabilities.svg";
import hostHeaderLogo from "../assets/logos/web/http-host-header-attacks.svg";
import requestSmugglingLogo from "../assets/logos/web/http-request-smuggling.svg";
import infoDisclosureLogo from "../assets/logos/web/information-disclosure.svg";
import deserializationLogo from "../assets/logos/web/insecure-deserialization.svg";
import jwtLogo from "../assets/logos/web/jwt.svg";
import mcpLogo from "../assets/logos/web/mcp-server-vulnerabilities.svg";
import nosqlLogo from "../assets/logos/web/nosql-injection.svg";
import oauthLogo from "../assets/logos/web/oauth-authentication.svg";
import commandInjectionLogo from "../assets/logos/web/os-command-injection.svg";
import pathTraversalLogo from "../assets/logos/web/path-traversal.svg";
import prototypePollutionLogo from "../assets/logos/web/prototype-pollution.svg";
import raceConditionsLogo from "../assets/logos/web/race-conditions.svg";
import ssrfLogo from "../assets/logos/web/server-side-request-forgery-ssrf.svg";
import sstiLogo from "../assets/logos/web/server-side-template-injection.svg";
import sqlInjectionLogo from "../assets/logos/web/sql-injection.svg";
import cacheDeceptionLogo from "../assets/logos/web/web-cache-deception.svg";
import cachePoisoningLogo from "../assets/logos/web/web-cache-poisoning.svg";
import webLlmLogo from "../assets/logos/web/web-llm-attacks.svg";
import websocketsLogo from "../assets/logos/web/websockets.svg";
import xxeLogo from "../assets/logos/web/xml-external-entity-xxe-injection.svg";

type LogoTheme = {
  accent: string;
  glow: string;
  src: string;
  colorLogo?: boolean;
};

function rgba(hex: string, alpha: number) {
  const value = hex.replace("#", "");
  const n = parseInt(value, 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
}

function theme(src: string, accent: string, colorLogo = false): LogoTheme {
  return { src, accent, glow: rgba(accent, 0.3), colorLogo };
}

const CATEGORY_THEMES: Record<string, LogoTheme> = {
  web: theme(categoryWebLogo, "#ff5c5c"),
  services: theme(categoryServicesLogo, "#3aa3ff"),
  reconnaissance: theme(categoryReconnaissanceLogo, "#38bdf8"),
  "linux-pentesting": theme(categoryLinuxLogo, "#facc15", true),
  "windows-pentesting": theme(categoryWindowsLogo, "#00a4ef"),
  "active-directory": theme(categoryActiveDirectoryLogo, "#8b5cf6"),
  labs: theme(categoryLabsLogo, "#ffb020"),
  "api-security": theme(categoryApiSecurityLogo, "#2ecc83"),
  "exploitation-initial-access": theme(categoryExploitationLogo, "#ffb020"),
  "post-exploitation": theme(categoryPostExploitationLogo, "#a06bff"),
  "pivoting-lateral-movement": theme(categoryPivotingLogo, "#38bdf8"),
  "wireless-security": theme(categoryWirelessLogo, "#06b6d4"),
  "password-authentication-attacks": theme(categoryPasswordLogo, "#f59e0b"),
  "binary-exploitation-reverse-engineering": theme(categoryBinaryLogo, "#e11d48"),
  "cloud-container-security": theme(categoryCloudLogo, "#3aa3ff"),
  "mobile-application-pentesting": theme(categoryMobileLogo, "#2ecc83"),
  "source-code-security-review": theme(categorySourceCodeLogo, "#f97316"),
  "professional-red-team-operations": theme(categoryRedTeamLogo, "#ff2d42"),
};

const WEB_TOPIC_THEMES: Record<string, LogoTheme> = {
  "sql-injection": theme(sqlInjectionLogo, "#f59e0b"),
  "cross-site-scripting": theme(xssLogo, "#facc15"),
  "cross-site-request-forgery-csrf": theme(csrfLogo, "#a06bff"),
  clickjacking: theme(clickjackingLogo, "#38bdf8"),
  "dom-based-vulnerabilities": theme(domLogo, "#3aa3ff"),
  "cross-origin-resource-sharing-cors": theme(corsLogo, "#2ecc83"),
  "xml-external-entity-xxe-injection": theme(xxeLogo, "#f97316"),
  "server-side-request-forgery-ssrf": theme(ssrfLogo, "#ff5c5c"),
  "http-request-smuggling": theme(requestSmugglingLogo, "#38bdf8"),
  "os-command-injection": theme(commandInjectionLogo, "#ff2d42"),
  "server-side-template-injection": theme(sstiLogo, "#a06bff"),
  "path-traversal": theme(pathTraversalLogo, "#facc15"),
  "access-control-vulnerabilities": theme(accessControlLogo, "#f59e0b"),
  authentication: theme(authenticationLogo, "#2ecc83"),
  websockets: theme(websocketsLogo, "#06b6d4"),
  "web-cache-poisoning": theme(cachePoisoningLogo, "#e11d48"),
  "insecure-deserialization": theme(deserializationLogo, "#f97316"),
  "information-disclosure": theme(infoDisclosureLogo, "#3aa3ff"),
  "business-logic-vulnerabilities": theme(businessLogicLogo, "#a06bff"),
  "http-host-header-attacks": theme(hostHeaderLogo, "#38bdf8"),
  "oauth-authentication": theme(oauthLogo, "#2f80ed"),
  "file-upload-vulnerabilities": theme(fileUploadLogo, "#f59e0b"),
  jwt: theme(jwtLogo, "#fb015b", true),
  "essential-skills": theme(essentialSkillsLogo, "#3aa3ff"),
  "prototype-pollution": theme(prototypePollutionLogo, "#f97316"),
  "graphql-api-vulnerabilities": theme(graphqlLogo, "#e535ab", true),
  "race-conditions": theme(raceConditionsLogo, "#e11d48"),
  "nosql-injection": theme(nosqlLogo, "#01ec64", true),
  "api-testing": theme(apiTestingLogo, "#3aa3ff"),
  "web-llm-attacks": theme(webLlmLogo, "#a06bff"),
  "web-cache-deception": theme(cacheDeceptionLogo, "#38bdf8"),
  "mcp-server-vulnerabilities": theme(mcpLogo, "#ff5c5c"),
};

const DEFAULT_CATEGORY_THEME: LogoTheme = {
  accent: "#ff2d42",
  glow: rgba("#ff2d42", 0.3),
  src: categoryWebLogo,
};

function labelFromId(id: string) {
  return id.replace(/-/g, " ");
}

export function categoryTheme(categoryId: string): LogoTheme {
  return CATEGORY_THEMES[categoryId] ?? DEFAULT_CATEGORY_THEME;
}

export function webTopicTheme(topicId: string): LogoTheme {
  if (WEB_TOPIC_THEMES[topicId]) return WEB_TOPIC_THEMES[topicId];
  return {
    accent: "#ff5c5c",
    glow: rgba("#ff5c5c", 0.3),
    src: categoryWebLogo,
  };
}

function LogoAsset({
  logoTheme,
  size,
  label,
}: {
  logoTheme: LogoTheme;
  size: number;
  label?: string;
}) {
  const title = label ?? "Topic logo";
  if (logoTheme.colorLogo) {
    return (
      <img
        src={logoTheme.src}
        alt=""
        title={title}
        draggable={false}
        className="block flex-none object-contain select-none"
        style={{ width: size, height: size }}
      />
    );
  }
  return (
    <span
      title={title}
      className="block flex-none"
      style={{
        width: size,
        height: size,
        backgroundColor: logoTheme.accent,
        maskImage: `url("${logoTheme.src}")`,
        WebkitMaskImage: `url("${logoTheme.src}")`,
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

function Badge({
  logoTheme,
  size,
  label,
  className = "",
}: {
  logoTheme: LogoTheme;
  size: number;
  label?: string;
  className?: string;
}) {
  const logoSize = Math.round(size * 0.64);
  return (
    <span
      className={`inline-flex flex-none items-center justify-center rounded-2xl border border-white/10 ${className}`}
      style={{
        width: size,
        height: size,
        background: "linear-gradient(155deg, #162136 0%, #0a0f1a 82%)",
        boxShadow: `0 12px 30px rgba(0,0,0,0.38), 0 0 0 1px rgba(255,255,255,0.02), 0 8px 24px ${logoTheme.glow}`,
      }}
    >
      <LogoAsset logoTheme={logoTheme} size={logoSize} label={label} />
    </span>
  );
}

export function CategoryLogo({
  categoryId,
  size = 28,
  className = "",
}: {
  categoryId: string;
  size?: number;
  className?: string;
}) {
  return (
    <span
      className={`inline-flex flex-none items-center justify-center ${className}`}
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      <LogoAsset
        logoTheme={categoryTheme(categoryId)}
        size={size}
        label={labelFromId(categoryId)}
      />
    </span>
  );
}

export function CategoryLogoBadge({
  categoryId,
  size = 56,
  className = "",
}: {
  categoryId: string;
  size?: number;
  className?: string;
}) {
  return (
    <Badge
      logoTheme={categoryTheme(categoryId)}
      size={size}
      label={labelFromId(categoryId)}
      className={className}
    />
  );
}

export function WebTopicLogo({
  topicId,
  size = 24,
  label,
  className = "",
}: {
  topicId: string;
  size?: number;
  label?: string;
  className?: string;
}) {
  return (
    <span
      className={`inline-flex flex-none items-center justify-center ${className}`}
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      <LogoAsset
        logoTheme={webTopicTheme(topicId)}
        size={size}
        label={label ?? labelFromId(topicId)}
      />
    </span>
  );
}

export function WebTopicLogoBadge({
  topicId,
  size = 36,
  label,
  className = "",
}: {
  topicId: string;
  size?: number;
  label?: string;
  className?: string;
}) {
  return (
    <Badge
      logoTheme={webTopicTheme(topicId)}
      size={size}
      label={label ?? labelFromId(topicId)}
      className={className}
    />
  );
}
