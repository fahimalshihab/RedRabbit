export type CryptoTool = {
  id: string;
  name: string;
  url: string;
  description: string;
};

export type CryptoToolGroup = {
  id: string;
  name: string;
  description: string;
  toolIds: string[];
};

export const CRYPTO_TOOLS: Record<string, CryptoTool> = {
  // Online tools
  cyberchef: {
    id: "cyberchef",
    name: "CyberChef",
    url: "https://gchq.github.io/CyberChef/",
    description:
      "Browser-based swiss-army knife for encoding, decoding, encryption, and data analysis.",
  },
  "cyberchef-recipes": {
    id: "cyberchef-recipes",
    name: "CyberChef Recipes",
    url: "https://gchq.github.io/CyberChef/",
    description: "Save and reuse CyberChef recipes for repeatable decoding workflows.",
  },
  dcode: {
    id: "dcode",
    name: "dCode",
    url: "https://www.dcode.fr/",
    description: "Large collection of cipher, encoding, and cryptanalysis solvers.",
  },
  "dcode-rsa": {
    id: "dcode-rsa",
    name: "RSA Calculator",
    url: "https://www.dcode.fr/rsa-cipher",
    description: "Online RSA cipher calculator and solver on dCode.",
  },
  cryptii: {
    id: "cryptii",
    name: "Cryptii",
    url: "https://cryptii.com/",
    description: "Modular online converter for encodings, ciphers, and cryptographic operations.",
  },
  boxentriq: {
    id: "boxentriq",
    name: "Boxentriq",
    url: "https://www.boxentriq.com/",
    description: "Online code-breaking tools, cipher utilities, and cryptogram solvers.",
  },
  "substitution-solver": {
    id: "substitution-solver",
    name: "Substitution Solver",
    url: "https://www.boxentriq.com/code-breaking/cryptogram",
    description: "Interactive substitution-cipher / cryptogram solver.",
  },
  quipqiup: {
    id: "quipqiup",
    name: "Quipqiup",
    url: "https://quipqiup.com/",
    description: "Automated substitution-cipher solver for English text.",
  },
  "rumkin-cipher": {
    id: "rumkin-cipher",
    name: "Rumkin Cipher Tools",
    url: "https://rumkin.com/tools/cipher/",
    description: "Collection of classic cipher encoders and decoders.",
  },
  "online-domain-tools": {
    id: "online-domain-tools",
    name: "Online Domain Tools",
    url: "https://online-domain-tools.com/",
    description: "Web toolkit with encoding, encryption, and hash utilities.",
  },
  multidecoder: {
    id: "multidecoder",
    name: "MultiDecoder",
    url: "https://www.multidecoder.com/",
    description: "Online multi-decoder for common encodings and ciphers.",
  },
  factordb: {
    id: "factordb",
    name: "Factordb",
    url: "http://factordb.com/",
    description: "Searchable database of known factorizations of large integers.",
  },
  alpertron: {
    id: "alpertron",
    name: "Alpertron ECM",
    url: "https://www.alpertron.com.ar/ECM.HTM",
    description: "Online ECM factoring and number-theory calculator.",
  },
  "hashes-hash-identifier": {
    id: "hashes-hash-identifier",
    name: "Hash Analyzer",
    url: "https://hashes.com/en/tools/hash_identifier",
    description: "Identify unknown hash types from their format.",
  },
  "hashes-com": {
    id: "hashes-com",
    name: "Hashes.com",
    url: "https://hashes.com/",
    description: "Online hash identification, lookup, and cracking service.",
  },
  crackstation: {
    id: "crackstation",
    name: "CrackStation",
    url: "https://crackstation.net/",
    description: "Free online hash dictionary lookup and cracking service.",
  },

  // Automated cryptanalysis
  ciphey: {
    id: "ciphey",
    name: "Ciphey",
    url: "https://github.com/Ciphey/Ciphey",
    description:
      "Automated decryption tool that detects and solves encodings, hashes, and common ciphers.",
  },
  featherduster: {
    id: "featherduster",
    name: "FeatherDuster",
    url: "https://github.com/nccgroup/featherduster",
    description: "Automated cryptanalysis toolbox for detecting and exploiting weak crypto.",
  },
  rsactftool: {
    id: "rsactftool",
    name: "RsaCtfTool",
    url: "https://github.com/RsaCtfTool/RsaCtfTool",
    description: "Framework of RSA attacks against weak keys and textbook RSA.",
  },
  "rsactftool-fork": {
    id: "rsactftool-fork",
    name: "RSACTFTool (alternative fork)",
    url: "https://github.com/Greenest-Guy/RsaCtfTool",
    description: "Alternative fork of RsaCtfTool with additional attack implementations.",
  },
  cryptanalyst: {
    id: "cryptanalyst",
    name: "Cryptanalyst",
    url: "https://github.com/str4d/cryptanalyst",
    description: "Toolkit for cryptanalysis experiments and attacks.",
  },
  pycryptobot: {
    id: "pycryptobot",
    name: "PyCryptoBot",
    url: "https://github.com/JohnHammond/pycryptobot",
    description: "Python-based cryptography helper project by John Hammond.",
  },
  "hash-extender": {
    id: "hash-extender",
    name: "Hash Extender",
    url: "https://github.com/iagox86/hash_extender",
    description:
      "Length-extension attack tool for Merkle–Damgård hashes such as MD5, SHA-1, and SHA-256.",
  },
  hashpump: {
    id: "hashpump",
    name: "HashPump",
    url: "https://github.com/bwall/HashPump",
    description: "Hash length-extension attack tool.",
  },
  "dcode-tools": {
    id: "dcode-tools",
    name: "dCode tools",
    url: "https://github.com/dcode-fr",
    description: "dCode's open-source tool repositories.",
  },
  cryptomg: {
    id: "cryptomg",
    name: "CryptOMG",
    url: "https://github.com/SpiderLabs/CryptOMG",
    description: "CTF-style crypto challenge suite for practice.",
  },

  // RSA
  "sage-math": {
    id: "sage-math",
    name: "SageMath",
    url: "https://www.sagemath.org/",
    description: "Open-source mathematics software system built on Python.",
  },
  "cado-nfs": {
    id: "cado-nfs",
    name: "CADO-NFS",
    url: "https://gitlab.inria.fr/cado-nfs/cado-nfs",
    description: "Number Field Sieve implementation for factoring large integers.",
  },
  msieve: {
    id: "msieve",
    name: "msieve",
    url: "https://github.com/radii/msieve",
    description: "Open-source integer factorization library and tool.",
  },
  "gmp-ecm": {
    id: "gmp-ecm",
    name: "gmp-ecm",
    url: "https://github.com/sethtroisi/gmp-ecm",
    description: "Elliptic-curve method (ECM) factoring tool.",
  },
  yafu: {
    id: "yafu",
    name: "YAFU",
    url: "https://github.com/bbuhrow/yafu",
    description: "Automated integer factorization tool.",
  },
  "pari-gp": {
    id: "pari-gp",
    name: "PARI/GP",
    url: "https://pari.math.u-bordeaux.fr/",
    description: "Computer algebra system for number theory and fast computation.",
  },
  pycryptodome: {
    id: "pycryptodome",
    name: "PyCryptodome",
    url: "https://github.com/Legrandin/pycryptodome",
    description: "Python cryptographic library and successor to PyCrypto.",
  },
  sympy: {
    id: "sympy",
    name: "SymPy",
    url: "https://github.com/sympy/sympy",
    description: "Python library for symbolic mathematics.",
  },
  gmpy2: {
    id: "gmpy2",
    name: "gmpy2",
    url: "https://github.com/aleaxit/gmpy",
    description: "Python wrapper for GMP, MPFR, and MPC arithmetic.",
  },

  // XOR and classical
  xortool: {
    id: "xortool",
    name: "XORTool",
    url: "https://github.com/hellman/xortool",
    description: "Tool for analyzing and cracking repeating-key XOR.",
  },
  xorbruteforce: {
    id: "xorbruteforce",
    name: "XORBruteforce",
    url: "https://github.com/4d3l/XORBruteforce",
    description: "Brute-force XOR key recovery helper.",
  },
  pycipher: {
    id: "pycipher",
    name: "pycipher",
    url: "https://github.com/jameslyons/pycipher",
    description: "Python implementations of classical ciphers.",
  },
  simonsays: {
    id: "simonsays",
    name: "Simonsays",
    url: "https://github.com/JohnHammond/simonsays",
    description: "Python CTF helper scripts by John Hammond.",
  },

  // AES and symmetric
  cryptopals: {
    id: "cryptopals",
    name: "Cryptopals",
    url: "https://cryptopals.com/",
    description: "Practical exercises for breaking and building real-world cryptography.",
  },
  openssl: {
    id: "openssl",
    name: "OpenSSL",
    url: "https://github.com/openssl/openssl",
    description: "Open-source TLS and cryptography toolkit with a command-line interface.",
  },
  bouncycastle: {
    id: "bouncycastle",
    name: "Bouncy Castle",
    url: "https://www.bouncycastle.org/",
    description: "Cryptography APIs for Java and C#.",
  },
  cryptool2: {
    id: "cryptool2",
    name: "CrypTool 2",
    url: "https://www.cryptool.org/en/ct2/",
    description: "Visual toolkit for learning and analyzing cryptography.",
  },
  "padding-oracle": {
    id: "padding-oracle",
    name: "Padding Oracle Exploitation Tool",
    url: "https://github.com/mwielgoszewski/python-paddingoracle",
    description: "Python library for padding-oracle attacks.",
  },
  padbuster: {
    id: "padbuster",
    name: "PadBuster",
    url: "https://github.com/AonCyberLabs/PadBuster",
    description: "Automated padding-oracle attack script.",
  },

  // Hash and password
  hashcat: {
    id: "hashcat",
    name: "Hashcat",
    url: "https://github.com/hashcat/hashcat",
    description: "GPU-accelerated password hash recovery tool.",
  },
  john: {
    id: "john",
    name: "John the Ripper",
    url: "https://github.com/openwall/john",
    description: "Open-source password security auditing and cracking tool.",
  },
  "hash-identifier": {
    id: "hash-identifier",
    name: "Hash-Identifier",
    url: "https://github.com/blackploit/hash-identifier",
    description: "Hash type identification script.",
  },
  "name-that-hash": {
    id: "name-that-hash",
    name: "Name-That-Hash",
    url: "https://github.com/HashPals/Name-That-Hash",
    description: "Modern hash identification tool.",
  },
  hashid: {
    id: "hashid",
    name: "hashID",
    url: "https://github.com/psypanda/hashID",
    description: "Hash identification tool supporting many hash formats.",
  },

  // ECC
  ectester: {
    id: "ectester",
    name: "ECTester",
    url: "https://github.com/crocs-muni/ECTester",
    description: "Tool for testing elliptic-curve implementations.",
  },
  tinyec: {
    id: "tinyec",
    name: "tinyec",
    url: "https://github.com/alexmgr/tinyec",
    description: "Small Python elliptic-curve cryptography library.",
  },
  fastecdsa: {
    id: "fastecdsa",
    name: "fastecdsa",
    url: "https://github.com/AntonKueltz/fastecdsa",
    description: "Fast Python ECDSA and elliptic-curve library.",
  },
  "python-ecdsa": {
    id: "python-ecdsa",
    name: "python-ecdsa",
    url: "https://github.com/tlsfuzzer/python-ecdsa",
    description: "Pure-Python ECDSA implementation.",
  },
  "magma-calc": {
    id: "magma-calc",
    name: "Magma Calculator",
    url: "http://magma.maths.usyd.edu.au/calc/",
    description: "Online Magma computational algebra system.",
  },

  // Mathematical and symbolic
  "sage-github": {
    id: "sage-github",
    name: "SageMath",
    url: "https://github.com/sagemath/sage",
    description: "SageMath source repository on GitHub.",
  },
  z3: {
    id: "z3",
    name: "Z3 Solver",
    url: "https://github.com/Z3Prover/z3",
    description: "SMT solver used for constraints, bit-vectors, and symbolic problems.",
  },
  magma: {
    id: "magma",
    name: "Magma",
    url: "http://magma.maths.usyd.edu.au/calc/",
    description: "Computational algebra system for number theory and algebra.",
  },
  wolfram: {
    id: "wolfram",
    name: "Mathematica",
    url: "https://www.wolfram.com/mathematica/",
    description: "Wolfram Mathematica computer algebra system.",
  },
  maple: {
    id: "maple",
    name: "Maple",
    url: "https://www.maplesoft.com/",
    description: "Maplesoft Maple symbolic computation software.",
  },
  flint: {
    id: "flint",
    name: "FLINT",
    url: "https://github.com/flintlib/flint",
    description: "Fast Library for Number Theory written in C.",
  },
  ntl: {
    id: "ntl",
    name: "NTL",
    url: "https://libntl.org/",
    description: "Number Theory Library for C++.",
  },

  // PRNG
  randcrack: {
    id: "randcrack",
    name: "randcrack",
    url: "https://github.com/tna0y/Python-random-module-cracker",
    description: "Predict Python random module Mersenne Twister outputs.",
  },
  untwister: {
    id: "untwister",
    name: "untwister",
    url: "https://github.com/bbuhrow/untwister",
    description: "Mersenne Twister state recovery tool.",
  },
  "z3-solver": {
    id: "z3-solver",
    name: "z3-solver",
    url: "https://github.com/Z3Prover/z3",
    description: "SMT solver useful for modeling PRNGs and constraints.",
  },
  "nist-sts": {
    id: "nist-sts",
    name: "Statistical Test Suite",
    url: "https://csrc.nist.gov/projects/random-bit-generation/documentation-and-software",
    description: "NIST statistical test suite for random bit generators.",
  },
  practrand: {
    id: "practrand",
    name: "PractRand",
    url: "https://github.com/tytso/practrand",
    description: "Random number generator test suite.",
  },
  testu01: {
    id: "testu01",
    name: "TestU01",
    url: "https://github.com/umontreal-simul/TestU01-2009",
    description: "TestU01 statistical testing library for RNGs.",
  },
};

