export type LabCatalogEntry = {
  id: string;
  title: string;
  description: string;
  difficulty: "beginner" | "intermediate" | "advanced";
  estimatedMinutes: number;
  tags: string[];
};

export const LABS_CATALOG: LabCatalogEntry[] = [
  {
    id: "martiniad",
    title: "MartiniAD · Black-Box AD Chain",
    description:
      "Black-box Active Directory assessment: anonymous SMB to Domain Admin in six steps. Interactive field lab with runnable commands, recorded output, command rationale, and BloodHound attack paths.",
    difficulty: "intermediate",
    estimatedMinutes: 45,
    tags: ["Active Directory", "Anonymous SMB", "Kerberoasting", "BloodHound", "DCSync"],
  },
  {
    id: "arasaka",
    title: "Arasaka · Kerberoast to ESC1",
    description:
      "Low-privileged AD credential to Domain Admin: Kerberoasting, ACL abuse in BloodHound, targeted Kerberoasting, Shadow Credentials, and an ESC1 certificate-template misconfiguration on AD CS.",
    difficulty: "advanced",
    estimatedMinutes: 60,
    tags: ["Active Directory", "Kerberoasting", "BloodHound", "ACL Abuse", "AD CS", "ESC1"],
  },
];
