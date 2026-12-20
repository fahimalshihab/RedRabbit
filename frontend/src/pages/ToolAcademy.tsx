import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, Search, Wrench } from "lucide-react";
import { EmptyState, Pill } from "../components/ui";

type ToolEntry = {
  name: string;
  domainId: string;
  category: string;
  description: string;
  example: string;
};

const TOOLS: ToolEntry[] = [
  {
    name: "Nmap",
    domainId: "reconnaissance",
    category: "Reconnaissance",
    description: "Network and service discovery, version detection, and NSE scripting.",
    example: "nmap -sV -sC -p- <target>",
  },
  {
    name: "Dig",
    domainId: "reconnaissance",
    category: "Reconnaissance",
    description: "DNS queries, record enumeration, and zone transfer checks.",
    example: "dig @<target> example.com AXFR",
  },
  {
    name: "Gobuster / ffuf",
    domainId: "reconnaissance",
    category: "Reconnaissance",
    description: "Content discovery and directory brute forcing against web services.",
    example: "gobuster dir -u http://<target> -w <wordlist>",
  },
  {
    name: "Netcat",
    domainId: "services",
    category: "Services",
    description: "Banner grabbing, raw TCP connections, and simple bind/reverse shells.",
    example: "nc -nv <host> <port>",
  },
  {
    name: "SSH",
    domainId: "services",
    category: "Services",
    description: "Remote shell access, tunneling, and port forwarding over SSH.",
    example: "ssh user@<host> -p <port>",
  },
  {
    name: "smbclient",
    domainId: "services",
    category: "Services",
    description: "SMB share enumeration and file access against Samba or Windows targets.",
    example: "smbclient -L //<host> -N",
  },
  {
    name: "Burp Suite",
    domainId: "web",
    category: "Web",
    description: "Intercepting proxy for inspecting and manipulating HTTP traffic.",
    example: "Proxy listener 127.0.0.1:8080 · Repeater · Intruder",
  },
  {
    name: "curl",
    domainId: "web",
    category: "Web",
    description: "HTTP requests, header inspection, and API interaction from the terminal.",
    example: "curl -i http://<host>/",
  },
  {
    name: "sqlmap",
    domainId: "web",
    category: "Web",
    description: "Automated SQL injection detection and exploitation.",
    example: 'sqlmap -u "http://<host>/item?id=1" --batch',
  },
  {
    name: "Hydra",
    domainId: "password-authentication-attacks",
    category: "Password Attacks",
    description: "Online password brute forcing against exposed authentication services.",
    example: "hydra -l user -P <wordlist> ssh://<host>",
  },
  {
    name: "John the Ripper",
    domainId: "password-authentication-attacks",
    category: "Password Attacks",
    description: "Offline password hash identification and cracking.",
    example: "john --wordlist=<wordlist> hashes.txt",
  },
  {
    name: "Metasploit Framework",
    domainId: "exploitation-initial-access",
    category: "Exploitation",
    description: "Exploit modules, payload generation, and session management.",
    example: "msfconsole -q",
  },
  {
    name: "GDB / pwndbg",
    domainId: "binary-exploitation-reverse-engineering",
    category: "Binary Exploitation",
    description: "Debugger for ELF analysis, memory inspection, and exploit development.",
    example: "gdb ./binary",
  },
  {
    name: "BloodHound",
    domainId: "active-directory",
    category: "Active Directory",
    description: "Graph analysis of Active Directory relationships and attack paths.",
    example: "SharpHound.exe -c All",
  },
  {
    name: "Docker / Trivy",
    domainId: "cloud-container-security",
    category: "Cloud & Containers",
    description: "Container inspection and vulnerability scanning.",
    example: "docker ps -a && trivy image <image>",
  },
  {
    name: "jADX / apktool",
    domainId: "mobile-application-pentesting",
    category: "Mobile",
    description: "Android APK decompilation and resource inspection.",
    example: "apktool d app.apk && jadx-gui app.apk",
  },
  {
    name: "Semgrep",
    domainId: "source-code-security-review",
    category: "Source Code Review",
    description: "Static analysis for insecure patterns and injection sinks.",
    example: "semgrep --config auto ./src",
  },
  {
    name: "tshark / Wireshark",
    domainId: "wireless-security",
    category: "Wireless / Traffic",
    description: "Packet capture and protocol traffic analysis.",
    example: 'tshark -i wlan0 -f "tcp port 80"',
  },
];

export default function ToolAcademy() {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");
  const categories = useMemo(
    () => ["All", ...Array.from(new Set(TOOLS.map((tool) => tool.category)))],
    [],
  );
  const filtered = useMemo(() => {
    const value = query.trim().toLowerCase();
    return TOOLS.filter((tool) => {
      if (category !== "All" && tool.category !== category) return false;
      if (!value) return true;
      return `${tool.name} ${tool.category} ${tool.description} ${tool.example}`
        .toLowerCase()
        .includes(value);
    });
  }, [query, category]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="mb-1 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">
            <span>Operations</span>
            <span className="opacity-50">/</span>
            <span>Tool Academy</span>
          </div>
          <h1 className="flex items-center gap-2 text-[28px] font-semibold leading-tight text-ink">
            <Wrench size={22} className="text-red" />
            Tool Academy
          </h1>
          <p className="mt-1 max-w-[75ch] text-sm text-muted">
            An operator reference for the tools used across the RedRabbit learning domains. Each
            tool links to its domain and to real command templates in the Command Playground.
          </p>
        </div>
        <Pill tone="neutral">{TOOLS.length} tools</Pill>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex w-full max-w-md items-center gap-2.5 rounded-full border border-line bg-panel px-4 py-2 text-muted focus-within:border-red/60">
          <Search size={15} className="flex-none opacity-80" />
          <input
            className="flex-1 bg-transparent text-sm text-ink outline-none placeholder:text-muted"
            placeholder="Search tools, categories, or commands"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            aria-label="Search tools"
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {categories.map((item) => (
            <button
              key={item}
              type="button"
              className={`rounded-md border px-2.5 py-1 text-[11px] transition ${
                category === item
                  ? "border-red bg-red/15 text-red"
                  : "border-line bg-panel2 text-muted hover:text-ink"
              }`}
              onClick={() => setCategory(item)}
            >
              {item}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="No tools match your search"
          hint="Try a different search term or clear the category filter."
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map((tool) => (
            <article key={tool.name} className="panel flex flex-col p-4">
              <div className="mb-2 flex items-start justify-between gap-2">
                <h2 className="text-[15px] font-semibold text-ink">{tool.name}</h2>
                <Pill tone="neutral">{tool.category}</Pill>
              </div>
              <p className="mb-3 text-xs leading-relaxed text-muted">{tool.description}</p>
              <pre className="mono mb-3 overflow-x-auto rounded-lg border border-line bg-bg px-3 py-2 text-[11.5px] text-ink-soft">
                $ {tool.example}
              </pre>
              <div className="mt-auto flex flex-wrap items-center gap-2">
                <Link to="/command-playground" className="btn btn-sm no-underline">
                  Command Playground
                </Link>
                <Link
                  to={`/challenges/categories/${tool.domainId}`}
                  className="text-[11px] text-red no-underline hover:underline"
                >
                  Explore domain
                  <ArrowUpRight size={11} className="ml-1 inline" />
                </Link>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
