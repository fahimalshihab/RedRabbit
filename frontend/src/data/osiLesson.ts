export type OsiLayerNumber = 7 | 6 | 5 | 4 | 3 | 2 | 1;

export type LayerIconKey =
  | "application"
  | "presentation"
  | "session"
  | "transport"
  | "network"
  | "datalink"
  | "physical";

export type OsiLayer = {
  number: OsiLayerNumber;
  name: string;
  tagline: string;
  dataUnit: string;
  accent: string;
  iconKey: LayerIconKey;
  simpleExplanation: string;
  technicalExplanation: string;
  responsibilities: string[];
  protocols: string[];
  hardwareSoftware: string[];
  realWorldExample: string;
  securityRelevance: string;
  attacks: string[];
  accuracyNote?: string;
};

export const OSI_LAYERS: OsiLayer[] = [
  {
    number: 7,
    name: "Application",
    tagline: "Network services and interfaces for applications.",
    dataUnit: "Data",
    accent: "#e05245",
    iconKey: "application",
    simpleExplanation:
      "This is where your applications talk over the network. A browser asks a web server for a page, an email client sends mail, or an SSH client opens a remote shell.",
    technicalExplanation:
      "Provides application-level services and protocols that define message formats, request/response semantics, and authentication flows. HTTP, DNS, SMTP, and SSH are commonly placed at this boundary in OSI teaching.",
    responsibilities: [
      "Provide network services and APIs to applications",
      "Define request and response formats",
      "Handle application authentication and user-facing semantics",
      "Exchange application data with lower layers",
    ],
    protocols: ["HTTP", "HTTPS", "DNS", "FTP", "SMTP", "SSH"],
    hardwareSoftware: [
      "Web browsers",
      "Web servers (Nginx, Apache)",
      "DNS resolvers",
      "Mail clients and servers",
      "SSH clients and servers",
    ],
    realWorldExample:
      "A browser sends GET /index.html HTTP/1.1 to a web server and receives an HTML page.",
    securityRelevance:
      "Most user input, authentication logic, and business rules live here. Application-layer flaws can be high impact even when the network is well secured.",
    attacks: ["sql-injection", "xss"],
    accuracyNote:
      "HTTPS is HTTP protected by TLS. TLS is discussed below as a representation/session concept, not as a separate OSI application layer.",
  },
  {
    number: 6,
    name: "Presentation",
    tagline: "Data representation, encoding, encryption, and compression.",
    dataUnit: "Data",
    accent: "#d29922",
    iconKey: "presentation",
    simpleExplanation:
      "Makes sure both computers agree on how data is represented: text encoding, image formats, serialization, compression, and encryption concepts.",
    technicalExplanation:
      "Handles syntax and semantics of exchanged data: character encoding (UTF-8), serialization (JSON, XML), compression (gzip), and cryptographic transformation concepts. In real TCP/IP stacks these are implemented by protocols and libraries rather than a distinct OSI header.",
    responsibilities: [
      "Translate between application data and wire format",
      "Handle character encoding and serialization",
      "Apply compression and encryption concepts",
      "Preserve data formatting and interpretation",
    ],
    protocols: ["TLS (concept)", "UTF-8", "JSON", "XML", "JPEG", "PNG", "gzip"],
    hardwareSoftware: [
      "TLS libraries (OpenSSL)",
      "JSON / XML serializers",
      "Image and media codecs",
      "Compression libraries",
    ],
    realWorldExample:
      "A JSON API response is serialized as UTF-8 and encrypted by TLS before it is passed to the transport layer.",
    securityRelevance:
      "Weak cryptography, unsafe deserialization, and inconsistent encoding can cause data disclosure or parser-confusion vulnerabilities.",
    attacks: ["encoding-abuse"],
    accuracyNote:
      "TLS does not map perfectly to a single OSI layer. Simplified teaching places it around the presentation/session boundary, while real protocol stacks do not follow OSI rigidly.",
  },
  {
    number: 5,
    name: "Session",
    tagline: "Establishes, manages, and terminates communication sessions.",
    dataUnit: "Data",
    accent: "#a371f7",
    iconKey: "session",
    simpleExplanation:
      "Opens, maintains, and ends the conversation between two applications — like keeping a login session active while you move around a website.",
    technicalExplanation:
      "Manages dialogue control, session establishment, maintenance, synchronization, and termination. Modern applications often implement session state themselves using cookies, tokens, or RPC channels rather than a standalone session header.",
    responsibilities: [
      "Establish and terminate communication sessions",
      "Maintain dialog state and synchronization",
      "Track session identifiers and reconnection",
      "Coordinate authenticated session context",
    ],
    protocols: ["RPC", "SIP", "Session tokens (application-level)", "NetBIOS session service (legacy)"],
    hardwareSoftware: [
      "Application session managers",
      "Web authentication middleware",
      "RPC frameworks",
      "TLS session resumption concepts",
    ],
    realWorldExample:
      "After login, a web application keeps a session token so later requests stay associated with your authenticated session.",
    securityRelevance:
      "Weak session handling enables session hijacking, fixation, and replay attacks that bypass authentication.",
    attacks: ["session-hijacking"],
  },
  {
    number: 4,
    name: "Transport",
    tagline: "End-to-end delivery, ports, reliability, and flow control.",
    dataUnit: "Segment (TCP) / Datagram (UDP)",
    accent: "#58a6ff",
    iconKey: "transport",
    simpleExplanation:
      "Breaks data into pieces and delivers it to the correct application using port numbers. TCP adds reliability and ordering; UDP is lightweight and connectionless.",
    technicalExplanation:
      "Provides process-to-process communication using port numbers. TCP establishes connections, guarantees ordered delivery, retransmits losses, and applies flow and congestion control. UDP sends datagrams without connection setup or delivery guarantees.",
    responsibilities: [
      "Segment and reassemble data",
      "Address applications with port numbers",
      "Provide reliable, ordered delivery (TCP)",
      "Manage connection state and flow control (TCP)",
      "Detect transmission errors with checksums",
    ],
    protocols: ["TCP", "UDP", "QUIC (UDP-based transport)"],
    hardwareSoftware: [
      "Operating-system network stack",
      "Stateful firewalls",
      "Layer 4 load balancers",
      "Socket APIs",
    ],
    realWorldExample:
      "A connection to https://example.com uses TCP destination port 443 and starts with SYN → SYN-ACK → ACK.",
    securityRelevance:
      "Port scanning enumerates exposed services, SYN floods exhaust connection state, and open transports expose reachable services.",
    attacks: ["syn-flood"],
    accuracyNote:
      "TCP three-way handshake: SYN → SYN-ACK → ACK. The handshake establishes sequence numbers and connection state before data flows.",
  },
  {
    number: 3,
    name: "Network",
    tagline: "Logical addressing and routing between networks.",
    dataUnit: "Packet",
    accent: "#38bdf8",
    iconKey: "network",
    simpleExplanation:
      "Adds IP addresses and chooses a path across networks so packets can travel from your computer to a server on the internet.",
    technicalExplanation:
      "Handles logical addressing, path selection, and packet forwarding between networks. Routers decrement TTL and forward packets toward the destination. ICMP supports diagnostics and error reporting; IPsec can protect IP traffic.",
    responsibilities: [
      "Assign logical IP addresses",
      "Route packets between networks",
      "Forward packets hop by hop",
      "Report delivery errors and diagnostics (ICMP)",
      "Support fragmentation where required (IPv4)",
    ],
    protocols: ["IPv4", "IPv6", "ICMP", "IPsec"],
    hardwareSoftware: [
      "Routers",
      "Layer 3 switches",
      "OS routing tables",
      "NAT gateways and firewalls",
    ],
    realWorldExample:
      "Your laptop sends packets with source 192.168.1.25 and destination 93.184.216.34; routers forward them toward the internet.",
    securityRelevance:
      "IP spoofing hides source identity, routing manipulation redirects traffic, and ICMP abuse can disrupt or mislead hosts.",
    attacks: ["ip-spoofing"],
  },
  {
    number: 2,
    name: "Data Link",
    tagline: "Frame delivery between directly connected network nodes.",
    dataUnit: "Frame",
    accent: "#3fb950",
    iconKey: "datalink",
    simpleExplanation:
      "Packages data into frames and delivers it to the next device on the same local network using MAC addresses.",
    technicalExplanation:
      "Provides node-to-node transfer on a local link: Ethernet or Wi-Fi framing, MAC addressing, switching, error detection (FCS), and access control. ARP resolves IPv4 addresses to MAC addresses on the local network at the IPv4-to-Ethernet boundary.",
    responsibilities: [
      "Frame data for the local link",
      "Address frames with MAC addresses",
      "Switch frames between ports (Ethernet)",
      "Detect transmission errors with FCS",
      "Resolve local IPv4 addresses with ARP",
    ],
    protocols: ["Ethernet", "Wi-Fi (802.11 MAC)", "ARP", "VLAN (802.1Q)", "PPP"],
    hardwareSoftware: [
      "Network switches",
      "Network interface cards (NICs)",
      "Wireless access points",
      "OS NIC drivers",
    ],
    realWorldExample:
      "Before sending a frame to the router, Computer A uses ARP to learn the router's MAC address on the local Ethernet segment.",
    securityRelevance:
      "ARP spoofing redirects local traffic, MAC spoofing breaks identity assumptions, and VLAN hopping can cross segmentation boundaries.",
    attacks: ["arp-spoofing"],
    accuracyNote:
      "ARP resolves IPv4 addresses to MAC addresses on a local network. It sits at the boundary between the network and data-link layers.",
  },
  {
    number: 1,
    name: "Physical",
    tagline: "Raw bit transmission through physical media.",
    dataUnit: "Bits",
    accent: "#9aa4b2",
    iconKey: "physical",
    simpleExplanation:
      "Moves raw 1s and 0s as electrical, optical, or radio signals through cables and wireless media.",
    technicalExplanation:
      "Transmits bits across physical media and defines signaling levels, rates, pinouts, modulation, duplex, and connector specifications. Hubs and repeaters operate here by repeating or regenerating signals.",
    responsibilities: [
      "Transmit raw bits as physical signals",
      "Define cabling, connectors, and signaling",
      "Move data over copper, fiber, or radio",
      "Maintain physical link connectivity",
    ],
    protocols: ["Ethernet cable", "Fiber optics", "Wi-Fi radio (802.11 PHY)", "Hubs and repeaters"],
    hardwareSoftware: [
      "Copper and fiber cables",
      "RJ45 / SFP connectors",
      "Hubs and repeaters",
      "Wireless transceivers",
      "NIC physical layer",
    ],
    realWorldExample:
      "An Ethernet cable carries electrical signals representing frame bits between your laptop and a switch.",
    securityRelevance:
      "Physical access enables cable tapping, rogue device insertion, port tampering, and disruption of physical connectivity.",
    attacks: ["physical-tampering"],
  },
];