export const CRYPTO_TOOL_GROUPS: CryptoToolGroup[] = [
  {
    id: "online-cryptography-tools",
    name: "Online Cryptography Tools",
    description:
      "Browser-based encoders, cipher solvers, hash identifiers, and factoring helpers.",
    toolIds: [
      "cyberchef",
      "dcode",
      "cryptii",
      "boxentriq",
      "quipqiup",
      "rumkin-cipher",
      "online-domain-tools",
      "multidecoder",
      "cyberchef-recipes",
      "factordb",
      "alpertron",
      "dcode-rsa",
      "hashes-hash-identifier",
      "hashes-com",
      "crackstation",
    ],
  },
  {
    id: "automated-cryptanalysis-tools",
    name: "Automated Cryptanalysis Tools",
    description:
      "Tools that automatically detect and solve encodings, ciphers, hashes, and weak RSA.",
    toolIds: [
      "ciphey",
      "featherduster",
      "rsactftool",
      "rsactftool-fork",
      "cryptanalyst",
      "pycryptobot",
      "hash-extender",
      "hashpump",
      "dcode-tools",
      "cryptomg",
    ],
  },
  {
    id: "rsa-cryptanalysis-tools",
    name: "RSA Cryptanalysis Tools",
    description:
      "Key recovery, factorization, and number-theory tooling for RSA CTF challenges.",
    toolIds: [
      "rsactftool",
      "sage-math",
      "factordb",
      "alpertron",
      "cado-nfs",
      "msieve",
      "gmp-ecm",
      "yafu",
      "pari-gp",
      "pycryptodome",
      "sympy",
      "gmpy2",
    ],
  },
  {
    id: "xor-and-classical-cipher-tools",
    name: "XOR & Classical Cipher Tools",
    description: "Classical cipher solvers and repeating-key XOR analysis tools.",
    toolIds: [
      "xortool",
      "xorbruteforce",
      "cryptii",
      "dcode",
      "quipqiup",
      "pycipher",
      "simonsays",
      "substitution-solver",
    ],
  },
  {
    id: "aes-and-symmetric-cryptography-tools",
    name: "AES & Symmetric Cryptography Tools",
    description:
      "Symmetric crypto libraries, padding-oracle attacks, and cryptopals-style practice.",
    toolIds: [
      "cryptopals",
      "pycryptodome",
      "openssl",
      "bouncycastle",
      "cyberchef",
      "cryptool2",
      "padding-oracle",
      "padbuster",
    ],
  },
  {
    id: "hash-and-password-cryptanalysis-tools",
    name: "Hash & Password Cryptanalysis Tools",
    description:
      "Hash identification, length-extension attacks, and password hash recovery tooling.",
    toolIds: [
      "hashcat",
      "john",
      "hash-identifier",
      "hashpump",
      "hash-extender",
      "name-that-hash",
      "hashid",
      "hashes-com",
    ],
  },
  {
    id: "ecc-and-elliptic-curve-tools",
    name: "ECC & Elliptic Curve Tools",
    description: "Elliptic-curve libraries, testing tools, and online calculators.",
    toolIds: [
      "sage-math",
      "ectester",
      "tinyec",
      "fastecdsa",
      "python-ecdsa",
      "pycryptodome",
      "pari-gp",
      "magma-calc",
    ],
  },
  {
    id: "mathematical-and-symbolic-solving-tools",
    name: "Mathematical & Symbolic Solving Tools",
    description:
      "Computer algebra systems, SMT solvers, and number-theory libraries.",
    toolIds: [
      "sage-github",
      "z3",
      "sympy",
      "pari-gp",
      "magma",
      "wolfram",
      "maple",
      "flint",
      "ntl",
      "gmpy2",
    ],
  },
  {
    id: "prng-and-randomness-analysis",
    name: "PRNG & Randomness Analysis Tools",
    description:
      "Mersenne Twister recovery, RNG test suites, and solver-based prediction tooling.",
    toolIds: [
      "randcrack",
      "untwister",
      "z3-solver",
      "nist-sts",
      "practrand",
      "testu01",
    ],
  },
];

export function cryptoToolsForGroup(group: CryptoToolGroup): CryptoTool[] {
  return group.toolIds
    .map((id) => CRYPTO_TOOLS[id])
    .filter((tool): tool is CryptoTool => Boolean(tool));
}

export function toolHostname(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}
