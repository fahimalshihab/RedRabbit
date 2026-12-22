import { Link, useParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { LABS_CATALOG } from "../data/labsCatalog";
import { ErrorBox } from "../components/ui";
import MartiniADLab from "./MartiniADLab";
import ArasakaLab from "./ArasakaLab";

const LAB_VIEWS = {
  martiniad: MartiniADLab,
  arasaka: ArasakaLab,
} as const;

export default function LabWriteupPage() {
  const { labId } = useParams<{ labId: string }>();
  const lab = LABS_CATALOG.find((item) => item.id === labId);
  const LabView = lab ? LAB_VIEWS[lab.id as keyof typeof LAB_VIEWS] : undefined;

  if (!lab || !LabView) {
    return (
      <div className="space-y-4">
        <ErrorBox message="Lab not found" />
        <Link to="/challenges/categories/active-directory" className="btn no-underline">
          <ArrowLeft size={13} />
          Back to Active Directory
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
        <Link to="/challenges" className="inline-flex items-center gap-1.5 no-underline hover:text-red">
          <ArrowLeft size={12} />
          Modules
        </Link>
        <span>/</span>
        <Link to="/challenges/categories/active-directory" className="no-underline hover:text-red">
          Active Directory Pentesting
        </Link>
        <span>/</span>
        <span>Labs</span>
        <span>/</span>
        <span className="text-ink">{lab.title}</span>
      </div>
      <LabView />
    </div>
  );
}