export const OSI_LAYER_BY_NUMBER: Record<OsiLayerNumber, OsiLayer> = Object.fromEntries(
  OSI_LAYERS.map((layer) => [layer.number, layer]),
) as Record<OsiLayerNumber, OsiLayer>;

export type ProtocolMapping = {
  name: string;
  layer: OsiLayerNumber;
  note: string;
};

export const PROTOCOL_MAPPINGS: ProtocolMapping[] = [
  { name: "HTTP", layer: 7, note: "Application-layer request/response protocol for web content." },
  { name: "HTTPS", layer: 7, note: "HTTP carried inside a TLS-protected connection." },
  { name: "DNS", layer: 7, note: "Application protocol that resolves names to IP addresses; uses UDP/TCP transport." },
  { name: "FTP", layer: 7, note: "Application protocol for file transfers." },
  { name: "SMTP", layer: 7, note: "Application protocol for email delivery." },
  { name: "SSH", layer: 7, note: "Application protocol for encrypted remote access and tunneling." },
  { name: "TLS", layer: 6, note: "Encryption and negotiation concepts taught around the presentation/session boundary." },
  { name: "UTF-8", layer: 6, note: "Character encoding for representing text as bytes." },
  { name: "JSON", layer: 6, note: "Data serialization format used by applications." },
  { name: "RPC", layer: 5, note: "Remote procedure calls involve session and dialogue management." },
  { name: "TCP", layer: 4, note: "Connection-oriented transport with ports, reliability, and ordering." },
  { name: "UDP", layer: 4, note: "Connectionless transport for low-overhead datagrams." },
  { name: "IPv4", layer: 3, note: "32-bit logical addressing and packet routing." },
  { name: "IPv6", layer: 3, note: "128-bit logical addressing and packet routing." },
  { name: "ICMP", layer: 3, note: "Network diagnostics and error reporting (for example ping)." },
  { name: "IPsec", layer: 3, note: "IP-layer protection for authentication and encryption." },
  { name: "Ethernet", layer: 2, note: "Local-network framing, MAC addressing, and switching." },
  { name: "ARP", layer: 2, note: "Resolves local IPv4 addresses to MAC addresses at the L2/L3 boundary." },
  { name: "Wi-Fi (802.11)", layer: 2, note: "Wireless MAC framing; the radio signaling is physical layer." },
  { name: "Fiber optics", layer: 1, note: "Physical medium carrying light pulses representing bits." },
];

