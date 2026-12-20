import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiGet, apiPost } from "../api/client";
import type { ImageInfo, ImageOperationResponse, InboxFile, User } from "../api/types";
import { EmptyState, ErrorBox, Pill, formatBytes, statusTone } from "../components/ui";
import { logConsole } from "../lib/console";

export default function ImageLibrary() {
  const client = useQueryClient();
  const [sourcePath, setSourcePath] = useState("");
  const [imageId, setImageId] = useState("redrabbit-metasploitable2");
  const [exportImage, setExportImage] = useState("redrabbit-metasploitable2");
  const [exportFormat, setExportFormat] = useState("qcow2");
  const [importMessage, setImportMessage] = useState("");
  const [exportMessage, setExportMessage] = useState("");
  const [exportError, setExportError] = useState("");

  const imagesQuery = useQuery({
    queryKey: ["images"],
    queryFn: () => apiGet<ImageInfo[]>("/images"),
    refetchInterval: (query) => {
      const data = query.state.data;
      return data?.some((image) => image.validation_status === "importing") ? 3000 : 15000;
    },
  });
  const meQuery = useQuery({ queryKey: ["me"], queryFn: () => apiGet<User>("/auth/me") });
  const isAdmin = meQuery.data?.role === "admin";
  const inboxQuery = useQuery({
    queryKey: ["images-inbox"],
    queryFn: () => apiGet<InboxFile[]>("/images/inbox"),
    enabled: isAdmin,
  });

  const images = imagesQuery.data ?? [];
  const inbox = inboxQuery.data ?? [];

  useEffect(() => {
    if (!sourcePath && inbox.length) setSourcePath(inbox[0].path);
  }, [inbox, sourcePath]);

  const importMutation = useMutation({
    mutationFn: () =>
      apiPost<ImageOperationResponse>("/images/import", {
        source_path: sourcePath,
        image_id: imageId || null,
        wait: false,
      }),
    onSuccess: (result) => {
      setImportMessage(result.message || `Import status: ${result.status}`);
      logConsole(`[images] import started: ${result.status}`, "info");
      client.invalidateQueries({ queryKey: ["images"] });
      setTimeout(() => client.invalidateQueries({ queryKey: ["images"] }), 1500);
    },
    onError: (error) => {
      setImportMessage(error instanceof Error ? error.message : "Image import failed");
    },
  });

  const exportMutation = useMutation({
    mutationFn: () =>
      apiPost<ImageOperationResponse>("/images/export", {
        image_id: exportImage,
        output_format: exportFormat,
      }),
    onSuccess: (result) => {
      setExportError("");
      setExportMessage(
        `${result.output_path ?? "exported"}${result.sha256 ? ` · sha256 ${result.sha256}` : ""}` +
          (result.message ? ` — ${result.message}` : ""),
      );
      logConsole(`[images] exported ${exportImage} as ${exportFormat}`, "ok");
    },
    onError: (error) => {
      setExportMessage("");
      setExportError(error instanceof Error ? error.message : "Image export failed");
    },
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="hero-title">Image Library</h1>
        <p className="max-w-[70ch] text-sm text-muted">
          Target image registry only. Original source images are preserved; conversions use qemu-img and
          record SHA-256 checksums and validation status. RedRabbit never auto-downloads VM images.
        </p>
      </div>

      {imagesQuery.error ? (
        <ErrorBox message={imagesQuery.error instanceof Error ? imagesQuery.error.message : "Failed to load images"} />
      ) : null}

      {images.length === 0 ? (
        <EmptyState title="No target images registered" hint="Add a manifest to images/ and import a validated source image." />
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {images.map((image) => (
            <article key={image.id} className="panel space-y-3 p-5">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h2 className="cond text-2xl font-bold leading-none">{image.name}</h2>
                  <div className="mono mt-1 text-[11px] text-muted">
                    {image.id} · v{image.version}
                  </div>
                </div>
                <Pill tone={statusTone(image.validation_status)}>{image.validation_status}</Pill>
              </div>
              <dl className="grid grid-cols-1 gap-2 text-xs sm:grid-cols-2">
                <Field label="Format" value={image.format} mono />
                <Field label="Architecture / OS" value={`${image.architecture} · ${image.guest_os}`} mono />
                <Field label="File size" value={formatBytes(image.size_bytes)} />
                <Field label="Network role" value={image.network_role} />
                <Field label="Source" value={`${image.source_name ?? "—"}${image.source_provider ? ` (${image.source_provider})` : ""}`} />
                <Field label="Reset strategy" value={image.reset_strategy} mono />
                <Field label="Hypervisors" value={(image.hypervisors ?? []).join(", ") || "—"} />
                <Field label="Formats" value={(image.formats ?? []).join(", ") || "—"} />
              </dl>
              <div className="rounded-md border border-line bg-panel2 p-2 text-xs">
                <div className="text-[10.5px] uppercase tracking-wide text-muted">SHA-256</div>
                <div className="mono mt-0.5 break-all text-[11px]">{image.sha256 || "not recorded yet"}</div>
              </div>
              <div className="rounded-md border border-line bg-panel2 p-2 text-xs">
                <div className="text-[10.5px] uppercase tracking-wide text-muted">Validation</div>
                <div className="mt-0.5 text-muted">{image.validation_message}</div>
              </div>
              {image.resources && Object.keys(image.resources).length ? (
                <div className="flex flex-wrap gap-1.5">
                  {Object.entries(image.resources).map(([key, value]) => (
                    <Pill key={key} tone="neutral">
                      {key}: {String(value)}
                    </Pill>
                  ))}
                </div>
              ) : null}
            </article>
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <section className="panel space-y-3 p-5">
          <h2 className="section-title">Import target image</h2>
          <p className="text-xs text-muted">
            Only configured import roots are allowed. ZIP/OVA extraction rejects path traversal, symbolic links
            and oversized archives. The source is preserved and converted to QCOW2 without modifying it.
          </p>
          {!isAdmin ? (
            <div className="callout text-xs">Admin role is required to import or export images.</div>
          ) : null}
          <label className="block text-xs text-muted">
            Source path (from allowed import roots)
            <input
              className="input mono mt-1"
              value={sourcePath}
              onChange={(event) => setSourcePath(event.target.value)}
              placeholder="/path/to/metasploitable-linux-2.0.0.zip"
            />
          </label>
          {inbox.length ? (
            <label className="block text-xs text-muted">
              Detected files in allowed import roots
              <select
                className="input mt-1"
                value={inbox.some((f) => f.path === sourcePath) ? sourcePath : ""}
                onChange={(event) => {
                  if (event.target.value) setSourcePath(event.target.value);
                }}
              >
                <option value="">— choose a detected file —</option>
                {inbox.map((file) => (
                  <option key={file.path} value={file.path}>
                    {file.name} ({formatBytes(file.size_bytes)})
                  </option>
                ))}
              </select>
            </label>
          ) : null}
          <label className="block text-xs text-muted">
            Image manifest ID
            <input
              className="input mono mt-1"
              value={imageId}
              onChange={(event) => setImageId(event.target.value)}
            />
          </label>
          {importMessage ? <div className="rounded-md border border-line bg-panel2 p-2 text-xs">{importMessage}</div> : null}
          <button
            className="btn btn-primary"
            disabled={!sourcePath.trim() || !isAdmin || importMutation.isPending}
            onClick={() => {
              setImportMessage("");
              importMutation.mutate();
            }}
          >
            {importMutation.isPending ? "Starting import…" : "Start validated import"}
          </button>
        </section>

        <section className="panel space-y-3 p-5">
          <h2 className="section-title">Export image</h2>
          <p className="text-xs text-muted">
            Exports convert the stored QCOW2 disk format only. Hypervisor-specific VM hardware configuration
            still has to be generated and tested; cross-hypervisor boot compatibility is not guaranteed.
          </p>
          {exportError ? <ErrorBox message={exportError} /> : null}
          <label className="block text-xs text-muted">
            Image
            <select className="input mt-1" value={exportImage} onChange={(event) => setExportImage(event.target.value)}>
              {images.map((image) => (
                <option key={image.id} value={image.id}>
                  {image.name} ({image.id})
                </option>
              ))}
            </select>
          </label>
          <label className="block text-xs text-muted">
            Output format
            <select
              className="input mt-1"
              value={exportFormat}
              onChange={(event) => setExportFormat(event.target.value)}
            >
              <option value="qcow2">qcow2</option>
              <option value="vmdk">vmdk</option>
              <option value="vdi">vdi</option>
              <option value="raw">raw</option>
            </select>
          </label>
          {exportMessage ? (
            <div className="mono break-all rounded-md border border-line bg-panel2 p-2 text-xs">{exportMessage}</div>
          ) : null}
          <button
            className="btn"
            disabled={!isAdmin || exportMutation.isPending || !images.length}
            onClick={() => exportMutation.mutate()}
          >
            {exportMutation.isPending ? "Exporting…" : "Export converted image"}
          </button>
        </section>
      </div>
    </div>
  );
}

function Field({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="rounded-md border border-line bg-panel2 px-3 py-2">
      <div className="text-[10.5px] uppercase tracking-wide text-muted">{label}</div>
      <div className={`mt-0.5 break-all ${mono ? "mono" : ""}`}>{value}</div>
    </div>
  );
}
