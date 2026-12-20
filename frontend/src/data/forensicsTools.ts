export type ForensicsTool = {
  id: string;
  name: string;
  url: string;
  description: string;
};

export type ForensicsToolGroup = {
  id: string;
  name: string;
  description: string;
  toolIds: string[];
};

export const FORENSICS_TOOLS: Record<string, ForensicsTool> = {
  // Disk and filesystem forensics
  autopsy: {
    id: "autopsy",
    name: "Autopsy",
    url: "https://github.com/sleuthkit/autopsy",
    description: "GUI disk investigation platform for timeline, file, and artifact analysis.",
  },
  sleuthkit: {
    id: "sleuthkit",
    name: "The Sleuth Kit",
    url: "https://github.com/sleuthkit/sleuthkit",
    description: "Filesystem analysis library and command-line forensic tools.",
  },
  "ftk-imager": {
    id: "ftk-imager",
    name: "FTK Imager",
    url: "https://www.exterro.com/ftk-imager",
    description: "Disk acquisition, imaging, and preview tool.",
  },
  guymager: {
    id: "guymager",
    name: "Guymager",
    url: "https://guymager.sourceforge.io/",
    description: "Open-source forensic disk imaging tool.",
  },
  "ewf-tools": {
    id: "ewf-tools",
    name: "ewf-tools",
    url: "https://github.com/libyal/libewf",
    description: "E01/EWF image handling library and utilities.",
  },
  libvhdi: {
    id: "libvhdi",
    name: "libvhdi",
    url: "https://github.com/libyal/libvhdi",
    description: "VHD image format analysis library and tools.",
  },
  libvmdk: {
    id: "libvmdk",
    name: "libvmdk",
    url: "https://github.com/libyal/libvmdk",
    description: "VMDK image format analysis library and tools.",
  },
  testdisk: {
    id: "testdisk",
    name: "TestDisk",
    url: "https://github.com/cgsecurity/testdisk",
    description: "Partition and filesystem recovery utility.",
  },
  photorec: {
    id: "photorec",
    name: "PhotoRec",
    url: "https://github.com/cgsecurity/testdisk",
    description: "File recovery and carving utility.",
  },
  foremost: {
    id: "foremost",
    name: "Foremost",
    url: "https://github.com/korczis/foremost",
    description: "File carving tool for recovering data based on headers and footers.",
  },
  scalpel: {
    id: "scalpel",
    name: "Scalpel",
    url: "https://github.com/sleuthkit/scalpel",
    description: "High-performance file carving tool.",
  },
  "bulk-extractor": {
    id: "bulk-extractor",
    name: "bulk_extractor",
    url: "https://github.com/simsong/bulk_extractor",
    description: "Scans disk images to extract useful features and artifacts.",
  },
  extundelete: {
    id: "extundelete",
    name: "extundelete",
    url: "https://github.com/ndevilla/extundelete",
    description: "Undelete files from ext3/ext4 filesystems.",
  },
  debugfs: {
    id: "debugfs",
    name: "debugfs",
    url: "https://www.kernel.org/",
    description: "EXT filesystem inspection tool from e2fsprogs.",
  },
  disktype: {
    id: "disktype",
    name: "disktype",
    url: "https://github.com/kristian-schwab/disktype",
    description: "Detects filesystem and partition layout types.",
  },

  // Memory forensics
  volatility3: {
    id: "volatility3",
    name: "Volatility 3",
    url: "https://github.com/volatilityfoundation/volatility3",
    description: "Modern memory dump investigation framework.",
  },
  volatility2: {
    id: "volatility2",
    name: "Volatility 2",
    url: "https://github.com/volatilityfoundation/volatility",
    description: "Legacy memory forensics framework with extensive plugins.",
  },
  memprocfs: {
    id: "memprocfs",
    name: "MemProcFS",
    url: "https://github.com/ufrisk/MemProcFS",
    description: "Memory analysis exposed through a virtual filesystem.",
  },
  rekall: {
    id: "rekall",
    name: "Rekall",
    url: "https://github.com/google/rekall",
    description: "Memory forensics and analysis framework.",
  },
  winpmem: {
    id: "winpmem",
    name: "WinPmem",
    url: "https://github.com/Velocidex/WinPmem",
    description: "Windows memory acquisition driver and tool.",
  },
  avml: {
    id: "avml",
    name: "AVML",
    url: "https://github.com/microsoft/avml",
    description: "Acquire volatile memory on Linux.",
  },
  lime: {
    id: "lime",
    name: "LiME",
    url: "https://github.com/504ensicsLabs/LiME",
    description: "Linux memory acquisition kernel module.",
  },
  dumpit: {
    id: "dumpit",
    name: "DumpIt",
    url: "https://www.magnetforensics.com/resources/magnet-dumpit-for-windows/",
    description: "Windows memory acquisition tool.",
  },
  "volatility-workbench": {
    id: "volatility-workbench",
    name: "Volatility Workbench",
    url: "https://github.com/kevthehermit/VolatilityWorkbench",
    description: "Graphical front-end for Volatility memory analysis.",
  },
  "memprocfs-analyzer": {
    id: "memprocfs-analyzer",
    name: "MemProcFS-Analyzer",
    url: "https://github.com/ufrisk/MemProcFS",
    description: "Memory analysis resources and tooling around MemProcFS.",
  },

  // Network forensics and PCAP analysis
  wireshark: {
    id: "wireshark",
    name: "Wireshark",
    url: "https://www.wireshark.org/",
    description: "Packet analysis and network protocol inspection tool.",
  },
  tshark: {
    id: "tshark",
    name: "TShark",
    url: "https://www.wireshark.org/docs/man-pages/tshark.html",
    description: "Command-line network packet analyzer.",
  },
  networkminer: {
    id: "networkminer",
    name: "NetworkMiner",
    url: "https://www.netresec.com/?page=NetworkMiner",
    description: "Network forensic analysis and artifact extraction tool.",
  },
  zeek: {
    id: "zeek",
    name: "Zeek",
    url: "https://github.com/zeek/zeek",
    description: "Network security monitor and protocol analysis framework.",
  },
  arkime: {
    id: "arkime",
    name: "Arkime",
    url: "https://github.com/arkime/arkime",
    description: "Large-scale full packet capture analysis and search.",
  },
  brim: {
    id: "brim",
    name: "Brim",
    url: "https://github.com/brimdata/brim",
    description: "PCAP investigation interface and data exploration tool.",
  },
  suricata: {
    id: "suricata",
    name: "Suricata",
    url: "https://github.com/OISF/suricata",
    description: "Network threat detection and traffic inspection engine.",
  },
  snort: {
    id: "snort",
    name: "Snort",
    url: "https://github.com/snort3/snort3",
    description: "Network intrusion detection and packet analysis system.",
  },
  xplico: {
    id: "xplico",
    name: "Xplico",
    url: "https://github.com/xplico/xplico",
    description: "Network forensic evidence extraction from captures.",
  },
  chaosreader: {
    id: "chaosreader",
    name: "Chaosreader",
    url: "https://github.com/brendangregg/Chaosreader",
    description: "Reconstructs network sessions and objects from tcpdump data.",
  },
  tcpflow: {
    id: "tcpflow",
    name: "tcpflow",
    url: "https://github.com/simsong/tcpflow",
    description: "Reconstructs TCP streams as separate flows.",
  },
  caploader: {
    id: "caploader",
    name: "CapLoader",
    url: "https://www.netresec.com/?page=CapLoader",
    description: "Interactive PCAP investigation and flow analysis tool.",
  },

  // Windows forensics and artifact analysis
  "ericzimmerman": {
    id: "ericzimmerman",
    name: "Eric Zimmerman's Tools",
    url: "https://github.com/EricZimmerman",
    description: "Suite of Windows forensic artifact parsers and utilities.",
  },
  kape: {
    id: "kape",
    name: "KAPE",
    url: "https://github.com/EricZimmerman/KapeFiles",
    description: "Windows forensic triage and artifact collection tooling.",
  },
  hayabusa: {
    id: "hayabusa",
    name: "Hayabusa",
    url: "https://github.com/Yamato-Security/hayabusa",
    description: "Windows event log fast forensics and threat hunting tool.",
  },
  chainsaw: {
    id: "chainsaw",
    name: "Chainsaw",
    url: "https://github.com/WithSecureLabs/chainsaw",
    description: "Rapid EVTX investigation and Sigma-based hunting.",
  },
  evtxecmd: {
    id: "evtxecmd",
    name: "EvtxECmd",
    url: "https://github.com/EricZimmerman/evtx",
    description: "Windows event log parser from Eric Zimmerman's tools.",
  },
  "registry-explorer": {
    id: "registry-explorer",
    name: "Registry Explorer",
    url: "https://github.com/EricZimmerman/RegistryExplorer",
    description: "GUI Windows registry investigation tool.",
  },
  recmd: {
    id: "recmd",
    name: "RECmd",
    url: "https://github.com/EricZimmerman/RECmd",
    description: "Registry artifact parsing and batch extraction.",
  },
  pecmd: {
    id: "pecmd",
    name: "PECmd",
    url: "https://github.com/EricZimmerman/PECmd",
    description: "Windows Prefetch file analysis.",
  },
  mftecmd: {
    id: "mftecmd",
    name: "MFTECmd",
    url: "https://github.com/EricZimmerman/MFTECmd",
    description: "Analyzes $MFT and other NTFS metadata files.",
  },
  amcacheparser: {
    id: "amcacheparser",
    name: "AmcacheParser",
    url: "https://github.com/EricZimmerman/AmcacheParser",
    description: "Parses Windows Amcache.hve execution artifacts.",
  },
  jlecmd: {
    id: "jlecmd",
    name: "JLECmd",
    url: "https://github.com/EricZimmerman/JLECmd",
    description: "Parses Windows Jump List and automatic destinations.",
  },
  "timeline-explorer": {
    id: "timeline-explorer",
    name: "Timeline Explorer",
    url: "https://github.com/EricZimmerman/TimelineExplorer",
    description: "CSV timeline viewing and filtering tool.",
  },
  regripper: {
    id: "regripper",
    name: "RegRipper",
    url: "https://github.com/keydet89/RegRipper3.0",
    description: "Registry analysis and plugin-based artifact extraction.",
  },
  "appcompatcacheparser": {
    id: "appcompatcacheparser",
    name: "AppCompatCacheParser",
    url: "https://github.com/EricZimmerman/AppCompatCacheParser",
    description: "Parses Windows Shimcache / AppCompatCache data.",
  },
  sbecmd: {
    id: "sbecmd",
    name: "SBECmd",
    url: "https://github.com/EricZimmerman/ShellBagsExplorer",
    description: "ShellBags artifact analysis tool.",
  },

  // Linux forensics
  plaso: {
    id: "plaso",
    name: "Plaso",
    url: "https://github.com/log2timeline/plaso",
    description: "Super-timeline generation for forensic analysis.",
  },
  timesketch: {
    id: "timesketch",
    name: "Timesketch",
    url: "https://github.com/google/timesketch",
    description: "Collaborative forensic timeline analysis platform.",
  },
  auditd: {
    id: "auditd",
    name: "auditd",
    url: "https://github.com/linux-audit/audit-userspace",
    description: "Linux audit daemon and log investigation framework.",
  },
  ausearch: {
    id: "ausearch",
    name: "ausearch",
    url: "https://github.com/linux-audit/audit-userspace",
    description: "Search and inspect Linux audit events.",
  },
  journalctl: {
    id: "journalctl",
    name: "journalctl",
    url: "https://www.freedesktop.org/software/systemd/man/latest/journalctl.html",
    description: "Query and analyze systemd journal logs.",
  },
  lnav: {
    id: "lnav",
    name: "lnav",
    url: "https://github.com/tstack/lnav",
    description: "Log file navigator and analysis tool.",
  },
  grr: {
    id: "grr",
    name: "GRR Rapid Response",
    url: "https://github.com/google/grr",
    description: "Remote live forensic collection and incident response framework.",
  },
  velociraptor: {
    id: "velociraptor",
    name: "Velociraptor",
    url: "https://github.com/Velocidex/velociraptor",
    description: "Endpoint forensic collection and monitoring platform.",
  },
  osquery: {
    id: "osquery",
    name: "osquery",
    url: "https://github.com/osquery/osquery",
    description: "SQL-based endpoint artifact investigation.",
  },

  // Steganography and hidden data analysis
  steghide: {
    id: "steghide",
    name: "Steghide",
    url: "https://github.com/StefanoDeVuono/steghide",
    description: "Hide and extract data in image and audio files.",
  },
  stegsolve: {
    id: "stegsolve",
    name: "StegSolve",
    url: "https://github.com/eugenekolo/sec-tools/tree/master/stego/stegsolve",
    description: "Image steganography analysis with channel filters.",
  },
  zsteg: {
    id: "zsteg",
    name: "zsteg",
    url: "https://github.com/zed-0xff/zsteg",
    description: "PNG/BMP steganography detection and extraction.",
  },
  aperisolve: {
    id: "aperisolve",
    name: "Aperi'Solve",
    url: "https://www.aperisolve.com/",
    description: "Online steganography analysis platform.",
  },
  stegseek: {
    id: "stegseek",
    name: "Stegseek",
    url: "https://github.com/RickdeJager/stegseek",
    description: "Fast steghide passphrase cracker and auditing tool.",
  },
  openstego: {
    id: "openstego",
    name: "OpenStego",
    url: "https://github.com/syvaidya/openstego",
    description: "Steganography and watermarking tool.",
  },
  silenteye: {
    id: "silenteye",
    name: "SilentEye",
    url: "https://github.com/Belkasoft/SilentEye",
    description: "Cross-platform image and audio steganography tool.",
  },
  exiftool: {
    id: "exiftool",
    name: "ExifTool",
    url: "https://github.com/exiftool/exiftool",
    description: "Metadata extraction and editing for many file formats.",
  },
  binwalk: {
    id: "binwalk",
    name: "Binwalk",
    url: "https://github.com/ReFirmLabs/binwalk",
    description: "Detects and extracts embedded files from binary images.",
  },
  "sonic-visualiser": {
    id: "sonic-visualiser",
    name: "Sonic Visualiser",
    url: "https://github.com/sonic-visualiser/sonic-visualiser",
    description: "Audio signal visualization and analysis.",
  },
  audacity: {
    id: "audacity",
    name: "Audacity",
    url: "https://github.com/audacity/audacity",
    description: "Audio editing and waveform/spectrogram analysis.",
  },
  ffmpeg: {
    id: "ffmpeg",
    name: "FFmpeg",
    url: "https://github.com/FFmpeg/FFmpeg",
    description: "Audio and video inspection, conversion, and extraction toolkit.",
  },

  // File format and metadata analysis
  trid: {
    id: "trid",
    name: "TrID",
    url: "https://mark0.net/soft-trid-e.html",
    description: "File type identification using signature definitions.",
  },
  droid: {
    id: "droid",
    name: "DROID",
    url: "https://github.com/digital-preservation/droid",
    description: "Digital file format identification and characterization tool.",
  },
  siegfried: {
    id: "siegfried",
    name: "Siegfried",
    url: "https://github.com/richardlehane/siegfried",
    description: "Signature-based file format identification tool.",
  },
  "kaitai-struct": {
    id: "kaitai-struct",
    name: "Kaitai Struct",
    url: "https://github.com/kaitai-io/kaitai_struct",
    description: "Declarative language for describing binary formats and generating parsers.",
  },
  "7zip": {
    id: "7zip",
    name: "7-Zip",
    url: "https://github.com/ip7z/7zip",
    description: "Archive inspection and extraction utility.",
  },
  hachoir: {
    id: "hachoir",
    name: "Hachoir",
    url: "https://github.com/vstinner/hachoir",
    description: "Python library for parsing binary file metadata.",
  },
  "hex-fiend": {
    id: "hex-fiend",
    name: "Hex Fiend",
    url: "https://github.com/HexFiend/HexFiend",
    description: "Fast hexadecimal editor for macOS.",
  },
  imhex: {
    id: "imhex",
    name: "ImHex",
    url: "https://github.com/WerWolv/ImHex",
    description: "Hex editor with pattern language and binary analysis features.",
  },
  bless: {
    id: "bless",
    name: "Bless",
    url: "https://github.com/bwrsandman/Bless",
    description: "Graphical hexadecimal editor.",
  },
  file: {
    id: "file",
    name: "File",
    url: "https://github.com/file/file",
    description: "Identifies file types from magic signatures.",
  },

  // Mobile forensics
  aleapp: {
    id: "aleapp",
    name: "ALEAPP",
    url: "https://github.com/abrignoni/ALEAPP",
    description: "Android artifact parsing and report generation.",
  },
  ileapp: {
    id: "ileapp",
    name: "iLEAPP",
    url: "https://github.com/abrignoni/iLEAPP",
    description: "iOS artifact parsing and report generation.",
  },
  andriller: {
    id: "andriller",
    name: "Andriller",
    url: "https://github.com/den4uk/andriller",
    description: "Android forensic acquisition and analysis toolkit.",
  },
  androguard: {
    id: "androguard",
    name: "Androguard",
    url: "https://github.com/androguard/androguard",
    description: "Android application analysis and reverse-engineering framework.",
  },
  mobsf: {
    id: "mobsf",
    name: "MobSF",
    url: "https://github.com/MobSF/Mobile-Security-Framework-MobSF",
    description: "Mobile application security testing and analysis framework.",
  },
  mvt: {
    id: "mvt",
    name: "MVT",
    url: "https://github.com/mvt-project/mvt",
    description: "Mobile Verification Toolkit for iOS and Android forensic indicators.",
  },
  "ios-forensic-toolkit": {
    id: "ios-forensic-toolkit",
    name: "iOS Forensic Toolkit",
    url: "https://cellebrite.com/",
    description: "Commercial mobile forensics toolkit from Cellebrite.",
  },

  // Timeline and log analysis
  log2timeline: {
    id: "log2timeline",
    name: "Log2Timeline",
    url: "https://github.com/log2timeline/plaso",
    description: "Forensic timeline generation engine (Plaso's l2t.py).",
  },
  zircolite: {
    id: "zircolite",
    name: "Zircolite",
    url: "https://github.com/wagga40/Zircolite",
    description: "Sigma-based log analysis for EVTX and JSON logs.",
  },
  sigma: {
    id: "sigma",
    name: "Sigma",
    url: "https://github.com/SigmaHQ/sigma",
    description: "Generic detection rule format for log analysis.",
  },
};