export type PacketPiece = {
  id: string;
  label: string;
  detail?: string;
  layerNumber: OsiLayerNumber;
  kind: "header" | "payload" | "trailer" | "processing" | "bits";
};

export type FlowStep = {
  id: string;
  layerNumber: OsiLayerNumber;
  title: string;
  dataUnit: string;
  explanation: string;
  fields: { label: string; value: string }[];
  pieces: PacketPiece[];
  note?: string;
};

const HTTP_PAYLOAD: PacketPiece = {
  id: "http-payload",
  label: "HTTP Request",
  detail: "GET /index.html HTTP/1.1",
  layerNumber: 7,
  kind: "payload",
};

const REPRESENTATION_PIECE: PacketPiece = {
  id: "representation",
  label: "Presentation processing",
  detail: "UTF-8 encode · TLS encryption concept",
  layerNumber: 6,
  kind: "processing",
};

const SESSION_PIECE: PacketPiece = {
  id: "session",
  label: "Session context",
  detail: "Session established · dialogue tracked",
  layerNumber: 5,
  kind: "processing",
};

const TCP_HEADER: PacketPiece = {
  id: "tcp-header",
  label: "TCP Header",
  detail: "49152 → 80 · Seq 1001",
  layerNumber: 4,
  kind: "header",
};

const IP_HEADER: PacketPiece = {
  id: "ip-header",
  label: "IP Header",
  detail: "192.168.1.25 → 93.184.216.34",
  layerNumber: 3,
  kind: "header",
};

const ETHERNET_HEADER: PacketPiece = {
  id: "eth-header",
  label: "Ethernet Header",
  detail: "00:1A:2B:3C:4D:5E → 00:AA:BB:CC:DD:EE",
  layerNumber: 2,
  kind: "header",
};

const ETHERNET_TRAILER: PacketPiece = {
  id: "eth-trailer",
  label: "FCS Trailer",
  detail: "Frame check sequence",
  layerNumber: 2,
  kind: "trailer",
};

const BITS_PIECE: PacketPiece = {
  id: "bits",
  label: "Bit stream",
  detail: "01010110 10001001 01101100 00101101 …",
  layerNumber: 1,
  kind: "bits",
};

export const ENCAPSULATION_STEPS: FlowStep[] = [
  {
    id: "enc-7",
    layerNumber: 7,
    title: "Application — browser creates the request",
    dataUnit: "Data",
    explanation:
      "The browser builds an HTTP request asking for /index.html. At this stage the message is application data with no transport, network, or link headers yet.",
    fields: [
      { label: "Method", value: "GET" },
      { label: "Resource", value: "/index.html" },
      { label: "Version", value: "HTTP/1.1" },
    ],
    pieces: [HTTP_PAYLOAD],
    note: "Educational abstraction: real applications hand data to operating-system networking APIs and TLS libraries below this point.",
  },
  {
    id: "enc-6",
    layerNumber: 6,
    title: "Presentation — representation and protection concepts",
    dataUnit: "Data",
    explanation:
      "The data is represented as text bytes (UTF-8) and, in an HTTPS flow, protected by encryption concepts typically described around the presentation/session boundary. This is conceptual processing, not a distinct header added by every OSI layer.",
    fields: [
      { label: "Encoding", value: "UTF-8 bytes" },
      { label: "Protection concept", value: "TLS encryption / compression" },
    ],
    pieces: [REPRESENTATION_PIECE, HTTP_PAYLOAD],
    note: "TLS does not map perfectly to one OSI layer; real stacks implement it with libraries above TCP.",
  },
  {
    id: "enc-5",
    layerNumber: 5,
    title: "Session — establish dialogue context",
    dataUnit: "Data",
    explanation:
      "Session-related logic keeps the conversation associated with the right connection and authenticated context. In modern systems this state often lives in TLS, HTTP, cookies, or application code rather than a separate OSI header.",
    fields: [
      { label: "Session state", value: "Established (illustrative)" },
      { label: "Dialogue", value: "Single HTTP request/response" },
    ],
    pieces: [SESSION_PIECE, REPRESENTATION_PIECE, HTTP_PAYLOAD],
  },
  {
    id: "enc-4",
    layerNumber: 4,
    title: "Transport — add the TCP header",
    dataUnit: "Segment (TCP)",
    explanation:
      "TCP adds source and destination ports, sequence information, flags, and checksums. The application data becomes a TCP segment. Reliability, ordering, and flow control are managed at this layer.",
    fields: [
      { label: "Source port", value: "49152 (illustrative)" },
      { label: "Destination port", value: "80 (HTTP)" },
      { label: "Sequence number", value: "1001 (illustrative)" },
      { label: "Flags", value: "PSH, ACK (illustrative)" },
    ],
    pieces: [TCP_HEADER, HTTP_PAYLOAD],
    note: "TCP handshake before data: SYN → SYN-ACK → ACK.",
  },
  {
    id: "enc-3",
    layerNumber: 3,
    title: "Network — add the IP header",
    dataUnit: "Packet",
    explanation:
      "IP adds logical source and destination addresses and forwarding metadata. The TCP segment becomes an IP packet that routers can forward hop by hop toward the destination network.",
    fields: [
      { label: "Source IP", value: "192.168.1.25 (illustrative private IP)" },
      { label: "Destination IP", value: "93.184.216.34 (illustrative resolved IP)" },
      { label: "Protocol", value: "TCP (6)" },
      { label: "TTL", value: "64 (illustrative)" },
    ],
    pieces: [IP_HEADER, TCP_HEADER, HTTP_PAYLOAD],
  },
  {
    id: "enc-2",
    layerNumber: 2,
    title: "Data Link — add Ethernet header and trailer",
    dataUnit: "Frame",
    explanation:
      "The packet is wrapped in a local-link frame with source and destination MAC addresses and a trailer containing a frame check sequence. Switches use the destination MAC to forward it on the local segment.",
    fields: [
      { label: "Source MAC", value: "00:1A:2B:3C:4D:5E (illustrative)" },
      { label: "Destination MAC", value: "00:AA:BB:CC:DD:EE (illustrative)" },
      { label: "EtherType", value: "0x0800 (IPv4)" },
      { label: "Trailer", value: "FCS for frame error detection" },
    ],
    pieces: [ETHERNET_HEADER, IP_HEADER, TCP_HEADER, HTTP_PAYLOAD, ETHERNET_TRAILER],
  },
  {
    id: "enc-1",
    layerNumber: 1,
    title: "Physical — transmit bits",
    dataUnit: "Bits",
    explanation:
      "The NIC converts the frame into electrical, optical, or radio signals. The bits leave Computer A and travel across the physical medium toward the network.",
    fields: [
      { label: "Medium", value: "Ethernet copper / fiber / wireless radio" },
      { label: "Signal", value: "Encoded bit stream" },
    ],
    pieces: [BITS_PIECE],
    note: "Educational abstraction: OSI layers 7–5 do not each add their own header in a real TCP/IP implementation.",
  },
];

