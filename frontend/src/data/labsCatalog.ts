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
];