export const FORENSICS_TOOL_GROUPS: ForensicsToolGroup[] = [
  {
    id: "disk-and-filesystem-forensics",
    name: "Disk and Filesystem Forensics",
    description: "Disk acquisition, filesystem analysis, recovery, and file carving.",
    toolIds: [
      "autopsy",
      "sleuthkit",
      "ftk-imager",
      "guymager",
      "ewf-tools",
      "libvhdi",
      "libvmdk",
      "testdisk",
      "photorec",
      "foremost",
      "scalpel",
      "bulk-extractor",
      "extundelete",
      "debugfs",
      "disktype",
    ],
  },
  {
    id: "memory-forensics",
    name: "Memory Forensics",
    description: "Memory image acquisition and volatile-memory analysis frameworks.",
    toolIds: [
      "volatility3",
      "volatility2",
      "memprocfs",
      "rekall",
      "winpmem",
      "avml",
      "lime",
      "dumpit",
      "volatility-workbench",
      "memprocfs-analyzer",
    ],
  },
  {
    id: "network-forensics-and-pcap-analysis",
    name: "Network Forensics and PCAP Analysis",
    description: "Packet analysis, flow reconstruction, and network evidence extraction.",
    toolIds: [
      "wireshark",
      "tshark",
      "networkminer",
      "zeek",
      "arkime",
      "brim",
      "suricata",
      "snort",
      "xplico",
      "chaosreader",
      "tcpflow",
      "caploader",
    ],
  },
  {
    id: "windows-forensics-and-artifact-analysis",
    name: "Windows Forensics and Artifact Analysis",
    description: "Windows event logs, registry, Prefetch, $MFT, ShellBags, and triage tooling.",
    toolIds: [
      "ericzimmerman",
      "kape",
      "hayabusa",
      "chainsaw",
      "evtxecmd",
      "registry-explorer",
      "recmd",
      "pecmd",
      "mftecmd",
      "amcacheparser",
      "jlecmd",
      "timeline-explorer",
      "regripper",
      "appcompatcacheparser",
      "sbecmd",
    ],
  },
  {
    id: "linux-forensics",
    name: "Linux Forensics",
    description: "Audit logs, journals, timelines, and endpoint collection for Linux.",
    toolIds: [
      "plaso",
      "timesketch",
      "sleuthkit",
      "auditd",
      "ausearch",
      "journalctl",
      "lnav",
      "grr",
      "velociraptor",
      "osquery",
    ],
  },
  {
    id: "steganography-and-hidden-data-analysis",
    name: "Steganography and Hidden Data Analysis",
    description: "Image, audio, and file steganography detection and extraction.",
    toolIds: [
      "steghide",
      "stegsolve",
      "zsteg",
      "aperisolve",
      "stegseek",
      "openstego",
      "silenteye",
      "exiftool",
      "binwalk",
      "sonic-visualiser",
      "audacity",
      "ffmpeg",
    ],
  },
  {
    id: "file-format-and-metadata-analysis",
    name: "File Format and Metadata Analysis",
    description: "File identification, metadata extraction, hex editing, and binary parsing.",
    toolIds: [
      "binwalk",
      "exiftool",
      "trid",
      "droid",
      "siegfried",
      "kaitai-struct",
      "7zip",
      "hachoir",
      "hex-fiend",
      "imhex",
      "bless",
      "file",
    ],
  },
  {
    id: "mobile-forensics",
    name: "Mobile Forensics",
    description: "Android and iOS artifact parsing, acquisition, and application analysis.",
    toolIds: [
      "aleapp",
      "ileapp",
      "autopsy",
      "andriller",
      "androguard",
      "mobsf",
      "mvt",
      "ios-forensic-toolkit",
    ],
  },
  {
    id: "timeline-and-log-analysis",
    name: "Timeline and Log Analysis",
    description: "Super-timelines, event-log analysis, and Sigma-based hunting.",
    toolIds: [
      "plaso",
      "timesketch",
      "hayabusa",
      "chainsaw",
      "log2timeline",
      "lnav",
      "zircolite",
      "sigma",
    ],
  },
];

export function forensicsToolsForGroup(group: ForensicsToolGroup): ForensicsTool[] {
  return group.toolIds
    .map((id) => FORENSICS_TOOLS[id])
    .filter((tool): tool is ForensicsTool => Boolean(tool));
}

export function forensicsToolHostname(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}