export const DECAPSULATION_STEPS: FlowStep[] = [
  {
    id: "dec-1",
    layerNumber: 1,
    title: "Physical — Computer B receives bits",
    dataUnit: "Bits",
    explanation:
      "Computer B's network interface converts incoming electrical, optical, or radio signals back into a stream of bits.",
    fields: [
      { label: "Medium", value: "Ethernet / fiber / wireless" },
      { label: "Signal", value: "Bits reconstructed by NIC" },
    ],
    pieces: [BITS_PIECE],
  },
  {
    id: "dec-2",
    layerNumber: 2,
    title: "Data Link — validate and remove the Ethernet frame",
    dataUnit: "Frame",
    explanation:
      "The NIC checks the destination MAC address and verifies the frame check sequence. The Ethernet header and trailer are removed, producing an IP packet for the network layer.",
    fields: [
      { label: "Destination MAC", value: "Matches Computer B's NIC" },
      { label: "FCS", value: "Valid — no frame corruption detected" },
      { label: "Handed up", value: "IP packet" },
    ],
    pieces: [
      { ...ETHERNET_HEADER, label: "Ethernet Header · removed", kind: "processing" },
      IP_HEADER,
      TCP_HEADER,
      HTTP_PAYLOAD,
      { ...ETHERNET_TRAILER, label: "FCS · validated & removed", kind: "processing" },
    ],
  },
  {
    id: "dec-3",
    layerNumber: 3,
    title: "Network — process the IP header",
    dataUnit: "Packet",
    explanation:
      "The IP header is checked: destination IP matches Computer B, TTL/checksum are valid, and protocol is TCP. The IP header is removed and the TCP segment is passed to the transport layer.",
    fields: [
      { label: "Destination IP", value: "Matches Computer B" },
      { label: "Protocol", value: "TCP (6)" },
      { label: "Handed up", value: "TCP segment" },
    ],
    pieces: [
      { ...IP_HEADER, label: "IP Header · processed & removed", kind: "processing" },
      TCP_HEADER,
      HTTP_PAYLOAD,
    ],
  },
  {
    id: "dec-4",
    layerNumber: 4,
    title: "Transport — process the TCP header",
    dataUnit: "Segment (TCP)",
    explanation:
      "TCP checks the destination port, sequence number, and checksum, then delivers the payload to the listening application socket. The TCP header is removed and the application data is reassembled in order.",
    fields: [
      { label: "Destination port", value: "80 — web server listener" },
      { label: "Sequence / checksum", value: "Valid (illustrative)" },
      { label: "Handed up", value: "Application data stream" },
    ],
    pieces: [
      { ...TCP_HEADER, label: "TCP Header · processed & removed", kind: "processing" },
      HTTP_PAYLOAD,
    ],
  },
  {
    id: "dec-5",
    layerNumber: 5,
    title: "Session — handle session communication",
    dataUnit: "Data",
    explanation:
      "Session-related state is handled for the request/response dialogue. In real web traffic this may be TLS session state, HTTP keep-alive, or an application login session rather than a distinct OSI session header.",
    fields: [
      { label: "Session context", value: "Associated with active connection" },
      { label: "Dialogue", value: "HTTP request awaiting response" },
    ],
    pieces: [SESSION_PIECE, HTTP_PAYLOAD],
  },
  {
    id: "dec-6",
    layerNumber: 6,
    title: "Presentation — decode and decrypt data",
    dataUnit: "Data",
    explanation:
      "Representation-related processing is applied: the encrypted TLS payload is decrypted (for HTTPS) and text bytes are decoded as UTF-8 so the application receives readable HTTP content.",
    fields: [
      { label: "Protection", value: "TLS decrypted (concept for HTTPS)" },
      { label: "Encoding", value: "UTF-8 decoded" },
    ],
    pieces: [REPRESENTATION_PIECE, HTTP_PAYLOAD],
  },
  {
    id: "dec-7",
    layerNumber: 7,
    title: "Application — web server receives the HTTP request",
    dataUnit: "Data",
    explanation:
      "The web server parses GET /index.html HTTP/1.1 and routes it to the application to generate the response.",
    fields: [
      { label: "Request line", value: "GET /index.html HTTP/1.1" },
      { label: "Result", value: "Computer B successfully received the HTTP request." },
    ],
    pieces: [HTTP_PAYLOAD],
    note: "Computer B successfully received the HTTP request.",
  },
];

export type NetworkNodeId = "browser" | "dns" | "router" | "network" | "server";

export type WebsiteStep = {
  id: string;
  from: NetworkNodeId;
  to: NetworkNodeId;
  label: string;
  explanation: string;
};

export type WebsiteLayerNote = {
  number: OsiLayerNumber;
  note: string;
};

export type WebsiteOperation = {
  id: string;
  title: string;
  short: string;
  explanation: string;
  layers: WebsiteLayerNote[];
  steps: WebsiteStep[];
  note?: string;
};

export const WEBSITE_OPERATIONS: WebsiteOperation[] = [
  {
    id: "dns",
    title: "DNS resolution",
    short: "Resolve example.com",
    explanation:
      "The browser needs an IP address for example.com before it can connect. It asks a DNS resolver, which resolves the name and returns an A/AAAA record.",
    layers: [
      { number: 7, note: "DNS is an application-layer protocol." },
      { number: 4, note: "DNS commonly uses UDP port 53 (TCP for large responses and zone transfers)." },
      { number: 3, note: "IP routes DNS queries between hosts." },
      { number: 2, note: "Ethernet/Wi-Fi frames carry each hop on the local link." },
      { number: 1, note: "Bits travel over the physical medium." },
    ],
    steps: [
      {
        id: "dns-1",
        from: "browser",
        to: "dns",
        label: "DNS query",
        explanation: "The browser asks its configured resolver for example.com (A/AAAA record).",
      },
      {
        id: "dns-2",
        from: "dns",
        to: "network",
        label: "Recursive lookup",
        explanation:
          "If not cached, the resolver queries authoritative DNS servers across the network.",
      },
      {
        id: "dns-3",
        from: "dns",
        to: "browser",
        label: "A/AAAA record returned",
        explanation: "The resolver returns an IP address for example.com (illustrative: 93.184.216.34).",
      },
    ],
    note: "DNS is an application protocol that relies on transport, network, data-link, and physical layers.",
  },
  {
    id: "tcp",
    title: "TCP connection",
    short: "Open transport session",
    explanation:
      "With an IP address, the browser opens a TCP connection to the web server on port 443 for HTTPS (or port 80 for plain HTTP).",
    layers: [
      { number: 4, note: "TCP performs the three-way handshake and manages reliability and flow control." },
      { number: 3, note: "Each TCP segment is carried inside an IP packet." },
      { number: 2, note: "Ethernet/Wi-Fi frames move packets across local links." },
      { number: 1, note: "Physical signals carry the bits." },
    ],
    steps: [
      {
        id: "tcp-1",
        from: "browser",
        to: "server",
        label: "SYN",
        explanation: "Browser sends SYN with an initial sequence number to the web server port.",
      },
      {
        id: "tcp-2",
        from: "server",
        to: "browser",
        label: "SYN-ACK",
        explanation: "Server acknowledges the SYN and sends its own sequence number.",
      },
      {
        id: "tcp-3",
        from: "browser",
        to: "server",
        label: "ACK",
        explanation: "Browser acknowledges the server response; the TCP connection is established.",
      },
    ],
    note: "TCP three-way handshake: SYN → SYN-ACK → ACK.",
  },
  {
    id: "tls",
    title: "TLS negotiation",
    short: "Negotiate encryption",
    explanation:
      "For HTTPS, TLS negotiates cryptographic algorithms and verifies the server's certificate before HTTP data is exchanged.",
    layers: [
      { number: 6, note: "Encryption and representation concepts are often taught near the presentation layer." },
      { number: 5, note: "TLS handshake/session state is often taught near the session boundary." },
      { number: 4, note: "TLS runs over the established TCP connection in this scenario." },
      { number: 3, note: "IP routes handshake messages between client and server." },
      { number: 2, note: "Ethernet/Wi-Fi frames carry each message." },
      { number: 1, note: "Physical medium transports bits." },
    ],
    steps: [
      {
        id: "tls-1",
        from: "browser",
        to: "server",
        label: "ClientHello",
        explanation: "Browser offers TLS versions, cipher suites, and a random value.",
      },
      {
        id: "tls-2",
        from: "server",
        to: "browser",
        label: "ServerHello + certificate",
        explanation: "Server selects parameters and presents its certificate chain.",
      },
      {
        id: "tls-3",
        from: "browser",
        to: "server",
        label: "Key exchange + Finished",
        explanation: "Both sides derive session keys and verify the handshake integrity.",
      },
      {
        id: "tls-4",
        from: "server",
        to: "browser",
        label: "Encrypted channel ready",
        explanation: "TLS is established; HTTP messages can now be encrypted in transit.",
      },
    ],
    note: "TLS does not map perfectly to a single OSI layer. Simplified teaching places it around the presentation/session boundary; real protocol stacks combine and cross OSI layers.",
  },
  {
    id: "http",
    title: "HTTP request and response",
    short: "Fetch the webpage",
    explanation:
      "The browser sends an HTTP request through the encrypted connection, and the web server returns the response page.",
    layers: [
      { number: 7, note: "HTTP defines the request/response semantics." },
      { number: 6, note: "HTML/CSS/JSON text encoding, compression, and TLS protection concepts apply." },
      { number: 5, note: "HTTP keep-alive, cookies, and TLS session state maintain dialogue context." },
      { number: 4, note: "TCP segments and reassembles the HTTP bytes reliably." },
      { number: 3, note: "IP packets route data across networks." },
      { number: 2, note: "Ethernet frames deliver packets on each local link." },
      { number: 1, note: "Bits travel over the physical medium." },
    ],
    steps: [
      {
        id: "http-1",
        from: "browser",
        to: "server",
        label: "GET / HTTP/1.1",
        explanation: "Browser sends the HTTP request with headers such as Host: example.com.",
      },
      {
        id: "http-2",
        from: "server",
        to: "browser",
        label: "HTTP/1.1 200 OK + page",
        explanation: "Server returns the HTML response; the browser parses it and requests additional assets.",
      },
    ],
    note: "DNS, TCP, TLS, and HTTP are not a rigid seven-step OSI sequence. Real-world networking combines layers and crosses conceptual OSI boundaries.",
  },
];

export type OsiAttack = {
  id: string;
  layerNumber: OsiLayerNumber;
  name: string;
  short: string;
  explanation: string;
  technical: string;
  flow: string[];
  defenses: string[];
  module?: { label: string; href: string };
};

export const OSI_ATTACKS: OsiAttack[] = [
  {
    id: "sql-injection",
    layerNumber: 7,
    name: "SQL Injection",
    short: "Exploiting unsafe application queries",
    explanation:
      "An attacker supplies crafted input that changes a database query instead of being treated as plain data.",
    technical:
      "Untrusted input is concatenated into SQL, letting an attacker alter query logic to read, modify, or bypass data checks.",
    flow: ["Crafted user input", "Unsafe SQL query", "Database returns or changes data"],
    defenses: [
      "Use parameterized queries / prepared statements",
      "Validate input and use allowlists",
      "Use least-privilege database accounts",
      "Handle errors without leaking query details",
    ],
    module: {
      label: "Web · SQL injection",
      href: "/challenges/categories/web/topics/sql-injection",
    },
  },
  {
    id: "xss",
    layerNumber: 7,
    name: "Cross-Site Scripting (XSS)",
    short: "Injecting malicious client-side scripts",
    explanation:
      "Attacker-controlled content is rendered as script inside another user's browser.",
    technical:
      "Missing or wrong output encoding lets input be interpreted as HTML or JavaScript in the victim's origin context, enabling session theft or page manipulation.",
    flow: ["Attacker injects script", "Unsafe page renders input", "Victim browser executes script"],
    defenses: [
      "Apply context-aware output encoding",
      "Use a restrictive Content Security Policy",
      "Sanitize any allowed HTML",
      "Set HttpOnly / SameSite cookie flags",
    ],
    module: {
      label: "Web · Cross-site scripting",
      href: "/challenges/categories/web/topics/cross-site-scripting",
    },
  },
  {
    id: "encoding-abuse",
    layerNumber: 6,
    name: "Encoding abuse",
    short: "Exploiting inconsistent data representation",
    explanation:
      "Different components interpret the same bytes using different encodings or formats, producing unexpected behavior.",
    technical:
      "Inconsistent Unicode normalization, MIME interpretation, or unsafe deserialization can bypass filters, confuse parsers, or change data meaning.",
    flow: ["Crafted encoding", "Parser discrepancy", "Filter bypass or data corruption"],
    defenses: [
      "Canonicalize and validate input early",
      "Use strict character encodings and schemas",
      "Reject malformed or ambiguous data",
      "Keep parsers and libraries patched",
    ],
    module: {
      label: "Source Code Security Review",
      href: "/challenges/categories/source-code-security-review",
    },
  },
  {
    id: "session-hijacking",
    layerNumber: 5,
    name: "Session Hijacking",
    short: "Abusing an authenticated session",
    explanation:
      "An attacker steals or reuses a valid session identifier to act as an authenticated user.",
    technical:
      "Session tokens intercepted, guessed, or exposed through XSS can be replayed against the application, bypassing the login step.",
    flow: ["User logs in", "Session token exposed", "Attacker reuses token"],
    defenses: [
      "Generate strong random session tokens",
      "Use HttpOnly, Secure, and SameSite cookies",
      "Encrypt all traffic with TLS",
      "Rotate session tokens on login and privilege change",
    ],
    module: {
      label: "Web · Authentication",
      href: "/challenges/categories/web/topics/authentication",
    },
  },
  {
    id: "syn-flood",
    layerNumber: 4,
    name: "SYN Flood",
    short: "Exhausting connection-handling resources",
    explanation:
      "An attacker sends many TCP SYN requests without completing the handshakes, exhausting the server's connection queues.",
    technical:
      "Each SYN causes the server to allocate half-open connection state. A flood fills the backlog so legitimate clients cannot connect.",
    flow: ["Many SYNs sent", "Half-open states queued", "Legitimate clients starved"],
    defenses: [
      "Enable SYN cookies",
      "Rate-limit new connections",
      "Use firewalls or DDoS scrubbing",
      "Distribute with load balancers",
    ],
    module: {
      label: "Services · Network services",
      href: "/challenges/categories/services",
    },
  },
  {
    id: "ip-spoofing",
    layerNumber: 3,
    name: "IP Spoofing",
    short: "Forging source IP information",
    explanation:
      "An attacker forges the source IP address in packets so traffic appears to come from another address.",
    technical:
      "Arbitrary source addresses can hide origin, bypass IP-based filtering, or enable reflection/amplification attacks; responses are routed to the spoofed address.",
    flow: ["Forged source IP", "Packet forwarded", "Reply goes to spoofed address"],
    defenses: [
      "Apply ingress and egress filtering (BCP 38)",
      "Validate routing with RPKI",
      "Monitor traffic anomalies",
      "Do not rely on IP addresses for authentication",
    ],
    module: {
      label: "Reconnaissance",
      href: "/challenges/categories/reconnaissance",
    },
  },
  {
    id: "arp-spoofing",
    layerNumber: 2,
    name: "ARP Spoofing",
    short: "Manipulating local address resolution",
    explanation:
      "An attacker sends forged ARP replies so victims associate an IP address with the attacker's MAC address.",
    technical:
      "ARP has no built-in authentication. Poisoned ARP caches redirect local traffic through the attacker, enabling interception or denial of service.",
    flow: ["Forged ARP replies", "Victim updates ARP cache", "Local traffic goes through attacker"],
    defenses: [
      "Enable Dynamic ARP Inspection on switches",
      "Configure port security",
      "Use static ARP entries for critical hosts",
      "Segment local networks",
    ],
    module: {
      label: "Services · Local network services",
      href: "/challenges/categories/services",
    },
  },
  {
    id: "physical-tampering",
    layerNumber: 1,
    name: "Physical Tampering",
    short: "Interfering with physical infrastructure",
    explanation:
      "An attacker gains or disrupts access by touching cables, ports, or network hardware.",
    technical:
      "Unsecured ports and cabling allow traffic tapping, rogue device insertion, link disruption, or hardware replacement outside software controls.",
    flow: ["Physical access", "Rogue device or tap", "Interception or outage"],
    defenses: [
      "Lock racks, patch panels, and network closets",
      "Use 802.1X and switch port security",
      "Disable unused ports",
      "Monitor for tamper and link changes",
    ],
    module: {
      label: "Professional Red Team Operations",
      href: "/challenges/categories/professional-red-team-operations",
    },
  },
];

export const ATTACK_BY_ID: Record<string, OsiAttack> = Object.fromEntries(
  OSI_ATTACKS.map((attack) => [attack.id, attack]),
);

export type QuizQuestion = {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  correctExplanation: string;
  incorrectExplanation: string;
  topic: string;
};

export const OSI_QUIZ: QuizQuestion[] = [
  {
    id: "q1",
    question: "Which OSI layer provides network services directly to applications?",
    options: ["Layer 4 — Transport", "Layer 7 — Application", "Layer 3 — Network", "Layer 2 — Data Link"],
    correctIndex: 1,
    correctExplanation:
      "Layer 7 (Application) is the boundary where applications such as browsers and mail clients use network services and application protocols like HTTP.",
    incorrectExplanation:
      "The correct answer is Layer 7 — Application. It provides network services and interfaces directly to applications, while lower layers handle transport, routing, and framing.",
    topic: "Layer identification",
  },
  {
    id: "q2",
    question: "Which layer is responsible for logical IP addressing and routing between networks?",
    options: ["Layer 2 — Data Link", "Layer 5 — Session", "Layer 3 — Network", "Layer 1 — Physical"],
    correctIndex: 2,
    correctExplanation:
      "Layer 3 (Network) handles logical IP addressing, path selection, and routing packets between networks.",
    incorrectExplanation:
      "The correct answer is Layer 3 — Network. IP addresses and routers operate here; Layer 2 uses MAC addresses and Layer 4 uses port numbers.",
    topic: "Layer identification",
  },
  {
    id: "q3",
    question: "What is the data unit at the Transport layer for TCP?",
    options: ["Frame", "Packet", "Bits", "Segment (Datagram for UDP)"],
    correctIndex: 3,
    correctExplanation:
      "TCP produces a segment; UDP produces a datagram. Frames belong to Data Link, packets to Network, and bits to Physical.",
    incorrectExplanation:
      "The correct answer is Segment (Datagram for UDP). A packet is a Layer 3 unit, a frame is Layer 2, and bits are Layer 1.",
    topic: "Data units",
  },
  {
    id: "q4",
    question: "Which protocol is commonly associated with the Application layer?",
    options: ["HTTP", "TCP", "IPv4", "Ethernet"],
    correctIndex: 0,
    correctExplanation:
      "HTTP is an Application-layer protocol. TCP is Transport, IPv4 is Network, and Ethernet is Data Link.",
    incorrectExplanation:
      "The correct answer is HTTP. TCP operates at Layer 4, IPv4 at Layer 3, and Ethernet at Layer 2.",
    topic: "Protocol to layer mapping",
  },
  {
    id: "q5",
    question: "Which sequence describes the TCP three-way handshake?",
    options: [
      "ACK → SYN → SYN-ACK",
      "SYN → SYN-ACK → ACK",
      "SYN → ACK → FIN",
      "SYN-ACK → SYN → ACK",
    ],
    correctIndex: 1,
    correctExplanation:
      "The client sends SYN, the server responds with SYN-ACK, and the client replies with ACK to establish the connection.",
    incorrectExplanation:
      "The correct order is SYN → SYN-ACK → ACK. The client initiates, the server acknowledges and sends its own SYN, then the client acknowledges.",
    topic: "Encapsulation",
  },
  {
    id: "q6",
    question: "During encapsulation, which layer adds the IP header?",
    options: ["Transport", "Data Link", "Network", "Presentation"],
    correctIndex: 2,
    correctExplanation:
      "The Network layer (Layer 3) adds the IP header with source and destination IP addresses, wrapping the transport segment into a packet.",
    incorrectExplanation:
      "The correct answer is Network (Layer 3). Transport adds TCP/UDP headers, Data Link adds Ethernet framing, and Presentation handles representation concepts.",
    topic: "Encapsulation",
  },
  {
    id: "q7",
    question: "Which layer handles MAC addressing and Ethernet frames?",
    options: ["Layer 3 — Network", "Layer 2 — Data Link", "Layer 4 — Transport", "Layer 5 — Session"],
    correctIndex: 1,
    correctExplanation:
      "Layer 2 (Data Link) encapsulates packets into frames with source and destination MAC addresses; switches forward frames here.",
    incorrectExplanation:
      "The correct answer is Layer 2 — Data Link. MAC addresses and Ethernet frames are Layer 2 concepts, while IP addresses are Layer 3.",
    topic: "Layer identification",
  },
  {
    id: "q8",
    question: "SQL injection and XSS are attacks most associated with which layer?",
    options: ["Layer 4 — Transport", "Layer 2 — Data Link", "Layer 7 — Application", "Layer 1 — Physical"],
    correctIndex: 2,
    correctExplanation:
      "SQL injection and cross-site scripting exploit application input/output handling at Layer 7 (Application).",
    incorrectExplanation:
      "The correct answer is Layer 7 — Application. These attacks abuse application query or rendering logic, not transport or link framing.",
    topic: "Security attacks",
  },
  {
    id: "q9",
    question: "ARP spoofing is most closely associated with which layer?",
    options: [
      "Layer 2 — Data Link (at the L2/L3 boundary)",
      "Layer 7 — Application",
      "Layer 4 — Transport",
      "Layer 6 — Presentation",
    ],
    correctIndex: 0,
    correctExplanation:
      "ARP resolves local IPv4 addresses to MAC addresses and is associated with the Data Link / Network boundary; ARP poisoning manipulates local MAC address resolution.",
    incorrectExplanation:
      "The correct answer is Layer 2 — Data Link (at the L2/L3 boundary). ARP maps IPv4 addresses to MAC addresses on the local network.",
    topic: "Security attacks",
  },
  {
    id: "q10",
    question: "What happens during decapsulation at the receiving computer?",
    options: [
      "Headers are added as data moves down the stack",
      "Headers are processed and removed as data moves up from bits to the application",
      "Only the application layer runs and all other layers are ignored",
      "TCP automatically converts frames into IPv6 packets",
    ],
    correctIndex: 1,
    correctExplanation:
      "Decapsulation is the reverse of encapsulation: the receiver processes and removes link, network, and transport headers as data moves up to the application.",
    incorrectExplanation:
      "The correct answer is that headers are processed and removed as data moves up the stack from bits to the application. Adding headers is encapsulation.",
    topic: "Decapsulation",
  },
];

export const OSI_MNEMONICS = [
  {
    direction: "Bottom-up (Layer 1 → Layer 7)",
    phrase: "Please Do Not Throw Sausage Pizza Away",
    expansion: "Physical · Data Link · Network · Transport · Session · Presentation · Application",
  },
  {
    direction: "Top-down (Layer 7 → Layer 1)",
    phrase: "All People Seem To Need Data Processing",
    expansion: "Application · Presentation · Session · Transport · Network · Data Link · Physical",
  },
];

export const OSI_INTERVIEW_QUESTIONS = [
  {
    q: "What is the difference between Layer 2 and Layer 3 addressing?",
    a: "Layer 2 uses MAC addresses for delivery on a local link; Layer 3 uses logical IP addresses for routing across networks. ARP bridges the two for IPv4 on a local segment.",
  },
  {
    q: "Why does TCP use a three-way handshake?",
    a: "It synchronizes sequence numbers and confirms both sides can send and receive before data transfer, establishing reliable connection state (SYN → SYN-ACK → ACK).",
  },
  {
    q: "Where does TLS fit in the OSI model?",
    a: "TLS does not fit cleanly into one OSI layer. Simplified teaching places it around the presentation/session boundary, but in real stacks it runs over TCP and beneath application protocols such as HTTP.",
  },
  {
    q: "What is the difference between a segment, packet, and frame?",
    a: "A TCP segment is Layer 4, an IP packet is Layer 3 (segment + IP header), and a frame is Layer 2 (packet + link header/trailer).",
  },
  {
    q: "How does encapsulation differ from decapsulation?",
    a: "Encapsulation adds headers/trailers as data moves down the stack from the application to bits. Decapsulation processes and removes them as data moves up the receiving stack.",
  },
];

export const OSI_MISCONCEPTIONS = [
  {
    myth: "Every OSI layer adds its own distinct header.",
    reality:
      "Real TCP/IP implementations do not add seven separate headers. Layers 7–5 often share application data; transport adds TCP/UDP headers, network adds IP headers, and data link adds framing. This lesson labels the conceptual steps clearly.",
  },
  {
    myth: "TLS is strictly Layer 6.",
    reality:
      "TLS is usually discussed near the presentation/session boundary in OSI teaching, but it runs over TCP in real stacks and is not a rigid OSI layer.",
  },
  {
    myth: "ARP is purely a Layer 3 protocol.",
    reality:
      "ARP resolves IPv4 addresses to MAC addresses on a local network and is best understood at the boundary between Layer 3 and Layer 2.",
  },
  {
    myth: "The OSI model is exactly how modern networks are implemented.",
    reality:
      "OSI is a conceptual reference model. Real networks primarily use the TCP/IP stack, which combines some OSI responsibilities.",
  },
];

export const OSI_REVISION_NOTES = [
  "Top-down order: Application, Presentation, Session, Transport, Network, Data Link, Physical.",
  "Data units: Data → Data → Data → Segment/Datagram → Packet → Frame → Bits.",
  "Layer 4 uses ports; Layer 3 uses IP addresses; Layer 2 uses MAC addresses.",
  "TCP handshake: SYN → SYN-ACK → ACK.",
  "Encapsulation adds headers going down; decapsulation removes them going up.",
  "Security mapping: L7 application flaws, L6 encoding/crypto, L5 session abuse, L4 SYN floods/port scans, L3 IP spoofing, L2 ARP/MAC attacks, L1 physical access.",
];

export const OSI_KEY_CONCEPTS = [
  "The seven OSI layers and the responsibility of each layer.",
  "Data units change as data moves down the stack: data → segment → packet → frame → bits.",
  "Encapsulation adds headers/trailers going down; decapsulation processes and removes them going up.",
  "TCP three-way handshake: SYN → SYN-ACK → ACK.",
  "Layer-based attacks: application flaws, encoding abuse, session hijacking, SYN floods, IP spoofing, ARP spoofing, and physical tampering.",
  "TLS and real protocol stacks cross conceptual OSI boundaries rather than forming a rigid seven-step sequence.",
];

export const OSI_LESSON = {
  id: "osi-model",
  number: "01",
  category: "Networking Fundamentals",
  title: "Understanding the OSI Model",
  subtitle: "How data travels between two computers across seven network layers.",
  difficulty: "Beginner",
  duration: "15–20 minutes",
  prerequisites: "None",
  href: "/visual-learning/osi-model",
  objectives: [
    "Understand why the OSI model exists.",
    "Identify all seven layers.",
    "Understand the responsibilities of each layer.",
    "Understand encapsulation and decapsulation.",
    "Identify common protocols and devices associated with each layer.",
    "Understand how networking attacks relate to different layers.",
  ],
} as const;
